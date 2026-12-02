import React, { useState, useEffect, useMemo } from 'react';
import { type Trip, type TripRequest, TripService } from '../api/trip.service';
import { type Route, RouteService } from '../api/route.service';
import { type Vehicle, VehicleService } from '../api/vehicle.service';
import { DataTable, type Column } from '../../../components/DataTable';
import { FormModal } from '../../../components/FormModal';
import { AdminPageLayout } from '../../../components/AdminPageLayout';
import { VietnameseDateInput } from '../../../components/VietnameseDateInput';
import { useModal } from '../../../context/ModalContext';
import { PassengerManifestModal } from '../components/PassengerManifestModal';
import { useAuthStore } from '../../../store/useAuthStore';
import { hasAnyPermission } from '../constants/permissions';
import toast from 'react-hot-toast';
import {
  Plus,
  Bus,
  Clock,
  Search,
  Filter,
  CheckCircle2,
  PlayCircle,
  XCircle,
  Users,
  ChevronDown,
  MapPin,
  Tag,
  Calendar,
  Activity
} from 'lucide-react';

const normalizeTripStatus = (raw?: string | null): 'PENDING' | 'RUNNING' | 'COMPLETED' | 'CANCELLED' => {
  const s = (raw || '').trim().toUpperCase();
  if (s === 'RUNNING' || s === 'COMPLETED' || s === 'CANCELLED') return s;
  return 'PENDING';
};

export const TripManagement: React.FC = () => {
  const { confirm } = useModal();
  const { user: currentUser } = useAuthStore();
  const userRoles = currentUser?.roles || [];
  const canCreateTrip = hasAnyPermission(userRoles, ['TRIP_CREATE', 'TRIP_MANAGE']);
  const canUpdateTrip = hasAnyPermission(userRoles, ['TRIP_UPDATE', 'TRIP_MANAGE']);
  const canDeleteTrip = hasAnyPermission(userRoles, ['TRIP_DELETE', 'TRIP_MANAGE']);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [manifestTrip, setManifestTrip] = useState<Trip | null>(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [routeFilter, setRouteFilter] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Form State
  const [routeId, setRouteId] = useState<number | ''>('');
  const [vehicleId, setVehicleId] = useState<number | ''>('');
  const [departureTime, setDepartureTime] = useState('');
  const [price, setPrice] = useState('');
  const [status, setStatus] = useState('PENDING');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [tripsRes, routesRes, vehiclesRes] = await Promise.all([
        TripService.getAll(),
        RouteService.getAll(),
        VehicleService.getAll()
      ]);

      setTrips(tripsRes?.success && Array.isArray(tripsRes.data) ? tripsRes.data : []);
      setRoutes(routesRes?.success && Array.isArray(routesRes.data) ? routesRes.data : []);
      setVehicles(vehiclesRes?.success && Array.isArray(vehiclesRes.data) ? vehiclesRes.data : []);
    } catch (error) {
      console.error('Lỗi tải dữ liệu chuyến xe:', error);
      toast.error('Không thể kết nối đến máy chủ lấy dữ liệu chuyến xe.');
      setTrips([]);
      setRoutes([]);
      setVehicles([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setEditingTrip(null);
    setRouteId(routes.length > 0 ? routes[0].id : '');
    setVehicleId(vehicles.length > 0 ? vehicles[0].id : '');
    setDepartureTime('');
    setPrice('');
    setStatus('PENDING');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (trip: Trip) => {
    setEditingTrip(trip);
    setRouteId(trip.route?.id || '');
    setVehicleId(trip.vehicle?.id || '');
    const formattedDate = trip.departureTime ? trip.departureTime.slice(0, 16) : '';
    setDepartureTime(formattedDate);
    setPrice(trip.price.toString());
    setStatus(normalizeTripStatus(trip.status));
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (routeId === '' || vehicleId === '') {
      toast.error('Vui lòng chọn Tuyến đường và Xe');
      return;
    }

    setIsSubmitting(true);
    try {
      const formattedDepartureTime = departureTime
        ? (departureTime.includes('T') && departureTime.length === 16 ? departureTime + ':00' : departureTime)
        : '';

      const payload: TripRequest = {
        routeId: Number(routeId),
        vehicleId: Number(vehicleId),
        departureTime: formattedDepartureTime,
        price: Number(price),
        status: normalizeTripStatus(status)
      };

      if (editingTrip) {
        await TripService.update(editingTrip.id, payload);
        toast.success('Cập nhật chuyến xe thành công');
      } else {
        await TripService.create(payload);
        toast.success('Thêm chuyến xe mới thành công');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi lưu chuyến xe');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (trip: Trip) => {
    const isConfirmed = await confirm({
      title: 'Xóa chuyến xe',
      message: `Bạn có chắc chắn muốn xóa chuyến xe ID: ${trip.id}?`,
      confirmText: 'Xóa chuyến',
      cancelText: 'Hủy',
      type: 'danger'
    });
    if (!isConfirmed) return;

    try {
      await TripService.delete(trip.id);
      toast.success('Xóa chuyến xe thành công');
      fetchData();
    } catch (error: any) {
      const errorMsg = error.response?.data?.message;
      if (error.response?.status === 400 || error.response?.status === 409) {
        toast.error(errorMsg || 'Không thể xóa chuyến xe này vì đã có khách hàng đặt vé.');
      } else {
        toast.error('Có lỗi xảy ra khi xóa chuyến xe');
      }
    }
  };

  // Filtered trips
  const filteredTrips = useMemo(() => {
    const q = (searchTerm || '').toLowerCase();
    return trips.filter((t) => {
      const routeStr = t.route ? `${t.route.departureLocation || ''} ${t.route.arrivalLocation || ''}`.toLowerCase() : '';
      const plateStr = t.vehicle ? (t.vehicle.licensePlate || '').toLowerCase() : '';
      const matchSearch = !q || routeStr.includes(q) || plateStr.includes(q) || String(t.id).includes(q);
      const matchStatus = statusFilter === 'ALL' || normalizeTripStatus(t.status) === statusFilter;
      const matchRoute = routeFilter === 'ALL' || String(t.route?.id || '') === routeFilter;
      let matchDate = true;
      if (fromDate || toDate) {
        const dep = t.departureTime ? new Date(t.departureTime) : null;
        if (!dep || Number.isNaN(dep.getTime())) {
          matchDate = false;
        } else {
          const ymd = `${dep.getFullYear()}-${String(dep.getMonth() + 1).padStart(2, '0')}-${String(dep.getDate()).padStart(2, '0')}`;
          if (fromDate && ymd < fromDate) matchDate = false;
          if (toDate && ymd > toDate) matchDate = false;
        }
      }
      return matchSearch && matchStatus && matchRoute && matchDate;
    });
  }, [trips, searchTerm, statusFilter, routeFilter, fromDate, toDate]);

  // Metric stats
  const stats = useMemo(() => {
    const total = trips.length;
    const running = trips.filter(t => normalizeTripStatus(t.status) === 'RUNNING').length;
    const pending = trips.filter(t => normalizeTripStatus(t.status) === 'PENDING').length;
    const completed = trips.filter(t => normalizeTripStatus(t.status) === 'COMPLETED').length;
    return { total, running, pending, completed };
  }, [trips]);

  const columns: Column<Trip>[] = [
    {
      header: 'Mã',
      accessor: (row) => (
        <span className="font-mono font-bold text-cyan-300">#{row.id}</span>
      ),
      width: '6%'
    },
    {
      header: 'Tuyến Đường',
      accessor: (row) => row.route ? (
        <div className="font-semibold text-white flex items-center whitespace-nowrap text-xs">
          <span>{row.route.departureLocation}</span>
          <span className="text-cyan-400 mx-1">➔</span>
          <span>{row.route.arrivalLocation}</span>
        </div>
      ) : <span className="text-slate-500">N/A</span>,
      width: '24%'
    },
    {
      header: 'Phương Tiện',
      accessor: (row) => row.vehicle ? (
        <div className="flex items-center gap-1 whitespace-nowrap font-mono text-xs font-semibold text-slate-200">
          <Bus size={13} className="text-blue-400 shrink-0" />
          <span>{row.vehicle.licensePlate}</span>
        </div>
      ) : <span className="text-slate-500">N/A</span>,
      width: '16%'
    },
    {
      header: 'Khởi Hành Dự Kiến',
      accessor: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center gap-1 text-slate-200 font-medium">
            <Clock size={12} className="text-cyan-400 shrink-0" />
            <span>{new Date(row.departureTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="text-[11px] text-slate-400">
            {new Date(row.departureTime).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
          </div>
        </div>
      ),
      width: '16%'
    },
    {
      header: 'Giá Vé',
      accessor: (row) => (
        <span className="font-mono font-bold text-emerald-400 text-xs">
          {new Intl.NumberFormat('vi-VN').format(row.price)}đ
        </span>
      ),
      align: 'right',
      width: '12%'
    },
    {
      header: 'Trạng Thái',
      accessor: (row) => {
        switch (row.status) {
          case 'RUNNING':
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                <PlayCircle size={11} className="animate-pulse" />
                Đang chạy
              </span>
            );
          case 'COMPLETED':
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <CheckCircle2 size={11} />
                Đã hoàn tất
              </span>
            );
          case 'CANCELLED':
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                <XCircle size={11} />
                Đã hủy
              </span>
            );
          default:
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                <Clock size={11} />
                Chờ khởi hành
              </span>
            );
        }
      },
      width: '14%'
    }
  ];

  return (
    <div className="space-y-6">
      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-sm">
          <div className="text-xs text-slate-400 font-medium">Tổng Chuyến Xe</div>
          <div className="text-2xl font-black text-white mt-1 font-mono">{stats.total}</div>
        </div>
        <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 backdrop-blur-sm">
          <div className="text-xs text-cyan-300 font-medium">Đang Chạy</div>
          <div className="text-2xl font-black text-cyan-400 mt-1 font-mono">{stats.running}</div>
        </div>
        <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/20 backdrop-blur-sm">
          <div className="text-xs text-amber-300 font-medium">Chờ Khởi Hành</div>
          <div className="text-2xl font-black text-amber-400 mt-1 font-mono">{stats.pending}</div>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 backdrop-blur-sm">
          <div className="text-xs text-emerald-300 font-medium">Đã Hoàn Tất</div>
          <div className="text-2xl font-black text-emerald-400 mt-1 font-mono">{stats.completed}</div>
        </div>
      </div>

      <AdminPageLayout
        title="Quản Lý Chuyến Xe"
        description="Quản lý lịch khởi hành, phân công xe, giá vé và trạng thái các chuyến xe"
        action={
          canCreateTrip ? (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-xs font-bold rounded-xl shadow-lg shadow-cyan-500/20 transition-all cursor-pointer active:scale-95"
            >
              <Plus size={16} />
              <span>Thêm Chuyến Mới</span>
            </button>
          ) : undefined
        }
      >
        {/* Search & Filter Toolbar */}
        <div className="p-4 border-b border-white/5 bg-slate-900/40 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm tuyến đường, biển số xe, mã chuyến..."
                className="w-full pl-9 pr-4 py-2 bg-slate-950/70 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
              />
            </div>

            <div className="relative w-full sm:w-56">
              <select
                aria-label="Lọc theo tuyến đường"
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                className="w-full appearance-none pl-3 pr-8 py-2 bg-slate-950/70 border border-white/10 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                <option value="ALL">Tất cả tuyến đường</option>
                {routes.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.departureLocation} → {r.arrivalLocation}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-cyan-400 shrink-0" />
              <div className="w-32">
                <VietnameseDateInput
                  value={fromDate}
                  onValueChange={setFromDate}
                  ariaLabel="Khởi hành từ ngày"
                  placeholder="Từ ngày"
                  className="w-full px-3 py-2 bg-slate-950/70 border border-white/10 rounded-xl text-xs text-slate-200"
                />
              </div>
              <span className="text-xs text-slate-500">–</span>
              <div className="w-32">
                <VietnameseDateInput
                  value={toDate}
                  min={fromDate || undefined}
                  onValueChange={setToDate}
                  ariaLabel="Khởi hành đến ngày"
                  placeholder="Đến ngày"
                  className="w-full px-3 py-2 bg-slate-950/70 border border-white/10 rounded-xl text-xs text-slate-200"
                />
              </div>
            </div>

            {(searchTerm || statusFilter !== 'ALL' || routeFilter !== 'ALL' || fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('ALL');
                  setRouteFilter('ALL');
                  setFromDate('');
                  setToDate('');
                }}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                Xóa lọc
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full overflow-x-auto pb-1 sm:pb-0">
            <Filter size={14} className="text-slate-400 shrink-0 ml-1" />
            <span className="text-xs text-slate-400 mr-1 shrink-0">Trạng thái:</span>
            {['ALL', 'PENDING', 'RUNNING', 'COMPLETED', 'CANCELLED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/5'
                }`}
              >
                {st === 'ALL' ? 'Tất cả' : st === 'PENDING' ? 'Chờ xuất bến' : st === 'RUNNING' ? 'Đang chạy' : st === 'COMPLETED' ? 'Hoàn tất' : 'Đã hủy'}
              </button>
            ))}
          </div>
        </div>

        <DataTable<Trip>
          columns={columns}
          data={filteredTrips}
          isLoading={isLoading}
          onEdit={canUpdateTrip ? handleOpenEdit : undefined}
          onDelete={canDeleteTrip ? handleDelete : undefined}
          actions={(row: Trip) => (
            <button
              onClick={() => setManifestTrip(row)}
              className="p-1.5 rounded-lg text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors"
              title="Xem & Xuất Danh Sách Hành Khách (Manifest)"
            >
              <Users size={15} />
            </button>
          )}
        />
      </AdminPageLayout>

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTrip ? `Cập Nhật Chuyến Xe #${editingTrip.id}` : 'Thêm Chuyến Xe Mới'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tuyến Đường */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin size={14} className="text-cyan-400" />
                <span>Tuyến Đường Vận Hành</span>
              </label>
              <div className="relative">
                <select
                  required
                  value={routeId}
                  onChange={(e) => setRouteId(Number(e.target.value))}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 text-sm bg-slate-950/90 hover:bg-slate-900 border border-white/10 hover:border-white/20 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-xl text-white transition-all cursor-pointer outline-none shadow-inner"
                >
                  <option value="" disabled className="bg-slate-950 text-slate-400">-- Chọn tuyến đường --</option>
                  {routes.map(r => (
                    <option key={r.id} value={r.id} className="bg-slate-950 text-white">
                      {r.departureLocation} ➔ {r.arrivalLocation} (Giá gốc: {new Intl.NumberFormat('vi-VN').format(r.basePrice)}đ)
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Xe Phân Công */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Bus size={14} className="text-blue-400" />
                <span>Xe Phân Công</span>
              </label>
              <div className="relative">
                <select
                  required
                  value={vehicleId}
                  onChange={(e) => setVehicleId(Number(e.target.value))}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 text-sm bg-slate-950/90 hover:bg-slate-900 border border-white/10 hover:border-white/20 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-xl text-white transition-all cursor-pointer outline-none shadow-inner"
                >
                  <option value="" disabled className="bg-slate-950 text-slate-400">-- Chọn xe vận hành --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id} className="bg-slate-950 text-white">
                      {v.licensePlate} · {v.capacity} chỗ ({v.capacity <= 24 ? 'VIP Cabin' : v.capacity <= 34 ? 'VIP Limousine' : 'Giường Nằm'})
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Thời Gian Khởi Hành */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar size={14} className="text-emerald-400" />
                <span>Thời Gian Khởi Hành Dự Kiến</span>
              </label>
              <VietnameseDateInput
                required
                type="datetime-local"
                value={departureTime}
                onValueChange={setDepartureTime}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950/90 hover:bg-slate-900 border border-white/10 hover:border-white/20 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-xl text-white transition-all outline-none shadow-inner"
              />
            </div>

            {/* Giá Vé Thực Tế */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Tag size={14} className="text-amber-400" />
                <span>Giá Vé Thực Tế (VNĐ)</span>
              </label>
              <input
                required
                type="number"
                min="1"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950/90 hover:bg-slate-900 border border-white/10 hover:border-white/20 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-xl text-white transition-all outline-none shadow-inner"
                placeholder="VD: 250000"
              />
            </div>

            {/* Trạng Thái Vận Hành (nếu đang chỉnh sửa) */}
            {editingTrip && (
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity size={14} className="text-purple-400" />
                  <span>Trạng Thái Vận Hành</span>
                </label>
                <div className="relative">
                  <select
                    required
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    disabled={editingTrip.status === 'COMPLETED' || editingTrip.status === 'CANCELLED'}
                    className="w-full appearance-none pl-3.5 pr-10 py-2.5 text-sm bg-slate-950/90 hover:bg-slate-900 border border-white/10 hover:border-white/20 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-xl text-white transition-all cursor-pointer outline-none shadow-inner disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="PENDING" disabled={editingTrip.status === 'RUNNING' || editingTrip.status === 'COMPLETED' || editingTrip.status === 'CANCELLED'} className="bg-slate-950 text-amber-300">🟡 Chờ khởi hành</option>
                    <option value="RUNNING" disabled={editingTrip.status === 'COMPLETED' || editingTrip.status === 'CANCELLED'} className="bg-slate-950 text-cyan-300">🔵 Đang chạy trên tuyến</option>
                    <option value="COMPLETED" disabled={editingTrip.status === 'CANCELLED'} className="bg-slate-950 text-emerald-300">🟢 Đã hoàn tất</option>
                    <option value="CANCELLED" disabled={editingTrip.status === 'COMPLETED'} className="bg-slate-950 text-rose-300">🔴 Đã hủy chuyến</option>
                  </select>
                  <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>
            )}
          </div>

          <div className="pt-5 mt-4 flex justify-end space-x-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-slate-950 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl hover:from-cyan-400 hover:to-blue-500 transition-colors disabled:opacity-50 cursor-pointer shadow-lg shadow-cyan-500/20"
            >
              {isSubmitting ? 'Đang lưu...' : (editingTrip ? 'Lưu Thay Đổi' : 'Thêm Chuyến Xe')}
            </button>
          </div>
        </form>
      </FormModal>

      <PassengerManifestModal
        isOpen={Boolean(manifestTrip)}
        tripId={manifestTrip?.id || null}
        tripSummary={manifestTrip ? {
          departure: manifestTrip.route?.departureLocation || '',
          arrival: manifestTrip.route?.arrivalLocation || '',
          time: new Date(manifestTrip.departureTime).toLocaleTimeString('vi-VN'),
          licensePlate: manifestTrip.vehicle?.licensePlate || ''
        } : undefined}
        onClose={() => setManifestTrip(null)}
      />
    </div>
  );
};
