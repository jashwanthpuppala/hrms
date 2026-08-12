export type UserRole = 'ADMIN' | 'HR' | 'EMPLOYEE';

export interface User {
  id: number;
  email: string;
  role: UserRole;
  employee_id?: number;
  first_name?: string;
  last_name?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
