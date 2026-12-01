import { useState } from 'react';
import type { ReportData } from '../types/report.types';
import { reportDate, reportMoney } from '../utils/reportFormat';

export function RevenueTrendChart({ points }: { points: ReportData['trend'] }) {
  const [active, setActive] = useState<number | null>(null);
  const width = 800, height = 245, left = 75, top = 15, bottom = 35, right = 15;
  const maximum = Math.max(1, ...points.flatMap(point => [point.recordedCollections, point.demoCollections]));
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const x = (index: number) => left + (points.length <= 1 ? plotWidth / 2 : index * plotWidth / (points.length - 1));
  const y = (value: number) => top + plotHeight - value / maximum * plotHeight;
  const line = (field: 'recordedCollections' | 'demoCollections') => points.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point[field])}`).join(' ');
  const selected = Math.min(active ?? points.length - 1, points.length - 1);
  const point = points[selected];
  const compact = (value: number) => new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300">
        <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-emerald-400" />Thu ghi nhận</span>
        <span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-blue-400" />Thanh toán mô phỏng</span>
      </div>
      <div tabIndex={0} aria-label="Biểu đồ khoản thu, dùng phím trái phải để xem từng mốc"
        onKeyDown={event => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            setActive(Math.max(0, Math.min(points.length - 1, selected + (event.key === 'ArrowLeft' ? -1 : 1))));
          }
        }} className="rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Xu hướng thu ghi nhận và thanh toán mô phỏng">
          {[0, 0.25, 0.5, 0.75, 1].map(ratio => (
            <g key={ratio}>
              <line x1={left} y1={y(maximum * ratio)} x2={width - right} y2={y(maximum * ratio)} stroke="#334155" strokeDasharray="3 5" />
              <text x={left - 10} y={y(maximum * ratio) + 4} textAnchor="end" fill="#94a3b8" fontSize="11">{compact(maximum * ratio)}</text>
            </g>
          ))}
          <path d={line('recordedCollections')} fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinejoin="round" />
          <path d={line('demoCollections')} fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="6 4" />
          {points.map((item, index) => (
            <g key={item.period} onMouseEnter={() => setActive(index)}>
              <rect x={x(index) - Math.max(4, plotWidth / Math.max(1, points.length) / 2)} y={top} width={Math.max(8, plotWidth / Math.max(1, points.length))} height={plotHeight} fill="transparent" />
              {(index === 0 || index === points.length - 1 || index % Math.max(1, Math.ceil(points.length / 6)) === 0) && (
                <text x={x(index)} y={height - 10} fill="#94a3b8" textAnchor="middle" fontSize="11">{reportDate(item.period).slice(0, 5)}</text>
              )}
            </g>
          ))}
          {point && <>
            <line x1={x(selected)} y1={top} x2={x(selected)} y2={height - bottom} stroke="#64748b" />
            <circle cx={x(selected)} cy={y(point.recordedCollections)} r="4" fill="#34d399" />
            <circle cx={x(selected)} cy={y(point.demoCollections)} r="4" fill="#60a5fa" />
          </>}
        </svg>
      </div>
      {point && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-slate-900/60 p-3 text-xs" aria-live="polite">
        <strong className="text-slate-200">{reportDate(point.period)}</strong>
        <span className="text-emerald-300">Thu ghi nhận: {reportMoney(point.recordedCollections)}</span>
        <span className="text-blue-300">Mô phỏng: {reportMoney(point.demoCollections)}</span>
        <span className="text-slate-400">{point.bookings} đơn</span>
      </div>}
    </div>
  );
}
