import { useModal } from '../../../context/ModalContext';
import React, { useState, useEffect, useCallback } from 'react';
import { 
  X, 
  Grid, 
  Plus, 
  RefreshCw, 
  AlertCircle 
} from 'lucide-react';
import { VehicleService, type Vehicle } from '../api/vehicle.service';
import type { SeatItem } from '../../booking/types/booking.types';
import toast from 'react-hot-toast';

interface VehicleSeatsModalProps {
  isOpen: boolean;
  vehicle: Vehicle | null;
  onClose: () => void;
  onSeatsUpdated?: () => void;
}

export const VehicleSeatsModal: React.FC<VehicleSeatsModalProps> = ({
  isOpen,
  vehicle,
  onClose,
  onSeatsUpdated
}) => {
  const { confirm } = useModal();
  const [seats, setSeats] = useState<SeatItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [seatCountInput, setSeatCountInput] = useState<string>('34');
  const [displayedCapacity, setDisplayedCapacity] = useState<number>(34);
  const [isGenerating, setIsGenerating] = useState(false);

  const fetchSeats = useCallback(async () => {
    if (!vehicle?.id) return;
    setIsLoading(true);
    try {
      const res = await VehicleService.getSeats(vehicle.id);
      if (res.success && Array.isArray(res.data)) {
        setSeats(res.data);
      } else {
        setSeats([]);
      }
    } catch {
      toast.error('Lỗi khi tải danh sách ghế của xe');
    } finally {
      setIsLoading(false);
    }
  }, [vehicle?.id]);

  useEffect(() => {
    if (isOpen && vehicle) {
      const cap = vehicle.capacity || 34;
      setSeatCountInput(String(cap));
      setDisplayedCapacity(cap);
      fetchSeats();
    }
  }, [isOpen, vehicle, fetchSeats]);

  const handleGenerateSeats = async () => {
    if (!vehicle?.id) return;
    const targetCount = Number(seatCountInput);
    if (!Number.isInteger(targetCount) || targetCount <= 0 || targetCount > 100) {
      toast.error('Số lượng ghế phải là số nguyên từ 1 đến 100');
      return;
    }

    if (seats.length > 0) {
      const ok = await confirm({
        title: "Tạo lại sơ đồ ghế",
        message: `Xe này hiện đã có ${seats.length} ghế. Bạn có chắc muốn tạo lại danh sách với ${targetCount} ghế mới không? Tất cả ghế cũ sẽ được thay thế.`,
        type: "warning",
        confirmText: "Tạo lại danh sách",
        cancelText: "Hủy"
      });
      if (!ok) return;
    }

    setIsGenerating(true);
    const toastId = toast.loading('Đang khởi tạo sơ đồ ghế...');
    try {
      const res = await VehicleService.createSeats(vehicle.id, targetCount);
      if (res.success) {
        toast.success(`Đã khởi tạo thành công ${targetCount} ghế!`, { id: toastId });
        setDisplayedCapacity(targetCount);
        fetchSeats();
        onSeatsUpdated?.();
      } else {
        toast.error(res.message || 'Khởi tạo ghế thất bại', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi tạo ghế', { id: toastId });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isOpen || !vehicle) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl border border-gray-100 overflow-hidden my-4 flex flex-col animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-900 text-white shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-xl text-white">
              <Grid size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold">Sơ Đồ Ghế - Xe {vehicle.licensePlate}</h2>
              <p className="text-xs text-slate-300">
                Sức chứa đăng ký: {displayedCapacity} chỗ • Hiện có: {seats.length} ghế trong hệ thống
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Bulk Generate Controls */}
        <div className="p-4 bg-blue-50/60 border-b border-blue-100 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center space-x-2">
            <label className="font-bold text-gray-700">Khởi tạo số ghế:</label>
            <input
              type="number"
              min={1}
              max={100}
              value={seatCountInput}
              onChange={e => setSeatCountInput(e.target.value)}
              className="w-20 px-3 py-1.5 rounded-xl border border-gray-300 font-bold text-center bg-white text-slate-900 focus:border-blue-500 focus:outline-none"
            />
            <button
              onClick={handleGenerateSeats}
              disabled={isGenerating}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors shadow-xs flex items-center space-x-1"
            >
              <Plus size={14} />
              <span>Khởi Tạo Tự Động</span>
            </button>
          </div>

          <button
            onClick={fetchSeats}
            className="p-2 rounded-xl border border-gray-200 hover:bg-white text-gray-600 text-xs font-bold flex items-center space-x-1"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>Tải lại</span>
          </button>
        </div>

        {/* Seat Layout View */}
        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
          {isLoading ? (
            <div className="py-16 text-center space-y-2">
              <RefreshCw size={24} className="animate-spin mx-auto text-blue-600" />
              <p className="text-xs text-gray-400">Đang tải sơ đồ ghế...</p>
            </div>
          ) : seats.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-xs space-y-2">
              <AlertCircle size={32} className="mx-auto text-amber-500" />
              <p className="font-bold text-gray-700">Xe này chưa có danh sách ghế!</p>
              <p className="max-w-xs mx-auto text-gray-500">
                Hãy nhấn nút "Khởi Tạo Tự Động" ở trên để sinh tự động danh sách các ghế (A01, A02, B01, B02...) cho xe này.
              </p>
            </div>
          ) : (
            (() => {
              const getEffectiveFloor = (seat: SeatItem): 1 | 2 => {
                const name = String(seat.seatName || '').trim().toUpperCase();
                if (name.startsWith('B')) return 2;
                if (name.startsWith('A')) return 1;
                return seat.floor === 2 ? 2 : 1;
              };
              const sortBySeatNumber = (a: SeatItem, b: SeatItem) => {
                const numA = Number(String(a.seatName || '').match(/\d+/)?.[0] ?? 0);
                const numB = Number(String(b.seatName || '').match(/\d+/)?.[0] ?? 0);
                return numA - numB || String(a.seatName || '').localeCompare(String(b.seatName || ''));
              };
              const floor1Seats = seats.filter(s => getEffectiveFloor(s) === 1).sort(sortBySeatNumber);
              const floor2Seats = seats.filter(s => getEffectiveFloor(s) === 2).sort(sortBySeatNumber);
              const decks = [
                ...(floor1Seats.length > 0 ? [{ floor: 1 as const, title: 'Tầng 1 (Tầng dưới)', badge: 'A', items: floor1Seats }] : []),
                ...(floor2Seats.length > 0 ? [{ floor: 2 as const, title: 'Tầng 2 (Tầng trên)', badge: 'B', items: floor2Seats }] : []),
              ];

              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="font-bold">
                      Danh sách {seats.length} vị trí ghế ({decks.length} tầng):
                    </span>
                    <span className="text-[11px] text-emerald-600 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      Đã cấu hình hợp lệ
                    </span>
                  </div>

                  <div className={`grid gap-4 ${decks.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                    {decks.map(deck => (
                      <div key={deck.floor} className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                        <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                          <span className="text-xs font-extrabold text-slate-800">{deck.title}</span>
                          <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                            {deck.items.length} ghế
                          </span>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {deck.items.map(seat => (
                            <div
                              key={seat.id}
                              className="p-2 rounded-xl bg-white border border-gray-200 text-center shadow-2xs"
                            >
                              <span className="text-[10px] text-gray-400 block">
                                Tầng {deck.floor}
                              </span>
                              <span className="text-xs font-black text-gray-900 block">
                                {seat.seatName}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
};
