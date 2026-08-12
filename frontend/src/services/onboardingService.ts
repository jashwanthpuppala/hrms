import { api } from './api';

export interface OnboardingCandidate {
  id: number;
  candidate_name: string;
  email: string;
  phone: string;
  position: string;
  department_id: number;
  department_name?: string;
  joining_date: string;
  salary: number;
  employment_type: string;
  reporting_manager_id?: number;
  reporting_manager_name?: string;
  status: 'Initiated' | 'Documents Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  has_offer_letter: boolean;
  offer_letter_id?: number;
  created_at: string;
  updated_at?: string;
}

export interface OnboardingListResponse {
  items: OnboardingCandidate[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface CreateCandidatePayload {
  candidate_name: string;
  email: string;
  phone: string;
  position: string;
  department_id: number;
  joining_date: string;
  salary: number;
  employment_type: string;
  reporting_manager_id?: number;
}

export const onboardingService = {
  getPipeline: async (params: {
    status?: string;
    department_id?: number;
    search?: string;
    page?: number;
    size?: number;
  } = {}): Promise<OnboardingListResponse> => {
    const response = await api.get('/onboarding', { params });
    return response.data;
  },

  createCandidate: async (payload: CreateCandidatePayload): Promise<OnboardingCandidate> => {
    const response = await api.post('/onboarding', payload);
    return response.data;
  },

  getCandidate: async (id: number): Promise<OnboardingCandidate> => {
    const response = await api.get(`/onboarding/${id}`);
    return response.data;
  },

  updateStage: async (id: number, status: string): Promise<OnboardingCandidate> => {
    const response = await api.put(`/onboarding/${id}`, { status });
    return response.data;
  }
};
