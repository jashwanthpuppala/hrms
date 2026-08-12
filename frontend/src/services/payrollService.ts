import { api } from './api';

export interface PayrollRecord {
  id: number;
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department_name: string;
  designation: string;
  pay_period: string;
  basic_salary: number;
  allowances: number;
  bonus: number;
  deductions: number;
  tax: number;
  net_salary: number;
  payment_status: 'Pending' | 'Processed' | 'Paid';
  payment_date?: string;
  payslip_id?: number;
  payslip_number?: string;
  created_at: string;
}

export interface PayrollListResponse {
  items: PayrollRecord[];
  total: number;
  page: number;
  size: number;
  pages: number;
  total_net_disbursed: number;
  total_tax_collected: number;
  total_deductions: number;
}

export interface PayslipDetail {
  id: number;
  payroll_id: number;
  employee_id: number;
  employee_code: string;
  employee_name: string;
  department_name: string;
  designation: string;
  payslip_number: string;
  pay_period: string;
  basic_salary: number;
  allowances: number;
  bonus: number;
  deductions: number;
  tax: number;
  net_salary: number;
  payment_status: string;
  payment_date?: string;
  generated_at: string;
}

export const payrollService = {
  processBatchPayroll: async (pay_period: string): Promise<PayrollRecord[]> => {
    const response = await api.post('/payroll/process', { pay_period });
    return response.data;
  },

  getCompanyPayroll: async (params: {
    pay_period?: string;
    department_id?: number;
    search?: string;
    page?: number;
    size?: number;
  } = {}): Promise<PayrollListResponse> => {
    const response = await api.get('/payroll', { params });
    return response.data;
  },

  getMyPayroll: async (): Promise<PayrollRecord[]> => {
    const response = await api.get('/payroll/my');
    return response.data;
  },

  getPayslip: async (payslipId: number): Promise<PayslipDetail> => {
    const response = await api.get(`/payslips/${payslipId}`);
    return response.data;
  }
};
