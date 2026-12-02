import { VietnameseDateInput } from '../../../components/VietnameseDateInput';
import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { ProfileService } from '../../../services/profile.service';
import {
  ALL_GRANULAR_PERMISSION_CODES,
  getPermissionLabel,
  normalizeToGranularPermissions,
} from '../constants/permissions';
import toast from 'react-hot-toast';
import {
  User,
  Mail,
  KeyRound,
  UserCircle,
  Briefcase,
  MapPin,
  ShieldCheck,
  Laptop,
  CheckCircle2,
  Lock,
  Sparkles,
  Smartphone,
  Save,
  Radio
} from 'lucide-react';

export const AdminProfilePage: React.FC = () => {
  const { user, setUser } = useAuthStore();

  // Tabs
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'PASSWORD' | 'SESSIONS'>('PROFILE');

  // Password change state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Profile update state
  const [profileData, setProfileData] = useState<any>(user);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState((user as any)?.phoneNumber || '');
  const [dateOfBirth, setDateOfBirth] = useState((user as any)?.dateOfBirth ? String((user as any).dateOfBirth).split('T')[0] : '');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const res = await ProfileService.getProfile();
        if (active && res?.success && res.data) {
          const p = res.data;
          setProfileData(p);
          setFullName(p.fullName || '');
          setPhoneNumber(p.phoneNumber || '');
          setDateOfBirth(p.dateOfBirth ? String(p.dateOfBirth).split('T')[0] : '');
          setUser(p);
        }
      } catch (error) {
        console.error('Không thể tải hồ sơ quản trị viên:', error);
      }
    };
    void loadProfile();
    return () => { active = false; };
  }, []);

  const displayName = profileData?.fullName || user?.fullName || 'Quản Trị Viên';
  const displayEmail = profileData?.email || user?.email || '';
  const rawRoleName = profileData?.role?.name || (user as any)?.role?.name || (user as any)?.roles?.[0] || 'ROLE_STAFF';
  const isAdminRole = rawRoleName === 'ROLE_ADMIN' || (user?.roles || []).includes('ROLE_ADMIN');
  const displayRole = isAdminRole ? 'Quản trị viên' : rawRoleName === 'ROLE_STAFF' ? 'Nhân viên' : rawRoleName.replace('ROLE_', '');
  const displayStation = profileData?.workStation || (user as any)?.workStation || 'Chưa cập nhật';
  const displayStaffCode = profileData?.staffCode || (user as any)?.staffCode || '—';
  const displayStatus = profileData?.status || 'ACTIVE';
  const displayHireDate = profileData?.hireDate
    ? new Date(profileData.hireDate).toLocaleDateString('vi-VN')
    : '—';
  const currentBrowserInfo = (() => {
    if (typeof navigator === 'undefined') return 'Trình duyệt web';
    const ua = navigator.userAgent;
    const browser = ua.includes('Edg/')
      ? 'Microsoft Edge'
      : ua.includes('Chrome/')
      ? 'Google Chrome'
      : ua.includes('Firefox/')
      ? 'Mozilla Firefox'
      : ua.includes('Safari/')
      ? 'Safari'
      : 'Trình duyệt web';
    const os = ua.includes('Windows')
      ? 'Windows'
      : ua.includes('Mac OS')
      ? 'macOS'
      : ua.includes('Linux')
      ? 'Linux'
      : 'Thiết bị hiện tại';
    return `${browser} trên ${os}`;
  })();
  const currentHost = typeof window !== 'undefined' ? window.location.host : '—';
  const grantedPermissions = isAdminRole
    ? ALL_GRANULAR_PERMISSION_CODES
    : normalizeToGranularPermissions(
        (profileData?.permissions && profileData.permissions.length > 0)
          ? profileData.permissions
          : (profileData?.role?.permissions || user?.roles || [])
      );

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    setIsUpdatingPassword(true);
    try {
      await ProfileService.updatePassword({ oldPassword, newPassword });
      toast.success('Đổi mật khẩu thành công!');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi đổi mật khẩu');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Họ và tên không được để trống');
      return;
    }
    setIsUpdatingProfile(true);
    try {
      const res = await ProfileService.updateProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim() || null,
        dateOfBirth: dateOfBirth || null,
      });
      toast.success('Cập nhật hồ sơ thành công!');
      if (res?.data) {
        setProfileData(res.data);
        setFullName(res.data.fullName || fullName.trim());
        setPhoneNumber(res.data.phoneNumber || '');
        setDateOfBirth(res.data.dateOfBirth ? String(res.data.dateOfBirth).split('T')[0] : '');
        setUser(res.data);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi cập nhật hồ sơ');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Header / Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-widest mb-1.5">
            <ShieldCheck size={14} className="text-blue-400" />
            <span>Tài Khoản Quản Trị</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            Hồ Sơ Cá Nhân
            <span className="text-xs font-mono font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full">
              {displayStaffCode}
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Xem và cập nhật thông tin cá nhân, mật khẩu đăng nhập và quyền truy cập của tài khoản.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <Radio size={14} />
            <span>{displayStatus === 'ACTIVE' ? 'Đang hoạt động' : 'Đã khóa'}</span>
          </div>
        </div>
      </div>

      {/* Hero Profile Overview Card */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <User size={36} />
            </div>
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-slate-800 rounded-full" title="Trực tuyến" />
          </div>

          {/* User Essential Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold text-white tracking-wide">{displayName}</h2>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-blue-500/10 border border-blue-500/20 text-blue-400 uppercase tracking-wider">
                {displayRole}
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium bg-slate-900 border border-slate-700 text-slate-300">
                {displayStaffCode}
              </span>
            </div>

            {/* Quick Metadata Grid - 3 items */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
              <div className="flex items-center gap-2.5 text-xs text-slate-300 bg-slate-900/60 border border-slate-700/60 px-3 py-2 rounded-xl">
                <Mail size={15} className="text-blue-400 shrink-0" />
                <span className="font-mono">{displayEmail}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-300 bg-slate-900/60 border border-slate-700/60 px-3 py-2 rounded-xl">
                <MapPin size={15} className="text-blue-400 shrink-0" />
                <span>{displayStation}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-300 bg-slate-900/60 border border-slate-700/60 px-3 py-2 rounded-xl sm:col-span-2 lg:col-span-1">
                <Briefcase size={15} className="text-blue-400 shrink-0" />
                <span>Quyền: <strong className="text-white">{isAdminRole ? 'Toàn Quyền Quản Trị' : 'Nhân Viên Điều Phối'}</strong></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Slate Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-700 pb-2">
        <button
          onClick={() => setActiveTab('PROFILE')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer ${
            activeTab === 'PROFILE'
              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
          }`}
        >
          <UserCircle size={16} />
          <span>Thông Tin Cá Nhân</span>
        </button>

        <button
          onClick={() => setActiveTab('PASSWORD')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer ${
            activeTab === 'PASSWORD'
              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
          }`}
        >
          <KeyRound size={16} />
          <span>Bảo Mật & Mật Khẩu</span>
        </button>

        <button
          onClick={() => setActiveTab('SESSIONS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer ${
            activeTab === 'SESSIONS'
              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
          }`}
        >
          <Laptop size={16} />
          <span>Phiên Đăng Nhập</span>
        </button>
      </div>

      {/* Tab 1: Profile Information */}
      {activeTab === 'PROFILE' && (
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="w-full lg:w-2/3 bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-700 mb-6">
              <div>
                <h3 className="text-base font-bold text-white">Chỉnh Sửa Thông Tin Cá Nhân</h3>
                <p className="text-xs text-slate-400 mt-0.5">Cập nhật họ tên, số điện thoại và ngày sinh của tài khoản</p>
              </div>
              <Sparkles size={18} className="text-blue-400" />
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Họ và Tên Nhân Viên
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-medium"
                  placeholder="Nhập họ và tên đầy đủ"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                    Số Điện Thoại Liên Hệ
                  </label>
                  <div className="relative">
                    <Smartphone size={16} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-mono"
                      placeholder="09xx xxx xxx"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                    Ngày Tháng Năm Sinh
                  </label>
                  <VietnameseDateInput
                    
                    value={dateOfBirth}
                    onValueChange={setDateOfBirth}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Địa Chỉ Email Đăng Nhập
                  </label>
                  <input
                    type="text"
                    disabled
                    value={displayEmail}
                    className="w-full bg-slate-900/40 border border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-400 cursor-not-allowed font-mono"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Email đăng nhập không thể tự chỉnh sửa</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Nơi Làm Việc
                  </label>
                  <input
                    type="text"
                    disabled
                    value={displayStation}
                    className="w-full bg-slate-900/40 border border-slate-700/60 rounded-xl px-4 py-2.5 text-sm text-slate-400 cursor-not-allowed"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Thông tin do quản trị viên cập nhật</p>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save size={16} />
                  <span>{isUpdatingProfile ? 'Đang Lưu...' : 'Lưu Thay Đổi'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Side Info Cards */}
          <div className="w-full lg:w-1/3 space-y-5">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-2 mb-3">
                <ShieldCheck size={16} />
                <span>Quyền Hạn Được Cấp ({grantedPermissions.length})</span>
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/60">
                  <span className="text-slate-400">Vai trò hệ thống</span>
                  <span className="text-blue-400 font-semibold font-mono">{isAdminRole ? 'ROLE_ADMIN' : 'ROLE_STAFF'}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/60">
                  <span className="text-slate-400">Phạm vi quyền</span>
                  <span className="text-emerald-400 font-semibold">
                    {isAdminRole ? 'Toàn quyền hệ thống' : `${grantedPermissions.length} quyền chi tiết`}
                  </span>
                </div>
                {!isAdminRole && grantedPermissions.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/60 flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                    {grantedPermissions.map(code => (
                      <span key={code} className="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-300">
                        {getPermissionLabel(code)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 mb-3">
                <CheckCircle2 size={16} className="text-emerald-400" />
                <span>Thông Tin Tài Khoản</span>
              </h4>
              <div className="space-y-2 text-xs text-slate-300">
                <p className="flex items-center justify-between">
                  <span className="text-slate-400">Trạng thái:</span>
                  <strong className={displayStatus === 'ACTIVE' ? 'text-emerald-400' : 'text-rose-400'}>
                    {displayStatus === 'ACTIVE' ? 'Đang hoạt động' : 'Đã khóa'}
                  </strong>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-slate-400">Mã nhân sự:</span>
                  <strong className="font-mono text-white">{displayStaffCode}</strong>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-slate-400">Ngày vào làm:</span>
                  <strong className="font-mono text-white">{displayHireDate}</strong>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Password & Security */}
      {activeTab === 'PASSWORD' && (
        <div className="max-w-2xl bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-700 mb-6">
            <div>
              <h3 className="text-base font-bold text-white">Đổi Mật Khẩu Đăng Nhập</h3>
              <p className="text-xs text-slate-400 mt-0.5">Bảo vệ tài khoản quản trị bằng việc đổi mật khẩu định kỳ 90 ngày</p>
            </div>
            <Lock size={18} className="text-blue-400" />
          </div>

          <form onSubmit={handleChangePassword} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Mật Khẩu Hiện Tại
              </label>
              <input
                type="password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-mono"
                placeholder="Nhập mật khẩu đang sử dụng"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Mật Khẩu Mới
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-mono"
                  placeholder="Tối thiểu 6 ký tự"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Xác Nhận Mật Khẩu Mới
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors font-mono"
                  placeholder="Nhập lại mật khẩu mới"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60 space-y-2 text-xs text-slate-400">
              <p className="font-semibold text-slate-300">Lưu ý đặt mật khẩu:</p>
              <ul className="list-disc list-inside space-y-1 text-slate-400">
                <li>Tối thiểu 6 ký tự (khuyến nghị từ 8 ký tự trở lên).</li>
                <li>Nên kết hợp chữ hoa, chữ thường, chữ số và ký tự đặc biệt.</li>
                <li>Không chia sẻ mật khẩu tài khoản quản trị cho người khác.</li>
              </ul>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
              >
                <KeyRound size={16} />
                <span>{isUpdatingPassword ? 'Đang Xử Lý...' : 'Cập Nhật Mật Khẩu'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: Current Browser Session */}
      {activeTab === 'SESSIONS' && (
        <div className="space-y-6">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-sm">
            <h3 className="text-base font-bold text-white mb-2">Phiên Đăng Nhập Hiện Tại</h3>
            <p className="text-xs text-slate-400 mb-6">Thông tin trình duyệt đang sử dụng để truy cập hệ thống quản lý</p>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                    <Laptop size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-white">{currentBrowserInfo}</h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        Phiên hiện tại
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs text-slate-400 mt-1 font-mono flex-wrap">
                      <span>Máy chủ: {currentHost}</span>
                      <span>•</span>
                      <span>Tài khoản: {displayEmail}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
                    Đã xác thực JWT
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
