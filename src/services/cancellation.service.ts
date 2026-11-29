import { api } from './api';
import type { CancellationRequest, CancellationStatus } from '../features/booking/types/cancellation.types';

interface CancellationResponse<T> { success: boolean; data: T; message?: string }

export const CancellationService = {
  list: async (status: CancellationStatus | 'ALL' = 'PENDING'): Promise<CancellationResponse<CancellationRequest[]>> => {
    const res = await api.get('/cancel-requests', { params: { status } });
    return res.data;
  },
  submit: async (bookingId: number, reason: string): Promise<CancellationResponse<CancellationRequest>> => {
    const res = await api.post('/cancel-requests', { bookingId, reason });
    return res.data;
  },
  resolve: async (id: number, isApproved: boolean, rejectReason = ''): Promise<CancellationResponse<CancellationRequest>> => {
    const res = await api.patch(`/cancel-requests/${id}/resolve`, { isApproved, rejectReason });
    return res.data;
  },
};
