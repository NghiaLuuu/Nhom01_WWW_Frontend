import type { CellValue, Worksheet } from 'exceljs';
import type { ReportExportData } from '../types/report.types';
import { bookingStatusNames, cancellationStatusNames, paymentMethodNames, reportDate, reportMoney, reportTime } from './reportFormat';

const note = 'Cơ sở: ngày tạo đơn, giờ Việt Nam. Thu ghi nhận không gồm demo, không phải lợi nhuận/đối soát ngân hàng. Phí hủy và hoàn tiền hiện là mô phỏng, không cộng/trừ lần nữa vào thu ghi nhận. Trạng thái REFUNDED cũ không chứng minh đã hoàn tiền thật.';
const currency = '#,##0" ₫";(#,##0)" ₫";"-"';
const fileName = (data: ReportExportData) => `vexe_bao-cao_${data.report.filters.from}_${data.report.filters.to}`;

function filterDescription(data: ReportExportData) {
  const report = data.report;
  const filter = report.filters;
  const route = report.options.routes.find(item => item.id === filter.routeId)?.name || 'Tất cả tuyến';
  return `${route} | ${bookingStatusNames[filter.status] || filter.status} | ${paymentMethodNames[filter.paymentMethod] || filter.paymentMethod}`;
}

function styleSheet(sheet: Worksheet, widths: number[], moneyColumns: number[] = []) {
  sheet.columns = widths.map(width => ({ width }));
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = { from: 'A1', to: { row: Math.max(1, sheet.rowCount), column: widths.length } };
  sheet.eachRow((row, number) => {
    row.eachCell({ includeEmpty: true }, cell => {
      cell.font = { name: 'Arial', size: 10, color: { argb: 'FF172033' } };
      cell.alignment = { vertical: 'top', wrapText: true };
      if (number === 1) {
        cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
      } else if (moneyColumns.includes(Number(cell.col))) {
        cell.numFmt = currency;
        cell.alignment = { vertical: 'top', horizontal: 'right' };
      }
    });
    if (number === 1) row.height = 30;
  });
  sheet.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
}

export async function exportReportExcel(data: ReportExportData) {
  const { Workbook } = await import('exceljs');
  const workbook = new Workbook();
  workbook.creator = 'VEXE';
  workbook.created = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;
  const report = data.report;
  const rows = report.transactions.items;
  if (rows.length !== report.transactions.totalItems) throw new Error('Dữ liệu xuất chưa đầy đủ. Vui lòng thử lại.');

  const orders = workbook.addWorksheet('Don ve');
  orders.addRow(['Mã đơn', 'Mã vé', 'Ngày tạo (VN)', 'Nhóm thời gian', 'Khách hàng', 'Số điện thoại', 'Tuyến xe', 'Khởi hành dự kiến (VN)', 'Trạng thái', 'Thanh toán', 'Giá trị đơn (VND)', 'Thu ghi nhận (VND)', 'Demo (VND)', 'Vé phát hành chưa hủy', 'Phí hủy mô phỏng (VND)', 'Hoàn mô phỏng (VND)', 'ID tuyến']);
  rows.forEach(row => orders.addRow([
    row.id, row.bookingCode, reportTime(row.createdAt), row.period, row.customerName, row.customerPhone || '',
    row.routeName, reportTime(row.departureTime), bookingStatusNames[row.status] || row.status,
    row.paymentMethods.map(method => paymentMethodNames[method] || method).join(', '), row.totalPrice,
    row.recordedCollections, row.demoCollections, row.issuedTickets, row.cancellationFees, row.simulatedRefunds, row.routeId,
  ]));
  styleSheet(orders, [12, 23, 23, 18, 28, 18, 38, 23, 22, 23, 22, 22, 22, 18, 24, 24, 14], [11, 12, 13, 15, 16]);

  const requests = workbook.addWorksheet('Yeu cau huy');
  requests.addRow(['Mã yêu cầu', 'Mã đơn', 'Trạng thái', 'Lý do khách', 'Lý do từ chối', 'Nhân viên', 'Ngày gửi (VN)', 'Ngày xử lý (VN)', 'Số phút xử lý']);
  data.cancellationRequests.forEach(row => requests.addRow([
    row.id, row.bookingId, cancellationStatusNames[row.status] || row.status, row.reason || 'Không có thông tin lý do',
    row.rejectReason || '', row.staffName || '', reportTime(row.createdAt), row.resolvedAt ? reportTime(row.resolvedAt) : '', row.processingMinutes,
  ]));
  styleSheet(requests, [14, 12, 20, 55, 55, 28, 23, 23, 19]);

  const last = Math.max(2, rows.length + 1);
  const requestLast = Math.max(2, data.cancellationRequests.length + 1);
  const sum = (column: string, result: number): CellValue => ({ formula: `SUM('Don ve'!${column}2:${column}${last})`, result });
  const countStatus = (label: string, result: number): CellValue => ({ formula: `COUNTIF('Yeu cau huy'!C2:C${requestLast},"${label}")`, result });
  const summary = workbook.addWorksheet('Tong quan');
  summary.addRows([
    ['Chỉ tiêu / Ghi chú', 'Giá trị'],
    ['Báo cáo VEXE', `${reportDate(report.filters.from)} – ${reportDate(report.filters.to)}`],
    ['Bộ lọc', filterDescription(data)],
    ['Chốt số liệu (giờ Việt Nam)', reportTime(report.generatedAt)],
    ['Nguồn', '/api/admin/reports/export; dữ liệu ứng dụng, không phải đối soát ngân hàng'],
    ['Quy tắc', note],
    ['Hướng dẫn', 'Các tab dữ liệu là ảnh chụp tại thời điểm xuất. Tổng tiền và bảng thời gian/tuyến dùng công thức tham chiếu Don ve; số khách/chuyến là số duy nhất do máy chủ tổng hợp tại thời điểm chốt.'],
    ['Thu ghi nhận (VND)', sum('L', report.summary.recordedCollections)],
    ['Thanh toán demo (VND)', sum('M', report.summary.demoCollections)],
    ['Tổng đơn', { formula: `COUNTA('Don ve'!A2:A${last})`, result: report.summary.totalBookings }],
    ['Vé phát hành chưa hủy', sum('N', report.summary.issuedTickets)],
    ['Phí hủy mô phỏng (VND)', sum('O', report.summary.cancellationFees)],
    ['Hoàn tiền mô phỏng (VND)', sum('P', report.summary.simulatedRefunds)],
    ['Khách có đơn (snapshot)', report.summary.customers],
    ['Chuyến có đơn (snapshot)', report.summary.trips],
    ['Yêu cầu chờ xử lý', countStatus('Chờ xử lý', report.cancellations.pending)],
    ['Yêu cầu đã duyệt', countStatus('Đã duyệt', report.cancellations.approved)],
    ['Yêu cầu từ chối', countStatus('Đã từ chối', report.cancellations.rejected)],
    ['Kỳ so sánh', `${reportDate(report.comparison.from)} – ${reportDate(report.comparison.to)}`],
    ['Thu ghi nhận kỳ trước (snapshot, VND)', report.comparison.recordedCollections],
    ['Thay đổi so với kỳ trước', { formula: 'IF(B20=0,"Chưa có nền so sánh",(B8-B20)/B20)', result: report.comparison.changePercent == null ? 'Chưa có nền so sánh' : report.comparison.changePercent / 100 }],
  ]);
  styleSheet(summary, [47, 110]);
  [8, 9, 12, 13, 20].forEach(row => { summary.getCell(row, 2).numFmt = currency; });
  summary.getCell('B21').numFmt = '0.00%;(0.00%);"-"';
  [3, 5, 6, 7].forEach(row => { summary.getRow(row).height = row === 7 ? 48 : 36; });

  const trend = workbook.addWorksheet('Theo thoi gian');
  trend.addRow(['Mốc thời gian', 'Thu ghi nhận (VND)', 'Demo (VND)', 'Số đơn']);
  report.trend.forEach(point => trend.addRow([
    point.period,
    { formula: `SUMIF('Don ve'!D2:D${last},A${trend.rowCount + 1},'Don ve'!L2:L${last})`, result: point.recordedCollections },
    { formula: `SUMIF('Don ve'!D2:D${last},A${trend.rowCount + 1},'Don ve'!M2:M${last})`, result: point.demoCollections },
    { formula: `COUNTIF('Don ve'!D2:D${last},A${trend.rowCount + 1})`, result: point.bookings },
  ]));
  styleSheet(trend, [23, 26, 26, 15], [2, 3]);

  const routes = workbook.addWorksheet('Theo tuyen');
  routes.addRow(['Tuyến xe', 'Thu ghi nhận (VND)', 'Demo (VND)', 'Số đơn', 'Vé chưa hủy', 'ID tuyến']);
  report.routes.forEach(route => routes.addRow([
    route.routeName,
    { formula: `SUMIF('Don ve'!Q2:Q${last},F${routes.rowCount + 1},'Don ve'!L2:L${last})`, result: route.recordedCollections },
    { formula: `SUMIF('Don ve'!Q2:Q${last},F${routes.rowCount + 1},'Don ve'!M2:M${last})`, result: route.demoCollections },
    { formula: `COUNTIF('Don ve'!Q2:Q${last},F${routes.rowCount + 1})`, result: route.bookings },
    { formula: `SUMIF('Don ve'!Q2:Q${last},F${routes.rowCount + 1},'Don ve'!N2:N${last})`, result: route.issuedTickets },
    route.routeId,
  ]));
  styleSheet(routes, [45, 26, 26, 15, 18, 14], [2, 3]);
  workbook.views = [{ activeTab: 2, firstSheet: 0, x: 0, y: 0, width: 1200, height: 800, visibility: 'visible' }];
  const buffer = await workbook.xlsx.writeBuffer();
  download(new Blob([new Uint8Array(buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${fileName(data)}.xlsx`);
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportReportPdf(data: ReportExportData) {
  const report = data.report;
  if (report.transactions.items.length !== report.transactions.totalItems) throw new Error('Dữ liệu xuất chưa đầy đủ.');
  if (report.transactions.totalItems > 1000) throw new Error('PDF hỗ trợ tối đa 1000 đơn/lần. Thu hẹp bộ lọc hoặc xuất Excel để lấy đầy đủ dữ liệu.');
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  pdf.setProperties({ title: 'VEXE - Báo cáo thống kê', author: 'VEXE', subject: 'Báo cáo theo ngày tạo đơn; phân biệt demo và thu ghi nhận' });
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-20000px;top:0;width:1100px;background:white;color:#172033;font:14px Arial,sans-serif;';
  document.body.appendChild(host);
  let pages = 0;
  const text = (tag: string, content: string, parent: HTMLElement) => {
    const element = document.createElement(tag);
    element.textContent = content;
    parent.appendChild(element);
    return element;
  };
  const capture = async (page: HTMLElement) => {
    const footer = text('p', `VEXE · ${reportTime(report.generatedAt)} · Trang ${pages + 1}`, page);
    footer.style.cssText = 'padding-top:12px;font-size:11px;color:#64748b;';
    const canvas = await html2canvas(page, { scale: 1.5, backgroundColor: '#ffffff', logging: false, windowWidth: 1100 });
    if (pages++) pdf.addPage();
    const ratio = Math.min(277 / canvas.width, 190 / canvas.height);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 10, 8, canvas.width * ratio, canvas.height * ratio, undefined, 'FAST');
    page.remove();
  };
  const tablePages = async (title: string, headers: string[], records: (string | number)[][]) => {
    let index = 0;
    do {
      const page = document.createElement('section');
      page.style.cssText = 'width:1100px;padding:28px 32px;box-sizing:border-box;background:white;';
      host.appendChild(page);
      const heading = text('h1', `VEXE · ${title}`, page);
      heading.style.cssText = 'font-size:23px;margin:0 0 10px;color:#172033;';
      text('p', `Kỳ: ${reportDate(report.filters.from)} – ${reportDate(report.filters.to)} · ${filterDescription(data)}`, page).style.cssText = 'font-size:12px;margin-bottom:10px;';
      const table = document.createElement('table');
      table.style.cssText = 'width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;';
      page.appendChild(table);
      const thead = table.createTHead().insertRow();
      headers.forEach(header => {
        const cell = document.createElement('th');
        cell.textContent = header;
        cell.style.cssText = 'padding:9px 7px;background:#1e3a5f;color:white;text-align:left;';
        thead.appendChild(cell);
      });
      const body = table.createTBody();
      let added = 0;
      while (index < records.length) {
        const row = body.insertRow();
        records[index].forEach(value => {
          const cell = row.insertCell();
          cell.textContent = String(value);
          cell.style.cssText = 'padding:8px 7px;border-bottom:1px solid #d8e0eb;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap;';
        });
        if (added > 0 && page.getBoundingClientRect().height > 650) { row.remove(); break; }
        added++; index++;
      }
      if (!records.length) text('p', 'Không có dữ liệu trong bộ lọc.', page);
      await capture(page);
    } while (index < records.length);
  };
  try {
    await document.fonts.ready;
    await tablePages('Tổng quan', ['Chỉ tiêu', 'Giá trị'], [
      ['Cơ sở và lưu ý', note],
      ['Thu ghi nhận (không gồm demo)', reportMoney(report.summary.recordedCollections)],
      ['Thanh toán mô phỏng', reportMoney(report.summary.demoCollections)],
      ['Đơn / Vé phát hành chưa hủy', `${report.summary.totalBookings} đơn / ${report.summary.issuedTickets} vé`],
      ['Khách có đơn / Chuyến có đơn', `${report.summary.customers} khách / ${report.summary.trips} chuyến`],
      ['Yêu cầu hủy', `${report.cancellations.pending} chờ · ${report.cancellations.approved} duyệt · ${report.cancellations.rejected} từ chối`],
      ['Phí hủy / Hoàn tiền (mô phỏng)', `${reportMoney(report.summary.cancellationFees)} / ${reportMoney(report.summary.simulatedRefunds)}`],
      ['So sánh kỳ trước', `${reportDate(report.comparison.from)} – ${reportDate(report.comparison.to)}: ${report.comparison.changePercent == null ? 'chưa có nền so sánh' : `${report.comparison.changePercent.toLocaleString('vi-VN')}%`}`],
    ]);
    await tablePages('Theo thời gian', ['Mốc thời gian', 'Thu ghi nhận', 'Thanh toán demo', 'Số đơn'], report.trend.map(row => [reportDate(row.period), reportMoney(row.recordedCollections), reportMoney(row.demoCollections), row.bookings]));
    await tablePages('Theo tuyến xe', ['Tuyến xe', 'Thu ghi nhận', 'Demo', 'Đơn / Vé'], report.routes.map(row => [row.routeName, reportMoney(row.recordedCollections), reportMoney(row.demoCollections), `${row.bookings} / ${row.issuedTickets}`]));
    await tablePages('Chi tiết đơn đặt vé', ['Đơn / Ngày tạo', 'Khách hàng', 'Tuyến / Khởi hành dự kiến', 'Trạng thái', 'Giá trị đơn', 'Thu ghi nhận', 'Demo'], report.transactions.items.map(row => [
      `#${row.id}\n${reportTime(row.createdAt)}`, `${row.customerName}\n${row.customerPhone || ''}`,
      `${row.routeName}\n${reportTime(row.departureTime)}`, bookingStatusNames[row.status] || row.status,
      reportMoney(row.totalPrice), reportMoney(row.recordedCollections), reportMoney(row.demoCollections),
    ]));
    await tablePages('Yêu cầu hủy vé', ['Yêu cầu / Đơn', 'Trạng thái', 'Lý do khách', 'Lý do từ chối', 'Người xử lý / Thời gian'], data.cancellationRequests.map(row => [
      `#${row.id} / #${row.bookingId}`, cancellationStatusNames[row.status] || row.status,
      row.reason || 'Không có thông tin', row.rejectReason || '—',
      `${row.staffName || (row.status === 'PENDING' ? 'Chưa xử lý' : 'Tự động')}\n${reportTime(row.resolvedAt)}`,
    ]));
    pdf.save(`${fileName(data)}.pdf`);
  } finally { host.remove(); }
}
