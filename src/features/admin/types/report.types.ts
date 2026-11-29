export interface ReportFilters {
  from: string;
  to: string;
  routeId?: number;
  status: string;
  paymentMethod: string;
  groupBy: 'DAY' | 'WEEK' | 'MONTH';
}

export interface ReportBookingRow {
  id: number;
  bookingCode: string;
  createdAt: string;
  period: string;
  customerName: string;
  customerPhone?: string | null;
  routeId: number;
  routeName: string;
  departureTime: string;
  status: string;
  paymentMethods: string[];
  totalPrice: number;
  recordedCollections: number;
  demoCollections: number;
  issuedTickets: number;
  cancellationFees: number;
  simulatedRefunds: number;
}

export interface ReportData {
  filters: ReportFilters & { dateBasis: string; timezone: string };
  summary: {
    recordedCollections: number;
    demoCollections: number;
    cancellationFees: number;
    simulatedRefunds: number;
    totalBookings: number;
    paidBookings: number;
    pendingBookings: number;
    cancelledBookings: number;
    issuedTickets: number;
    customers: number;
    trips: number;
  };
  comparison: { from: string; to: string; recordedCollections: number; changePercent: number | null };
  trend: { period: string; recordedCollections: number; demoCollections: number; bookings: number }[];
  routes: { routeId: number; routeName: string; recordedCollections: number; demoCollections: number; bookings: number; issuedTickets: number }[];
  cancellations: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    automated: number;
    averageProcessingMinutes: number | null;
    reasons: { reason: string; count: number }[];
  };
  transactions: { items: ReportBookingRow[]; totalItems: number; page: number; size: number; totalPages: number };
  options: { routes: { id: number; name: string }[]; paymentMethods: string[] };
  generatedAt: string;
}

export interface ReportExportData {
  report: ReportData;
  cancellationRequests: {
    id: number; bookingId: number; status: string; reason: string | null;
    rejectReason: string | null; staffName: string | null; createdAt: string;
    resolvedAt: string | null; processingMinutes: number | null;
  }[];
}
