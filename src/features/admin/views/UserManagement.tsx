import { useModal } from '../../../context/ModalContext';
import React, { useState, useEffect, useMemo } from 'react';
import { type User, type StaffRequest, UserService } from '../api/user.service';
import { type Role, RoleService } from '../api/role.service';
import { DataTable, type Column } from '../../../components/DataTable';
import { FormModal } from '../../../components/FormModal';
import { AdminPageLayout } from '../../../components/AdminPageLayout';
import { useAuthStore } from '../../../store/useAuthStore';
import {
  PERMISSION_MODULES,
  ALL_GRANULAR_PERMISSION_CODES,
  VIEW_ONLY_PERMISSION_CODES,
  TICKET_STAFF_PRESET_CODES,
  normalizeToGranularPermissions,
  getPermissionLabel,
  hasAnyPermission,
  type PermissionModuleGroup,
} from '../constants/permissions';
import toast from 'react-hot-toast';
import {
  Plus,
  Users,
  UserCheck,
  Search,
  Shield,
  KeyRound,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  CheckSquare,
  Eye,
  RotateCcw,
} from 'lucide-react';

const ROLE_LABELS: Record<string, string> = {
  ROLE_ADMIN: 'Quản trị viên',
  ROLE_STAFF: 'Nhân viên',
  ROLE_CUSTOMER: 'Khách hàng',
};

const formatRoleLabel = (roleName?: string): string => {
  if (!roleName) return 'Nhân viên';
  return ROLE_LABELS[roleName] || roleName.replace(/^ROLE_/, '').replace(/_/g, ' ');
};

export const UserManagement: React.FC = () => {
  const { confirm } = useModal();
  const { user: currentUser } = useAuthStore();
  const userRoles = currentUser?.roles || [];

  const canViewStaff = hasAnyPermission(userRoles, ['STAFF_VIEW', 'STAFF_CREATE', 'STAFF_UPDATE', 'STAFF_DELETE', 'STAFF_MANAGE']);
  const canCreateStaff = hasAnyPermission(userRoles, ['STAFF_CREATE', 'STAFF_MANAGE']);
  const canUpdateStaff = hasAnyPermission(userRoles, ['STAFF_UPDATE', 'STAFF_MANAGE']);
  const canDeleteStaff = hasAnyPermission(userRoles, ['STAFF_DELETE', 'STAFF_UPDATE', 'STAFF_MANAGE']);

  const canViewCustomer = hasAnyPermission(userRoles, ['CUSTOMER_VIEW', 'CUSTOMER_UPDATE', 'CUSTOMER_DELETE', 'CUSTOMER_MANAGE']);
  const canUpdateCustomer = hasAnyPermission(userRoles, ['CUSTOMER_UPDATE', 'CUSTOMER_MANAGE']);
  const canDeleteCustomer = hasAnyPermission(userRoles, ['CUSTOMER_DELETE', 'CUSTOMER_UPDATE', 'CUSTOMER_MANAGE']);

  const [activeTab, setActiveTab] = useState<'STAFF' | 'CUSTOMER'>(canViewStaff ? 'STAFF' : 'CUSTOMER');
  const [staffs, setStaffs] = useState<User[]>([]);
  const [customers, setCustomers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);

  // Staff Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');

  useEffect(() => {
    if (activeTab === 'STAFF' && !canViewStaff && canViewCustomer) {
      setActiveTab('CUSTOMER');
    } else if (activeTab === 'CUSTOMER' && !canViewCustomer && canViewStaff) {
      setActiveTab('STAFF');
    }
  }, [activeTab, canViewStaff, canViewCustomer]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const [staffsRes, customersRes, rolesRes] = await Promise.all([
        canViewStaff ? UserService.getStaffs() : Promise.resolve({ success: true, data: [] as User[] }),
        canViewCustomer ? UserService.getCustomers() : Promise.resolve({ success: true, data: [] as User[] }),
        canViewStaff ? RoleService.getAll() : Promise.resolve({ success: true, data: [] as Role[] }),
      ]);
      setStaffs(staffsRes?.success && Array.isArray(staffsRes.data) ? staffsRes.data : []);
      setCustomers(customersRes?.success && Array.isArray(customersRes.data) ? customersRes.data : []);
      setRoles(rolesRes?.success && Array.isArray(rolesRes.data) ? rolesRes.data : []);
    } catch (error) {
      console.error('Lỗi tải dữ liệu người dùng:', error);
      toast.error('Không thể kết nối đến máy chủ lấy dữ liệu người dùng.');
      setStaffs([]);
      setCustomers([]);
      setRoles([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [canViewStaff, canViewCustomer]);

  const staffRoles = useMemo(
    () => roles.filter(r => r.name !== 'ROLE_CUSTOMER'),
    [roles]
  );

  const resolveStaffEffectivePermissions = (staff: User): string[] => {
    if (staff.role?.name === 'ROLE_ADMIN') {
      return [...ALL_GRANULAR_PERMISSION_CODES];
    }
    const customPerms = staff.permissions || [];
    if (customPerms.length > 0) {
      return normalizeToGranularPermissions(customPerms);
    }
    const rolePerms = staff.role?.permissions?.map((p: any) => p.code) || [];
    return normalizeToGranularPermissions(rolePerms);
  };

  const handleOpenAdd = () => {
    setEditingStaff(null);
    setFullName('');
    setEmail('');
    setSelectedPermissions([...VIEW_ONLY_PERMISSION_CODES]);
    const defaultStaffRole = staffRoles.find(r => r.name === 'ROLE_STAFF') || staffRoles[0];
    setSelectedRoleId(defaultStaffRole ? defaultStaffRole.id : '');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (staff: User) => {
    setEditingStaff(staff);
    setFullName(staff.fullName);
    setEmail(staff.email);
    setSelectedPermissions(resolveStaffEffectivePermissions(staff));
    const fallbackRole = staffRoles.find(r => r.name === 'ROLE_STAFF') || staffRoles[0];
    setSelectedRoleId(staff.role?.id || (fallbackRole ? fallbackRole.id : ''));
    setIsModalOpen(true);
  };

  const handleRoleChange = (roleId: number) => {
    setSelectedRoleId(roleId);
    const chosen = staffRoles.find(r => r.id === roleId);
    if (chosen?.name === 'ROLE_ADMIN') {
      setSelectedPermissions([...ALL_GRANULAR_PERMISSION_CODES]);
    }
  };

  const handleTogglePermission = (module: PermissionModuleGroup, permCode: string) => {
    const isSelected = selectedPermissions.includes(permCode);
    const viewCode = module.actions.view?.code;
    const isStandardCrudModule = module.id !== 'system';

    if (isSelected) {
      // Unchecking View on a CRUD module also unchecks Create/Update/Delete on that module
      if (isStandardCrudModule && viewCode && permCode === viewCode) {
        const modCodes = new Set(
          Object.values(module.actions)
            .filter(Boolean)
            .map(a => a!.code)
        );
        setSelectedPermissions(prev => prev.filter(p => !modCodes.has(p)));
      } else {
        setSelectedPermissions(prev => prev.filter(p => p !== permCode));
      }
    } else {
      // Checking Create/Update/Delete automatically grants View on that CRUD module
      const next = new Set([...selectedPermissions, permCode]);
      if (isStandardCrudModule && viewCode && permCode !== viewCode) {
        next.add(viewCode);
      }
      setSelectedPermissions(Array.from(next));
    }
  };

  const handleToggleModuleRow = (module: PermissionModuleGroup) => {
    const rowCodes = Object.values(module.actions)
      .filter(Boolean)
      .map(a => a!.code);
    const allChecked = rowCodes.every(code => selectedPermissions.includes(code));
    if (allChecked) {
      setSelectedPermissions(prev => prev.filter(code => !rowCodes.includes(code)));
    } else {
      setSelectedPermissions(prev => Array.from(new Set([...prev, ...rowCodes])));
    }
  };

  const handleSubmitStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      toast.error('Vui lòng nhập đầy đủ họ tên và email');
      return;
    }
    if (selectedPermissions.length === 0) {
      toast.error('Vui lòng chọn ít nhất một quyền chức năng');
      return;
    }
    setIsSubmitting(true);
    try {
      const payload: StaffRequest = {
        fullName: fullName.trim(),
        email: email.trim(),
        permissions: selectedPermissions,
        ...(selectedRoleId && { roleId: Number(selectedRoleId) })
      };

      if (editingStaff) {
        await UserService.updateStaff(editingStaff.id, payload);
        toast.success('Cập nhật nhân viên thành công');
      } else {
        await UserService.createStaff(payload);
        toast.success('Thêm nhân viên mới thành công (Mật khẩu mặc định: Vexe@123)');
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Có lỗi xảy ra khi lưu thông tin nhân viên');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: User, isStaff: boolean) => {
    if (isStaff && currentUser?.email && user.email?.toLowerCase() === currentUser.email.toLowerCase()) {
      toast.error('Bạn không thể tự khóa tài khoản đang đăng nhập!');
      return;
    }
    const newStatus = user.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      if (isStaff) {
        await UserService.updateStaffStatus(user.id, newStatus);
      } else {
        await UserService.updateCustomerStatus(user.id, newStatus);
      }
      toast.success(`Đã ${newStatus === 'ACTIVE' ? 'mở khóa' : 'khóa'} tài khoản ${user.fullName}`);
      fetchUsers();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Không thể cập nhật trạng thái tài khoản');
    }
  };

  const handleResetPassword = async (id: string, isStaff: boolean) => {
    const defaultPass = isStaff ? "Vexe@123" : "123456";
    const message = isStaff ? "nhân viên" : "khách hàng";
    const ok = await confirm({
      title: "Đặt lại mật khẩu",
      message: `Bạn có chắc chắn muốn reset mật khẩu ${message} này về mặc định (${defaultPass}) không?`,
      type: "warning",
      confirmText: "Đặt lại mật khẩu",
      cancelText: "Hủy"
    });
    if (ok) {
      try {
        if (isStaff) {
          await UserService.resetStaffPassword(id);
        } else {
          await UserService.resetCustomerPassword(id);
        }
        toast.success(`Đã reset mật khẩu về mặc định (${defaultPass})!`);
      } catch (error: any) {
        toast.error(error?.response?.data?.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.');
      }
    }
  };

  const staffColumns: Column<User>[] = [
    {
      header: 'Nhân Viên',
      accessor: (row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-medium text-blue-400 text-xs whitespace-nowrap">{row.staffCode ? `#${row.staffCode}` : '—'}</span>
            <span className="font-semibold text-white text-xs truncate">{row.fullName}</span>
          </div>
          <div className="text-[10px] text-slate-400 font-mono truncate">{row.email}</div>
        </div>
      ),
      width: '32%'
    },
    {
      header: 'Vai Trò',
      accessor: (row) => (
        <span className={`font-semibold text-xs whitespace-nowrap ${row.role?.name === 'ROLE_ADMIN' ? 'text-amber-400' : 'text-blue-400'}`}>
          {row.role?.name === 'ROLE_ADMIN' ? 'Quản Trị Viên' : 'Nhân Viên'}
        </span>
      ),
      width: '16%'
    },
    {
      header: 'Phân Quyền Chi Tiết',
      accessor: (row) => {
        const displayPerms = resolveStaffEffectivePermissions(row);
        const isFullAdmin = row.role?.name === 'ROLE_ADMIN' || displayPerms.length >= ALL_GRANULAR_PERMISSION_CODES.length;
        return (
          <div className="flex items-center gap-1.5 flex-wrap max-w-[240px]">
            {isFullAdmin ? (
              <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-[10px] font-semibold text-amber-300 whitespace-nowrap">
                Toàn quyền ({ALL_GRANULAR_PERMISSION_CODES.length} quyền)
              </span>
            ) : displayPerms.length > 0 ? (
              <>
                <span
                  className="px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[10px] font-medium text-blue-300 truncate max-w-[165px]"
                  title={displayPerms.map(getPermissionLabel).join('\n')}
                >
                  {getPermissionLabel(displayPerms[0])}
                </span>
                {displayPerms.length > 1 && (
                  <span
                    className="px-1.5 py-0.5 rounded bg-slate-700 border border-slate-600 text-[10px] text-slate-200 font-mono whitespace-nowrap"
                    title={displayPerms.map(getPermissionLabel).join('\n')}
                  >
                    +{displayPerms.length - 1} quyền
                  </span>
                )}
              </>
            ) : (
              <span className="text-slate-500 text-xs italic">Chưa cấp quyền</span>
            )}
          </div>
        );
      },
      width: '32%'
    },
    {
      header: 'Trạng Thái',
      accessor: (row) => (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap ${row.status === 'ACTIVE'
          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
          }`}>
          {row.status === 'ACTIVE' ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
          <span>{row.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}</span>
        </span>
      ),
      align: 'left',
      width: '20%'
    }
  ];

  const customerColumns: Column<User>[] = [
    {
      header: 'Khách Hàng',
      accessor: (row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-medium text-blue-400 text-xs whitespace-nowrap">#{row.id.slice(0, 6)}</span>
            <span className="font-semibold text-white text-xs truncate">{row.fullName}</span>
          </div>
          <div className="text-[10px] text-slate-400 font-mono truncate">{row.email}</div>
        </div>
      ),
      width: '45%'
    },
    {
      header: 'Số Điện Thoại',
      accessor: (row) => (
        <span className="text-xs font-mono text-slate-300 whitespace-nowrap">
          {(row as any).phoneNumber || '—'}
        </span>
      ),
      width: '30%'
    },
    {
      header: 'Trạng Thái',
      accessor: (row) => (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap ${row.status === 'ACTIVE'
          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
          }`}>
          {row.status === 'ACTIVE' ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
          <span>{row.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}</span>
        </span>
      ),
      align: 'left',
      width: '25%'
    }
  ];

  const currentData = activeTab === 'STAFF' ? staffs : customers;
  const filteredData = currentData.filter(user => {
    const q = (searchQuery || '').toLowerCase();
    const name = (user.fullName || '').toLowerCase();
    const email = (user.email || '').toLowerCase();
    const staffCode = (user.staffCode || '').toLowerCase();
    const matchesSearch = !q || name.includes(q) || email.includes(q) || staffCode.includes(q);
    const matchesStatus = statusFilter === 'ALL' || user.status === statusFilter;
    const matchesRole = activeTab !== 'STAFF' || roleFilter === 'ALL' || user.role?.name === roleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  // Summary stats
  const stats = useMemo(() => {
    const totalStaff = staffs.length;
    const totalCust = customers.length;
    const totalAll = totalStaff + totalCust;
    const activeStaff = staffs.filter(s => s.status === 'ACTIVE').length;
    const activeCust = customers.filter(c => c.status === 'ACTIVE').length;
    const activeRate = totalAll > 0 ? (((activeStaff + activeCust) / totalAll) * 100).toFixed(1) : '0.0';
    return { totalStaff, totalCust, activeStaff, totalAll, activeRate };
  }, [staffs, customers]);

  const selectedRoleObj = staffRoles.find(r => r.id === selectedRoleId);
  const isEditingAdminRole = selectedRoleObj?.name === 'ROLE_ADMIN';

  const filterContent = (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search Input */}
      <div className="relative">
        <input
          type="text"
          placeholder="Tìm theo tên, email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-56 sm:w-72 py-1.5 pl-8 pr-3 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
        />
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      </div>

      {/* Status Filter */}
      <div className="relative">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="py-1.5 px-3 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-100 focus:border-blue-500 focus:outline-none transition-colors appearance-none cursor-pointer"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Đã khóa</option>
        </select>
      </div>

      {/* Role Filter (Staff tab) */}
      {activeTab === 'STAFF' && (
        <div className="relative">
          <select
            aria-label="Lọc theo vai trò"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="py-1.5 px-3 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-100 focus:border-blue-500 focus:outline-none transition-colors appearance-none cursor-pointer"
          >
            <option value="ALL">Tất cả vai trò</option>
            {staffRoles.map((r) => (
              <option key={r.id} value={r.name}>{formatRoleLabel(r.name)}</option>
            ))}
          </select>
        </div>
      )}

      {(searchQuery || statusFilter !== 'ALL' || (activeTab === 'STAFF' && roleFilter !== 'ALL')) && (
        <button
          type="button"
          onClick={() => {
            setSearchQuery('');
            setStatusFilter('ALL');
            setRoleFilter('ALL');
          }}
          className="py-1.5 px-3 text-xs font-semibold rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
        >
          Xóa lọc
        </button>
      )}
    </div>
  );

  const actionButton = activeTab === 'STAFF' && canCreateStaff ? (
    <button
      onClick={handleOpenAdd}
      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
    >
      <Plus size={16} />
      <span>Thêm Nhân Viên</span>
    </button>
  ) : null;

  return (
    <div className="space-y-6">
      {/* 4 Summary Stat Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Tổng Tài Khoản</div>
            <div className="text-2xl font-bold text-white mt-1">{stats.totalAll} tài khoản</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Users size={20} />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Nhân Viên</div>
            <div className="text-2xl font-bold text-blue-400 mt-1">{stats.totalStaff} nhân viên</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Khách Hàng</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{stats.totalCust} khách hàng</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Tỷ Lệ Hoạt Động</div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{stats.activeRate}%</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Shield size={20} />
          </div>
        </div>
      </div>

      {/* Main Table Layout */}
      <AdminPageLayout filters={filterContent} actionButton={actionButton}>
        {/* Custom Clean Tabs */}
        <div className="flex items-center border-b border-slate-700 px-4 bg-slate-900/40">
          {canViewStaff && (
            <button
              onClick={() => setActiveTab('STAFF')}
              className={`flex items-center space-x-2 px-5 py-3 border-b-2 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'STAFF'
                ? 'border-blue-500 text-blue-400 bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
            >
              <UserCheck size={15} />
              <span>Danh Sách Nhân Viên ({staffs.length})</span>
            </button>
          )}
          {canViewCustomer && (
            <button
              onClick={() => setActiveTab('CUSTOMER')}
              className={`flex items-center space-x-2 px-5 py-3 border-b-2 text-xs font-semibold transition-colors cursor-pointer ${activeTab === 'CUSTOMER'
                ? 'border-blue-500 text-blue-400 bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
            >
              <Users size={15} />
              <span>Danh Sách Khách Hàng ({customers.length})</span>
            </button>
          )}
        </div>

        <DataTable
          key={activeTab}
          data={filteredData}
          columns={activeTab === 'STAFF' ? staffColumns : customerColumns}
          isLoading={isLoading}
          onEdit={activeTab === 'STAFF' && canUpdateStaff ? handleOpenEdit : undefined}
          actions={
            (activeTab === 'STAFF' ? (canDeleteStaff || canUpdateStaff) : (canDeleteCustomer || canUpdateCustomer))
              ? (row) => {
                  const isStaffTab = activeTab === 'STAFF';
                  const isSelf = isStaffTab && Boolean(currentUser?.email) && row.email?.toLowerCase() === currentUser?.email?.toLowerCase();
                  const canToggleThis = isStaffTab ? canDeleteStaff : canDeleteCustomer;
                  const canResetThis = isStaffTab ? canUpdateStaff : canUpdateCustomer;
                  return (
                    <>
                      {canToggleThis && (
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleStatus(row, isStaffTab)}
                          className={`p-1.5 rounded-md text-[10px] font-bold border transition-colors ${isSelf ? 'opacity-40 cursor-not-allowed text-slate-500 border-slate-700' : row.status === 'ACTIVE'
                            ? 'cursor-pointer text-rose-400 border-rose-500/20 hover:bg-rose-500/10'
                            : 'cursor-pointer text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/10'
                            }`}
                          title={isSelf ? 'Không thể tự khóa tài khoản đang đăng nhập' : row.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                        >
                          {row.status === 'ACTIVE' ? <Lock size={13} /> : <Unlock size={13} />}
                        </button>
                      )}
                      {canResetThis && (
                        <button
                          type="button"
                          onClick={() => handleResetPassword(row.id, isStaffTab)}
                          className="p-1.5 rounded-md text-[10px] font-bold text-blue-400 border border-blue-500/20 hover:bg-blue-500/10 transition-colors cursor-pointer"
                          title="Reset mật khẩu về mặc định"
                        >
                          <KeyRound size={13} />
                        </button>
                      )}
                    </>
                  );
                }
              : undefined
          }
          keyExtractor={(row) => row.id}
        />

        {/* Wide Modal for Granular CRUD RBAC Matrix */}
        <FormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingStaff ? "Cập Nhật Thông Tin & Phân Quyền Chi Tiết" : "Thêm Nhân Viên & Phân Quyền Chi Tiết"}
          maxWidth="max-w-4xl"
        >
          <form onSubmit={handleSubmitStaff} className="space-y-5">
            {/* Staff Basic Info Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Họ & Tên</label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-900 border border-slate-700 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none text-white transition-colors"
                  placeholder="VD: Nguyễn Văn A"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Email Đăng Nhập</label>
                <input
                  required
                  type="email"
                  value={email}
                  disabled={!!editingStaff}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-900 border border-slate-700 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none text-white transition-colors disabled:opacity-50"
                  placeholder="VD: nva@vexe.vn"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">Vai Trò Hệ Thống</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => handleRoleChange(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-900 border border-slate-700 rounded-xl focus:border-blue-500 focus:outline-none text-white transition-colors cursor-pointer"
                >
                  {staffRoles.map(r => (
                    <option key={r.id} value={r.id} className="bg-slate-900 text-white">
                      {r.name === 'ROLE_ADMIN' ? 'Quản trị viên' : r.name === 'ROLE_STAFF' ? 'Nhân viên điều phối' : formatRoleLabel(r.name)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Granular CRUD Matrix Section */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider">
                    Ma Trận Phân Quyền Chi Tiết (CRUD)
                  </label>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Chọn chính xác từng hành động (Xem, Tạo mới, Cập nhật, Xóa) cho từng phân hệ.
                  </p>
                </div>

                {/* Preset Quick-Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-blue-300 mr-1">
                    {selectedPermissions.length}/{ALL_GRANULAR_PERMISSION_CODES.length} quyền
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPermissions([...ALL_GRANULAR_PERMISSION_CODES])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-300 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    <CheckSquare size={12} /> Chọn tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPermissions([...VIEW_ONLY_PERMISSION_CODES])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    <Eye size={12} /> Chỉ xem
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPermissions([...TICKET_STAFF_PRESET_CODES])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    Bán vé / Điều phối
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPermissions([])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-700/70 hover:bg-slate-600 border border-slate-600 text-slate-300 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    <RotateCcw size={12} /> Bỏ chọn
                  </button>
                </div>
              </div>

              {isEditingAdminRole && (
                <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
                  Tài khoản mang vai trò <strong>Quản Trị Viên (ROLE_ADMIN)</strong> luôn có toàn quyền truy cập hệ thống. Để phân quyền giới hạn theo từng hành động CRUD, hãy chọn vai trò <strong>Nhân Viên Điều Phối (ROLE_STAFF)</strong>.
                </div>
              )}

              {/* Matrix Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-700 bg-slate-900/70">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-300 border-b border-slate-700 uppercase text-[11px] tracking-wider">
                      <th className="py-2.5 px-3.5 w-[32%]">Phân Hệ Chức Năng</th>
                      <th className="py-2.5 px-2.5 text-center w-[14%]">Xem</th>
                      <th className="py-2.5 px-2.5 text-center w-[15%]">Tạo mới</th>
                      <th className="py-2.5 px-2.5 text-center w-[15%]">Cập nhật</th>
                      <th className="py-2.5 px-2.5 text-center w-[15%]">Xóa / Khác</th>
                      <th className="py-2.5 px-2.5 text-center w-[9%]">Cả dòng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {PERMISSION_MODULES.map((mod) => {
                      const rowCodes = Object.values(mod.actions)
                        .filter(Boolean)
                        .map(a => a!.code);
                      const allRowChecked = rowCodes.length > 0 && rowCodes.every(c => selectedPermissions.includes(c));
                      const actionCols: Array<'view' | 'create' | 'update' | 'delete'> = ['view', 'create', 'update', 'delete'];

                      return (
                        <tr key={mod.id} className="hover:bg-slate-800/50 transition-colors">
                          <td className="py-2.5 px-3.5">
                            <div className="font-semibold text-white">{mod.moduleName}</div>
                            <div className="text-[11px] text-slate-400">{mod.description}</div>
                          </td>
                          {actionCols.map((colKey) => {
                            const cell = mod.actions[colKey];
                            if (!cell) {
                              return (
                                <td key={colKey} className="py-2.5 px-2 text-center text-slate-600 select-none">
                                  —
                                </td>
                              );
                            }
                            const checked = selectedPermissions.includes(cell.code);
                            return (
                              <td key={colKey} className="py-2.5 px-2 text-center">
                                <label className="inline-flex flex-col items-center gap-1 cursor-pointer group">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleTogglePermission(mod, cell.code)}
                                    className="w-4 h-4 rounded border-slate-600 bg-slate-950 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                  />
                                  <span className={`text-[10px] leading-tight transition-colors ${checked ? 'text-blue-300 font-medium' : 'text-slate-400 group-hover:text-slate-200'}`}>
                                    {cell.label}
                                  </span>
                                </label>
                              </td>
                            );
                          })}
                          <td className="py-2.5 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={allRowChecked}
                              onChange={() => handleToggleModuleRow(mod)}
                              title={`Chọn hoặc bỏ tất cả quyền của ${mod.moduleName}`}
                              className="w-4 h-4 rounded border-slate-600 bg-slate-950 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between border-t border-slate-700">
              <p className="text-[11px] text-slate-400">
                * Quyền có hiệu lực ngay trên API Backend sau khi lưu. Nhân viên đăng nhập lại để cập nhật thanh menu.
              </p>
              <div className="flex items-center space-x-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-300 bg-slate-700 border border-slate-600 rounded-xl hover:bg-slate-600 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-500 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {isSubmitting ? 'Đang lưu...' : (editingStaff ? 'Lưu Thay Đổi' : 'Thêm Nhân Viên')}
                </button>
              </div>
            </div>
          </form>
        </FormModal>
      </AdminPageLayout>
    </div>
  );
};
