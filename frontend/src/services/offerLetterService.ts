import { api } from './api';

export interface OfferLetter {
  id: number;
  onboarding_id: number;
  candidate_name: string;
  email: string;
  position: string;
  department_name: string;
  joining_date: string;
  salary: number;
  employment_type: string;
  reporting_manager_name?: string;
  terms?: string;
  issued_date: string;
}

export const offerLetterService = {
  generateOfferLetter: async (onboarding_id: number, terms?: string): Promise<OfferLetter> => {
    const response = await api.post('/offer-letters', { onboarding_id, terms });
    return response.data;
  },

  getOfferLetter: async (id: number): Promise<OfferLetter> => {
    const response = await api.get(`/offer-letters/${id}`);
    return response.data;
  }
};
