import { api } from './api';

export interface AnalyticsOverview {
  total_employees: number;
  active_employees: number;
  today_attendance_rate: number;
  today_present_count: number;
  monthly_payroll_expense: number;
  pending_leave_requests: number;
  active_onboarding_candidates: number;
}

export interface HeadcountDepartmentItem {
  department_id: number;
  department_name: string;
  employee_count: number;
  percentage: number;
}

export interface AttendanceTrendItem {
  date: string;
  present: number;
  late: number;
  absent: number;
  attendance_rate: number;
}

export interface LeaveUtilizationItem {
  leave_type: string;
  approved: number;
  pending: number;
  rejected: number;
  total_days: number;
}

export interface PayrollTrendItem {
  month: string;
  total_disbursement: number;
  employee_count: number;
  avg_salary: number;
}

export const analyticsService = {
  getOverview: async (): Promise<AnalyticsOverview> => {
    const response = await api.get('/analytics/overview');
    return response.data;
  },

  getHeadcount: async (): Promise<HeadcountDepartmentItem[]> => {
    const response = await api.get('/analytics/headcount');
    return response.data;
  },

  getAttendanceTrends: async (): Promise<AttendanceTrendItem[]> => {
    const response = await api.get('/analytics/attendance-trends');
    return response.data;
  },

  getLeaveUtilization: async (): Promise<LeaveUtilizationItem[]> => {
    const response = await api.get('/analytics/leave-utilization');
    return response.data;
  },

  getPayrollTrends: async (): Promise<PayrollTrendItem[]> => {
    const response = await api.get('/analytics/payroll-trends');
    return response.data;
  }
};
