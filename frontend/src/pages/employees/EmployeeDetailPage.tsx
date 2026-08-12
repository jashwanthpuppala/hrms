import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  User as UserIcon, ArrowLeft, Mail, Phone, MapPin, Calendar, Building2, 
  Briefcase, DollarSign, Clock, FileText, CheckCircle2, AlertCircle, Shield
} from 'lucide-react';
import { employeeService, EmployeeDetailResponse } from '@/services/employeeService';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

export const EmployeeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [data, setData] = useState<EmployeeDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'personal' | 'employment' | 'attendance' | 'leave' | 'payroll'>('personal');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    employeeService.getEmployeeById(Number(id))
      .then((res) => setData(res))
      .catch((err) => {
        console.error('Failed to load employee details:', err);
        toast('error', 'Failed to load profile', err.response?.data?.detail || 'Employee not found');
        navigate('/employees');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, toast]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!data) return null;

  const { employee: emp, attendance_summary: att, leave_summary: leave, payroll_summary: pay } = data;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Back Button */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => navigate('/employees')}
        >
          Back to Employee Directory
        </Button>
      </div>

      {/* Hero Profile Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white font-bold text-xl flex items-center justify-center shadow-lg shadow-indigo-600/20 shrink-0">
              {emp.first_name[0]}{emp.last_name[0]}
            </div>
            <div>
              <div className="flex items-center space-x-2.5">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {emp.first_name} {emp.last_name}
                </h1>
                <Badge variant={emp.status === 'Active' ? 'success' : 'danger'}>
                  {emp.status}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-indigo-600 mt-0.5">
                {emp.designation} • <span className="text-slate-600 font-medium">{emp.department_name}</span>
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1 font-mono font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                  {emp.employee_code}
                </span>
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {emp.email}
                </span>
                {emp.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> {emp.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-xs text-slate-500 block">Joining Date</span>
            <span className="text-sm font-semibold text-slate-800">{emp.joining_date}</span>
          </div>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-8">
          {[
            { id: 'personal', label: 'Personal Information' },
            { id: 'employment', label: 'Employment Details' },
            { id: 'attendance', label: 'Attendance Summary' },
            { id: 'leave', label: 'Leave Balances' },
            { id: 'payroll', label: 'Payroll & Payslips' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`
                py-3 px-1 text-xs sm:text-sm font-semibold border-b-2 transition-all duration-150 whitespace-nowrap
                ${activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* TAB CONTENT: PERSONAL INFORMATION */}
      {activeTab === 'personal' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Personal Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-sm">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">First Name</span>
              <span className="font-semibold text-slate-800 mt-1 block">{emp.first_name}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Last Name</span>
              <span className="font-semibold text-slate-800 mt-1 block">{emp.last_name}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Email Address</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.email}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Phone Number</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.phone || 'Not provided'}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Date of Birth</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.date_of_birth || 'Not provided'}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Gender</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.gender || 'Not specified'}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-xs text-slate-400 font-semibold uppercase block">Residential Address</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.address || 'Not provided'}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: EMPLOYMENT DETAILS */}
      {activeTab === 'employment' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Employment & Organizational Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-sm">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Employee Code</span>
              <span className="font-mono font-bold text-indigo-600 mt-1 block">{emp.employee_code}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Department</span>
              <span className="font-semibold text-slate-800 mt-1 block">{emp.department_name}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Designation</span>
              <span className="font-semibold text-slate-800 mt-1 block">{emp.designation}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Joining Date</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.joining_date}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Employment Type</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.employment_type}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Reporting Manager</span>
              <span className="font-medium text-slate-800 mt-1 block">{emp.manager_name || 'Direct Executive'}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Annual Base Salary</span>
              <span className="font-mono font-bold text-slate-900 mt-1 block">${emp.salary.toLocaleString()} / yr</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase block">Employment Status</span>
              <Badge variant={emp.status === 'Active' ? 'success' : 'danger'} className="mt-1">
                {emp.status}
              </Badge>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: ATTENDANCE SUMMARY */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
              <span className="text-xs text-slate-500 font-semibold uppercase">Total Logged</span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">{att.total_logged}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
              <span className="text-xs text-emerald-600 font-semibold uppercase">Present Days</span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">{att.present_days}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
              <span className="text-xs text-amber-600 font-semibold uppercase">Late Arrivals</span>
              <span className="text-2xl font-bold text-amber-700 mt-1 block">{att.late_days}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
              <span className="text-xs text-rose-600 font-semibold uppercase">Absent / Leave</span>
              <span className="text-2xl font-bold text-rose-700 mt-1 block">{att.absent_days}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm">Recent Attendance Logs</h4>
            </div>
            {att.recent_logs.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">No recent attendance records logged.</p>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Check In</th>
                    <th className="py-3 px-4">Check Out</th>
                    <th className="py-3 px-4">Working Hours</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {att.recent_logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 px-4 font-semibold text-slate-800">{log.date}</td>
                      <td className="py-3 px-4">{log.check_in || '--:--'}</td>
                      <td className="py-3 px-4">{log.check_out || '--:--'}</td>
                      <td className="py-3 px-4 font-mono font-medium">{log.working_hours} hrs</td>
                      <td className="py-3 px-4">
                        <Badge variant={log.status === 'Present' ? 'success' : log.status === 'Late' ? 'warning' : 'danger'}>
                          {log.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: LEAVE SUMMARY */}
      {activeTab === 'leave' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-slate-700 uppercase">Casual Leave</span>
                <span className="text-xs font-bold text-indigo-600">{leave.casual_used} / {leave.casual_quota} days used</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${(leave.casual_used / leave.casual_quota) * 100}%` }} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-slate-700 uppercase">Sick Leave</span>
                <span className="text-xs font-bold text-indigo-600">{leave.sick_used} / {leave.sick_quota} days used</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${(leave.sick_used / leave.sick_quota) * 100}%` }} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-slate-700 uppercase">Annual Leave</span>
                <span className="text-xs font-bold text-indigo-600">{leave.annual_used} / {leave.annual_quota} days used</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${(leave.annual_used / leave.annual_quota) * 100}%` }} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm">Recent Leave Applications</h4>
            </div>
            {leave.recent_requests.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">No leave requests submitted yet.</p>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase">
                    <th className="py-3 px-4">Leave Type</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Days</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leave.recent_requests.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-semibold text-slate-800">{r.leave_type}</td>
                      <td className="py-3 px-4">{r.start_date} to {r.end_date}</td>
                      <td className="py-3 px-4 font-mono font-medium">{r.days_count}</td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{r.reason}</td>
                      <td className="py-3 px-4">
                        <Badge variant={r.status === 'Approved' ? 'success' : r.status === 'Pending' ? 'warning' : 'danger'}>
                          {r.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: PAYROLL & PAYSLIPS */}
      {activeTab === 'payroll' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-400 font-bold uppercase">Basic Salary (Monthly)</span>
              <span className="text-xl font-bold text-slate-900 mt-1 block">${pay.basic_salary.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-xs text-emerald-600 font-bold uppercase">Allowances</span>
              <span className="text-xl font-bold text-emerald-700 mt-1 block">+${pay.allowances.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-xs text-rose-600 font-bold uppercase">Tax Deductions</span>
              <span className="text-xl font-bold text-rose-700 mt-1 block">-${pay.tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="bg-indigo-600 text-white p-4 rounded-xl shadow-md shadow-indigo-600/20">
              <span className="text-xs font-bold uppercase text-indigo-200">Net Take-Home Pay</span>
              <span className="text-xl font-bold mt-1 block">${pay.net_salary.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm">Issued Payslips</h4>
            </div>
            {pay.payslips.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">No payslips generated for this employee yet.</p>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase">
                    <th className="py-3 px-4">Payslip Number</th>
                    <th className="py-3 px-4">Pay Period</th>
                    <th className="py-3 px-4">Generated Date</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pay.payslips.map((slip) => (
                    <tr key={slip.id}>
                      <td className="py-3 px-4 font-mono font-bold text-indigo-600">{slip.payslip_number}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{slip.pay_period}</td>
                      <td className="py-3 px-4 text-slate-500">{slip.generated_at}</td>
                      <td className="py-3 px-4 text-right">
                        <Button variant="outline" size="sm" onClick={() => navigate('/payroll')}>
                          View Payslip
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
