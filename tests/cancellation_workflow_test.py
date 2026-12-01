"""Browser regression tests with mocked APIs; never modify the development database.

Run with a frontend dev server already listening on BASE_URL (default localhost:5173):
    pip install playwright
    python tests/cancellation_workflow_test.py
Uses installed Chrome/Edge, or Playwright's Chromium if available.
"""
import copy
import json
import os
import re
import tempfile
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright, expect

BASE_URL = os.environ.get("BASE_URL", "http://localhost:5173")
ARTIFACTS = Path(os.environ.get("TEST_ARTIFACTS", str(Path(tempfile.gettempdir()) / "opencode" / "cancellation-tests")))
USER = {"id": "11111111-1111-1111-1111-111111111111", "fullName": "Khách kiểm thử", "email": "test@example.com", "phoneNumber": "0901234567"}
DEPARTURE = (datetime.now() + timedelta(days=3)).replace(microsecond=0).isoformat()


def fixture(request_id, name, phone, destination, status="PENDING"):
    return {
        "id": request_id, "status": status, "reason": "Thay đổi lịch trình cá nhân",
        "rejectReason": "Khách đã xác nhận giữ vé" if status == "REJECTED" else None,
        "createdAt": "2026-11-29T09:30:00", "resolvedAt": None if status == "PENDING" else "2026-11-29T10:30:00",
        "staff": None if status == "PENDING" else {"id": "staff-test", "fullName": "Nhân viên kiểm thử"},
        "booking": {
            "id": 100 + request_id, "bookingCode": f"VX{100 + request_id}", "status": "CANCELLED" if status == "APPROVED" else "PAID",
            "totalPrice": 500000, "seats": ["A01", "A02"],
            "customer": {**USER, "fullName": name, "phoneNumber": phone},
            "trip": {"id": 10, "departureTime": DEPARTURE, "status": "SCHEDULED", "licensePlate": "51B-12345",
                     "route": {"departureLocation": "TP.HCM", "arrivalLocation": destination}},
        },
    }


class MockApi:
    def __init__(self):
        self.requests = [fixture(1, "Nguyễn Văn An", "0901111111", "Đà Lạt"),
                         fixture(2, "Lê Thị Bình", "0902222222", "Vũng Tàu"),
                         fixture(3, "Trần Văn Cường", "0903333333", "Nha Trang", "APPROVED"),
                         fixture(4, "Phạm Thị Dung", "0904444444", "Huế", "REJECTED")]
        self.fail_reads = False
        self.conflict = False
        self.resolutions = []

    def customer_booking(self):
        source = self.requests[0]
        booking = copy.deepcopy(source["booking"])
        booking["createdAt"] = source["createdAt"]
        booking["trip"]["vehicle"] = {"id": 1, "licensePlate": "51B-12345", "type": "Giường nằm", "capacity": 40}
        booking["cancellationRequest"] = {key: value for key, value in source.items() if key not in ("booking", "staff")}
        booking["tickets"] = [{"id": 1, "ticketCode": "VX101", "seat": {"id": 1, "seatName": "A01"}, "price": 250000, "status": "ISSUED"}]
        return booking

    def handle(self, route):
        url = urlparse(route.request.url)
        path = url.path
        if not path.startswith('/api/'):
            route.continue_()
            return
        method = route.request.method
        status_code, data, message = 200, [], "Success"
        if method == "OPTIONS":
            route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"})
            return
        if path == "/api/cancel-requests" and method == "GET":
            if self.fail_reads:
                status_code, message = 500, "Không tải được yêu cầu hủy vé. Vui lòng thử lại."
            else:
                selected = parse_qs(url.query).get("status", ["PENDING"])[0]
                data = [item for item in self.requests if selected == "ALL" or item["status"] == selected]
        elif re.fullmatch(r"/api/cancel-requests/\d+/resolve", path):
            item = next(item for item in self.requests if item["id"] == int(path.split("/")[-2]))
            body = route.request.post_data_json
            self.resolutions.append(body)
            if self.conflict:
                item["status"] = "APPROVED"
                item["booking"]["status"] = "CANCELLED"
                status_code, message = 409, "Yêu cầu này đã được xử lý. Vui lòng làm mới danh sách!"
            else:
                item["status"] = "APPROVED" if body["isApproved"] else "REJECTED"
                item["rejectReason"] = None if body["isApproved"] else body["rejectReason"]
                item["resolvedAt"] = "2026-11-29T14:00:00"
                item["staff"] = {"id": "staff-test", "fullName": "Nhân viên kiểm thử"}
                if body["isApproved"]:
                    item["booking"]["status"] = "CANCELLED"
                data, message = item, "Đã xử lý yêu cầu hủy vé."
        elif path == "/api/cancel-requests" and method == "POST":
            self.requests[0].update(status="PENDING", reason=route.request.post_data_json["reason"], rejectReason=None)
            data = self.requests[0]
        elif path == "/api/bookings/my-history":
            data = [self.customer_booking()]
        elif path == "/api/bookings/101":
            data = self.customer_booking()
        elif path == "/api/tickets/booking/101":
            data = self.customer_booking()["tickets"]
        elif path == "/api/me":
            data = {**USER, "roles": ["ROLE_CUSTOMER"]}
        elif "/tracking/" in path:
            data = {"id": USER["id"], "sessionId": USER["id"], "pageViewId": USER["id"]}
        route.fulfill(status=status_code, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"},
                      body=json.dumps({"success": status_code == 200, "data": data, "message": message}, ensure_ascii=False))


def context(browser, api, role="STAFF", width=1440):
    result = browser.new_context(viewport={"width": width, "height": 1000})
    result.route("**/api/**", api.handle)
    state = {"state": {"user": {**USER, "roles": [f"ROLE_{role}"]}, "isAuthenticated": True,
                       "accessToken": "mock-token-not-used-with-real-api", "refreshToken": "mock-refresh"}, "version": 0}
    result.add_init_script(f"localStorage.setItem('auth-storage', {json.dumps(json.dumps(state))});")
    return result


def main():
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        executable = next((candidate for candidate in [r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"] if Path(candidate).exists()), None)
        browser = p.chromium.launch(headless=True, **({"executable_path": executable} if executable else {}))
        api = MockApi()
        staff = context(browser, api)
        page = staff.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"{BASE_URL}/admin/cancel-requests", wait_until="networkidle")
        try:
            expect(page.get_by_role("tab", name="Chờ xử lý 2")).to_be_visible()
        except AssertionError:
            page.screenshot(path=str(ARTIFACTS / "initial-failure.png"), full_page=True)
            print("URL:", page.url, "Tabs:", page.get_by_role("tab").all_text_contents(), "Errors:", errors)
            print(page.locator("body").inner_text()[:2000])
            raise
        expect(page.get_by_role("link", name=re.compile("Yêu cầu hủy vé"))).to_be_visible()
        page.screenshot(path=str(ARTIFACTS / "staff-cancellation-queue.png"), full_page=True)
        search = page.get_by_role("textbox", name="Tìm yêu cầu hủy vé")
        search.fill("da lat")
        expect(page.get_by_role("cell", name="Nguyễn Văn An 0901111111")).to_be_visible()
        expect(page.get_by_role("cell", name="Lê Thị Bình 0902222222")).to_have_count(0)
        search.fill("")
        page.get_by_role("row").filter(has_text="VX101").get_by_role("button", name="Duyệt", exact=True).click()
        expect(page.get_by_text("Xác nhận hủy toàn bộ vé còn hiệu lực trong đơn?", exact=True)).to_be_visible()
        page.get_by_role("button", name="Xác nhận duyệt hủy", exact=True).evaluate("button => { button.click(); button.click(); }")
        expect(page.get_by_role("tab", name="Chờ xử lý 1")).to_be_visible()
        page.get_by_role("row").filter(has_text="VX102").get_by_role("button", name="Từ chối", exact=True).click()
        confirmation = page.get_by_role("button", name="Xác nhận từ chối", exact=True)
        expect(confirmation).to_be_disabled()
        reason = page.get_by_role("textbox", name=re.compile("Lý do từ chối"))
        reason.fill("   ")
        expect(confirmation).to_be_disabled()
        reason.fill("Khách đã liên hệ và xác nhận giữ lại vé")
        page.screenshot(path=str(ARTIFACTS / "staff-reject-cancellation.png"), full_page=True)
        confirmation.click()
        expect(page.get_by_role("tab", name="Chờ xử lý 0")).to_be_visible()
        assert len(api.resolutions) == 2
        page.get_by_role("tab", name="Đã từ chối 2").click()
        page.get_by_role("row").filter(has_text="VX102").get_by_role("button", name="Xem chi tiết yêu cầu").click()
        expect(page.get_by_text("Lý do từ chối: Khách đã liên hệ và xác nhận giữ lại vé", exact=True)).to_be_visible()
        expect(page.get_by_text("Nhân viên kiểm thử", exact=True)).to_be_visible()
        page.get_by_role("button", name="Đóng", exact=True).click()
        api.fail_reads = True
        page.get_by_role("button", name="Làm mới", exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("Không tải được yêu cầu hủy vé")
        api.fail_reads = False
        page.get_by_role("button", name="Thử lại", exact=True).click()
        expect(page.get_by_role("alert")).to_have_count(0)
        assert not errors, errors
        print("PASS: staff queue, accent-insensitive search, approval, rejection validation/history, error/retry")

        mobile = context(browser, MockApi(), width=390)
        mobile_page = mobile.new_page()
        mobile_page.goto(f"{BASE_URL}/admin/cancel-requests", wait_until="networkidle")
        expect(mobile_page.get_by_role("tab", name="Chờ xử lý 2")).to_be_visible()
        assert mobile_page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        mobile_page.screenshot(path=str(ARTIFACTS / "staff-cancellation-mobile.png"), full_page=True)
        mobile_page.get_by_role("button", name="Từ chối", exact=True).first.click()
        expect(mobile_page.get_by_role("textbox", name=re.compile("Lý do từ chối"))).to_be_visible()
        mobile_page.get_by_role("button", name="Đóng", exact=True).click()
        print("PASS: mobile layout without page overflow")

        customer_api = MockApi()
        customer = context(browser, customer_api, role="CUSTOMER")
        customer_page = customer.new_page()
        customer_page.goto(f"{BASE_URL}/admin/cancel-requests", wait_until="networkidle")
        expect(customer_page).to_have_url(re.compile(r"/login/admin"))
        customer_page.goto(f"{BASE_URL}/bookings", wait_until="networkidle")
        expect(customer_page.get_by_text("Đang chờ nhân viên duyệt hủy vé", exact=True)).to_be_visible()
        expect(customer_page.get_by_role("button", name="Hủy vé", exact=True)).to_have_count(0)
        customer_api.requests[0].update(status="REJECTED", rejectReason="Nhân viên đề nghị giữ vé theo xác nhận của khách")
        customer_page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(customer_page.get_by_text("Nhân viên đề nghị giữ vé theo xác nhận của khách", exact=True)).to_be_visible()
        expect(customer_page.get_by_role("button", name="Hủy vé", exact=True)).to_be_visible()
        customer_page.goto(f"{BASE_URL}/bookings/101", wait_until="networkidle")
        expect(customer_page.get_by_text("Nhân viên đề nghị giữ vé theo xác nhận của khách", exact=True)).to_be_visible()
        customer_page.goto(f"{BASE_URL}/bookings", wait_until="networkidle")
        customer_page.get_by_role("button", name="Hủy vé", exact=True).click()
        customer_page.get_by_role("checkbox").check()
        customer_page.get_by_role("button", name="Gửi yêu cầu hủy", exact=True).click()
        expect(customer_page.get_by_text("Đang chờ nhân viên duyệt hủy vé", exact=True)).to_be_visible()
        assert customer_api.requests[0]["status"] == "PENDING"
        customer_api.requests[0]["status"] = "APPROVED"
        customer_api.requests[0]["booking"]["status"] = "CANCELLED"
        customer_page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(customer_page.get_by_text("Yêu cầu hủy đã được duyệt", exact=True)).to_be_visible()
        print("PASS: customer access control, submit/re-submit, pending/rejection/approval updates in history/detail")

        conflict_api = MockApi()
        conflict_api.conflict = True
        conflict_context = context(browser, conflict_api)
        conflict_page = conflict_context.new_page()
        conflict_page.goto(f"{BASE_URL}/admin/cancel-requests", wait_until="networkidle")
        conflict_page.get_by_role("row").filter(has_text="VX101").get_by_role("button", name="Duyệt", exact=True).click()
        conflict_page.get_by_role("button", name="Xác nhận duyệt hủy", exact=True).click()
        expect(conflict_page.get_by_text("Yêu cầu này đã được xử lý. Vui lòng làm mới danh sách!", exact=True)).to_be_visible()
        expect(conflict_page.get_by_role("tab", name="Chờ xử lý 1")).to_be_visible()
        assert len(conflict_api.resolutions) == 1
        print("PASS: duplicate clicks send one resolution; already-processed conflict refreshes current state")
        browser.close()
    print(f"Screenshots: {ARTIFACTS}")


if __name__ == "__main__":
    main()
