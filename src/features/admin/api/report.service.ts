import { api } from '../../../services/api';
import type { ReportData, ReportExportData, ReportFilters } from '../types/report.types';

export const ReportService = {
  overview: async (filter: ReportFilters, page = 0, signal?: AbortSignal): Promise<ReportData> => {
    const { data } = await api.get('/admin/reports/overview', { params: { ...filter, page, size: 20 }, signal });
    if (!data.success || !data.data) throw new Error(data.message || 'Dữ liệu báo cáo không hợp lệ');
    return data.data;
  },
  export: async (filter: ReportFilters): Promise<ReportExportData> => {
    const { data } = await api.get('/admin/reports/export', { params: filter });
    if (!data.success || !data.data) throw new Error(data.message || 'Không thể xuất báo cáo');
    return data.data;
  },
};
