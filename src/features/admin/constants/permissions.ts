export type PermissionActionKey = 'view' | 'create' | 'update' | 'delete';

export interface PermissionCell {
  code: string;
  label: string;
  hint?: string;
}

export interface PermissionModuleGroup {
  id: string;
  moduleName: string;
  description: string;
  actions: Partial<Record<PermissionActionKey, PermissionCell>>;
}

export const PERMISSION_MODULES: PermissionModuleGroup[] = [
  {
    id: 'trips',
    moduleName: 'Chuyến xe',
    description: 'Lịch trình khởi hành, giá vé & trạng thái chuyến',
    actions: {
      view: { code: 'TRIP_VIEW', label: 'Xem' },
      create: { code: 'TRIP_CREATE', label: 'Tạo mới' },
      update: { code: 'TRIP_UPDATE', label: 'Cập nhật' },
      delete: { code: 'TRIP_DELETE', label: 'Xóa' },
    },
  },
  {
    id: 'routes',
    moduleName: 'Tuyến đường',
    description: 'Điểm đi, điểm đến, cự ly & giá cơ bản',
    actions: {
      view: { code: 'ROUTE_VIEW', label: 'Xem' },
      create: { code: 'ROUTE_CREATE', label: 'Tạo mới' },
      update: { code: 'ROUTE_UPDATE', label: 'Cập nhật' },
      delete: { code: 'ROUTE_DELETE', label: 'Xóa' },
    },
  },
  {
    id: 'vehicles',
    moduleName: 'Xe & Tài xế',
    description: 'Biển số xe, sức chứa & sơ đồ ghế',
    actions: {
      view: { code: 'VEHICLE_VIEW', label: 'Xem' },
      create: { code: 'VEHICLE_CREATE', label: 'Tạo mới' },
      update: { code: 'VEHICLE_UPDATE', label: 'Cập nhật' },
      delete: { code: 'VEHICLE_DELETE', label: 'Xóa' },
    },
  },
  {
    id: 'tickets',
    moduleName: 'Đơn đặt vé & Vé',
    description: 'Tra cứu đơn, bán tại quầy (POS), soát vé & hủy vé',
    actions: {
      view: { code: 'TICKET_VIEW', label: 'Xem' },
      create: { code: 'TICKET_CREATE', label: 'Bán tại quầy', hint: 'POS' },
      update: { code: 'TICKET_UPDATE', label: 'Soát / Đổi ghế', hint: 'Sửa' },
      delete: { code: 'TICKET_DELETE', label: 'Hủy / No-show', hint: 'Hủy' },
    },
  },
  {
    id: 'staffs',
    moduleName: 'Tài khoản nhân viên',
    description: 'Danh sách cán bộ, tạo mới, phân quyền & khóa',
    actions: {
      view: { code: 'STAFF_VIEW', label: 'Xem' },
      create: { code: 'STAFF_CREATE', label: 'Tạo mới' },
      update: { code: 'STAFF_UPDATE', label: 'Sửa / Reset MK' },
      delete: { code: 'STAFF_DELETE', label: 'Khóa / Mở khóa' },
    },
  },
  {
    id: 'customers',
    moduleName: 'Khách hàng thành viên',
    description: 'Tra cứu khách hàng, đặt lại mật khẩu & khóa',
    actions: {
      view: { code: 'CUSTOMER_VIEW', label: 'Xem' },
      update: { code: 'CUSTOMER_UPDATE', label: 'Reset MK' },
      delete: { code: 'CUSTOMER_DELETE', label: 'Khóa / Mở khóa' },
    },
  },
  {
    id: 'reports',
    moduleName: 'Báo cáo & Thống kê',
    description: 'Xem doanh thu tổng quan và xuất Excel / PDF',
    actions: {
      view: { code: 'REPORT_VIEW', label: 'Xem báo cáo' },
      delete: { code: 'REPORT_EXPORT', label: 'Xuất Excel / PDF' },
    },
  },
  {
    id: 'system',
    moduleName: 'Nhật ký & Giám sát',
    description: 'Nhật ký kiểm toán (Audit Log) & khách trực tuyến',
    actions: {
      view: { code: 'AUDIT_VIEW', label: 'Nhật ký hệ thống' },
      update: { code: 'TRACKING_VIEW', label: 'Giám sát khách' },
    },
  },
];

export const ALL_GRANULAR_PERMISSION_CODES: string[] = PERMISSION_MODULES.flatMap((m) =>
  Object.values(m.actions)
    .filter((a): a is PermissionCell => Boolean(a))
    .map((a) => a.code)
);

export const VIEW_ONLY_PERMISSION_CODES: string[] = [
  'TRIP_VIEW',
  'ROUTE_VIEW',
  'VEHICLE_VIEW',
  'TICKET_VIEW',
  'STAFF_VIEW',
  'CUSTOMER_VIEW',
  'REPORT_VIEW',
];

export const TICKET_STAFF_PRESET_CODES: string[] = [
  'TRIP_VIEW',
  'ROUTE_VIEW',
  'VEHICLE_VIEW',
  'TICKET_VIEW',
  'TICKET_CREATE',
  'TICKET_UPDATE',
  'TICKET_DELETE',
  'CUSTOMER_VIEW',
];

const LEGACY_TO_GRANULAR: Record<string, string[]> = {
  TRIP_MANAGE: ['TRIP_VIEW', 'TRIP_CREATE', 'TRIP_UPDATE', 'TRIP_DELETE'],
  MANAGE_TRIP: ['TRIP_VIEW', 'TRIP_CREATE', 'TRIP_UPDATE', 'TRIP_DELETE'],
  ROUTE_MANAGE: ['ROUTE_VIEW', 'ROUTE_CREATE', 'ROUTE_UPDATE', 'ROUTE_DELETE'],
  MANAGE_ROUTE: ['ROUTE_VIEW', 'ROUTE_CREATE', 'ROUTE_UPDATE', 'ROUTE_DELETE'],
  VEHICLE_MANAGE: ['VEHICLE_VIEW', 'VEHICLE_CREATE', 'VEHICLE_UPDATE', 'VEHICLE_DELETE'],
  MANAGE_TICKET: ['TICKET_VIEW', 'TICKET_CREATE', 'TICKET_UPDATE', 'TICKET_DELETE'],
  TICKET_MANAGE: ['TICKET_VIEW', 'TICKET_CREATE', 'TICKET_UPDATE', 'TICKET_DELETE'],
  STAFF_MANAGE: ['STAFF_VIEW', 'STAFF_CREATE', 'STAFF_UPDATE', 'STAFF_DELETE'],
  MANAGE_USER: ['STAFF_VIEW', 'STAFF_CREATE', 'STAFF_UPDATE', 'STAFF_DELETE'],
  CUSTOMER_MANAGE: ['CUSTOMER_VIEW', 'CUSTOMER_UPDATE', 'CUSTOMER_DELETE'],
  VIEW_STATISTICS: ['REPORT_VIEW', 'REPORT_EXPORT'],
  VIEW_REPORT: ['REPORT_VIEW', 'REPORT_EXPORT'],
};

const CODE_LABEL_MAP: Record<string, string> = {};
for (const mod of PERMISSION_MODULES) {
  for (const cell of Object.values(mod.actions)) {
    if (cell) {
      CODE_LABEL_MAP[cell.code] = `${mod.moduleName}: ${cell.label}`;
    }
  }
}

export function getPermissionLabel(code: string): string {
  return CODE_LABEL_MAP[code] || code;
}

/**
 * Expands legacy coarse-grained codes (e.g. TRIP_MANAGE) into granular CRUD codes,
 * deduplicates, and filters to valid known granular codes.
 */
export function normalizeToGranularPermissions(rawPerms: any[]): string[] {
  const expanded: string[] = [];
  for (const item of rawPerms || []) {
    const code = typeof item === 'string' ? item : item?.code ? String(item.code) : '';
    if (!code) continue;
    if (LEGACY_TO_GRANULAR[code]) {
      expanded.push(...LEGACY_TO_GRANULAR[code]);
    } else if (ALL_GRANULAR_PERMISSION_CODES.includes(code)) {
      expanded.push(code);
    }
  }
  return Array.from(new Set(expanded));
}

/**
 * Checks if a user's granted roles/permissions include ROLE_ADMIN or any of the required codes.
 * Legacy coarse codes (e.g. TRIP_MANAGE) are automatically expanded before checking.
 */
export function hasAnyPermission(
  userRoles: string[] | undefined | null,
  requiredCodes: string[]
): boolean {
  if (!userRoles || userRoles.length === 0) return false;
  if (userRoles.includes('ROLE_ADMIN')) return true;
  const expanded = new Set<string>([
    ...userRoles,
    ...normalizeToGranularPermissions(userRoles),
  ]);
  return requiredCodes.some((code) => expanded.has(code));
}
