import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { Layout } from '@/components/layout/Layout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LoginPage } from '@/pages/auth/LoginPage';
import { EmployeeListPage } from '@/pages/employees/EmployeeListPage';
import { EmployeeDetailPage } from '@/pages/employees/EmployeeDetailPage';
import { AttendancePage } from '@/pages/attendance/AttendancePage';
import { LeaveJourneyPage } from '@/pages/leaves/LeaveJourneyPage';
import { OnboardingPipelinePage } from '@/pages/onboarding/OnboardingPipelinePage';
import { PayrollConsolePage } from '@/pages/payroll/PayrollConsolePage';
import { HRCalendarPage } from '@/pages/calendar/HRCalendarPage';
import { AuditLogsPage } from '@/pages/audit/AuditLogsPage';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import { AnalyticsDashboardPage } from '@/pages/dashboard/AnalyticsDashboardPage';
import { SystemSettingsPage } from '@/pages/settings/SystemSettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Auth Route */}
              <Route path="/login" element={<LoginPage />} />

              {/* Protected SaaS Layout Routes */}
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                
                {/* Executive Analytics Dashboard */}
                <Route
                  path="dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                      <AnalyticsDashboardPage />
                    </ProtectedRoute>
                  }
                />
                
                {/* Admin & HR Employee Management Routes */}
                <Route
                  path="employees"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR']}>
                      <EmployeeListPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="employees/:id"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                      <EmployeeDetailPage />
                    </ProtectedRoute>
                  }
                />

                {/* Attendance Module Route */}
                <Route
                  path="attendance"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                      <AttendancePage />
                    </ProtectedRoute>
                  }
                />

                {/* Leave Management Module Route */}
                <Route
                  path="leaves"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                      <LeaveJourneyPage />
                    </ProtectedRoute>
                  }
                />

                {/* Candidate Onboarding Pipeline & Digital Offer Letters */}
                <Route
                  path="onboarding"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR']}>
                      <OnboardingPipelinePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="offer-letters"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR']}>
                      <OnboardingPipelinePage />
                    </ProtectedRoute>
                  }
                />

                {/* Payroll Processing & Payslips */}
                <Route
                  path="payroll"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                      <PayrollConsolePage />
                    </ProtectedRoute>
                  }
                />

                {/* Interactive HR Calendar & Company Holidays */}
                <Route
                  path="calendar"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                      <HRCalendarPage />
                    </ProtectedRoute>
                  }
                />

                {/* System Audit Logs & Compliance Engine */}
                <Route
                  path="audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AuditLogsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Real-time Notification Center & Broadcast Portal */}
                <Route
                  path="notifications"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR', 'EMPLOYEE']}>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                
                {/* Phase 14: System Settings & RBAC Management */}
                <Route
                  path="settings"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'HR']}>
                      <SystemSettingsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
};

export default App;
