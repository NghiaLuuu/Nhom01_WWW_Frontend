import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarDays, Download, FileSpreadsheet, Filter, RefreshCw, TicketX } from 'lucide-react';
import toast from 'react-hot-toast';
import { ReportService } from '../api/report.service';
import type { ReportData, ReportFilters } from '../types/report.types';
import { RevenueTrendChart } from '../components/RevenueTrendChart';
import { VietnameseDateInput } from '../../../components/VietnameseDateInput';
import { bookingStatusNames, paymentMethodNames, reportDate, reportMoney, reportTime, reportToday, shiftReportDate } from '../utils/reportFormat';
import { useAuthStore } from '../../../store/useAuthStore';
import { hasAnyPermission } from '../constants/permissions';

const inputStyle = 'w-full min-w-0 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-400 [color-scheme:dark]';
const panelStyle = 'rounded-2xl border border-slate-700 bg-slate-800';
const presets = { TODAY: 'Hôm nay', WEEK: '7 ngày', MONTH: 'Tháng này', DAYS30: '30 ngày' };

export const ReportManagement = () => {
  const { user: currentUser } = useAuthStore();
  const canExportReport = hasAnyPermission(currentUser?.roles, ['REPORT_EXPORT', 'VIEW_STATISTICS']);
  const [draft, setDraft] = useState<ReportFilters>(() => {
    const today = reportToday();
    return { from: shiftReportDate(today, -29), to: today, status: 'ALL', paymentMethod: 'ALL', groupBy: 'DAY' };
  });
  const [applied, setApplied] = useState(draft);
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState<ReportData | null>(null);
  const [options, setOptions] = useState<ReportData['options']>({ routes: [], paymentMethods: ['CASH', 'VNPAY', 'DEMO_SIMULATION'] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);
  const exportLock = useRef(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(applied);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    ReportService.overview(applied, page, controller.signal).then(result => {
      if (!controller.signal.aborted) { setData(result); setOptions(result.options); }
    }).catch(err => {
      if (!controller.signal.aborted) {
        setData(null);
        setError(err.response?.data?.message || err.message || 'Không thể tải báo cáo. Vui lòng thử lại.');
      }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [applied, page, version]);

  const update = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) => setDraft(current => ({ ...current, [key]: value }));
  const apply = () => {
    if (!draft.from || !draft.to || draft.from > draft.to) { toast.error('Vui lòng chọn khoảng ngày hợp lệ.'); return; }
    const days = (Date.parse(draft.to) - Date.parse(draft.from)) / 86400000 + 1;
    if (days > 366) { toast.error('Chọn tối đa 366 ngày cho mỗi báo cáo.'); return; }
    setPage(0);
    setApplied({ ...draft });
  };
  const preset = (key: keyof typeof presets) => {
    const today = reportToday();
    const from = key === 'TODAY' ? today : key === 'WEEK' ? shiftReportDate(today, -6) : key === 'MONTH' ? `${today.slice(0, 7)}-01` : shiftReportDate(today, -29);
    const next = { ...draft, from, to: today };
    setDraft(next); setApplied(next); setPage(0);
  };
  const exportReport = async (format: 'excel' | 'pdf') => {
    if (exportLock.current || dirty || loading || !data) return;
    exportLock.current = true;
    setExporting(format);
    try {
      const snapshot = await ReportService.export(applied);
      const exporter = await import('../utils/reportExport');
      if (format === 'excel') await exporter.exportReportExcel(snapshot);
      else await exporter.exportReportPdf(snapshot);
      toast.success('Đã xuất toàn bộ dữ liệu theo bộ lọc đang áp dụng.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Xuất báo cáo không thành công.');
    } finally { exportLock.current = false; setExporting(null); }
  };
  const summary = data?.summary;
  const change = data?.comparison.changePercent;
  const showDemoColumn = Boolean(summary && (summary.demoCollections > 0 || data.transactions.items.some(row => row.demoCollections > 0)));
  const showDemoKpi = Boolean(summary && summary.demoCollections > 0);

  return (
    <div className="space-y-5 text-slate-100">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Báo cáo thống kê</h1>
          <p className="mt-1 text-sm text-slate-400">Theo dõi các đơn đặt vé trong kỳ, khoản thu ghi nhận và tình hình hủy vé.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setVersion(value => value + 1)} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Làm mới</button>
          {canExportReport && (
            <>
              <button onClick={() => void exportReport('excel')} disabled={Boolean(exporting) || loading || dirty || !data} className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40"><FileSpreadsheet size={16} />{exporting === 'excel' ? 'Đang xuất...' : 'Xuất Excel'}</button>
              <button onClick={() => void exportReport('pdf')} disabled={Boolean(exporting) || loading || dirty || !data} className="inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-sm text-blue-300 hover:bg-blue-500/20 disabled:opacity-40"><Download size={16} />{exporting === 'pdf' ? 'Đang xuất...' : 'Xuất PDF'}</button>
            </>
          )}
        </div>
      </div>

      <form onSubmit={event => { event.preventDefault(); apply(); }} className={`${panelStyle} space-y-4 p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center gap-2">
          <CalendarDays size={16} className="mr-1 text-slate-400" />
          {(Object.keys(presets) as (keyof typeof presets)[]).map(key => <button key={key} type="button" onClick={() => preset(key)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs text-slate-300 hover:border-blue-400 hover:text-blue-300">{presets[key]}</button>)}
          <span className="text-xs text-slate-500 sm:ml-auto">Ngày tạo đơn · Giờ Việt Nam · Tối đa 366 ngày</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
          <label className="min-w-0 space-y-1.5 text-xs text-slate-400">Từ ngày<VietnameseDateInput required ariaLabel="Từ ngày" value={draft.from} onValueChange={value => update('from', value)} className={inputStyle} /></label>
          <label className="min-w-0 space-y-1.5 text-xs text-slate-400">Đến ngày<VietnameseDateInput required ariaLabel="Đến ngày" value={draft.to} min={draft.from} onValueChange={value => update('to', value)} className={inputStyle} /></label>
          <label className="min-w-0 space-y-1.5 text-xs text-slate-400 xl:col-span-2">Tuyến xe<select aria-label="Tuyến xe" value={draft.routeId ?? ''} onChange={event => update('routeId', event.target.value ? Number(event.target.value) : undefined)} className={inputStyle}><option value="">Tất cả tuyến xe</option>{options.routes.map(route => <option key={route.id} value={route.id}>{route.name}</option>)}</select></label>
          <label className="min-w-0 space-y-1.5 text-xs text-slate-400">Trạng thái<select aria-label="Trạng thái đơn" value={draft.status} onChange={event => update('status', event.target.value)} className={inputStyle}>{Object.entries(bookingStatusNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label className="min-w-0 space-y-1.5 text-xs text-slate-400">Thanh toán<select aria-label="Phương thức thanh toán" value={draft.paymentMethod} onChange={event => update('paymentMethod', event.target.value)} className={inputStyle}><option value="ALL">Tất cả phương thức</option>{options.paymentMethods.map(method => <option key={method} value={method}>{paymentMethodNames[method] || method}</option>)}</select></label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 self-end rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"><Filter size={15} />Áp dụng</button>
        </div>
        {dirty && <p role="status" className="text-xs text-amber-300">Bộ lọc đã thay đổi. Nhấn Áp dụng để cập nhật toàn bộ số liệu và file xuất.</p>}
      </form>

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed text-slate-300">
        <strong className="text-amber-300">Cách đọc số liệu:</strong> thu ghi nhận lấy từ giao dịch thành công không phải demo trên các đơn tạo trong kỳ, không phải lợi nhuận hay đối soát ngân hàng. Thanh toán demo và phí/hoàn mô phỏng được tách riêng. Duyệt hủy vé chưa có nghĩa đã hoàn tiền thật.
      </div>
      {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300"><AlertTriangle size={18} className="shrink-0" /><span>{error}</span><button onClick={() => setVersion(value => value + 1)} className="ml-auto shrink-0 underline">Thử lại</button></div>}
      {loading ? <div className={`${panelStyle} flex items-center justify-center gap-3 p-14 text-sm text-slate-400`} role="status"><RefreshCw size={20} className="animate-spin" />Đang tổng hợp toàn bộ dữ liệu theo bộ lọc...</div> : data && summary && <>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>Kỳ báo cáo: <strong className="text-slate-200">{reportDate(data.filters.from)} – {reportDate(data.filters.to)}</strong></span>
          <span>Chốt số liệu lúc {reportTime(data.generatedAt)}</span>
        </div>
        <section aria-label="Chỉ số báo cáo" className={`${panelStyle} grid divide-y divide-slate-700 sm:grid-cols-2 ${showDemoKpi ? 'xl:grid-cols-4' : 'xl:grid-cols-3'} xl:divide-x xl:divide-y-0`}>
          <div className="p-5"><p className="text-xs text-slate-400">{showDemoKpi ? 'Thu ghi nhận (không gồm demo)' : 'Thu ghi nhận'}</p><p className="mt-2 text-2xl font-bold tabular-nums text-emerald-300" data-testid="recorded-collections">{reportMoney(summary.recordedCollections)}</p><p className={`mt-2 flex items-center gap-1 text-xs ${change == null ? 'text-slate-500' : change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{change == null ? 'Kỳ trước chưa có khoản thu để so sánh' : <>{change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(change).toLocaleString('vi-VN')}% so với kỳ trước</>}</p></div>
          <div className="p-5"><p className="text-xs text-slate-400">Đơn đặt vé trong kỳ</p><p className="mt-2 text-2xl font-bold tabular-nums text-white">{summary.totalBookings.toLocaleString('vi-VN')}</p><p className="mt-2 text-xs text-slate-400">{summary.paidBookings} đã thanh toán · {summary.pendingBookings} chờ · {summary.cancelledBookings} hủy</p></div>
          <div className="p-5"><p className="text-xs text-slate-400">Vé đã phát hành, chưa hủy</p><p className="mt-2 text-2xl font-bold tabular-nums text-white">{summary.issuedTickets.toLocaleString('vi-VN')}</p><p className="mt-2 text-xs text-slate-400">{summary.trips} chuyến có đơn · {summary.customers} khách có đơn</p></div>
          {showDemoKpi && <div className="p-5"><p className="text-xs text-slate-400">Thanh toán mô phỏng</p><p className="mt-2 text-2xl font-bold tabular-nums text-blue-300">{reportMoney(summary.demoCollections)}</p><p className="mt-2 text-xs text-slate-400">Không cộng vào thu ghi nhận</p></div>}
        </section>

        <div className="grid gap-5 xl:grid-cols-3">
          <section className={`${panelStyle} min-w-0 space-y-4 p-5 xl:col-span-2`}>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-white">Xu hướng khoản thu</h2><p className="mt-1 text-xs text-slate-400">Phân theo ngày tạo đơn; nhóm tuần bắt đầu vào thứ Hai.</p></div><label className="text-xs text-slate-400">Nhóm theo<select aria-label="Nhóm biểu đồ" value={applied.groupBy} onChange={event => { const groupBy = event.target.value as ReportFilters['groupBy']; setDraft(current => ({ ...current, groupBy })); setApplied(current => ({ ...current, groupBy })); setPage(0); }} className="ml-2 rounded-lg border border-slate-600 bg-slate-900 p-2 text-slate-200"><option value="DAY">Ngày</option><option value="WEEK">Tuần</option><option value="MONTH">Tháng</option></select></label></div>
            <RevenueTrendChart key={`${data.filters.from}-${data.filters.to}-${data.filters.groupBy}`} points={data.trend} />
            <p className="text-xs text-slate-500">Kỳ đối chiếu: {reportDate(data.comparison.from)} – {reportDate(data.comparison.to)}; cùng số ngày và điều kiện lọc.</p>
          </section>
          <section className={`${panelStyle} space-y-4 p-5`}>
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold text-white"><TicketX size={17} className="text-amber-400" />Tình hình hủy vé</h2><Link to="/admin/cancel-requests" className="text-xs text-blue-300 hover:underline">Xử lý yêu cầu</Link></div>
            <p className="text-xs text-slate-400">Yêu cầu hủy trên các đơn thuộc bộ lọc.</p>
            <div className="grid grid-cols-3 gap-2 text-center">{[['Chờ xử lý', data.cancellations.pending, 'text-amber-300'], ['Đã duyệt', data.cancellations.approved, 'text-emerald-300'], ['Từ chối', data.cancellations.rejected, 'text-rose-300']].map(([label, count, color]) => <div key={String(label)} className="rounded-lg bg-slate-900/60 px-2 py-3"><p className={`text-xl font-bold tabular-nums ${color}`}>{count}</p><p className="mt-1 text-[11px] text-slate-400">{label}</p></div>)}</div>
            <dl className="space-y-2 text-xs"><div className="flex justify-between gap-2"><dt className="text-slate-400">Xử lý trung bình bởi nhân viên</dt><dd>{data.cancellations.averageProcessingMinutes == null ? 'Chưa có dữ liệu' : `${data.cancellations.averageProcessingMinutes.toLocaleString('vi-VN')} phút`}</dd></div><div className="flex justify-between"><dt className="text-slate-400">Yêu cầu được duyệt tự động</dt><dd>{data.cancellations.automated}</dd></div><div className="flex justify-between"><dt className="text-slate-400">Phí hủy ghi nhận (mô phỏng)</dt><dd className="text-amber-300">{reportMoney(summary.cancellationFees)}</dd></div><div className="flex justify-between"><dt className="text-slate-400">Tiền hoàn mô phỏng</dt><dd className="text-blue-300">{reportMoney(summary.simulatedRefunds)}</dd></div></dl>
            <div className="border-t border-slate-700 pt-3"><h3 className="mb-2 text-xs font-medium text-slate-300">Lý do được ghi nhận nhiều nhất</h3>{data.cancellations.reasons.length ? <ul className="space-y-2">{data.cancellations.reasons.map(item => <li key={item.reason} className="flex justify-between gap-3 text-xs"><span className="line-clamp-2 break-words text-slate-400" title={item.reason}>{item.reason}</span><strong className="shrink-0 text-slate-200">{item.count}</strong></li>)}</ul> : <p className="text-xs text-slate-500">Chưa có yêu cầu hủy trong nhóm đơn này.</p>}</div>
          </section>
        </div>

        <section className={`${panelStyle} p-5`}>
          <h2 className="font-semibold text-white">Khoản thu theo tuyến xe</h2><p className="mt-1 text-xs text-slate-400">Tổng hợp doanh thu ghi nhận theo từng tuyến trong kỳ, không cộng trùng phí hủy.</p>
          {data.routes.length ? <div className="mt-4 grid gap-x-8 gap-y-4 lg:grid-cols-2">{data.routes.map(route => <div key={route.routeId} className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-medium text-slate-200">{route.routeName}</span><span className="tabular-nums text-emerald-300">{reportMoney(route.recordedCollections)}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-emerald-400/80" style={{ width: `${summary.recordedCollections ? route.recordedCollections / summary.recordedCollections * 100 : 0}%` }} /></div><p className="text-xs text-slate-400">{route.bookings} đơn · {route.issuedTickets} vé chưa hủy{route.demoCollections > 0 ? ` · Mô phỏng: ${reportMoney(route.demoCollections)}` : ''}</p></div>)}</div> : <p className="py-8 text-center text-sm text-slate-500">Không có đơn đặt vé phù hợp với bộ lọc.</p>}
        </section>

        <section className={`${panelStyle} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 p-5"><div><h2 className="font-semibold text-white">Chi tiết đơn đặt vé</h2><p className="mt-1 text-xs text-slate-400">{data.transactions.totalItems} đơn; file xuất lấy toàn bộ kết quả, không chỉ trang này.</p></div><span className="text-xs text-slate-500">Giá trị đơn và tiền thu được ghi riêng</span></div>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-900/60 text-slate-400"><tr>{[...['Đơn / Ngày tạo', 'Khách hàng', 'Chuyến xe', 'Trạng thái', 'Giá trị đơn', 'Thu ghi nhận'], ...(showDemoColumn ? ['Mô phỏng'] : [])].map(label => <th key={label} className="whitespace-nowrap px-4 py-3 font-medium">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-700/60">{data.transactions.items.length ? data.transactions.items.map(row => <tr key={row.id} className="hover:bg-slate-700/20"><td className="px-4 py-3"><Link to={`/bookings/${row.id}`} className="font-semibold text-blue-300 hover:underline">#{row.id}</Link><p className="mt-1 whitespace-nowrap text-slate-500">{reportTime(row.createdAt)}</p></td><td className="px-4 py-3"><p>{row.customerName}</p><p className="mt-1 text-slate-500">{row.customerPhone || '—'}</p></td><td className="px-4 py-3"><p className="min-w-32">{row.routeName}</p><p className="mt-1 text-slate-500">{reportTime(row.departureTime)}</p></td><td className="px-4 py-3"><span className="whitespace-nowrap rounded-md bg-slate-700 px-2 py-1 text-slate-300">{bookingStatusNames[row.status] || row.status}</span><p className="mt-2 text-slate-500">{row.paymentMethods.map(method => paymentMethodNames[method] || method).join(', ') || 'Chưa thanh toán'}</p></td><td className="whitespace-nowrap px-4 py-3 tabular-nums">{reportMoney(row.totalPrice)}</td><td className="whitespace-nowrap px-4 py-3 tabular-nums text-emerald-300">{reportMoney(row.recordedCollections)}</td>{showDemoColumn && <td className="whitespace-nowrap px-4 py-3 tabular-nums text-blue-300">{row.demoCollections > 0 ? reportMoney(row.demoCollections) : '—'}</td>}</tr>) : <tr><td colSpan={showDemoColumn ? 7 : 6} className="p-10 text-center text-slate-500">Không có đơn đặt vé phù hợp.</td></tr>}</tbody></table></div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-700 px-4 py-3 text-xs text-slate-400"><span>Trang {data.transactions.page + 1}/{data.transactions.totalPages}</span><div className="flex gap-2"><button disabled={data.transactions.page === 0} onClick={() => setPage(data.transactions.page - 1)} className="rounded-md border border-slate-600 px-3 py-1.5 hover:bg-slate-700 disabled:opacity-40">Trước</button><button disabled={data.transactions.page + 1 >= data.transactions.totalPages} onClick={() => setPage(data.transactions.page + 1)} className="rounded-md border border-slate-600 px-3 py-1.5 hover:bg-slate-700 disabled:opacity-40">Sau</button></div></div>
        </section>
      </>}
    </div>
  );
};
