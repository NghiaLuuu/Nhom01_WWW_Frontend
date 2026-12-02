import React, { useEffect, useMemo, useState } from 'react';
import { useBookingStore } from '../../../store/useBookingStore';
import type { Seat } from '../api/booking.service';
import {
  mapSeatsToLayout,
  type BusType,
  type SeatDeck,
  type SeatItem,
  type SeatStatus
} from '../utils/seatMap';
import toast from 'react-hot-toast';

interface SeatMapProps {
  seats: Seat[];
  busType: BusType;
  unitPrice: number;
  maxSeats?: number;
  onSelectionChange?: (seats: SeatItem[], totalPrice: number) => void;
}

const BUS_TYPE_LABELS: Record<BusType, string> = {
  LIMOUSINE_24: 'Limousine VIP 24 phòng',
  LIMOUSINE_34: 'Limousine 34 phòng',
  SLEEPER_40: 'Xe giường nằm 34–40 chỗ',
  SLEEPER_45: 'Xe giường nằm 45 chỗ'
};

const STATUS_STYLES: Record<SeatStatus, string> = {
  AVAILABLE: 'border-slate-600 bg-slate-800 text-slate-100 hover:border-cyan-400 hover:bg-slate-700',
  BOOKED: 'cursor-not-allowed border-slate-800 bg-slate-950 text-slate-600 line-through',
  SELECTED: 'border-cyan-300 bg-blue-600 text-white shadow-lg shadow-blue-950/60',
  LOCKED: 'cursor-not-allowed border-amber-700 bg-amber-950/70 text-amber-300'
};

const STATUS_LABELS: Record<SeatStatus, string> = {
  AVAILABLE: 'Còn trống',
  BOOKED: 'Đã đặt',
  SELECTED: 'Đang chọn',
  LOCKED: 'Đang giữ chỗ'
};

const getColumnCount = (busType: BusType) => busType === 'LIMOUSINE_24' ? 3 : 5;

const getSeatStatus = (seat: SeatItem, selectedCodes: string[]): SeatStatus => {
  if (seat.status === 'BOOKED' || seat.status === 'LOCKED') return seat.status;
  return selectedCodes.includes(seat.code) ? 'SELECTED' : 'AVAILABLE';
};

export const SeatMap: React.FC<SeatMapProps> = ({
  seats,
  busType,
  unitPrice,
  maxSeats = 5,
  onSelectionChange
}) => {
  const { selectedSeats, toggleSeat } = useBookingStore();
  const [activeDeck, setActiveDeck] = useState<SeatDeck>('LOWER');

  const layoutSeats = useMemo(
    () => mapSeatsToLayout(seats, busType, unitPrice),
    [seats, busType, unitPrice]
  );
  const selectedItems = useMemo(
    () => layoutSeats.filter(seat => selectedSeats.includes(seat.code)),
    [layoutSeats, selectedSeats]
  );
  const totalPrice = selectedItems.reduce((total, seat) => total + seat.price, 0);

  useEffect(() => {
    onSelectionChange?.(selectedItems, totalPrice);
  }, [onSelectionChange, selectedItems, totalPrice]);

  const handleSeatClick = (seat: SeatItem) => {
    if (seat.status === 'BOOKED' || seat.status === 'LOCKED') return;
    if (!selectedSeats.includes(seat.code) && selectedSeats.length >= maxSeats) {
      toast.error(`Bạn chỉ có thể chọn tối đa ${maxSeats} ghế`);
      return;
    }
    toggleSeat(seat.code, maxSeats, seat.seatId);
  };

  const renderSteeringWheel = () => (
    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400" aria-label="Đầu xe, vị trí tài xế">
      <svg viewBox="0 0 32 32" className="h-7 w-7 text-cyan-300" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="2" />
        <circle cx="16" cy="16" r="3" stroke="currentColor" strokeWidth="2" />
        <path d="M4.5 13h7l4.5 3 4.5-3h7M16 19v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Đầu xe / Tài xế</span>
    </div>
  );

  const busTypeLabel = useMemo(() => {
    if (busType === 'LIMOUSINE_24' && layoutSeats.length > 0 && layoutSeats.length !== 24) {
      return `Limousine VIP ${layoutSeats.length} phòng`;
    }
    return BUS_TYPE_LABELS[busType];
  }, [busType, layoutSeats.length]);

  const renderDeck = (deck: SeatDeck) => {
    const deckSeats = layoutSeats.filter(seat => seat.deck === deck);
    const columns = getColumnCount(busType);
    const rowCount = Math.max(busType === 'LIMOUSINE_24' ? Math.ceil(deckSeats.length / 2) || 6 : 2, ...deckSeats.map(seat => seat.row));
    const byPosition = new Map(deckSeats.map(seat => [`${seat.row}-${seat.col}`, seat]));
    const aisleColumns = busType === 'LIMOUSINE_24' ? [] : [2, 4];
    const sleeperBenchRow = busType === 'SLEEPER_45' ? 7 : busType === 'SLEEPER_40' ? 6 : -1;

    return (
      <section
        key={deck}
        className="rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-5"
        aria-label={deck === 'LOWER' ? 'Sơ đồ tầng dưới' : 'Sơ đồ tầng trên'}
      >
        <div className="mb-4 flex min-h-20 flex-col items-center border-b border-slate-700 pb-3">
          <div className="text-center">
            <h4 className="font-bold text-white">
              {deck === 'LOWER' ? 'Tầng dưới' : 'Tầng trên'}
              <span className="ml-2 rounded-md bg-cyan-950 px-2 py-0.5 font-mono text-cyan-300">
                {deck === 'LOWER' ? 'A' : 'B'}
              </span>
            </h4>
            <p className="mt-1 text-[11px] text-slate-400">
              {deckSeats.length} vị trí · {busTypeLabel}
            </p>
          </div>
        </div>

        <div className="relative mx-auto max-w-sm rounded-[2rem] border-[3px] border-blue-900 bg-gradient-to-b from-slate-700 via-slate-800 to-slate-700 p-3 pt-12 shadow-[inset_0_0_0_3px_rgba(148,163,184,0.22)] sm:p-4 sm:pt-12">
          {deck === 'LOWER' && (
            <div className="absolute left-5 top-2 flex items-center gap-2 text-[9px] font-semibold uppercase tracking-wide text-slate-300 sm:left-6">
              {renderSteeringWheel()}
            </div>
          )}
          <div className="space-y-1.5 sm:space-y-2">
          {Array.from({ length: rowCount }, (_, rowIndex) => {
            const row = rowIndex + 1;
            const isSleeperBenchRow = row === sleeperBenchRow;
            const benchSeatsInRow = isSleeperBenchRow
              ? deckSeats.filter(seat => seat.row === row).length
              : 0;
            const isShortSleeperBench = busType === 'SLEEPER_45' && isSleeperBenchRow && benchSeatsInRow === 4;
            return (
              <div
                key={row}
                className={`grid ${isSleeperBenchRow ? 'gap-0' : 'gap-x-1.5 sm:gap-x-2'} ${isShortSleeperBench ? 'mx-auto w-4/5' : ''}`}
                style={{
                  gridTemplateColumns: isShortSleeperBench
                    ? 'repeat(4, minmax(0, 1fr))'
                    : busType === 'LIMOUSINE_24'
                      ? 'minmax(0, 1fr) minmax(12px, 0.25fr) minmax(0, 1fr)'
                      : isSleeperBenchRow && (busType === 'SLEEPER_45' || busType === 'SLEEPER_40')
                        ? 'repeat(5, minmax(0, 1fr))'
                        : 'minmax(0, 1fr) minmax(8px, 0.22fr) minmax(0, 1fr) minmax(8px, 0.22fr) minmax(0, 1fr)'
                }}
              >
                {Array.from({ length: isShortSleeperBench ? 4 : columns }, (_, colIndex) => {
                  const col = colIndex + 1;
                  const seat = byPosition.get(`${row}-${col}`);
                  if (!seat) {
                    return aisleColumns.includes(col) ? (
                      <div
                        key={`${row}-${col}`}
                        className="flex min-h-14 items-center justify-center border-x border-dashed border-slate-700/70 text-[8px] font-medium uppercase tracking-widest text-slate-600 sm:min-h-16"
                        style={{ writingMode: 'vertical-rl' }}
                        aria-label="Lối đi"
                      >
                        Lối đi
                      </div>
                    ) : <div key={`${row}-${col}`} aria-hidden="true" />;
                  }

                  const status = getSeatStatus(seat, selectedSeats);
                  const isRoom = busType === 'LIMOUSINE_24' || busType === 'LIMOUSINE_34';
                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={status === 'BOOKED' || status === 'LOCKED'}
                      aria-pressed={status === 'SELECTED'}
                      aria-label={`Ghế ${seat.code}, ${STATUS_LABELS[status]}, ${seat.price.toLocaleString('vi-VN')} đồng`}
                      title={`${seat.code} · ${STATUS_LABELS[status]} · ${seat.price.toLocaleString('vi-VN')}đ`}
                      onClick={() => handleSeatClick(seat)}
                      className={`border px-1 py-2 text-center font-bold transition-colors ${
                        isRoom
                          ? 'min-h-20 rounded-2xl sm:min-h-24'
                          : 'min-h-14 rounded-lg sm:min-h-16'
                      } ${STATUS_STYLES[status]}`}
                    >
                      <span className="block text-xs sm:text-sm">{seat.code}</span>
                      {isRoom && <span className="mt-1 block text-[9px] font-medium opacity-70">Phòng</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
          </div>
        </div>
      </section>
    );
  };

  const renderLegendItem = (status: SeatStatus) => (
    <div key={status} className="flex items-center gap-2 text-xs text-slate-300">
      <span className={`h-4 w-4 rounded border ${STATUS_STYLES[status]}`} aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3">
        {(['AVAILABLE', 'SELECTED', 'BOOKED', 'LOCKED'] as const).map(renderLegendItem)}
      </div>

      <div className="grid grid-cols-2 gap-2 md:hidden" role="tablist" aria-label="Chọn tầng xe">
        {(['LOWER', 'UPPER'] as const).map(deck => (
          <button
            key={deck}
            id={`seat-deck-tab-${deck}`}
            type="button"
            role="tab"
            aria-selected={activeDeck === deck}
            aria-controls={`seat-deck-panel-${deck}`}
            onClick={() => setActiveDeck(deck)}
            className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition-colors ${
              activeDeck === deck
                ? 'border-cyan-400 bg-cyan-950 text-cyan-200'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {deck === 'LOWER' ? 'Tầng dưới (A)' : 'Tầng trên (B)'}
          </button>
        ))}
      </div>

      <div className="md:hidden" role="tabpanel" id={`seat-deck-panel-${activeDeck}`} aria-labelledby={`seat-deck-tab-${activeDeck}`}>
        {renderDeck(activeDeck)}
      </div>
      <div className="hidden gap-4 md:grid md:grid-cols-2">
        {renderDeck('LOWER')}
        {renderDeck('UPPER')}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-cyan-500/30 bg-slate-900/90 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs text-slate-400">Ghế đang chọn</p>
          <p className="mt-1 font-semibold text-cyan-200">
            {selectedItems.length ? selectedItems.map(seat => seat.code).join(', ') : 'Chưa chọn ghế'}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-slate-400">Tổng tiền tạm tính</p>
          <p className="mt-1 text-lg font-black text-cyan-300">
            {totalPrice.toLocaleString('vi-VN')}₫
          </p>
        </div>
      </div>
    </div>
  );
};

export default SeatMap;
