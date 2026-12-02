import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit, Trash2 } from 'lucide-react';

export interface Column<T> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  align?: 'left' | 'center' | 'right';
  width?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  isLoading?: boolean;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  actions?: (row: T) => React.ReactNode;
  keyExtractor?: (row: T) => string | number;
  pagination?: boolean;
  pageSize?: number;
}

export const DataTable = <T,>({
  data,
  columns,
  isLoading,
  onEdit,
  onDelete,
  actions,
  keyExtractor,
  pagination = true,
  pageSize = 20,
}: DataTableProps<T>) => {
  const [currentPage, setCurrentPage] = useState(1);

  const totalItems = data?.length ?? 0;
  const totalPages = pagination ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;

  useEffect(() => {
    setCurrentPage((prev) => (prev > totalPages ? 1 : prev));
  }, [totalPages, totalItems]);

  const safePage = Math.min(currentPage, totalPages);

  const visibleData = useMemo(() => {
    if (!pagination) return data;
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, pagination, safePage, pageSize]);

  const pageNumbers = useMemo(() => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push('ellipsis');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  if (isLoading) {
    return (
      <div className="text-center py-12 text-blue-400 text-sm font-medium flex flex-col items-center justify-center gap-2">
        <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
        <span>Đang nạp dữ liệu từ hệ thống...</span>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400 text-sm font-medium">
        Không có dữ liệu hiển thị.
      </div>
    );
  }

  const getKey = (row: T, idx: number): string | number => {
    if (keyExtractor) return keyExtractor(row);
    return (row as any)?.id ?? idx;
  };

  const hasActions = Boolean(onEdit || onDelete || actions);
  const startRecord = pagination ? (safePage - 1) * pageSize + 1 : 1;
  const endRecord = pagination ? Math.min(safePage * pageSize, totalItems) : totalItems;

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-slate-200">
          <thead className="bg-slate-900/80 text-slate-300 border-b border-slate-700 sticky top-0 z-10 text-xs font-semibold uppercase tracking-wider">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className={`px-3 py-3 whitespace-nowrap ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'}`}
                  style={{ width: col.width }}
                >
                  {col.header}
                </th>
              ))}
              {hasActions && <th className="px-3 py-3 text-right whitespace-nowrap w-24">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/60">
            {visibleData.map((row, idx) => (
              <tr key={getKey(row, idx)} className="hover:bg-slate-700/30 transition-colors group">
                {columns.map((col, colIdx) => (
                  <td
                    key={colIdx}
                    className={`px-3 py-3 ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'}`}
                  >
                    {typeof col.accessor === 'function' ? col.accessor(row) : (row[col.accessor] as React.ReactNode)}
                  </td>
                ))}
                {hasActions && (
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      {actions && actions(row)}
                      {onEdit && (
                        <button
                          onClick={() => onEdit(row)}
                          title="Chỉnh sửa"
                          className="text-blue-400 hover:text-white hover:bg-blue-500/20 p-1.5 rounded-lg transition-colors flex items-center justify-center min-w-[28px] min-h-[28px] cursor-pointer"
                        >
                          <Edit size={15} />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(row)}
                          title="Xóa"
                          className="text-rose-400 hover:text-white hover:bg-rose-500/20 p-1.5 rounded-lg transition-colors flex items-center justify-center min-w-[28px] min-h-[28px] cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && totalItems > 0 && (
        <div className="px-4 py-3 border-t border-slate-700/80 bg-slate-900/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div>
            Hiển thị <strong className="text-slate-200">{startRecord}–{endRecord}</strong> trên tổng{' '}
            <strong className="text-slate-200">{totalItems}</strong> dòng
            <span className="ml-2 text-slate-500">({pageSize} dòng/trang)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
              <span>Trước</span>
            </button>

            <div className="hidden sm:flex items-center gap-1">
              {pageNumbers.map((p, idx) =>
                p === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="px-1.5 text-slate-500">…</span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCurrentPage(p)}
                    className={`min-w-[30px] h-[30px] px-2 rounded-lg font-semibold transition-colors cursor-pointer ${
                      p === safePage
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
            </div>

            <span className="sm:hidden px-2 text-slate-300 font-semibold">
              {safePage} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
