import { api } from './api';

export interface Employee {
  id: number;
  user_id: number;
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  department_id: number;
  department_name?: string;
  designation: string;
  joining_date: string;
  employment_type: string;
  manager_id?: number;
  manager_name?: string;
  salary: number;
  status: string;
  profile_photo?: string;
  created_at?: string;
}

export interface EmployeeListParams {
  search?: string;
  department_id?: number;
  status?: string;
  page?: number;
  size?: number;
}

export interface EmployeeListResponse {
  items: Employee[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface EmployeeFormData {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  department_id: number;
  designation: string;
  joining_date: string;
  employment_type: string;
  manager_id?: number;
  salary: number;
  status: string;
  role_name?: string;
  password?: string;
}

export interface EmployeeDetailResponse {
  employee: Employee;
  attendance_summary: {
    total_logged: number;
    present_days: number;
    late_days: number;
    absent_days: number;
    recent_logs: any[];
  };
  leave_summary: {
    casual_quota: number;
    casual_used: number;
    sick_quota: number;
    sick_used: number;
    annual_quota: number;
    annual_used: number;
    recent_requests: any[];
  };
  payroll_summary: {
    basic_salary: number;
    allowances: number;
    tax: number;
    net_salary: number;
    pay_period?: string;
    payment_status?: string;
    payslips: any[];
  };
}

export const employeeService = {
  getEmployees: async (params: EmployeeListParams = {}): Promise<EmployeeListResponse> => {
    const response = await api.get('/employees', { params });
    return response.data;
  },

  getEmployeeById: async (id: number): Promise<EmployeeDetailResponse> => {
    const response = await api.get(`/employees/${id}`);
    return response.data;
  },

  getMyEmployeeProfile: async (): Promise<Employee> => {
    const response = await api.get('/employees/me');
    return response.data;
  },

  createEmployee: async (data: EmployeeFormData): Promise<Employee> => {
    const response = await api.post('/employees', data);
    return response.data;
  },

  updateEmployee: async (id: number, data: Partial<EmployeeFormData>): Promise<Employee> => {
    const response = await api.put(`/employees/${id}`, data);
    return response.data;
  },

  deactivateEmployee: async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`/employees/${id}`);
    return response.data;
  }
};
