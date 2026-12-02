import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Clock, Eye, Inbox, RefreshCw, Search, X, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { AdminPageLayout } from '../../../components/AdminPageLayout';
import { DataTable, type Column } from '../../../components/DataTable';
import { FormModal } from '../../../components/FormModal';
import { VietnameseDateInput } from '../../../components/VietnameseDateInput';
import { CancellationService } from '../../../services/cancellation.service';
import type { CancellationRequest, CancellationStatus } from '../../booking/types/cancellation.types';

const statuses = {
  PENDING: { label: 'Chờ xử lý', Icon: Clock, style: 'bg-amber-500/10 text-amber-300 border-amber-500/25' },
  APPROVED: { label: 'Đã duyệt', Icon: CheckCircle2, style: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25' },
  REJECTED: { label: 'Đã từ chối', Icon: XCircle, style: 'bg-rose-500/10 text-rose-300 border-rose-500/25' },
};
const formatTime = (value?: string | null) => value ? new Date(value).toLocaleString('vi-VN', {
  hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
}) : '—';
const money = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

function StatusBadge({ status }: { status: CancellationStatus }) {
  const { label, Icon, style } = statuses[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs whitespace-nowrap ${style}`}>
      <Icon size={13} />{label}
    </span>
  );
}

export function CancellationRequestManagement() {
  const [requests, setRequests] = useState<CancellationRequest[]>([]);
  const [status, setStatus] = useState<CancellationStatus>('PENDING');
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<CancellationRequest | null>(null);
  const [mode, setMode] = useState<'details' | 'approve' | 'reject'>('details');
  const [rejectReason, setRejectReason] = useState('');
  const [resolving, setResolving] = useState(false);
  const resolveLock = useRef(false);
  const sequence = useRef(0);
  const pageSize = 20;
  const invalidateRequests = useCallback(() => { sequence.current++; }, []);

  const load = useCallback(async (initial = false) => {
    const current = ++sequence.current;
    if (initial) setLoading(true);
    setRefreshing(true);
    try {
      const res = await CancellationService.list('ALL');
      if (!res.success || !Array.isArray(res.data)) throw new Error(res.message || 'Phản hồi không hợp lệ');
      if (current === sequence.current) {
        setRequests(res.data);
        setError(null);
      }
    } catch (err: any) {
      if (current === sequence.current) setError(err.response?.data?.message || 'Không tải được yêu cầu hủy vé. Vui lòng thử lại.');
    } finally {
      if (current === sequence.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void load(true);
    const update = () => { if (!document.hidden && !resolveLock.current) void load(); };
    const timer = window.setInterval(update, 30_000);
    window.addEventListener('focus', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      invalidateRequests();
    };
  }, [load, invalidateRequests]);

  const counts = useMemo(() => requests.reduce((result, request) => {
    result[request.status]++;
    return result;
  }, { PENDING: 0, APPROVED: 0, REJECTED: 0 }), [requests]);
  const filtered = useMemo(() => requests.filter(request => {
    if (request.status !== status) return false;
    if (fromDate || toDate) {
      const created = request.createdAt ? new Date(request.createdAt) : null;
      if (!created || Number.isNaN(created.getTime())) return false;
      const ymd = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}-${String(created.getDate()).padStart(2, '0')}`;
      if (fromDate && ymd < fromDate) return false;
      if (toDate && ymd > toDate) return false;
    }
    const booking = request.booking;
    const text = `${request.id} ${booking.id} ${booking.bookingCode} ${booking.customer.fullName} ${booking.customer.phoneNumber || ''} ${booking.customer.email} ${booking.trip.route.departureLocation} ${booking.trip.route.arrivalLocation}`;
    return normalize(text).includes(normalize(query.trim()));
  }), [requests, status, query, fromDate, toDate]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const current = selected ? requests.find(request => request.id === selected.id) || selected : null;

  const open = (request: CancellationRequest, action: typeof mode = 'details') => {
    setSelected(request);
    setMode(action);
    setRejectReason('');
  };
  const close = () => { if (!resolveLock.current) setSelected(null); };
  const resolve = async () => {
    if (!current || current.status !== 'PENDING' || resolveLock.current || mode === 'details') return;
    if (mode === 'reject' && !rejectReason.trim()) { toast.error('Vui lòng nhập lý do từ chối.'); return; }
    resolveLock.current = true;
    setResolving(true);
    try {
      const res = await CancellationService.resolve(current.id, mode === 'approve', rejectReason.trim());
      if (!res.success) throw new Error(res.message || 'Không thể xử lý yêu cầu');
      invalidateRequests();
      setRequests(items => items.map(item => item.id === res.data.id ? res.data : item));
      setSelected(null);
      toast.success(res.message || 'Đã xử lý yêu cầu hủy vé.');
      window.dispatchEvent(new Event('cancellation-requests-updated'));
      void load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Không thể xử lý yêu cầu.');
      void load();
    } finally {
      resolveLock.current = false;
      setResolving(false);
    }
  };

  const columns: Column<CancellationRequest>[] = [
    {
      header: 'Yêu cầu / Đơn vé',
      accessor: row => (
        <div>
          <p className="font-semibold text-white">#{row.id}
            <span className="ml-1 text-xs font-normal text-slate-400">Đơn #{row.booking.id}</span>
          </p>
          <p className="mt-1 text-xs text-blue-300">{row.booking.bookingCode}</p>
        </div>
      ),
    },
    {
      header: 'Khách hàng',
      accessor: row => (
        <div>
          <p className="font-medium">{row.booking.customer.fullName}</p>
          <p className="mt-1 text-xs text-slate-400">{row.booking.customer.phoneNumber || row.booking.customer.email}</p>
        </div>
      ),
    },
    {
      header: 'Chuyến xe / Ghế',
      accessor: row => (
        <div>
          <p className="flex items-center gap-1.5">
            {row.booking.trip.route.departureLocation}
            <ArrowRight size={13} className="shrink-0 text-slate-500" />
            {row.booking.trip.route.arrivalLocation}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {formatTime(row.booking.trip.departureTime)} · {row.booking.seats.join(', ') || 'Chưa có ghế'}
          </p>
        </div>
      ),
    },
    {
      header: 'Lý do yêu cầu',
      accessor: row => (
        <p className="max-w-56 line-clamp-2 break-words" title={row.reason || undefined}>
          {row.reason || 'Không có thông tin'}
        </p>
      ),
    },
    {
      header: 'Thời gian gửi',
      accessor: row => <span className="text-xs whitespace-nowrap text-slate-400">{formatTime(row.createdAt)}</span>,
    },
  ];

  return (
    <AdminPageLayout
      title="Yêu cầu hủy vé"
      description="Tiếp nhận yêu cầu của khách hàng và ghi nhận kết quả xử lý."
      action={
        <button onClick={() => void load()} disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-200 hover:bg-slate-700 disabled:opacity-50">
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />Làm mới
        </button>
      }
    >
      <div className="border-b border-slate-700 p-4 space-y-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Trạng thái yêu cầu hủy">
          {(Object.keys(statuses) as CancellationStatus[]).map(key => {
            const { label, Icon } = statuses[key];
            return (
              <button key={key} role="tab" aria-selected={status === key}
                aria-label={`${label} ${loading ? 0 : counts[key]}`}
                onClick={() => { setStatus(key); setPage(1); }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium border ${status === key ? 'border-blue-500/50 bg-blue-500/15 text-blue-300' : 'border-transparent text-slate-400 hover:bg-slate-700 hover:text-slate-100'}`}>
                <Icon size={16} />{label}
                <span className="rounded-md bg-slate-900/70 px-1.5 py-0.5 text-xs tabular-nums">
                  {loading ? '—' : counts[key]}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <label className="relative block w-full sm:max-w-sm">
              <Search size={16} className="absolute left-3 top-3 text-slate-400" />
              <input aria-label="Tìm yêu cầu hủy vé" value={query}
                onChange={event => { setQuery(event.target.value); setPage(1); }}
                placeholder="Mã vé, tên khách, số điện thoại hoặc tuyến xe"
                className="w-full rounded-lg border border-slate-600 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400" />
            </label>
            <div className="w-36">
              <VietnameseDateInput
                value={fromDate}
                onValueChange={(v) => { setFromDate(v); setPage(1); }}
                ariaLabel="Từ ngày gửi yêu cầu"
                placeholder="Từ ngày"
                className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2.5 text-xs text-slate-200"
              />
            </div>
            <div className="w-36">
              <VietnameseDateInput
                value={toDate}
                min={fromDate || undefined}
                onValueChange={(v) => { setToDate(v); setPage(1); }}
                ariaLabel="Đến ngày gửi yêu cầu"
                placeholder="Đến ngày"
                className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2.5 text-xs text-slate-200"
              />
            </div>
            {(query || fromDate || toDate) && (
              <button
                type="button"
                onClick={() => { setQuery(''); setFromDate(''); setToDate(''); setPage(1); }}
                className="rounded-lg border border-slate-600 px-3 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
              >
                Xóa lọc
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400">Tự cập nhật mỗi 30 giây khi mở trang</p>
        </div>
      </div>
      {error && (
        <div role="alert" className="m-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
          <AlertTriangle size={17} className="shrink-0" />{error}
          <button onClick={() => void load()} className="ml-auto shrink-0 underline">Thử lại</button>
        </div>
      )}
      {!loading && !error && filtered.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <Inbox size={34} className="mx-auto mb-3 text-slate-500" />
          <h2 className="font-semibold text-slate-200">
            {query ? 'Không tìm thấy yêu cầu phù hợp' : `Chưa có yêu cầu ${statuses[status].label.toLowerCase()}`}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {query ? 'Thử mã vé, số điện thoại hoặc từ khóa khác.' : 'Yêu cầu khách hàng gửi sẽ xuất hiện tại đây sau khi cập nhật.'}
          </p>
        </div>
      ) : <>
        <div className="hidden xl:block">
        <DataTable data={visible} columns={columns} isLoading={loading} pagination={false} actions={row => (
          <div className="flex items-center gap-1.5">
            <button onClick={() => open(row)} title="Xem chi tiết yêu cầu"
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-700 hover:text-white">
              <Eye size={17} />
            </button>
            {row.status === 'PENDING' && <>
              <button onClick={() => open(row, 'approve')}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20">
                <Check size={14} />Duyệt
              </button>
              <button onClick={() => open(row, 'reject')}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20">
                <X size={14} />Từ chối
              </button>
            </>}
          </div>
        )} />
        </div>
        <div className="xl:hidden">
          {loading ? <p className="p-8 text-center text-sm text-slate-400">Đang tải yêu cầu hủy vé...</p> : (
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {visible.map(row => (
                <article key={row.id} className="rounded-xl border border-slate-600 bg-slate-900/40 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-white">Đơn #{row.booking.id}</p>
                    <StatusBadge status={row.status} />
                  </div>
                  <p className="mt-1 break-all text-xs text-blue-300">{row.booking.bookingCode}</p>
                  <p className="mt-3 font-medium text-white">{row.booking.customer.fullName}</p>
                  <p className="mt-1 break-words text-xs text-slate-400">{row.booking.customer.phoneNumber || row.booking.customer.email}</p>
                  <p className="mt-3">{row.booking.trip.route.departureLocation} → {row.booking.trip.route.arrivalLocation}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatTime(row.booking.trip.departureTime)}</p>
                  <p className="mt-1 text-xs text-slate-400">Ghế: {row.booking.seats.join(', ') || '—'}</p>
                  <p className="mt-3 line-clamp-2 break-words text-xs leading-relaxed">{row.reason || 'Không có lý do'}</p>
                  <p className="mt-2 text-xs text-slate-500">Gửi lúc {formatTime(row.createdAt)}</p>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-700 pt-3">
                    <button onClick={() => open(row)} className="rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-200">Chi tiết</button>
                    {row.status === 'PENDING' && <>
                      <button onClick={() => open(row, 'approve')} className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-300">Duyệt</button>
                      <button onClick={() => open(row, 'reject')} className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300">Từ chối</button>
                    </>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </>}
      <div className="flex items-center justify-between border-t border-slate-700 px-4 py-3 text-xs text-slate-400">
        <span>{filtered.length} yêu cầu · Trang {currentPage}/{totalPages}</span>
        <div className="flex gap-2">
          <button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}
            className="rounded-md border border-slate-600 px-3 py-1.5 hover:bg-slate-700 disabled:opacity-40">Trước</button>
          <button disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}
            className="rounded-md border border-slate-600 px-3 py-1.5 hover:bg-slate-700 disabled:opacity-40">Sau</button>
        </div>
      </div>

      <FormModal
        isOpen={Boolean(current)} onClose={close} maxWidth="max-w-xl"
        title={mode === 'approve' ? 'Duyệt yêu cầu hủy vé' : mode === 'reject' ? 'Từ chối yêu cầu hủy vé' : 'Chi tiết yêu cầu hủy vé'}
      >
        {current && <form aria-label="Xử lý yêu cầu hủy vé"
          onSubmit={event => { event.preventDefault(); void resolve(); }} className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">Yêu cầu #{current.id} · Đơn #{current.booking.id}</span>
            <StatusBadge status={current.status} />
          </div>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-400">Khách hàng</dt>
              <dd className="mt-1 font-medium">{current.booking.customer.fullName}</dd>
              <dd className="mt-1 text-xs text-slate-400 break-words">
                {current.booking.customer.phoneNumber || current.booking.customer.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Tổng tiền đơn vé</dt>
              <dd className="mt-1 font-semibold text-white tabular-nums">{money(current.booking.totalPrice)}</dd>
              <dd className="mt-1 text-xs text-slate-400">Không phải xác nhận đã hoàn tiền</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Tuyến xe</dt>
              <dd className="mt-1">{current.booking.trip.route.departureLocation} → {current.booking.trip.route.arrivalLocation}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Khởi hành dự kiến</dt>
              <dd className="mt-1">{formatTime(current.booking.trip.departureTime)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Ghế / Biển số xe</dt>
              <dd className="mt-1">{current.booking.seats.join(', ') || '—'} / {current.booking.trip.licensePlate || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Thời gian gửi</dt>
              <dd className="mt-1">{formatTime(current.createdAt)}</dd>
            </div>
          </dl>
          <div className="rounded-xl border border-slate-600 bg-slate-900/50 p-4">
            <p className="text-xs font-medium text-slate-400">Lý do khách yêu cầu hủy</p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{current.reason || 'Không có thông tin'}</p>
          </div>
          {current.status !== 'PENDING' ? (
            <div className="space-y-2 text-sm">
              <p>Người xử lý: <strong>{current.staff?.fullName || 'Hệ thống / Trợ lý tự động'}</strong></p>
              <p className="text-slate-400">Thời gian: {formatTime(current.resolvedAt)}</p>
              {current.rejectReason && <p className="break-words text-rose-300">Lý do từ chối: {current.rejectReason}</p>}
            </div>
          ) : <>
            {mode === 'approve' && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm leading-relaxed text-amber-200">
                <p className="font-semibold">Xác nhận hủy toàn bộ vé còn hiệu lực trong đơn?</p>
                <p className="mt-1">Sau khi duyệt, vé bị hủy và ghế được mở bán lại. Thao tác này không thực hiện hoàn tiền; hoàn tiền được xử lý riêng theo chính sách.</p>
              </div>
            )}
            {mode === 'reject' && (
              <label className="block text-sm font-medium">
                Lý do từ chối <span className="text-rose-400">*</span>
                <textarea autoFocus required maxLength={255} value={rejectReason}
                  onChange={event => setRejectReason(event.target.value)} disabled={resolving} rows={4}
                  placeholder="Nêu rõ lý do để khách hàng biết kết quả xử lý"
                  className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-900 p-3 text-sm font-normal focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400" />
                <span className="mt-1 block text-right text-xs text-slate-500">{rejectReason.length}/255 ký tự</span>
              </label>
            )}
          </>}
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-700 pt-4">
            <button type="button" onClick={close} disabled={resolving}
              className="rounded-lg border border-slate-600 px-4 py-2 text-sm hover:bg-slate-700 disabled:opacity-50">Đóng</button>
            {current.status === 'PENDING' && (mode === 'details' ? <>
              <button type="button" onClick={() => setMode('reject')}
                className="rounded-lg bg-rose-500/15 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/25">Từ chối</button>
              <button type="button" onClick={() => setMode('approve')}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">Duyệt hủy</button>
            </> : (
              <button type="submit" disabled={resolving || (mode === 'reject' && !rejectReason.trim())}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${mode === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'}`}>
                {resolving ? 'Đang xử lý...' : mode === 'approve' ? 'Xác nhận duyệt hủy' : 'Xác nhận từ chối'}
              </button>
            ))}
          </div>
        </form>}
      </FormModal>
    </AdminPageLayout>
  );
}
