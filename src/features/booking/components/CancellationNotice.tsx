import { Clock, XCircle, CheckCircle2 } from 'lucide-react';
import type { CancellationSummary } from '../types/cancellation.types';

export function CancellationNotice({ request, dark = false }: { request?: CancellationSummary | null; dark?: boolean }) {
  if (!request) return null;
  const style = dark ? 'border-slate-600 bg-slate-900/60 text-slate-200' : 'border-gray-200 bg-gray-50 text-gray-700';
  const content = request.status === 'PENDING'
    ? { Icon: Clock, title: 'Đang chờ nhân viên duyệt hủy vé', text: 'Vé chưa bị hủy. Kết quả sẽ được cập nhật tại đây.', color: 'text-amber-500' }
    : request.status === 'REJECTED'
      ? { Icon: XCircle, title: 'Yêu cầu hủy vé bị từ chối', text: request.rejectReason || 'Liên hệ hỗ trợ để biết thêm chi tiết.', color: 'text-rose-500' }
      : { Icon: CheckCircle2, title: 'Yêu cầu hủy đã được duyệt', text: 'Vui lòng liên hệ hỗ trợ về tiến độ hoàn tiền theo chính sách.', color: 'text-emerald-500' };
  return (
    <div className={`rounded-xl border p-3 text-xs ${style}`} role="status">
      <div className={`flex items-center gap-2 font-semibold ${content.color}`}><content.Icon size={15} />{content.title}</div>
      <p className="mt-1.5 leading-relaxed break-words">{content.text}</p>
    </div>
  );
}
