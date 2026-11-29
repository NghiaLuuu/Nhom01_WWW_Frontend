export const reportMoney = (value: number) => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(value);

export const reportDate = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
};

export const reportTime = (value?: string | null) => {
  if (!value) return '—';
  // Backend LocalDateTime values represent Asia/Ho_Chi_Minh, not the browser timezone.
  return `${value.slice(11, 16)} ${reportDate(value)}`;
};

export const bookingStatusNames: Record<string, string> = {
  ALL: 'Tất cả trạng thái', PAID: 'Đã thanh toán', PENDING_PAYMENT: 'Chờ thanh toán',
  CANCELLED: 'Đã hủy', PARTIALLY_CANCELLED: 'Hủy một phần', COMPLETED: 'Hoàn thành',
  CANCEL_REQUESTED: 'Chờ duyệt hủy',
};
export const paymentMethodNames: Record<string, string> = {
  ALL: 'Tất cả phương thức', CASH: 'Tiền mặt', VNPAY: 'VNPay', DEMO_SIMULATION: 'Mô phỏng',
};
export const cancellationStatusNames: Record<string, string> = { PENDING: 'Chờ xử lý', APPROVED: 'Đã duyệt', REJECTED: 'Đã từ chối' };

export const reportToday = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = (type: string) => parts.find(value => value.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};
export const shiftReportDate = (date: string, days: number) => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};
