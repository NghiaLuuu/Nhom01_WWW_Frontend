import React, { useState, useEffect, useMemo } from 'react';
import {
  Bus,
  Ticket,
  MapPin,
  Car,
  Radio,
  Activity,
  TrendingUp,
  Clock,
  RotateCw,
  ArrowUpRight,
  Eye,
  TicketX,
  RefreshCw,
  FileText,
  BarChart3,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { trackingService, type LiveVisitorsSummaryResponse } from '../../../services/tracking.service';
import { AuditLogService, type AuditLog } from '../../../services/auditlog.service';
import { CancellationService } from '../../../services/cancellation.service';
import { TripService, type Trip } from '../api/trip.service';
import { RouteService, type Route } from '../api/route.service';
import { VehicleService, type Vehicle } from '../api/vehicle.service';
import { BookingService } from '../../booking/api/booking.service';
import { ReportService } from '../api/report.service';
import type { BookingItem } from '../../booking/types/booking.types';
import { useAuthStore } from '../../../store/useAuthStore';
import { hasAnyPermission } from '../constants/permissions';
import { reportToday, shiftReportDate } from '../utils/reportFormat';
import { api } from '../../../services/api';
import toast from 'react-hot-toast';

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Thêm mới',
  UPDATE: 'Cập nhật',
  DELETE: 'Xóa',
  LOGIN: 'Đăng nhập',
};

const formatVnd = (amount: number) =>
  `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))}đ`;

export const AdminDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const userRoles = user?.roles || [];

  const canViewTrips = hasAnyPermission(userRoles, ['TRIP_VIEW', 'TRIP_MANAGE', 'TRIP_CREATE', 'TRIP_UPDATE', 'TRIP_DELETE', 'TICKET_VIEW', 'TICKET_MANAGE', 'MANAGE_TICKET']);
  const canViewVehicles = hasAnyPermission(userRoles, ['VEHICLE_VIEW', 'VEHICLE_MANAGE', 'VEHICLE_CREATE', 'VEHICLE_UPDATE', 'VEHICLE_DELETE']);
  const canViewRoutes = hasAnyPermission(userRoles, ['ROUTE_VIEW', 'ROUTE_MANAGE', 'ROUTE_CREATE', 'ROUTE_UPDATE', 'ROUTE_DELETE']);
  const canViewTickets = hasAnyPermission(userRoles, ['TICKET_VIEW', 'TICKET_MANAGE', 'MANAGE_TICKET', 'TICKET_CREATE', 'TICKET_UPDATE', 'TICKET_DELETE']);
  const canViewReports = hasAnyPermission(userRoles, ['REPORT_VIEW', 'REPORT_EXPORT', 'VIEW_STATISTICS']);
  const canViewAudit = hasAnyPermission(userRoles, ['AUDIT_VIEW']);
  const canViewTracking = hasAnyPermission(userRoles, ['TRACKING_VIEW']);
  const canViewUsers = hasAnyPermission(userRoles, ['STAFF_VIEW', 'STAFF_MANAGE', 'STAFF_CREATE', 'STAFF_UPDATE', 'STAFF_DELETE', 'CUSTOMER_VIEW', 'CUSTOMER_MANAGE', 'CUSTOMER_UPDATE', 'CUSTOMER_DELETE']);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [pendingCancelCount, setPendingCancelCount] = useState<number>(0);
  const [reportRevenue30d, setReportRevenue30d] = useState<number | null>(null);
  const [reportBookings30d, setReportBookings30d] = useState<number | null>(null);
  const [liveVisitors, setLiveVisitors] = useState<LiveVisitorsSummaryResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingLive, setLoadingLive] = useState(canViewTracking);
  const [isSyncing, setIsSyncing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('vi-VN'));

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('vi-VN'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    const today = reportToday();
    const from30d = shiftReportDate(today, -29);

    await Promise.all([
      RouteService.getAll()
        .then((res) => setRoutes(res?.success && Array.isArray(res.data) ? res.data : []))
        .catch(() => setRoutes([])),

      canViewTrips
        ? TripService.getAll()
            .then((res) => setTrips(res?.success && Array.isArray(res.data) ? res.data : []))
            .catch(() => setTrips([]))
        : Promise.resolve(),

      canViewVehicles
        ? VehicleService.getAll()
            .then((res) => setVehicles(res?.success && Array.isArray(res.data) ? res.data : []))
            .catch(() => setVehicles([]))
        : Promise.resolve(),

      canViewTickets
        ? BookingService.getAllBookingsAdmin()
            .then((res) => setBookings(res?.success && Array.isArray(res.data) ? res.data : []))
            .catch(() => setBookings([]))
        : Promise.resolve(),

      canViewReports
        ? ReportService.overview({
            from: from30d,
            to: today,
            status: 'ALL',
            paymentMethod: 'ALL',
            groupBy: 'DAY',
          }, 0)
            .then((res) => {
              setReportRevenue30d(res?.summary?.recordedCollections ?? 0);
              setReportBookings30d(res?.summary?.totalBookings ?? 0);
            })
            .catch(() => {
              setReportRevenue30d(null);
              setReportBookings30d(null);
            })
        : Promise.resolve(),

      canViewAudit
        ? AuditLogService.getAuditLogs(0, 6)
            .then((res) => setRecentLogs(res?.success && Array.isArray(res.data?.content) ? res.data.content : []))
            .catch(() => setRecentLogs([]))
        : Promise.resolve(),

      CancellationService.list('PENDING')
        .then((res) => setPendingCancelCount(res?.success && Array.isArray(res.data) ? res.data.length : 0))
        .catch(() => setPendingCancelCount(0)),
    ]);

    setLoading(false);
  };

  useEffect(() => {
    void loadDashboardData();
  }, [canViewTrips, canViewVehicles, canViewTickets, canViewReports, canViewAudit]);

  const fetchLive = async () => {
    if (!canViewTracking) {
      setLoadingLive(false);
      return;
    }
    try {
      const res = await trackingService.getLiveVisitors(5);
      setLiveVisitors(res);
    } catch {
      // silent fallback
    } finally {
      setLoadingLive(false);
    }
  };

  useEffect(() => {
    void fetchLive();
    if (!canViewTracking) return;
    const interval = setInterval(() => void fetchLive(), 10000);
    return () => clearInterval(interval);
  }, [canViewTracking]);

  const handleSyncChatbotData = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    const toastId = toast.loading('Đang đồng bộ dữ liệu tuyến đường & chuyến xe cho Chatbot...');
    try {
      const res = await api.post('/chatbot/ingest');
      const data = res.data?.data;
      if (data && data.documentsWritten > 0) {
        toast.success(`Đã cập nhật thêm ${data.documentsWritten} bản ghi cho Chatbot.`, { id: toastId });
      } else {
        toast.success('Dữ liệu Chatbot đã ở trạng thái mới nhất.', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể đồng bộ dữ liệu Chatbot.', { id: toastId });
    } finally {
      setIsSyncing(false);
    }
  };

  const normalizeTripStatus = (status?: string) => {
    const normalized = String(status || 'PENDING').toUpperCase();
    return normalized === 'SCHEDULED' ? 'PENDING' : normalized;
  };

  const tripStats = useMemo(() => {
    const running = trips.filter((t) => normalizeTripStatus(t.status) === 'RUNNING').length;
    const pending = trips.filter((t) => normalizeTripStatus(t.status) === 'PENDING').length;
    const completed = trips.filter((t) => normalizeTripStatus(t.status) === 'COMPLETED').length;
    return { total: trips.length, running, pending, completed };
  }, [trips]);

  const bookingStats = useMemo(() => {
    const paid = bookings.filter((b) => b.status === 'PAID' || b.status === 'COMPLETED');
    const pending = bookings.filter((b) => String(b.status) === 'PENDING' || b.status === 'PENDING_PAYMENT').length;
    const totalAmount = paid.reduce((sum, b) => sum + Number(b.totalPrice || 0), 0);
    return { total: bookings.length, paidCount: paid.length, pending, totalAmount };
  }, [bookings]);

  const totalSeats = useMemo(
    () => vehicles.reduce((acc, v) => acc + Number(v.capacity || 0), 0),
    [vehicles]
  );

  const upcomingTrips = useMemo(() => {
    return trips
      .filter((t) => {
        const st = normalizeTripStatus(t.status);
        return st === 'PENDING' || st === 'RUNNING';
      })
      .slice()
      .sort((a, b) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime())
      .slice(0, 5);
  }, [trips]);

  const quickActions = useMemo(() => {
    const items = [
      {
        show: canViewTrips,
        title: 'Quản Lý Chuyến Xe',
        desc: 'Tạo lịch khởi hành, phân công xe và theo dõi trạng thái chuyến',
        icon: Bus,
        path: '/admin/trips',
        iconColor: 'text-blue-400',
        badge: `${tripStats.total} chuyến`,
      },
      {
        show: canViewTickets,
        title: 'Đơn Đặt Vé & Quầy Vé',
        desc: 'Tra cứu đơn đặt vé, bán vé tại quầy và soát vé lên xe',
        icon: Ticket,
        path: '/admin/tickets',
        iconColor: 'text-indigo-400',
        badge: `${bookingStats.total} đơn`,
      },
      {
        show: true,
        title: 'Yêu Cầu Hủy Vé',
        desc: 'Xem và xử lý các yêu cầu hủy vé từ khách hàng',
        icon: TicketX,
        path: '/admin/cancel-requests',
        iconColor: 'text-rose-400',
        badge: `${pendingCancelCount} chờ duyệt`,
      },
      {
        show: canViewRoutes,
        title: 'Tuyến Đường',
        desc: 'Quản lý điểm đi, điểm đến, cự ly và giá vé cơ bản',
        icon: MapPin,
        path: '/admin/routes',
        iconColor: 'text-amber-400',
        badge: `${routes.length} tuyến`,
      },
      {
        show: canViewVehicles,
        title: 'Quản Lý Xe',
        desc: 'Quản lý danh sách xe, biển số và cấu hình ghế ngồi',
        icon: Car,
        path: '/admin/vehicles',
        iconColor: 'text-sky-400',
        badge: `${vehicles.length} xe`,
      },
      {
        show: canViewReports,
        title: 'Báo Cáo Thống Kê',
        desc: 'Xem tổng hợp doanh thu, lượt đặt vé và xuất file Excel/PDF',
        icon: BarChart3,
        path: '/admin/reports',
        iconColor: 'text-emerald-400',
        badge: reportBookings30d !== null ? `${reportBookings30d} đơn / 30 ngày` : 'Thống kê',
      },
      {
        show: canViewTracking,
        title: 'Khách Đang Truy Cập',
        desc: 'Theo dõi phiên truy cập trực tiếp và hành vi tìm chuyến',
        icon: Radio,
        path: '/admin/tracking?tab=live',
        iconColor: 'text-teal-400',
        badge: `${liveVisitors?.totalOnline ?? 0} đang xem`,
      },
      {
        show: canViewUsers,
        title: 'Tài Khoản & Phân Quyền',
        desc: 'Quản lý nhân viên, khách hàng và phân quyền chức năng chi tiết',
        icon: Users,
        path: '/admin/users',
        iconColor: 'text-violet-400',
        badge: 'Quản trị',
      },
    ];
    return items.filter((item) => item.show).slice(0, 6);
  }, [
    canViewTrips,
    canViewTickets,
    canViewVehicles,
    canViewReports,
    canViewTracking,
    canViewUsers,
    tripStats.total,
    bookingStats.total,
    pendingCancelCount,
    routes.length,
    vehicles.length,
    reportBookings30d,
    liveVisitors?.totalOnline,
  ]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-sm">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Đang hoạt động
              </span>
              <span className="font-mono flex items-center gap-1">
                <Clock size={12} />
                <span>{currentTime}</span>
              </span>
            </div>

            <h1 className="text-2xl font-bold text-white tracking-tight">
              Tổng Quan Quản Lý Nhà Xe VEXE
            </h1>
            <p className="text-slate-400 text-sm max-w-2xl">
              Theo dõi tình hình chuyến xe, đơn đặt vé, yêu cầu hủy vé và hoạt động hệ thống theo dữ liệu thực tế.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => void loadDashboardData()}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-200 hover:text-white font-medium text-xs flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Làm mới số liệu</span>
            </button>

            <button
              onClick={handleSyncChatbotData}
              disabled={isSyncing}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RotateCw size={14} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu Chatbot'}</span>
            </button>

            {canViewTracking && (
              <Link
                to="/admin/tracking?tab=live"
                className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-200 hover:text-white font-medium text-xs flex items-center gap-2 transition-colors"
              >
                <Eye size={14} className="text-emerald-400" />
                <span>Khách đang truy cập</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 4 Real Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Revenue / Bookings */}
        <div className="p-5 rounded-2xl bg-slate-800 border border-slate-700 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {canViewReports ? 'Thu Ghi Nhận (30 Ngày)' : 'Tổng Đơn Đặt Vé'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400">
              <TrendingUp size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {loading
                ? '...'
                : canViewReports && reportRevenue30d !== null
                ? formatVnd(reportRevenue30d)
                : canViewTickets
                ? `${bookingStats.total} đơn`
                : '—'}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {canViewTickets
                ? `${bookingStats.paidCount} đơn đã thanh toán • ${bookingStats.pending} đang chờ`
                : reportBookings30d !== null
                ? `${reportBookings30d} đơn đặt vé trong 30 ngày`
                : 'Theo quyền truy cập hiện tại'}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs text-slate-400">
            <span>{pendingCancelCount} yêu cầu hủy chờ duyệt</span>
            {canViewReports ? (
              <Link to="/admin/reports" className="text-blue-400 hover:underline flex items-center gap-0.5">
                <span>Báo cáo</span>
                <ArrowUpRight size={11} />
              </Link>
            ) : (
              <Link to="/admin/cancel-requests" className="text-blue-400 hover:underline flex items-center gap-0.5">
                <span>Xử lý</span>
                <ArrowUpRight size={11} />
              </Link>
            )}
          </div>
        </div>

        {/* Card 2: Trips */}
        <div className="p-5 rounded-2xl bg-slate-800 border border-slate-700 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Chuyến Xe Trong Hệ Thống</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400">
              <Bus size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {loading ? '...' : canViewTrips ? `${tripStats.total} chuyến` : '—'}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {canViewTrips ? (
                <>
                  <span className="text-cyan-400 font-medium">{tripStats.running} đang chạy</span>
                  <span className="text-slate-500 mx-1.5">•</span>
                  <span className="text-amber-300">{tripStats.pending} chờ xuất bến</span>
                </>
              ) : (
                <span className="text-slate-400">Chưa cấp quyền xem chuyến</span>
              )}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs text-slate-400">
            <span>{canViewTrips ? `${tripStats.completed} chuyến đã hoàn tất` : '—'}</span>
            {canViewTrips && (
              <Link to="/admin/trips" className="text-blue-400 hover:underline flex items-center gap-0.5">
                <span>Quản lý</span>
                <ArrowUpRight size={11} />
              </Link>
            )}
          </div>
        </div>

        {/* Card 3: Routes & Vehicles */}
        <div className="p-5 rounded-2xl bg-slate-800 border border-slate-700 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tuyến Đường & Đội Xe</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400">
              <MapPin size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {loading ? '...' : `${routes.length} tuyến`}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {canViewVehicles ? `${vehicles.length} xe • Tổng ${totalSeats} chỗ ngồi` : 'Đang khai thác trên hệ thống'}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs text-slate-400">
            <span>Dữ liệu thực từ CSDL</span>
            <Link to="/admin/routes" className="text-blue-400 hover:underline flex items-center gap-0.5">
              <span>Xem tuyến</span>
              <ArrowUpRight size={11} />
            </Link>
          </div>
        </div>

        {/* Card 4: Live Visitors / Cancel Requests */}
        <div className="p-5 rounded-2xl bg-slate-800 border border-slate-700 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {canViewTracking ? 'Khách Đang Truy Cập' : 'Yêu Cầu Hủy Vé'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              {canViewTracking ? <Radio size={16} /> : <TicketX size={16} />}
            </div>
          </div>
          {canViewTracking ? (
            <>
              <div>
                <div className="text-2xl font-bold text-emerald-400 tracking-tight flex items-center gap-2 tabular-nums">
                  <span>{loadingLive ? '...' : (liveVisitors?.totalOnline ?? 0)}</span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300">
                    5 phút gần nhất
                  </span>
                </div>
                <div className="text-xs text-slate-300 mt-1">
                  <span>Thành viên: {liveVisitors?.registeredOnline ?? 0}</span>
                  <span className="text-slate-500 mx-1.5">•</span>
                  <span>Khách vãng lai: {liveVisitors?.guestOnline ?? 0}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs text-slate-400">
                <span>Tự cập nhật mỗi 10 giây</span>
                <Link to="/admin/tracking?tab=live" className="text-blue-400 hover:underline flex items-center gap-0.5">
                  <span>Chi tiết</span>
                  <ArrowUpRight size={11} />
                </Link>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="text-2xl font-bold text-amber-300 tracking-tight tabular-nums">
                  {loading ? '...' : `${pendingCancelCount} yêu cầu`}
                </div>
                <div className="text-xs text-slate-400 mt-1">Đang chờ nhân viên xem xét</div>
              </div>
              <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-xs text-slate-400">
                <span>Hàng đợi hủy vé</span>
                <Link to="/admin/cancel-requests" className="text-blue-400 hover:underline flex items-center gap-0.5">
                  <span>Mở danh sách</span>
                  <ArrowUpRight size={11} />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick Navigation */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Activity className="text-blue-400" size={18} />
            <span>Truy Cập Nhanh Chức Năng</span>
          </h2>
          <span className="text-xs text-slate-400">Các phân hệ bạn được cấp quyền</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <Link
                key={idx}
                to={action.path}
                className="p-5 rounded-2xl bg-slate-800 border border-slate-700 hover:border-slate-600 transition-colors shadow-sm flex flex-col justify-start space-y-3 group"
              >
                <div className="flex items-start justify-between min-h-[40px]">
                  <div className={`w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center ${action.iconColor}`}>
                    <Icon size={20} />
                  </div>
                  <span className="text-[11px] font-medium text-slate-300 px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700">
                    {action.badge}
                  </span>
                </div>

                <div className="flex-1 flex flex-col">
                  <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-blue-400 transition-colors flex items-center justify-between">
                    <span>{action.title}</span>
                    <ArrowUpRight size={15} className="text-slate-500 group-hover:text-blue-400 transition-colors" />
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {action.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Lower Section: Real Activity Stream & Real Operational Summary */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        {/* Left Column: Real Audit Logs OR Real Upcoming Trips */}
        <div className="flex-1 min-w-0 w-full p-6 rounded-2xl bg-slate-800 border border-slate-700 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400">
                {canViewAudit ? <FileText size={16} /> : <Bus size={16} />}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {canViewAudit ? 'Hoạt Động Hệ Thống Gần Đây' : 'Chuyến Xe Sắp Khởi Hành / Đang Chạy'}
                </h3>
                <p className="text-xs text-slate-400">
                  {canViewAudit
                    ? 'Dữ liệu ghi nhận trực tiếp từ nhật ký hệ thống'
                    : 'Danh sách các chuyến xe mới nhất trong lịch trình'}
                </p>
              </div>
            </div>
            {canViewAudit ? (
              <Link to="/admin/audit-logs" className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1">
                <span>Xem toàn bộ</span>
                <ArrowUpRight size={12} />
              </Link>
            ) : canViewTrips ? (
              <Link to="/admin/trips" className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1">
                <span>Xem lịch chuyến</span>
                <ArrowUpRight size={12} />
              </Link>
            ) : null}
          </div>

          {canViewAudit ? (
            recentLogs.length > 0 ? (
              <div className="space-y-2.5">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl bg-slate-900 border border-slate-700/80 flex items-start gap-3.5"
                  >
                    <div className="text-xs font-mono text-blue-300 bg-slate-800 border border-slate-700 px-2 py-1 rounded shrink-0 mt-0.5">
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        : '—'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-white truncate">
                          {ACTION_LABELS[log.action] || log.action} • {log.entityName}
                        </h4>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {log.endpoint || ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        Thực hiện bởi: <span className="text-slate-200">{log.userEmail || 'Hệ thống'}</span>
                        {log.ipAddress ? ` • IP: ${log.ipAddress}` : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-slate-400">
                {loading ? 'Đang tải hoạt động gần đây...' : 'Chưa có bản ghi hoạt động nào.'}
              </div>
            )
          ) : upcomingTrips.length > 0 ? (
            <div className="space-y-2.5">
              {upcomingTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="p-3.5 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {trip.route ? `${trip.route.departureLocation} → ${trip.route.arrivalLocation}` : `Chuyến #${trip.id}`}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {new Date(trip.departureTime).toLocaleString('vi-VN')} • Xe {trip.vehicle?.licensePlate || '—'}
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-emerald-400 shrink-0">
                    {formatVnd(trip.price)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              {loading ? 'Đang tải danh sách chuyến xe...' : 'Hiện chưa có chuyến xe sắp khởi hành.'}
            </div>
          )}
        </div>

        {/* Right Column: Real Operational Summary */}
        <div className="w-full xl:w-[360px] shrink-0 p-6 rounded-2xl bg-slate-800 border border-slate-700 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-700 pb-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
              <Bus size={16} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Tóm Tắt Dữ Liệu Hiện Tại</h3>
              <p className="text-xs text-slate-400">Tổng hợp trực tiếp từ cơ sở dữ liệu</p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-between">
              <span className="text-slate-300">Tuyến đường đang mở</span>
              <strong className="font-mono text-white">{routes.length} tuyến</strong>
            </div>

            {canViewVehicles && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-between">
                <span className="text-slate-300">Tổng phương tiện / ghế</span>
                <strong className="font-mono text-white">{vehicles.length} xe ({totalSeats} ghế)</strong>
              </div>
            )}

            {canViewTrips && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-between">
                <span className="text-slate-300">Chuyến chờ xuất bến</span>
                <strong className="font-mono text-amber-300">{tripStats.pending} chuyến</strong>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-between">
              <span className="text-slate-300">Yêu cầu hủy vé chờ duyệt</span>
              <strong className={`font-mono ${pendingCancelCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {pendingCancelCount} yêu cầu
              </strong>
            </div>

            {canViewTickets && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-between">
                <span className="text-slate-300">Tổng giá trị đơn đã thanh toán</span>
                <strong className="font-mono text-emerald-400">{formatVnd(bookingStats.totalAmount)}</strong>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
