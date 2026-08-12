import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarChart3, TrendingUp, CalendarCheck, DollarSign, 
  Clock, RefreshCw, Layers, PieChart, ArrowUpRight
} from 'lucide-react';
import { 
  analyticsService, AnalyticsOverview, HeadcountDepartmentItem, 
  AttendanceTrendItem, LeaveUtilizationItem, PayrollTrendItem 
} from '@/services/analyticsService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

export const AnalyticsDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [headcount, setHeadcount] = useState<HeadcountDepartmentItem[]>([]);
  const [attendanceTrends, setAttendanceTrends] = useState<AttendanceTrendItem[]>([]);
  const [leaveUtilization, setLeaveUtilization] = useState<LeaveUtilizationItem[]>([]);
  const [payrollTrends, setPayrollTrends] = useState<PayrollTrendItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, hc, att, lv, pr] = await Promise.all([
        analyticsService.getOverview(),
        analyticsService.getHeadcount(),
        analyticsService.getAttendanceTrends(),
        analyticsService.getLeaveUtilization(),
        analyticsService.getPayrollTrends()
      ]);

      setOverview(ov);
      setHeadcount(hc);
      setAttendanceTrends(att);
      setLeaveUtilization(lv);
      setPayrollTrends(pr);
    } catch (err: any) {
      console.error('Failed to load executive analytics:', err);
      toast('error', 'Data Sync Failed', 'Unable to fetch real-time analytics feeds.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const departmentColors = [
    'bg-indigo-600 text-indigo-100',
    'bg-purple-600 text-purple-100',
    'bg-emerald-600 text-emerald-100',
    'bg-amber-600 text-amber-100',
    'bg-rose-600 text-rose-100',
    'bg-cyan-600 text-cyan-100'
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* EXECUTIVE HEADER BANNER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest flex items-center gap-1">
                <BarChart3 className="w-3 h-3" /> EXECUTIVE ANALYTICS HUB
              </span>
              <span className="text-xs text-slate-400">NEUZEN AI HRMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Executive Business Intelligence & Data Visualizations
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Real-time executive oversight across headcount distribution, 14-day attendance velocity, leave balance utilization, and 6-month payroll disbursement metrics.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="lg"
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 font-bold"
              onClick={fetchDashboardData}
              isLoading={loading}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh Real-time Feeds
            </Button>
          </div>
        </div>

        {/* KPI SCORECARDS GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
          <div className="bg-slate-800/50 p-4.5 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Active Workforce</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-2xl sm:text-3xl font-black text-white">{overview?.active_employees || 0}</span>
              <span className="text-xs text-emerald-400 font-bold flex items-center gap-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" /> 100% Active
              </span>
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Total Headcount: {overview?.total_employees || 0}</span>
          </div>

          <div className="bg-slate-800/50 p-4.5 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Today's Attendance Rate</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-2xl sm:text-3xl font-black text-white">{overview?.today_attendance_rate || 100}%</span>
              <span className="text-xs text-indigo-400 font-bold flex items-center gap-0.5">
                <CalendarCheck className="w-3.5 h-3.5" /> Live
              </span>
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Present: {overview?.today_present_count || 0} Employees</span>
          </div>

          <div className="bg-slate-800/50 p-4.5 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Monthly Payroll Expense</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-2xl sm:text-3xl font-black text-white">
                ${(overview?.monthly_payroll_expense || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Current Monthly Run-rate</span>
          </div>

          <div className="bg-slate-800/50 p-4.5 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Pending Actions & Pipeline</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-2xl sm:text-3xl font-black text-white">{overview?.pending_leave_requests || 0}</span>
              <span className="text-xs text-amber-400 font-bold flex items-center gap-0.5">
                <Clock className="w-3.5 h-3.5" /> Pending
              </span>
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Onboarding Candidates: {overview?.active_onboarding_candidates || 0}</span>
          </div>
        </div>
      </div>

      {/* VISUAL CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* CHART 1: HEADCOUNT BREAKDOWN BY DEPARTMENT */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <PieChart className="w-4 h-4 text-indigo-600" />
                <h3 className="text-base font-extrabold text-slate-900">Headcount Distribution by Department</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Active workforce allocation across organizational teams</p>
            </div>
            <Badge variant="info">Live Ratios</Badge>
          </div>

          {loading ? (
            <Skeleton className="h-48 w-full rounded-2xl" />
          ) : (
            <div className="space-y-4">
              {/* Stacked Progress Bar */}
              <div className="h-5 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                {headcount.map((dept, idx) => (
                  <div
                    key={dept.department_id}
                    style={{ width: `${Math.max(dept.percentage, 5)}%` }}
                    className={`${departmentColors[idx % departmentColors.length].split(' ')[0]} transition-all duration-500`}
                    title={`${dept.department_name}: ${dept.employee_count} (${dept.percentage}%)`}
                  />
                ))}
              </div>

              {/* Department Breakdown Legend Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {headcount.map((dept, idx) => (
                  <div key={dept.department_id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <div className={`w-3 h-3 rounded-full ${departmentColors[idx % departmentColors.length].split(' ')[0]}`} />
                      <div>
                        <span className="text-xs font-bold text-slate-800 block truncate max-w-[120px]">{dept.department_name}</span>
                        <span className="text-[10px] text-slate-400">{dept.employee_count} Team Members</span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-extrabold text-indigo-600">{dept.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* CHART 2: 14-DAY ATTENDANCE TRENDS */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900">Attendance Velocity & Daily Rate</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Daily presence breakdown across past 14 workdays</p>
            </div>
            <Badge variant="success">14-Day Velocity</Badge>
          </div>

          {loading ? (
            <Skeleton className="h-48 w-full rounded-2xl" />
          ) : (
            <div className="space-y-4">
              <div className="h-48 flex items-end justify-between gap-1.5 pt-4 px-2 bg-slate-50 rounded-2xl border border-slate-100 overflow-x-auto">
                {attendanceTrends.map((t, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group min-w-[28px]">
                    <div className="w-full flex flex-col justify-end items-center h-32 relative">
                      <div
                        style={{ height: `${Math.max(t.attendance_rate, 20)}%` }}
                        className="w-full bg-indigo-600 rounded-t-lg group-hover:bg-indigo-500 transition-all shadow-xs relative"
                      >
                        <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] font-bold py-0.5 px-1.5 rounded whitespace-nowrap z-20 transition-opacity">
                          {t.attendance_rate}%
                        </div>
                      </div>
                    </div>
                    <span className="text-[9px] font-mono font-bold text-slate-400 rotate-45 sm:rotate-0">{t.date}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-center space-x-6 text-xs text-slate-500 pt-1">
                <div className="flex items-center space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded bg-indigo-600" />
                  <span>Present Rate (%)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded bg-amber-500" />
                  <span>Late Check-in</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CHART 3: LEAVE UTILIZATION MATRIX */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-purple-600" />
                <h3 className="text-base font-extrabold text-slate-900">Leave Category Utilization</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Approved vs pending leave request balances</p>
            </div>
            <Badge variant="warning">Quota Analytics</Badge>
          </div>

          {loading ? (
            <Skeleton className="h-48 w-full rounded-2xl" />
          ) : (
            <div className="space-y-3">
              {leaveUtilization.map((item) => (
                <div key={item.leave_type} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-800">{item.leave_type} LEAVE</span>
                    <span className="font-mono text-slate-500">{item.total_days} Total Days Used</span>
                  </div>

                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden flex">
                    <div
                      style={{ width: `${Math.min(item.approved * 25 + 15, 80)}%` }}
                      className="bg-purple-600 h-full"
                      title={`Approved: ${item.approved}`}
                    />
                    <div
                      style={{ width: `${Math.min(item.pending * 20 + 10, 30)}%` }}
                      className="bg-amber-500 h-full"
                      title={`Pending: ${item.pending}`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                    <span>Approved: <strong className="text-slate-800">{item.approved}</strong></span>
                    <span>Pending: <strong className="text-amber-600">{item.pending}</strong></span>
                    <span>Rejected: <strong className="text-rose-600">{item.rejected}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CHART 4: 6-MONTH PAYROLL COST TRAJECTORY */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900">6-Month Payroll Expense Trajectory</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">Monthly salary disbursement totals and average salary</p>
            </div>
            <Badge variant="success">Financial Outflow</Badge>
          </div>

          {loading ? (
            <Skeleton className="h-48 w-full rounded-2xl" />
          ) : (
            <div className="space-y-4">
              <div className="space-y-2.5">
                {payrollTrends.map((p, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                        ${(p.total_disbursement / 1000).toFixed(0)}k
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">{p.month}</span>
                        <span className="text-[10px] text-slate-400">{p.employee_count} Employees Processed</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono font-extrabold text-slate-900 block">
                        ${p.total_disbursement.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] font-mono text-emerald-600">Avg: ${p.avg_salary}/emp</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
