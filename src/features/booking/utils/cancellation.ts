import type { CancellationSummary } from '../types/cancellation.types';

export function getBookingDisplayStatus<T extends string>(booking: { status: T; cancellationRequest?: CancellationSummary | null }): T | 'CANCEL_REQUESTED' {
  return booking.cancellationRequest?.status === 'PENDING'
    && (booking.status === 'PAID' || booking.status === 'PARTIALLY_CANCELLED')
    ? 'CANCEL_REQUESTED' : booking.status;
}
