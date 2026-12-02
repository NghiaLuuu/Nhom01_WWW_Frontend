import React, { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import { AuditLogService, type AuditLog, type PageResponse } from '../../../services/auditlog.service';
import { VietnameseDateInput } from '../../../components/VietnameseDateInput';
import { 
  Shield, 
  Clock, 
  Eye, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Activity, 
  RefreshCw, 
  Sparkles, 
  Layers, 
  Terminal,
  Calendar
} from 'lucide-react';

const ACTION_STYLES: Record<string, string> = {
  CREATE: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  UPDATE: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  DELETE: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
  LOGIN: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
};

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Thêm mới',
  UPDATE: 'Cập nhật',
  DELETE: 'Xóa',
  LOGIN: 'Đăng nhập',
};

const ENTITY_LABELS: Record<string, string> = {
  Trip: 'Chuyến xe',
  Booking: 'Đơn đặt vé',
  Route: 'Tuyến đường',
  UserSession: 'Phiên người dùng',
  Vehicle: 'Xe khách',
  Staff: 'Nhân viên',
  Customer: 'Khách hàng',
  User: 'Người dùng',
  Role: 'Vai trò & Quyền',
  Ticket: 'Vé xe',
  Seat: 'Ghế ngồi',
  CancelRequest: 'Yêu cầu hủy vé',
  CancellationRequest: 'Yêu cầu hủy vé',
  Payment: 'Thanh toán',
  Auth: 'Xác thực',
  AuditLog: 'Nhật ký hệ thống',
};

const getEntityLabel = (name?: string | null) => {
  if (!name) return 'Hệ thống';
  return ENTITY_LABELS[name] || name;
};

const PAGE_SIZE_OPTIONS = [10, 20, 50];

export const AuditLogManagement: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [entityNames, setEntityNames] = useState<string[]>(['Trip', 'Booking', 'Route', 'UserSession', 'Vehicle', 'Staff', 'Customer']);
  const [selectedEntity, setSelectedEntity] = useState<string>('');
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [emailSearchTerm, setEmailSearchTerm] = useState<string>('');
  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);
  const [isEmailDropdownOpen, setIsEmailDropdownOpen] = useState(false);
  const [pageSize, setPageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const fetchEntityNames = useCallback(async () => {
    try {
      const res = await AuditLogService.getEntityNames();
      if (res.success && res.data && res.data.length > 0) {
        setEntityNames(res.data);
      }
    } catch {
      // Keep initial entity list
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await AuditLogService.getAuditLogs(
        currentPage,
        pageSize,
        selectedEntity || undefined,
        userEmail || undefined,
        selectedAction || undefined,
        fromDate || undefined,
        toDate || undefined
      );
      if (res && res.success && res.data && Array.isArray(res.data.content)) {
        const pageData: PageResponse<AuditLog> = res.data;
        setLogs(pageData.content);
        setTotalPages(pageData.totalPages || 1);
        setTotalElements(pageData.totalElements || 0);
      } else {
        setLogs([]);
        setTotalPages(1);
        setTotalElements(0);
      }
    } catch (error) {
      console.error('Lỗi tải nhật ký hệ thống:', error);
      toast.error('Không thể kết nối đến máy chủ lấy nhật ký hệ thống.');
      setLogs([]);
      setTotalPages(1);
      setTotalElements(0);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, selectedEntity, userEmail, selectedAction, fromDate, toDate]);

  useEffect(() => {
    fetchEntityNames();
  }, [fetchEntityNames]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (!emailSearchTerm) {
      setEmailSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await AuditLogService.searchUserEmails(emailSearchTerm);
        if (res && res.success && res.data) {
          setEmailSuggestions(res.data);
          setIsEmailDropdownOpen(true);
        }
      } catch {
        setEmailSuggestions([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [emailSearchTerm]);

  const handleEntityChange = (value: string) => {
    setSelectedEntity(value);
    setCurrentPage(0);
  };

  const handleActionChange = (value: string) => {
    setSelectedAction(value);
    setCurrentPage(0);
  };

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    setCurrentPage(0);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
  };

  const renderJsonPreview = (data: Record<string, unknown> | null, isNew: boolean) => {
    if (!data) return <span className="text-slate-500 italic text-xs">Không có dữ liệu</span>;
    const entries = Object.entries(data);
    if (entries.length === 0) return <span className="text-slate-500 italic text-xs">Trống</span>;
    return (
      <div className="max-h-48 overflow-y-auto text-xs bg-slate-900 rounded-xl p-3 border border-slate-700/60 font-mono space-y-1">
        {entries.map(([key, val]) => (
          <div key={key} className="flex items-start gap-2 py-0.5">
            <span className="text-blue-400 font-medium whitespace-nowrap">{key}:</span>
            <span className={`${isNew ? 'text-emerald-400' : 'text-slate-300'} break-all`}>
              {val === null ? 'null' : typeof val === 'object' ? JSON.stringify(val) : String(val)}
            </span>
          </div>
        ))}
      </div>
    );
  };

  // Filter logs by selectedAction, date range, and search locally if fallback
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchAction = !selectedAction || log.action === selectedAction;
      const matchEntity = !selectedEntity || log.entityName === selectedEntity;
      const matchEmail = !userEmail || (log.userEmail && log.userEmail.toLowerCase().includes(userEmail.toLowerCase()));
      let matchDate = true;
      if (fromDate || toDate) {
        const d = log.createdAt ? new Date(log.createdAt) : null;
        if (!d || Number.isNaN(d.getTime())) {
          matchDate = false;
        } else {
          const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          if (fromDate && ymd < fromDate) matchDate = false;
          if (toDate && ymd > toDate) matchDate = false;
        }
      }
      return matchAction && matchEntity && matchEmail && matchDate;
    });
  }, [logs, selectedAction, selectedEntity, userEmail, fromDate, toDate]);

  // Dynamic KPI calculations
  const kpiStats = useMemo(() => {
    const total = totalElements || logs.length;
    const creates = logs.filter(l => l.action === 'CREATE').length;
    const updates = logs.filter(l => l.action === 'UPDATE').length;
    const security = logs.filter(l => l.action === 'LOGIN' || l.action === 'DELETE').length;
    return { total, creates, updates, security };
  }, [logs, totalElements]);

  const startRecord = filteredLogs.length > 0 ? currentPage * pageSize + 1 : 0;
  const endRecord = filteredLogs.length > 0
    ? Math.min(currentPage * pageSize + filteredLogs.length, totalElements || filteredLogs.length)
    : 0;

  return (
    <div className="space-y-6">
      
      {/* 4 Precision-Slate KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Tổng Nhật Ký</div>
            <div className="text-2xl font-bold text-white mt-1">{kpiStats.total} bản ghi</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Shield size={20} />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Thao Tác Tạo Mới</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{kpiStats.creates} bản ghi</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Thao Tác Cập Nhật</div>
            <div className="text-2xl font-bold text-blue-400 mt-1">{kpiStats.updates} bản ghi</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Activity size={20} />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Đăng Nhập & Xóa</div>
            <div className="text-2xl font-bold text-purple-400 mt-1">{kpiStats.security} bản ghi</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Terminal size={20} />
          </div>
        </div>
      </div>

      {/* Main Audit Log Container */}
      <div className="rounded-xl bg-slate-800 border border-slate-700 shadow-sm overflow-hidden">
        
        {/* Header & Filters Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-700 flex flex-wrap items-center justify-between gap-4 bg-slate-900/40">
          
          {/* Left: Search & Dropdowns */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Email Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Tìm theo email người dùng..."
                value={emailSearchTerm}
                onChange={(e) => {
                  setEmailSearchTerm(e.target.value);
                  if (e.target.value === '') {
                    setUserEmail('');
                    setCurrentPage(0);
                  }
                }}
                onFocus={() => { if (emailSuggestions.length > 0) setIsEmailDropdownOpen(true); }}
                onBlur={() => setTimeout(() => setIsEmailDropdownOpen(false), 200)}
                className="w-56 sm:w-64 py-1.5 pl-8 pr-3 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none transition-colors"
              />
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />

              {/* Autocomplete Dropdown */}
              {isEmailDropdownOpen && emailSuggestions.length > 0 && (
                <ul className="absolute z-20 w-full mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                  {emailSuggestions.map(email => (
                    <li
                      key={email}
                      onMouseDown={() => {
                        setEmailSearchTerm(email);
                        setUserEmail(email);
                        setIsEmailDropdownOpen(false);
                        setCurrentPage(0);
                      }}
                      className="px-3 py-2 text-xs cursor-pointer hover:bg-slate-800 text-slate-200 transition-colors"
                    >
                      {email}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Entity Filter */}
            <div className="relative">
              <select
                aria-label="Lọc theo đối tượng"
                value={selectedEntity}
                onChange={(e) => handleEntityChange(e.target.value)}
                className="py-1.5 px-3 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-100 focus:border-blue-500 focus:outline-none transition-colors appearance-none cursor-pointer"
              >
                <option value="">Tất cả đối tượng</option>
                {entityNames.map((name) => (
                  <option key={name} value={name}>{getEntityLabel(name)}</option>
                ))}
              </select>
            </div>

            {/* Action Filter */}
            <div className="relative">
              <select
                aria-label="Lọc theo hành động"
                value={selectedAction}
                onChange={(e) => handleActionChange(e.target.value)}
                className="py-1.5 px-3 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-100 focus:border-blue-500 focus:outline-none transition-colors appearance-none cursor-pointer"
              >
                <option value="">Tất cả hành động</option>
                <option value="CREATE">Thêm mới</option>
                <option value="UPDATE">Cập nhật</option>
                <option value="DELETE">Xóa</option>
                <option value="LOGIN">Đăng nhập</option>
              </select>
            </div>

            {/* Date Range Filter */}
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-400 shrink-0" />
              <div className="w-28">
                <VietnameseDateInput
                  value={fromDate}
                  onValueChange={(v) => { setFromDate(v); setCurrentPage(0); }}
                  ariaLabel="Nhật ký từ ngày"
                  placeholder="Từ ngày"
                  className="w-full py-1.5 px-2.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
              <span className="text-xs text-slate-500">–</span>
              <div className="w-28">
                <VietnameseDateInput
                  value={toDate}
                  min={fromDate || undefined}
                  onValueChange={(v) => { setToDate(v); setCurrentPage(0); }}
                  ariaLabel="Nhật ký đến ngày"
                  placeholder="Đến ngày"
                  className="w-full py-1.5 px-2.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-200"
                />
              </div>
            </div>

            {/* Page Size */}
            <div className="relative">
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="py-1.5 px-3 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-100 focus:border-blue-500 focus:outline-none transition-colors appearance-none cursor-pointer"
              >
                {PAGE_SIZE_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s} dòng</option>
                ))}
              </select>
            </div>

            {(selectedEntity || selectedAction || userEmail || emailSearchTerm || fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedEntity('');
                  setSelectedAction('');
                  setUserEmail('');
                  setEmailSearchTerm('');
                  setFromDate('');
                  setToDate('');
                  setCurrentPage(0);
                }}
                className="py-1.5 px-3 text-xs font-semibold rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              >
                Xóa lọc
              </button>
            )}
          </div>

          {/* Right: Refresh button */}
          <button 
            onClick={() => fetchLogs()}
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Làm mới nhật ký"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>

        {/* 5-Column High-Density Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-slate-300 font-semibold border-b border-slate-700 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-2.5 sm:px-3 py-2.5 whitespace-nowrap w-[24%]">Thời Gian & IP</th>
                <th className="px-2 sm:px-3 py-2.5 whitespace-nowrap w-[24%]">Người Thực Hiện</th>
                <th className="px-2 sm:px-3 py-2.5 whitespace-nowrap w-[24%]">Hành Động</th>
                <th className="px-2 sm:px-3 py-2.5 whitespace-nowrap w-[18%]">Endpoint</th>
                <th className="px-2 sm:px-3 py-2.5 whitespace-nowrap text-right w-[10%]">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="animate-spin text-blue-500" size={24} />
                      <span>Đang tải dữ liệu nhật ký hệ thống...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Layers className="text-slate-500" size={28} />
                      <span>Không tìm thấy bản ghi nhật ký phù hợp bộ lọc.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <React.Fragment key={log.id}>
                    <tr className="hover:bg-slate-700/30 transition-colors">
                      
                      {/* Cột 1: Thời Gian & IP */}
                      <td className="px-2.5 sm:px-3 py-2.5 whitespace-nowrap">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-[11px] text-white font-medium whitespace-nowrap">
                            <Clock size={11} className="text-blue-400 shrink-0" />
                            <span>{formatDate(log.createdAt)}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                            IP: {log.ipAddress || '127.0.0.1'}
                          </div>
                        </div>
                      </td>

                      {/* Cột 2: Người Thực Hiện */}
                      <td className="px-2 sm:px-3 py-2.5">
                        <div className="min-w-0 max-w-[150px]">
                          <div className="text-xs font-semibold text-white truncate" title={log.userEmail || 'Hệ thống'}>
                            {log.userEmail || <span className="italic text-slate-400">Hệ thống</span>}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            {log.userId ? `ID: ${log.userId.slice(0, 8)}` : 'Tự động hệ thống'}
                          </div>
                        </div>
                      </td>

                      {/* Cột 3: Hành Động & Đối Tượng */}
                      <td className="px-2 sm:px-3 py-2.5">
                        <div className="min-w-0 max-w-[165px]">
                          <div className="flex items-center gap-1">
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ${ACTION_STYLES[log.action] || 'bg-slate-700 text-slate-300'}`}>
                              {ACTION_LABELS[log.action] || log.action}
                            </span>
                            <span className="text-xs font-semibold text-blue-400 truncate" title={log.entityName || undefined}>
                              {getEntityLabel(log.entityName)}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono truncate mt-0.5">
                            #{log.entityId ? (log.entityId.length > 10 ? `${log.entityId.slice(0, 10)}...` : log.entityId) : 'GEN'}
                          </div>
                        </div>
                      </td>

                      {/* Cột 4: Endpoint */}
                      <td className="px-2 sm:px-3 py-2.5">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] text-slate-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700 truncate block max-w-[110px]" title={log.endpoint || ''}>
                            {log.endpoint || '/api/v1/resource'}
                          </span>
                        </div>
                      </td>

                      {/* Cột 5: Chi Tiết Button */}
                      <td className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}
                          className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                            expandedRow === log.id
                              ? 'bg-blue-600/20 text-blue-400 border-blue-500/40'
                              : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white hover:bg-slate-700'
                          }`}
                          title="Xem chi tiết dữ liệu thay đổi"
                        >
                          <Eye size={12} />
                        </button>
                      </td>
                    </tr>

                    {/* Diff Viewer */}
                    {expandedRow === log.id && (
                      <tr className="bg-slate-900/60 border-y border-slate-700">
                        <td colSpan={5} className="px-4 py-3.5">
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                                  <span>Dữ liệu trước thay đổi</span>
                                </div>
                                {renderJsonPreview(log.oldValues, false)}
                              </div>
                              <div>
                                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                  <span>Dữ liệu mới ghi nhận</span>
                                </div>
                                {renderJsonPreview(log.newValues, true)}
                              </div>
                            </div>
                            {log.userAgent && (
                              <div className="text-[10px] text-slate-400 font-mono bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700 truncate">
                                <span className="text-slate-300 font-medium">User Agent:</span> {log.userAgent}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Clean Slate Pagination Bar */}
        <div className="p-3.5 sm:p-4 border-t border-slate-700 flex flex-wrap items-center justify-between gap-3 bg-slate-900/40 text-xs text-slate-400">
          <div>
            Hiển thị <span className="font-semibold text-white">{startRecord}</span> - <span className="font-semibold text-white">{endRecord}</span> trong <span className="font-semibold text-blue-400">{filteredLogs.length}</span> bản ghi
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className="flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
            >
              <ChevronLeft size={13} /> Trước
            </button>
            
            <span className="px-2 font-mono text-blue-400 font-semibold">
              Trang {currentPage + 1} / {totalPages || 1}
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage >= totalPages - 1}
              className="flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
            >
              Sau <ChevronRight size={13} />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
