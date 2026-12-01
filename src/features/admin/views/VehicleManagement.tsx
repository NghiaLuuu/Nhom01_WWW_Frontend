import { useModal } from '../../../context/ModalContext';
import React, { useState, useEffect, useMemo } from 'react';
import { type Vehicle, type VehicleRequest, VehicleService } from '../api/vehicle.service';
import { DataTable, type Column } from '../../../components/DataTable';
import { FormModal } from '../../../components/FormModal';
import { AdminPageLayout } from '../../../components/AdminPageLayout';
import toast from 'react-hot-toast';
import { Plus, Car, Bus, Users, Search, ShieldCheck, Sparkles, Filter, Grid } from 'lucide-react';
import { VehicleSeatsModal } from '../components/VehicleSeatsModal';
import { useAuthStore } from '../../../store/useAuthStore';
import { hasAnyPermission } from '../constants/permissions';

export const VehicleManagement: React.FC = () => {
  const { confirm } = useModal();
  const { user: currentUser } = useAuthStore();
  const userRoles = currentUser?.roles || [];
  const canCreateVehicle = hasAnyPermission(userRoles, ['VEHICLE_CREATE', 'VEHICLE_MANAGE']);
  const canUpdateVehicle = hasAnyPermission(userRoles, ['VEHICLE_UPDATE', 'VEHICLE_MANAGE']);
  const canDeleteVehicle = hasAnyPermission(userRoles, ['VEHICLE_DELETE', 'VEHICLE_MANAGE']);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [seatsVehicle, setSeatsVehicle] = useState<Vehicle | null>(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [capacityFilter, setCapacityFilter] = useState<string>('ALL');

  // Form State
  const [licensePlate, setLicensePlate] = useState('');
  const [capacity, setCapacity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchVehicles = async () => {
    setIsLoading(true);
    try {
      const res = await VehicleService.getAll();
      if (res?.success && Array.isArray(res.data)) {
        setVehicles([...res.data].sort((a, b) => b.id - a.id));
      } else {
        setVehicles([]);
      }
    } catch (error) {
      console.error('Lỗi tải danh sách xe:', error);
      toast.error('Không thể kết nối đến máy chủ lấy danh sách xe.');
      setVehicles([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleOpenAdd = () => {
    setEditingVehicle(null);
    setLicensePlate('');
    setCapacity('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setLicensePlate(vehicle.licensePlate);
    setCapacity(vehicle.capacity.toString());
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: VehicleRequest = {
        licensePlate,
        capacity: Number(capacity)
      };

      if (editingVehicle) {
        await VehicleService.update(editingVehicle.id, payload);
        toast.success('Cập nhật thông tin xe thành công');
      } else {
        await VehicleService.create(payload);
        toast.success('Thêm phương tiện mới thành công');
      }
      setIsModalOpen(false);
      fetchVehicles();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi lưu xe');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (vehicle: Vehicle) => {
    const ok = await confirm({
      title: "Xóa xe",
      message: `Bạn có chắc chắn muốn xóa xe biển số ${vehicle.licensePlate} không? Hành động này không thể hoàn tác.`,
      type: "danger",
      confirmText: "Xóa xe",
      cancelText: "Hủy"
    });
    if (!ok) return;
    
    try {
      await VehicleService.delete(vehicle.id);
      toast.success('Xóa xe thành công');
      fetchVehicles();
    } catch (error: any) {
      const errorMsg = error.response?.data?.message;
      if (error.response?.status === 400 || error.response?.status === 409) {
        toast.error(errorMsg || 'Không thể xóa xe này vì đang được phân công cho chuyến xe hoạt động.');
      } else {
        toast.error('Có lỗi xảy ra khi xóa xe');
      }
    }
  };

  // Filtered vehicles
  const filteredVehicles = useMemo(() => {
    const q = (searchTerm || '').toLowerCase();
    return vehicles.filter((v) => {
      const matchSearch = !q || (v.licensePlate || '').toLowerCase().includes(q);
      const matchCapacity = capacityFilter === 'ALL' || (v.capacity !== undefined && v.capacity.toString() === capacityFilter);
      return matchSearch && matchCapacity;
    });
  }, [vehicles, searchTerm, capacityFilter]);

  // Metric stats
  const stats = useMemo(() => {
    const total = vehicles.length;
    const totalSeats = vehicles.reduce((acc, cur) => acc + cur.capacity, 0);
    const vipCabins = vehicles.filter(v => v.capacity <= 24).length;
    const avgCapacity = total > 0 ? Math.round(totalSeats / total) : 0;
    return { total, totalSeats, vipCabins, avgCapacity };
  }, [vehicles]);

  const columns: Column<Vehicle>[] = [
    { 
      header: 'Mã', 
      accessor: (row) => (
        <span className="font-mono font-bold text-cyan-300">#{row.id}</span>
      ), 
      width: '10%' 
    },
    { 
      header: 'Biển Số Xe', 
      accessor: (row) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
            <Bus size={15} />
          </div>
          <span className="font-mono font-bold text-white text-xs tracking-wider px-2 py-0.5 rounded bg-white/5 border border-white/10">
            {row.licensePlate}
          </span>
        </div>
      ), 
      width: '34%' 
    },
    { 
      header: 'Phân Hạng', 
      accessor: (row) => (
        <div className="flex items-center gap-1.5 text-xs whitespace-nowrap font-medium text-slate-300">
          <Sparkles size={13} className="text-amber-400 shrink-0" />
          <span>{row.capacity <= 24 ? 'Cabin VIP' : row.capacity <= 34 ? 'Limousine' : 'Giường nằm'}</span>
        </div>
      ), 
      width: '32%' 
    },
    { 
      header: 'Sức Chứa', 
      accessor: (row) => (
        <div className="font-mono font-bold text-cyan-300 text-right whitespace-nowrap text-xs">
          {row.capacity} chỗ
        </div>
      ),
      align: 'right',
      width: '24%'
    }
  ];

  const toolbarFilters = (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search Input */}
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm theo biển số xe..."
          className="w-56 sm:w-72 py-1.5 pl-8 pr-3 text-xs bg-slate-950 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none transition-colors"
        />
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      </div>

      {/* Capacity Filter */}
      <div className="relative">
        <select
          value={capacityFilter}
          onChange={(e) => setCapacityFilter(e.target.value)}
          className="py-1.5 pl-8 pr-6 text-xs bg-slate-950 border border-white/10 rounded-xl text-white focus:border-cyan-400 focus:outline-none transition-colors appearance-none cursor-pointer"
        >
          <option value="ALL">Tất cả hạng xe</option>
          <option value="22">VIP Cabin (22 chỗ)</option>
          <option value="24">VIP Cabin (24 chỗ)</option>
          <option value="34">Limousine (34 chỗ)</option>
          <option value="40">Giường nằm (40 chỗ)</option>
          <option value="45">Giường nằm (45 chỗ)</option>
        </select>
        <Filter size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      </div>
    </div>
  );

  const actionButton = (
    <button 
      onClick={handleOpenAdd}
      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
    >
      <Plus size={16} />
      <span>Thêm Xe Mới</span>
    </button>
  );

  return (
    <div className="space-y-6">
      
      {/* 4 Summary Stat Chips: 2 cols on laptop 1024, 4 cols on desktop xl */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Tổng Số Xe</div>
            <div className="text-2xl font-black text-white mt-1">{stats.total} xe</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Car size={20} />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Xe Cabin VIP (≤ 24 chỗ)</div>
            <div className="text-2xl font-black text-amber-300 mt-1">{stats.vipCabins} xe</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Tổng Số Chỗ Ngồi</div>
            <div className="text-2xl font-black text-cyan-300 mt-1">{stats.totalSeats} chỗ</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Users size={20} />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Sức Chứa Trung Bình</div>
            <div className="text-2xl font-black text-emerald-300 mt-1">{stats.avgCapacity} chỗ/xe</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck size={20} />
          </div>
        </div>
      </div>

      {/* Main Table Layout */}
      <AdminPageLayout actionButton={canCreateVehicle ? actionButton : undefined} filters={toolbarFilters}>
        <DataTable 
          data={filteredVehicles} 
          columns={columns} 
          isLoading={isLoading}
          onEdit={canUpdateVehicle ? handleOpenEdit : undefined}
          onDelete={canDeleteVehicle ? handleDelete : undefined}
          actions={(row: Vehicle) => (
            <button
              onClick={() => setSeatsVehicle(row)}
              className="p-1.5 rounded-lg text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer"
              title="Xem & Cấu Hình Sơ Đồ Ghế"
            >
              <Grid size={15} />
            </button>
          )}
          keyExtractor={(row) => row.id}
        />
      </AdminPageLayout>

      <FormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={editingVehicle ? "Cập Nhật Thông Tin Xe" : "Thêm Phương Tiện Mới"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Biển Số Xe</label>
            <input 
              required
              type="text"
              value={licensePlate}
              onChange={(e) => setLicensePlate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-white/10 rounded-xl focus:border-cyan-400 focus:outline-none text-white transition-colors"
              placeholder="VD: 51B-891.22"
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Số Chỗ Ngồi (Sức Chứa)</label>
            <input 
              required
              type="number"
              min="1"
              max="100"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-white/10 rounded-xl focus:border-cyan-400 focus:outline-none text-white transition-colors"
              placeholder="VD: 34"
            />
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
              {isSubmitting ? 'Đang lưu...' : (editingVehicle ? 'Lưu Thay Đổi' : 'Thêm Xe Mới')}
            </button>
          </div>
        </form>
      </FormModal>

      <VehicleSeatsModal
        isOpen={Boolean(seatsVehicle)}
        vehicle={seatsVehicle}
        onClose={() => setSeatsVehicle(null)}
        onSeatsUpdated={fetchVehicles}
      />

    </div>
  );
};
