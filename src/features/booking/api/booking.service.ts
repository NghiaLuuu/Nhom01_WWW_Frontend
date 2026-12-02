import { api } from '../../../services/api';
import type { 
  BookingItem, 
  CancelBookingPayload, 
  SeatItem, 
  TicketItem, 
  PaymentItem, 
  CancelRequestItem,
  CounterSalePayload,
  CheckInPayload,
  CheckInResult,
  PassengerManifestItem,
  ChangeSeatPayload
} from '../types/booking.types';

export interface CreateBookingPayload {
  tripId: number;
  seatIds: number[];
}

export interface SearchBookingParams {
  phoneNumber?: string;
  ticketCode?: string;
}

export interface Seat {
  id: string; // e.g. "A1", "A2"
  seatId?: number;
  floor?: number;
  isBooked: boolean;
  isLocked?: boolean;
}

export interface TicketRequest {
  tripId: number;
  seats: string[];
  seatIds?: number[];
  totalPrice: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMethod?: string;
}

export const BookingService = {
  // Trips
  getTripById: async (tripId: number | string) => {
    const res = await api.get(`/trips/${tripId}`);
    return res.data;
  },

  searchTrips: async (departure: string, arrival: string, date: string) => {
    const res = await api.get('/trips/search', {
      params: {
        departureLocation: departure,
        arrivalLocation: arrival,
        date: date,
      },
    });
    return res.data;
  },

  // Seats & Occupancy
  getSeatsByVehicle: async (vehicleId: number): Promise<{ success: boolean; data: SeatItem[]; message?: string }> => {
    const res = await api.get(`/seats/vehicle/${vehicleId}`);
    return res.data;
  },

  getOccupiedSeats: async (tripId: number): Promise<{ success: boolean; data: number[]; message?: string }> => {
    const res = await api.get(`/tickets/occupied-seats/${tripId}`);
    return res.data;
  },

  getSeatLayout: async (tripId: number, vehicleId?: number) => {
    if (!vehicleId) {
      throw new Error('Chuyến xe chưa được gán phương tiện');
    }

    const [availabilityRes, seatRes] = await Promise.all([
      api.get(`/tickets/seat-availability/${tripId}`),
      api.get(`/seats/vehicle/${vehicleId}`)
    ]);
    const availability = availabilityRes.data?.data;
    const seatsData = seatRes.data?.data;

    if (!availabilityRes.data?.success || !seatRes.data?.success
      || !Array.isArray(availability?.bookedSeatIds)
      || !Array.isArray(availability?.lockedSeatIds)
      || !Array.isArray(seatsData)) {
      throw new Error('Không thể tải trạng thái ghế từ máy chủ');
    }
    if (seatsData.length === 0) {
      throw new Error('Xe này chưa được cấu hình sơ đồ ghế');
    }

    const bookedSeatIds: number[] = availability.bookedSeatIds;
    const lockedSeatIds: number[] = availability.lockedSeatIds;
    return {
      success: true,
      data: seatsData.map((seat: SeatItem) => ({
        id: seat.seatName || `A${seat.id}`,
        seatId: seat.id,
        floor: seat.floor,
        isBooked: bookedSeatIds.includes(seat.id),
        isLocked: lockedSeatIds.includes(seat.id)
      }))
    };
  },

  // Booking CRUD & Hold
  createBooking: async (payload: CreateBookingPayload): Promise<{ success: boolean; data: BookingItem; message?: string }> => {
    const res = await api.post('/bookings', payload);
    return res.data;
  },

  getMyHistory: async (): Promise<{ success: boolean; data: BookingItem[]; message?: string }> => {
    const res = await api.get('/bookings/my-history');
    return res.data;
  },

  getBookingById: async (id: number | string): Promise<{ success: boolean; data: BookingItem; message?: string }> => {
    const res = await api.get(`/bookings/${id}`);
    return res.data;
  },

  searchBookings: async (params: SearchBookingParams): Promise<{ success: boolean; data: BookingItem[]; message?: string }> => {
    const res = await api.get('/bookings/search', { params });
    return res.data;
  },

  cancelPendingBooking: async (bookingId: number): Promise<{ success: boolean; data: BookingItem; message?: string }> => {
    const res = await api.post(`/bookings/${bookingId}/cancel`);
    return res.data;
  },

  // Payments
  createVNPayPaymentUrl: async (bookingId: number): Promise<{ success: boolean; data: string; message?: string }> => {
    const res = await api.post('/payments/vnpay/create-link', { bookingId });
    return res.data;
  },

  processVNPayReturn: async (params: Record<string, string>): Promise<{ success: boolean; data: PaymentItem; message?: string }> => {
    const res = await api.get('/payments/vnpay/return', { params });
    return res.data;
  },

  testInstantPayment: async (bookingId: number): Promise<{ success: boolean; data: PaymentItem; message?: string }> => {
    const res = await api.post('/payments/webhook', {
      bookingId,
      code: '00',
      transactionId: `DEMO-${Date.now()}`
    });
    return res.data;
  },

  createMockPayment: async (data: TicketRequest) => {
    if (!data.seatIds?.length) {
      throw new Error('Vui lòng chọn ít nhất một ghế ngồi hợp lệ trước khi thanh toán.');
    }

    // 1. Create real Booking + atomic Redis 5-min seat hold
    const bookingRes = await api.post('/bookings', {
      tripId: data.tripId,
      seatIds: data.seatIds
    });
    const booking = bookingRes.data?.data;
    if (!bookingRes.data?.success || !booking?.id) {
      throw new Error(bookingRes.data?.message || 'Không thể tạo đơn đặt vé.');
    }

    // 2. Confirm payment via backend webhook -> PAID + ZXing QR + SMTP confirmation email
    const paymentRes = await api.post('/payments/webhook', {
      bookingId: booking.id,
      code: '00',
      transactionId: `${(data.paymentMethod || 'VIETQR').toUpperCase()}-${Date.now()}`
    });
    const paymentInfo = paymentRes.data?.data;
    if (!paymentRes.data?.success) {
      throw new Error(paymentRes.data?.message || 'Xác nhận thanh toán không thành công.');
    }

    return {
      success: true,
      data: {
        bookingId: booking.id as number,
        booking,
        paymentInfo
      }
    };
  },

  getPaymentByBookingId: async (bookingId: number): Promise<{ success: boolean; data: PaymentItem; message?: string }> => {
    const res = await api.get(`/payments/booking/${bookingId}`);
    return res.data;
  },

  // Tickets & QR
  getTicketsByBookingId: async (bookingId: number): Promise<{ success: boolean; data: TicketItem[]; message?: string }> => {
    const res = await api.get(`/tickets/booking/${bookingId}`);
    return res.data;
  },

  getTicketByCode: async (ticketCode: string): Promise<{ success: boolean; data: TicketItem; message?: string }> => {
    const res = await api.get(`/tickets/code/${ticketCode}`);
    return res.data;
  },

  getTicketQrCode: async (ticketId: number): Promise<{ success: boolean; data: string; message?: string }> => {
    const res = await api.get(`/tickets/${ticketId}/qr`);
    return res.data;
  },

  updateTicketStatus: async (ticketId: number, status: string): Promise<{ success: boolean; data: TicketItem; message?: string }> => {
    const res = await api.patch(`/tickets/${ticketId}/status`, { status });
    return res.data;
  },

  // Cancel Requests
  requestCancelBooking: async (payload: CancelBookingPayload): Promise<{ success: boolean; data: CancelRequestItem; message?: string }> => {
    const res = await api.post('/cancel-requests', {
      bookingId: payload.bookingId,
      reason: payload.reason,
    });
    return res.data;
  },

  getPendingCancelRequests: async (): Promise<{ success: boolean; data: CancelRequestItem[]; message?: string }> => {
    const res = await api.get('/cancel-requests');
    return res.data;
  },

  resolveCancelRequest: async (requestId: number, isApproved: boolean, rejectReason?: string): Promise<{ success: boolean; data: CancelRequestItem; message?: string }> => {
    const res = await api.patch(`/cancel-requests/${requestId}/resolve`, {
      isApproved,
      rejectReason: rejectReason || '',
    });
    return res.data;
  },

  // POS Counter Sale (Bán vé tại quầy)
  createCounterSale: async (payload: CounterSalePayload): Promise<{ success: boolean; data: BookingItem; message?: string }> => {
    const res = await api.post('/bookings/counter-sale', payload);
    return res.data;
  },

  // Admin: Get all bookings
  getAllBookingsAdmin: async (): Promise<{ success: boolean; data: BookingItem[]; message?: string }> => {
    const res = await api.get('/admin/bookings');
    return res.data;
  },

  // Check-In Ticket / Soát vé lên xe (Hỗ trợ mã vé & QR code)
  checkInTicket: async (payload: CheckInPayload): Promise<{ success: boolean; data: CheckInResult; message?: string }> => {
    const res = await api.post('/tickets/check-in', payload);
    return res.data;
  },

  // Passenger Manifest / Danh sách hành khách theo chuyến xe
  getPassengerManifest: async (tripId: number): Promise<{ success: boolean; data: PassengerManifestItem[]; message?: string }> => {
    const res = await api.get(`/tickets/trip/${tripId}/manifest`);
    return res.data;
  },

  // Đổi ghế ngồi cùng chuyến cho vé đã mua
  changeSeat: async (ticketId: number, newSeatId: number): Promise<{ success: boolean; data: TicketItem; message?: string }> => {
    const res = await api.post(`/tickets/${ticketId}/change-seat`, { newSeatId });
    return res.data;
  },

  // Hủy vé lẻ cụ thể
  cancelSingleTicket: async (ticketId: number, reason?: string): Promise<{ success: boolean; data: TicketItem; message?: string }> => {
    const res = await api.post(`/tickets/${ticketId}/cancel`, { reason: reason || 'Khách yêu cầu hủy vé' });
    return res.data;
  },
};

/**
 * Normalizes a ticket QR payload into a valid `<img src>` URI, rejecting plain-text
 * placeholder tokens (e.g. legacy seeded `QR_VX...` strings) that would cause `ERR_INVALID_URL`.
 */
export function getValidQrSrc(qrCode?: string | null): string | null {
  if (!qrCode) return null;
  const trimmed = qrCode.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:image/')) return trimmed;
  if (trimmed.length > 100 && /^[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return `data:image/png;base64,${trimmed}`;
  }
  return null;
}

/**
 * Ensures every ticket carries a valid base64/data-URI QR image by requesting
 * `/tickets/{id}/qr` whenever `qrCode` is absent or only holds a legacy placeholder.
 */
export async function hydrateTicketsWithQr(tickets: TicketItem[]): Promise<TicketItem[]> {
  return Promise.all(
    tickets.map(async (ticket) => {
      if (getValidQrSrc(ticket.qrCode)) return ticket;
      try {
        const qrRes = await BookingService.getTicketQrCode(ticket.id);
        const qrData = qrRes.success ? qrRes.data : undefined;
        const qrCode = typeof qrData === 'string'
          ? qrData
          : (qrData as unknown as { qrCode?: string })?.qrCode;
        return getValidQrSrc(qrCode) ? { ...ticket, qrCode } : ticket;
      } catch {
        return ticket;
      }
    })
  );
}
