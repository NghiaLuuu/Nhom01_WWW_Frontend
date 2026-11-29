"""Report UI/export/theme checks with mock APIs (no development database writes).
Requires a running frontend, playwright, openpyxl, and PyMuPDF.
"""
import copy
import json
import os
import re
import tempfile
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import openpyxl
import pymupdf as fitz
from playwright.sync_api import sync_playwright, expect
from cancellation_workflow_test import MockApi, context, BASE_URL

ARTIFACTS = Path(os.environ.get('TEST_ARTIFACTS', str(Path(tempfile.gettempdir()) / 'opencode' / 'report-tests')))


class ReportsApi(MockApi):
    def __init__(self):
        super().__init__()
        self.fail = False
        self.denied = False
        self.queries = []
        self.rows = []
        for i in range(12):
            day = (date.today() - timedelta(days=i)).isoformat()
            route_id = 1 if i % 2 == 0 else 2
            demo = i % 3 == 1
            self.rows.append({
                'id': 101 + i, 'bookingCode': f'VX{101+i}', 'createdAt': f'{day}T10:00:00', 'period': day,
                'customerName': f'Nguyễn Văn {i+1}', 'customerPhone': '0901234567', 'routeId': route_id,
                'routeName': 'TP.HCM → Đà Lạt' if route_id == 1 else 'TP.HCM → Nha Trang',
                'departureTime': f'{day}T21:00:00', 'status': 'PAID', 'paymentMethods': ['DEMO_SIMULATION' if demo else 'CASH'],
                'totalPrice': 250000, 'recordedCollections': 0 if demo else 250000, 'demoCollections': 250000 if demo else 0,
                'issuedTickets': 1, 'cancellationFees': 0, 'simulatedRefunds': 0,
            })

    def report(self, params, exporting=False):
        start = date.fromisoformat(params['from'][0])
        end = date.fromisoformat(params['to'][0])
        selected = [copy.deepcopy(row) for row in self.rows if start.isoformat() <= row['createdAt'][:10] <= end.isoformat()]
        if params.get('routeId', [''])[0]:
            selected = [row for row in selected if row['routeId'] == int(params['routeId'][0])]
        method = params.get('paymentMethod', ['ALL'])[0]
        if method != 'ALL':
            selected = [row for row in selected if method in row['paymentMethods']]
        status = params.get('status', ['ALL'])[0]
        if status != 'ALL':
            selected = [row for row in selected if row['status'] == status]
        group = params.get('groupBy', ['DAY'])[0]

        def bucket(value):
            return value.replace(day=1) if group == 'MONTH' else value - timedelta(days=value.weekday()) if group == 'WEEK' else value

        trend_map = defaultdict(list)
        for row in selected:
            row['period'] = bucket(date.fromisoformat(row['createdAt'][:10])).isoformat()
            trend_map[row['period']].append(row)
        periods = []
        period = bucket(start)
        while period <= end:
            items = trend_map[period.isoformat()]
            periods.append({'period': period.isoformat(), 'recordedCollections': sum(row['recordedCollections'] for row in items), 'demoCollections': sum(row['demoCollections'] for row in items), 'bookings': len(items)})
            period = (period.replace(day=28) + timedelta(days=4)).replace(day=1) if group == 'MONTH' else period + timedelta(days=7 if group == 'WEEK' else 1)
        routes = []
        for route_id in sorted({row['routeId'] for row in selected}):
            items = [row for row in selected if row['routeId'] == route_id]
            routes.append({'routeId': route_id, 'routeName': items[0]['routeName'], 'recordedCollections': sum(row['recordedCollections'] for row in items), 'demoCollections': sum(row['demoCollections'] for row in items), 'bookings': len(items), 'issuedTickets': len(items)})
        page = 0 if exporting else int(params.get('page', ['0'])[0])
        size = 5000 if exporting else 10
        count = len(selected)
        collected = sum(row['recordedCollections'] for row in selected)
        response = {
            'filters': {'from': start.isoformat(), 'to': end.isoformat(), 'routeId': int(params['routeId'][0]) if params.get('routeId', [''])[0] else None, 'status': status, 'paymentMethod': method, 'groupBy': group, 'dateBasis': 'BOOKING_CREATED_AT', 'timezone': 'Asia/Ho_Chi_Minh'},
            'summary': {'recordedCollections': collected, 'demoCollections': sum(row['demoCollections'] for row in selected), 'cancellationFees': 0, 'simulatedRefunds': 0, 'totalBookings': count, 'paidBookings': count, 'pendingBookings': 0, 'cancelledBookings': 0, 'issuedTickets': count, 'customers': count, 'trips': len(routes)},
            'comparison': {'from': (start - (end-start) - timedelta(days=1)).isoformat(), 'to': (start - timedelta(days=1)).isoformat(), 'recordedCollections': 0, 'changePercent': None},
            'trend': periods, 'routes': routes,
            'cancellations': {'total': 0, 'pending': 0, 'approved': 0, 'rejected': 0, 'automated': 0, 'averageProcessingMinutes': None, 'reasons': []},
            'transactions': {'items': selected[page*size:(page+1)*size], 'totalItems': count, 'page': page, 'size': size, 'totalPages': max(1, (count+size-1)//size)},
            'options': {'routes': [{'id': 1, 'name': 'TP.HCM → Đà Lạt'}, {'id': 2, 'name': 'TP.HCM → Nha Trang'}], 'paymentMethods': ['CASH', 'VNPAY', 'DEMO_SIMULATION']},
            'generatedAt': datetime.now().replace(microsecond=0).isoformat(),
        }
        return {'report': response, 'cancellationRequests': []} if exporting else response

    def handle(self, route):
        url = urlparse(route.request.url)
        if url.path.startswith('/api/admin/reports/'):
            params = parse_qs(url.query)
            self.queries.append(params)
            status = 403 if self.denied else 500 if self.fail else 200
            route.fulfill(status=status, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({
                'success': status == 200, 'message': 'Bạn không có quyền xem báo cáo' if self.denied else 'Không tải được báo cáo',
                'data': self.report(params, url.path.endswith('/export')) if status == 200 else None,
            }))
            return
        if url.path == '/api/admin/bookings':
            bookings = [self.customer_booking()]
            route.fulfill(content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'success': True, 'data': bookings}))
            return
        if url.path == '/api/trips':
            trip = self.customer_booking()['trip']
            trip['departureTime'] = (datetime.now() + timedelta(minutes=45)).isoformat()
            trip.update(price=250000, posBookingOpen=True)
            route.fulfill(content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'success': True, 'data': [trip]}))
            return
        super().handle(route)


def main():
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        executable = next((path for path in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'] if Path(path).exists()), None)
        browser = p.chromium.launch(headless=True, **({'executable_path': executable} if executable else {}))
        api = ReportsApi()
        staff = context(browser, api, role='ADMIN')
        page = staff.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'{BASE_URL}/admin/reports', wait_until='networkidle')
        expect(page.get_by_test_id('recorded-collections')).to_contain_text('2.000.000')
        expect(page.get_by_role('img', name='Xu hướng thu ghi nhận và thanh toán mô phỏng')).to_be_visible()
        expect(page.get_by_text('Trang 1/2', exact=True)).to_be_visible()
        page.screenshot(path=str(ARTIFACTS / 'reports-desktop.png'), full_page=True)
        page.get_by_role('button', name='Sau', exact=True).click()
        expect(page.get_by_text('Trang 2/2', exact=True)).to_be_visible()
        expect(page.get_by_test_id('recorded-collections')).to_contain_text('2.000.000')
        with page.expect_download(timeout=60000) as download:
            page.get_by_role('button', name='Xuất Excel', exact=True).click()
        xlsx = ARTIFACTS / download.value.suggested_filename
        download.value.save_as(xlsx)
        workbook = openpyxl.load_workbook(xlsx, data_only=True)
        assert workbook['Don ve'].max_row == 13  # all 12 rows, not current pagination
        assert workbook['Tong quan']['B8'].value == 2000000
        assert workbook['Tong quan']['B9'].value == 1000000
        assert not [(sheet.title, cell.coordinate, cell.value) for sheet in workbook for row in sheet for cell in row if cell.data_type == 'e']
        formulas = openpyxl.load_workbook(xlsx, data_only=False)
        assert formulas['Tong quan']['B8'].value == "=SUM('Don ve'!L2:L13)"
        assert formulas['Don ve']['E2'].font.name == 'Arial'
        inputs = list(workbook['Don ve'].iter_rows(min_row=2, values_only=True))
        for cell, index in [('B8', 11), ('B9', 12), ('B11', 13), ('B12', 14), ('B13', 15)]:
            assert workbook['Tong quan'][cell].value == sum(row[index] or 0 for row in inputs)
        for row in workbook['Theo thoi gian'].iter_rows(min_row=2, values_only=True):
            matches = [item for item in inputs if item[3] == row[0]]
            assert row[1:] == (sum(item[11] for item in matches), sum(item[12] for item in matches), len(matches))
        for row in workbook['Theo tuyen'].iter_rows(min_row=2, values_only=True):
            matches = [item for item in inputs if item[16] == row[5]]
            assert row[1:5] == (sum(item[11] for item in matches), sum(item[12] for item in matches), len(matches), sum(item[13] for item in matches))
        with page.expect_download(timeout=120000) as download:
            page.get_by_role('button', name='Xuất PDF', exact=True).click()
        pdf_path = ARTIFACTS / download.value.suggested_filename
        download.value.save_as(pdf_path)
        with fitz.open(pdf_path) as pdf:
            assert len(pdf) >= 5
            assert all(item.rect.width > item.rect.height for item in pdf)
            pdf[0].get_pixmap(matrix=fitz.Matrix(1.2, 1.2)).save(ARTIFACTS / 'report-pdf-cover.png')
        print('PASS: report totals, chart, pagination, complete XLSX with cached formulas and multi-page PDF')

        page.get_by_label('Tuyến xe', exact=True).select_option('1')
        expect(page.get_by_role('button', name='Xuất Excel', exact=True)).to_be_disabled()
        page.get_by_role('button', name='Áp dụng', exact=True).click()
        expect(page.get_by_test_id('recorded-collections')).to_contain_text('1.000.000')
        expect(page.get_by_role('row').filter(has_text='TP.HCM → Nha Trang')).to_have_count(0)
        page.get_by_label('Nhóm biểu đồ').select_option('MONTH')
        expect(page.get_by_role('button', name='Xuất Excel', exact=True)).to_be_enabled()
        assert api.queries[-1]['groupBy'] == ['MONTH']
        api.fail = True
        page.get_by_role('button', name='Làm mới', exact=True).click()
        expect(page.get_by_role('alert')).to_be_visible()
        expect(page.get_by_role('button', name='Xuất Excel', exact=True)).to_be_disabled()
        api.fail = False
        page.get_by_role('button', name='Thử lại', exact=True).click()
        expect(page.get_by_test_id('recorded-collections')).to_be_visible()
        page.get_by_label('Trạng thái đơn', exact=True).select_option('CANCELLED')
        page.get_by_role('button', name='Áp dụng', exact=True).click()
        expect(page.get_by_test_id('recorded-collections')).to_contain_text('0')
        with page.expect_download(timeout=60000) as download:
            page.get_by_role('button', name='Xuất Excel', exact=True).click()
        empty_file = ARTIFACTS / 'empty-report.xlsx'
        download.value.save_as(empty_file)
        empty = openpyxl.load_workbook(empty_file, data_only=True)
        assert empty['Don ve'].max_row == 1
        assert empty['Tong quan']['B8'].value == 0
        api.denied = True
        page.get_by_role('button', name='Làm mới', exact=True).click()
        expect(page.get_by_role('alert')).to_contain_text('Bạn không có quyền xem báo cáo')
        expect(page.get_by_role('button', name='Xuất PDF', exact=True)).to_be_disabled()
        api.denied = False
        print('PASS: applied global filters, chart groups and error/retry without stale export')

        page.goto(f'{BASE_URL}/admin/tickets', wait_until='networkidle')
        expect(page.get_by_role('button', name='Xem vé & QR', exact=True)).to_be_visible()
        assert page.locator('.admin-ticket-theme .bg-white').first.evaluate('e => getComputedStyle(e).backgroundColor') == 'rgb(30, 41, 59)'
        page.screenshot(path=str(ARTIFACTS / 'tickets-desktop.png'), full_page=True)
        page.get_by_role('button', name='Xem vé & QR', exact=True).click()
        expect(page.locator('.ticket-qr-paper')).to_be_visible()
        assert page.locator('.ticket-qr-paper').evaluate('e => getComputedStyle(e).backgroundColor') == 'rgb(255, 255, 255)'
        page.screenshot(path=str(ARTIFACTS / 'ticket-detail-dark.png'), full_page=True)
        page.get_by_role('button', name='Đóng', exact=True).click()
        page.get_by_role('button', name='Bán Vé Tại Quầy (POS)', exact=True).click()
        expect(page.get_by_role('heading', name='Bán Vé Trực Tiếp Tại Quầy', exact=True)).to_be_visible()
        assert page.locator('.admin-ticket-theme.fixed > div').evaluate('e => getComputedStyle(e).backgroundColor') == 'rgb(30, 41, 59)'
        page.screenshot(path=str(ARTIFACTS / 'counter-sale-dark.png'), full_page=True)
        assert not errors, errors
        print('PASS: booking list, QR dialog/paper contrast, and portaled POS dark theme')

        mobile = context(browser, ReportsApi(), role='ADMIN', width=390)
        mobile_page = mobile.new_page()
        mobile_page.goto(f'{BASE_URL}/admin/reports', wait_until='networkidle')
        expect(mobile_page.get_by_test_id('recorded-collections')).to_be_visible()
        assert mobile_page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        mobile_page.screenshot(path=str(ARTIFACTS / 'reports-mobile.png'), full_page=True)
        mobile_page.goto(f'{BASE_URL}/admin/tickets', wait_until='networkidle')
        assert mobile_page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        mobile_page.screenshot(path=str(ARTIFACTS / 'tickets-mobile.png'), full_page=True)
        print('PASS: reports and bookings mobile layouts without document overflow')
        browser.close()
    print(f'Artifacts: {ARTIFACTS}')


if __name__ == '__main__':
    main()
