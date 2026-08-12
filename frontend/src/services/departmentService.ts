import { api } from './api';

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
}

export const departmentService = {
  getDepartments: async (): Promise<Department[]> => {
    const response = await api.get('/departments');
    return response.data;
  }
};
