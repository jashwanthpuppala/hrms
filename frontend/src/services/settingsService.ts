import { api } from './api';

export interface SystemSetting {
  id: number;
  company_name: string;
  company_email: string;
  company_phone: string;
  company_website: string;
  company_address: string;
  timezone: string;
  currency: string;
  fiscal_year_start: string;
  work_start_time: string;
  work_end_time: string;
  casual_leave_quota: number;
  sick_leave_quota: number;
  earned_leave_quota: number;
  auto_approve_leaves: boolean;
  audit_logging_enabled: boolean;
  updated_at: string;
}

export interface SystemSettingUpdatePayload {
  company_name?: string;
  company_email?: string;
  company_phone?: string;
  company_website?: string;
  company_address?: string;
  timezone?: string;
  currency?: string;
  fiscal_year_start?: string;
  work_start_time?: string;
  work_end_time?: string;
  casual_leave_quota?: number;
  sick_leave_quota?: number;
  earned_leave_quota?: number;
  auto_approve_leaves?: boolean;
  audit_logging_enabled?: boolean;
}

export interface RoleItem {
  id: number;
  name: string;
  description: string;
  user_count: number;
}

export const settingsService = {
  getSettings: async (): Promise<SystemSetting> => {
    const response = await api.get('/settings');
    return response.data;
  },

  updateSettings: async (payload: SystemSettingUpdatePayload): Promise<SystemSetting> => {
    const response = await api.put('/settings', payload);
    return response.data;
  },

  getRoles: async (): Promise<RoleItem[]> => {
    const response = await api.get('/settings/roles');
    return response.data;
  }
};
