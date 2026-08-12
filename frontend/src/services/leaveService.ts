import { api } from './api';

export interface LeaveBalance {
  id: number;
  employee_id: number;
  year: number;
  casual_allocated: number;
  casual_used: number;
  casual_remaining: number;
  sick_allocated: number;
  sick_used: number;
  sick_remaining: number;
  annual_allocated: number;
  annual_used: number;
  annual_remaining: number;
}

export interface LeaveRequest {
  id: number;
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department_name?: string;
  designation?: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  applied_on: string;
  reviewed_by_name?: string;
  reviewed_at?: string;
  rejection_reason?: string;
}

export interface LeaveJourneyResponse {
  balances: LeaveBalance;
  upcoming_leaves: LeaveRequest[];
  recent_requests: LeaveRequest[];
}

export interface LeaveListResponse {
  items: LeaveRequest[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface ApplyLeavePayload {
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export const leaveService = {
  applyLeave: async (payload: ApplyLeavePayload): Promise<LeaveRequest> => {
    const response = await api.post('/leaves', payload);
    return response.data;
  },

  getMyLeaveJourney: async (): Promise<LeaveJourneyResponse> => {
    const response = await api.get('/leaves/my');
    return response.data;
  },

  getCompanyLeaves: async (params: {
    status?: string;
    leave_type?: string;
    department_id?: number;
    search?: string;
    page?: number;
    size?: number;
  } = {}): Promise<LeaveListResponse> => {
    const response = await api.get('/leaves', { params });
    return response.data;
  },

  approveLeave: async (id: number): Promise<LeaveRequest> => {
    const response = await api.put(`/leaves/${id}/approve`);
    return response.data;
  },

  rejectLeave: async (id: number, rejection_reason: string): Promise<LeaveRequest> => {
    const response = await api.put(`/leaves/${id}/reject`, { rejection_reason });
    return response.data;
  }
};
