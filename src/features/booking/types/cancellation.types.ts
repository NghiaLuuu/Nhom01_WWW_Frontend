export type CancellationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CancellationSummary {
  id: number;
  status: CancellationStatus;
  reason?: string | null;
  rejectReason?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

export interface CancellationRequest extends CancellationSummary {
  booking: {
    id: number;
    bookingCode: string;
    status: string;
    totalPrice: number;
    seats: string[];
    customer: { id: string; fullName: string; email: string; phoneNumber?: string | null };
    trip: {
      id: number;
      departureTime: string;
      status: string;
      route: { departureLocation: string; arrivalLocation: string };
      licensePlate?: string | null;
    };
  };
  staff?: { id: string; fullName: string } | null;
}
