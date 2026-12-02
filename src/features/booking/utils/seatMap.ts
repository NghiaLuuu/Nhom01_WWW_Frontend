import type { Seat } from '../api/booking.service';

export type BusType = 'LIMOUSINE_24' | 'LIMOUSINE_34' | 'SLEEPER_40' | 'SLEEPER_45';
export type SeatDeck = 'LOWER' | 'UPPER';
export type SeatStatus = 'AVAILABLE' | 'BOOKED' | 'SELECTED' | 'LOCKED';

export interface SeatItem {
  id: string;
  seatId?: number;
  code: string;
  deck: SeatDeck;
  row: number;
  col: number;
  status: SeatStatus;
  price: number;
}

export type SeatMapItem = SeatItem;

export interface SeatMapStatusOverrides {
  [seatCode: string]: Exclude<SeatStatus, 'SELECTED'>;
}

const getSeatPositions = (busType: BusType, deck: SeatDeck, seatCount: number) => {
  const positions: Array<{ row: number; col: number }> = [];

  if (busType === 'LIMOUSINE_24') {
    for (let row = 1; row <= 6; row++) {
      positions.push({ row, col: 1 }, { row, col: 3 });
    }
  } else if (busType === 'LIMOUSINE_34') {
    positions.push({ row: 1, col: 1 }, { row: 1, col: 5 });
    for (let row = 2; row <= 6; row++) {
      positions.push({ row, col: 1 }, { row, col: 3 }, { row, col: 5 });
    }
  } else if (busType === 'SLEEPER_45') {
    for (let row = 1; row <= 6; row++) {
      positions.push({ row, col: 1 }, { row, col: 3 }, { row, col: 5 });
    }
    const remaining = Math.max(0, seatCount - 18);
    const lastRowSeatCount = remaining > 0 ? Math.min(5, remaining) : (deck === 'LOWER' ? 5 : 4);
    for (let col = 1; col <= lastRowSeatCount; col++) {
      positions.push({ row: 7, col });
    }
    if (remaining > 5) {
      for (let i = 5; i < remaining; i++) {
        const extraRow = 8 + Math.floor((i - 5) / 5);
        const extraCol = ((i - 5) % 5) + 1;
        positions.push({ row: extraRow, col: extraCol });
      }
    }
  } else {
    for (let row = 1; row <= 5; row++) {
      positions.push({ row, col: 1 }, { row, col: 3 }, { row, col: 5 });
    }
    for (let col = 1; col <= 5; col++) {
      positions.push({ row: 6, col });
    }
  }

  return positions.slice(0, seatCount);
};

const getSeatCountPerDeck = (busType: BusType, deck: SeatDeck) => {
  if (busType === 'LIMOUSINE_24') return 12;
  if (busType === 'LIMOUSINE_34') return 17;
  if (busType === 'SLEEPER_45') return deck === 'LOWER' ? 23 : 22;
  return 20;
};

const createDeckSeats = (
  busType: BusType,
  deck: SeatDeck,
  seatCount: number,
  price: number,
  statuses: SeatMapStatusOverrides = {}
): SeatMapItem[] => {
  const prefix = deck === 'LOWER' ? 'A' : 'B';
  return getSeatPositions(busType, deck, seatCount).map(({ row, col }, index) => {
    const code = `${prefix}${String(index + 1).padStart(2, '0')}`;
    return {
      id: code,
      code,
      deck,
      row,
      col,
      status: statuses[code] ?? 'AVAILABLE',
      price
    };
  });
};

export const generateMockSeatData = (
  busType: BusType,
  price = 250000,
  statuses: SeatMapStatusOverrides = {}
): SeatMapItem[] => {
  return [
    ...createDeckSeats(busType, 'LOWER', getSeatCountPerDeck(busType, 'LOWER'), price, statuses),
    ...createDeckSeats(busType, 'UPPER', getSeatCountPerDeck(busType, 'UPPER'), price, statuses)
  ];
};

export const resolveBusType = (vehicleType?: string, capacity?: number): BusType => {
  const type = vehicleType?.toUpperCase() ?? '';
  if (capacity !== undefined) {
    if (capacity >= 41) return 'SLEEPER_45';
    if (capacity <= 24) return 'LIMOUSINE_24';
    if (capacity <= 34) return 'LIMOUSINE_34';
    return 'SLEEPER_40';
  }
  if (type.includes('SLEEPER_45') || type.includes('45')) return 'SLEEPER_45';
  if (type.includes('24') || type.includes('22')) return 'LIMOUSINE_24';
  if (type.includes('34')) return 'LIMOUSINE_34';
  if (type.includes('SLEEPER') || type.includes('GIƯỜNG') || type.includes('GIUONG')) {
    return 'SLEEPER_40';
  }
  if (type.includes('LIMOUSINE') || type.includes('LIMO')) return 'LIMOUSINE_34';
  return 'SLEEPER_40';
};

export const mapSeatsToLayout = (
  seats: Seat[],
  busType: BusType,
  price: number
): SeatMapItem[] => {
  const groupedSeats: Record<SeatDeck, Seat[]> = { LOWER: [], UPPER: [] };

  for (const seat of seats) {
    const prefix = seat.id.match(/^[A-Z]/i)?.[0]?.toUpperCase();
    const deck: SeatDeck = prefix === 'B' || (prefix !== 'A' && seat.floor === 2) ? 'UPPER' : 'LOWER';
    groupedSeats[deck].push(seat);
  }

  return (['LOWER', 'UPPER'] as const).flatMap(deck => {
    const prefix = deck === 'LOWER' ? 'A' : 'B';
    const deckSeats = groupedSeats[deck].sort((a, b) => {
      const aNumber = Number(a.id.match(/\d+/)?.[0] ?? 0);
      const bNumber = Number(b.id.match(/\d+/)?.[0] ?? 0);
      return aNumber - bNumber || a.id.localeCompare(b.id);
    });
    const positions = getSeatPositions(busType, deck, deckSeats.length);

    return deckSeats.map((seat, index) => {
      const code = `${prefix}${String(index + 1).padStart(2, '0')}`;
      const position = positions[index];
      return {
        id: seat.id,
        seatId: seat.seatId,
        code,
        deck,
        row: position?.row ?? index + 1,
        col: position?.col ?? 1,
        status: seat.isBooked ? 'BOOKED' : seat.isLocked ? 'LOCKED' : 'AVAILABLE',
        price
      };
    });
  });
};
