import { api } from './api';

export interface TodayStatus {
  checked_in: boolean;
  checked_out: boolean;
  status: 'NOT_CHECKED_IN' | 'WORKING' | 'COMPLETED';
  check_in?: string;
  check_out?: string;
  working_hours: number;
  server_time: string;
  attendance_id?: number;
}

export interface AttendanceRecord {
  id: number;
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department_name?: string;
  designation?: string;
  date: string;
  check_in?: string;
  check_out?: string;
  working_hours: number;
  status: string;
  notes?: string;
}

export interface AttendanceListResponse {
  items: AttendanceRecord[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface WorkforceStats {
  total_employees: number;
  currently_working: number;
  checked_in: number;
  late_arrivals: number;
  on_leave: number;
  not_checked_in: number;
  date: string;
}

export const attendanceService = {
  checkIn: async (): Promise<{ message: string; status: string; check_in: string }> => {
    const response = await api.post('/attendance/check-in');
    return response.data;
  },

  checkOut: async (): Promise<{ message: string; working_hours: number; check_out: string }> => {
    const response = await api.post('/attendance/check-out');
    return response.data;
  },

  getTodayStatus: async (): Promise<TodayStatus> => {
    const response = await api.get('/attendance/status/today');
    return response.data;
  },

  getMyAttendanceHistory: async (page = 1, size = 10): Promise<AttendanceListResponse> => {
    const response = await api.get('/attendance/my', { params: { page, size } });
    return response.data;
  },

  getWorkforceStats: async (date?: string): Promise<WorkforceStats> => {
    const response = await api.get('/attendance/stats', { params: { date } });
    return response.data;
  },

  getCompanyAttendance: async (params: {
    date?: string;
    department_id?: number;
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  } = {}): Promise<AttendanceListResponse> => {
    const response = await api.get('/attendance', { params });
    return response.data;
  }
};
