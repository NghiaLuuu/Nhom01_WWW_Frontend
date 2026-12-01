import React, { useState } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../services/api';

interface HeaderProps {
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({ title }) => {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncVectors = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    const toastId = toast.loading('Đang đồng bộ dữ liệu tuyến đường & chuyến xe cho Chatbot...');

    try {
      const res = await api.post('/chatbot/ingest');
      const data = res.data?.data;
      if (data) {
        if (data.documentsWritten > 0) {
          toast.success(
            `Đồng bộ hoàn tất! Đã cập nhật thêm ${data.documentsWritten} bản ghi cho Chatbot.`,
            { id: toastId }
          );
        } else {
          toast.success(
            `Dữ liệu Chatbot đã ở trạng thái mới nhất (${data.sourcesRead} mục đã được đồng bộ).`,
            { id: toastId }
          );
        }
      } else {
        toast.success('Đồng bộ dữ liệu Chatbot thành công!', { id: toastId });
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Lỗi khi đồng bộ dữ liệu Chatbot!',
        { id: toastId }
      );
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <header className="h-14 min-h-[3.5rem] bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 sticky top-0 z-10">
      <h1 className="text-base sm:text-lg font-bold text-white tracking-tight">
        {title || ''}
      </h1>

      <div className="flex items-center gap-3">
        <button
          onClick={handleSyncVectors}
          disabled={isSyncing}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          title="Đồng bộ dữ liệu tuyến đường và chuyến xe mới nhất cho Chatbot tra cứu"
        >
          {isSyncing ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-blue-200" />
          )}
          <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu Chatbot'}</span>
        </button>
      </div>
    </header>
  );
};
