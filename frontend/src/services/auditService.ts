import { api } from './api';

export interface AuditLogItem {
  id: number;
  user_id?: number;
  user_email: string;
  action: string;
  resource_type: string;
  resource_id: string;
  details: string;
  ip_address: string;
  status: string;
  timestamp: string;
}

export interface AuditLogPaginatedResponse {
  items: AuditLogItem[];
  total: number;
  page: number;
  size: number;
  pages: number;
  actions_summary: Record<string, number>;
}

export interface AuditFilterParams {
  page?: number;
  size?: number;
  search?: string;
  action?: string;
  resource_type?: string;
  status?: string;
}

export const auditService = {
  getLogs: async (params?: AuditFilterParams): Promise<AuditLogPaginatedResponse> => {
    const response = await api.get('/audit-logs', { params });
    return response.data;
  },

  exportCsv: async () => {
    const response = await api.get('/audit-logs/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `neuzen_ai_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
};
