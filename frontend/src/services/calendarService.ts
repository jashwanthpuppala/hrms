import { api } from './api';

export interface UnifiedCalendarEvent {
  id: string;
  source_id: number;
  title: string;
  event_type: 'Leave' | 'Holiday' | 'Onboarding' | 'Company Event';
  start_date: string;
  end_date: string;
  description?: string;
  category: 'Company' | 'Holiday' | 'HR' | 'Personal';
  employee_name?: string;
  department_name?: string;
}

export interface CalendarMonthResponse {
  month: string;
  events: UnifiedCalendarEvent[];
  total_events: number;
  holidays_count: number;
  leaves_count: number;
  onboarding_count: number;
  company_events_count: number;
}

export interface CreateEventPayload {
  title: string;
  event_type: string;
  start_date: string;
  end_date: string;
  description?: string;
  is_public?: boolean;
}

export interface CreateHolidayPayload {
  title: string;
  date: string;
  description?: string;
  is_optional?: boolean;
}

export const calendarService = {
  getEvents: async (month?: string): Promise<CalendarMonthResponse> => {
    const response = await api.get('/calendar/events', { params: { month } });
    return response.data;
  },

  createEvent: async (payload: CreateEventPayload): Promise<UnifiedCalendarEvent> => {
    const response = await api.post('/calendar/events', payload);
    return response.data;
  },

  addHoliday: async (payload: CreateHolidayPayload) => {
    const response = await api.post('/calendar/holidays', payload);
    return response.data;
  },

  getHolidays: async () => {
    const response = await api.get('/calendar/holidays');
    return response.data;
  }
};
