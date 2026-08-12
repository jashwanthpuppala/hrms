import React, { useState, useEffect, useCallback } from 'react';
import { 
  Clock, Play, Square, CheckCircle2, AlertTriangle, Calendar, UserCheck, 
  Search, Filter, Users, UserX, ChevronLeft, ChevronRight, Activity, Zap
} from 'lucide-react';
import { attendanceService, TodayStatus, AttendanceRecord, WorkforceStats } from '@/services/attendanceService';
import { departmentService, Department } from '@/services/departmentService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export const AttendancePage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const isManagement = user?.role === 'ADMIN' || user?.role === 'HR';
  const isAdmin = user?.role === 'ADMIN';

  // Employee State
  const [todayStatus, setTodayStatus] = useState<TodayStatus | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [myHistory, setMyHistory] = useState<AttendanceRecord[]>([]);
  const [myPage, setMyPage] = useState(1);
  const [myPages, setMyPages] = useState(1);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Management State
  const [workforceStats, setWorkforceStats] = useState<WorkforceStats | null>(null);
  const [companyAttendance, setCompanyAttendance] = useState<AttendanceRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filterDate, setFilterDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [filterDept, setFilterDept] = useState<number | undefined>(undefined);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [companyPage, setCompanyPage] = useState(1);
  const [companyPages, setCompanyPages] = useState(1);
  const [companyTotal, setCompanyTotal] = useState(0);
  const [loadingCompany, setLoadingCompany] = useState(false);

  // Real-time Clock Display
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Employee Today Status & History
  const fetchTodayStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await attendanceService.getTodayStatus();
      setTodayStatus(res);
    } catch (err: any) {
      console.error('Failed to load today status:', err);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const fetchMyHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await attendanceService.getMyAttendanceHistory(myPage, 10);
      setMyHistory(res.items);
      setMyPages(res.pages);
    } catch (err: any) {
      console.error('Failed to load my attendance history:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, [myPage]);

  // Fetch Management Workforce Data
  const fetchManagementData = useCallback(async () => {
    if (!isManagement) return;
    setLoadingCompany(true);
    try {
      const [stats, list] = await Promise.all([
        attendanceService.getWorkforceStats(filterDate),
        attendanceService.getCompanyAttendance({
          date: filterDate,
          department_id: filterDept,
          status: filterStatus || undefined,
          search: filterSearch || undefined,
          page: companyPage,
          size: 10
        })
      ]);
      setWorkforceStats(stats);
      setCompanyAttendance(list.items);
      setCompanyPages(list.pages);
      setCompanyTotal(list.total);
    } catch (err: any) {
      console.error('Failed to load workforce attendance:', err);
    } finally {
      setLoadingCompany(false);
    }
  }, [isManagement, filterDate, filterDept, filterStatus, filterSearch, companyPage]);

  useEffect(() => {
    fetchTodayStatus();
    fetchMyHistory();
  }, [fetchTodayStatus, fetchMyHistory]);

  useEffect(() => {
    if (isManagement) {
      fetchManagementData();
      departmentService.getDepartments().then(setDepartments).catch(() => {});
    }
  }, [isManagement, fetchManagementData]);

  // Live Timer Tick for WORKING state
  useEffect(() => {
    if (todayStatus?.status === 'WORKING' && todayStatus.check_in) {
      // Calculate elapsed seconds from check_in string (e.g. "09:15 AM")
      const calculateElapsed = () => {
        const now = new Date();
        const [timePart, modifier] = todayStatus.check_in!.split(' ');
        let [hours, minutes] = timePart.split(':').map(Number);
        if (modifier === 'PM' && hours < 12) hours += 12;
        if (modifier === 'AM' && hours === 12) hours = 0;

        const checkInDate = new Date();
        checkInDate.setHours(hours, minutes, 0, 0);

        const diffSeconds = Math.max(0, Math.floor((now.getTime() - checkInDate.getTime()) / 1000));
        setElapsedSeconds(diffSeconds);
      };

      calculateElapsed();
      const timer = setInterval(calculateElapsed, 1000);
      return () => clearInterval(timer);
    }
  }, [todayStatus]);

  const handleCheckIn = async () => {
    setIsSubmitting(true);
    try {
      const res = await attendanceService.checkIn();
      toast('success', 'Checked In Successfully', res.message);
      await fetchTodayStatus();
      await fetchMyHistory();
    } catch (err: any) {
      toast('error', 'Check-in Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setIsSubmitting(true);
    try {
      const res = await attendanceService.checkOut();
      toast('success', 'Checked Out Successfully', res.message);
      await fetchTodayStatus();
      await fetchMyHistory();
    } catch (err: any) {
      toast('error', 'Check-out Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatSecondsToHHMMSS = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    return `${hrs.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m ${secs.toString().padStart(2, '0')}s`;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* SECTION 1: EMPLOYEE PERSONAL WORKDAY COCKPIT */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        {/* Subtle background gradient accents */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest">
                NEUZEN AI HRMS
              </span>
              <span className="text-xs text-slate-400">Server Synchronized</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Personal Workday Cockpit
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md">
              Log daily attendance, track live working hours, and review personal workday logs.
            </p>
          </div>

          {/* Real-time Clock Widget */}
          <div className="bg-slate-800/80 backdrop-blur-md px-6 py-4 rounded-2xl border border-slate-700/60 flex items-center space-x-4 shadow-inner shrink-0">
            <Clock className="w-8 h-8 text-indigo-400 animate-pulse" />
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Server Time</span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-white tracking-widest">
                {currentTime || '09:00:00 AM'}
              </span>
            </div>
          </div>
        </div>

        {/* WORKDAY STATUS & ACTION BAR */}
        <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6 items-center relative z-10">
          {/* Status Indicator */}
          <div className="flex items-center space-x-4 bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold shadow-md shrink-0
              ${todayStatus?.status === 'WORKING' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : ''}
              ${todayStatus?.status === 'COMPLETED' ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : ''}
              ${todayStatus?.status === 'NOT_CHECKED_IN' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : ''}
            `}>
              {todayStatus?.status === 'WORKING' && <Zap className="w-6 h-6 animate-pulse" />}
              {todayStatus?.status === 'COMPLETED' && <CheckCircle2 className="w-6 h-6" />}
              {todayStatus?.status === 'NOT_CHECKED_IN' && <AlertTriangle className="w-6 h-6" />}
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Today's Status</span>
              <span className="text-base font-bold text-white tracking-tight">
                {todayStatus?.status === 'WORKING' && 'Working Active'}
                {todayStatus?.status === 'COMPLETED' && 'Workday Completed'}
                {todayStatus?.status === 'NOT_CHECKED_IN' && 'Not Checked In'}
              </span>
              {todayStatus?.check_in && (
                <span className="text-xs text-slate-400 block mt-0.5">
                  Checked in at {todayStatus.check_in}
                </span>
              )}
            </div>
          </div>

          {/* Live Timer Counter */}
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40 text-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
              {todayStatus?.status === 'WORKING' ? 'Live Elapsed Duration' : 'Logged Working Hours'}
            </span>
            <span className="text-xl sm:text-2xl font-mono font-bold text-indigo-400 mt-1 block">
              {todayStatus?.status === 'WORKING' 
                ? formatSecondsToHHMMSS(elapsedSeconds)
                : `${todayStatus?.working_hours || 0.0} hrs`
              }
            </span>
          </div>

          {/* Action Button */}
          <div className="flex justify-end">
            {todayStatus?.status === 'NOT_CHECKED_IN' && (
              <Button
                variant="primary"
                size="lg"
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/30 text-white font-bold px-8 py-3 rounded-xl"
                onClick={handleCheckIn}
                isLoading={isSubmitting}
                leftIcon={<Play className="w-5 h-5 fill-current" />}
              >
                CHECK IN TO WORKDAY
              </Button>
            )}

            {todayStatus?.status === 'WORKING' && (
              <Button
                variant="danger"
                size="lg"
                className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-600/30 text-white font-bold px-8 py-3 rounded-xl"
                onClick={handleCheckOut}
                isLoading={isSubmitting}
                leftIcon={<Square className="w-5 h-5 fill-current" />}
              >
                COMPLETE & CHECK OUT
              </Button>
            )}

            {todayStatus?.status === 'COMPLETED' && (
              <div className="flex items-center space-x-2 px-6 py-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs text-center w-full justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Workday Completed ({todayStatus.working_hours} hrs logged)</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 2: MANAGEMENT WORKFORCE ATTENDANCE INTELLIGENCE (ADMIN / HR ONLY) */}
      {isManagement && (
        <div className="space-y-6 pt-4">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-600" /> Workforce Attendance Intelligence
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Organization-level attendance monitoring workspace for Admin & HR operations.
              </p>
            </div>

            {/* Date Selector */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-500">Monitoring Date:</span>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Workforce Status Intelligence Bar (5 Cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex justify-between items-center text-emerald-600 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider">Working Now</span>
                <Zap className="w-4 h-4" />
              </div>
              <span className="text-2xl font-bold text-slate-900">
                {workforceStats?.currently_working || 0}
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex justify-between items-center text-indigo-600 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider">Checked In</span>
                <UserCheck className="w-4 h-4" />
              </div>
              <span className="text-2xl font-bold text-slate-900">
                {workforceStats?.checked_in || 0}
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex justify-between items-center text-amber-600 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider">Late Arrivals</span>
                <Clock className="w-4 h-4" />
              </div>
              <span className="text-2xl font-bold text-slate-900">
                {workforceStats?.late_arrivals || 0}
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex justify-between items-center text-purple-600 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider">On Leave</span>
                <Calendar className="w-4 h-4" />
              </div>
              <span className="text-2xl font-bold text-slate-900">
                {workforceStats?.on_leave || 0}
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex justify-between items-center text-rose-600 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider">Not Checked In</span>
                <UserX className="w-4 h-4" />
              </div>
              <span className="text-2xl font-bold text-slate-900">
                {workforceStats?.not_checked_in || 0}
              </span>
            </div>
          </div>

          {/* Company Attendance Filters & Data Table */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search employee name or code..."
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <select
                value={filterDept || ''}
                onChange={(e) => setFilterDept(e.target.value ? Number(e.target.value) : undefined)}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Leave">Leave</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
          </div>

          {/* Company Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {loadingCompany ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-10 w-full rounded" />)}
              </div>
            ) : companyAttendance.length === 0 ? (
              <EmptyState
                title="No Attendance Logs Found"
                description={`No records found for ${filterDate} matching the selected criteria.`}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Check In</th>
                      <th className="py-3 px-4">Check Out</th>
                      <th className="py-3 px-4">Working Hours</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {companyAttendance.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{r.employee_name}</p>
                          <p className="text-[11px] font-mono text-slate-500">{r.employee_code}</p>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-700">{r.department_name || 'N/A'}</td>
                        <td className="py-3 px-4 text-slate-800 font-medium">{r.check_in || '--:--'}</td>
                        <td className="py-3 px-4 text-slate-800 font-medium">{r.check_out || '--:--'}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.working_hours} hrs</td>
                        <td className="py-3 px-4">
                          <Badge variant={r.status === 'Present' ? 'success' : r.status === 'Late' ? 'warning' : 'danger'}>
                            {r.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: PERSONAL ATTENDANCE HISTORY LOG */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" /> My Attendance History Log
          </h3>
          <span className="text-xs text-slate-400">Sorted Recent First</span>
        </div>

        {loadingHistory ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-10 w-full rounded" />)}
          </div>
        ) : myHistory.length === 0 ? (
          <EmptyState
            title="No Personal Attendance History"
            description="You haven't logged any attendance check-in records yet."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Check In</th>
                  <th className="py-3 px-4">Check Out</th>
                  <th className="py-3 px-4">Working Hours</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myHistory.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{r.date}</td>
                    <td className="py-3 px-4 font-medium text-slate-700">{r.check_in || '--:--'}</td>
                    <td className="py-3 px-4 font-medium text-slate-700">{r.check_out || '--:--'}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.working_hours} hrs</td>
                    <td className="py-3 px-4">
                      <Badge variant={r.status === 'Present' ? 'success' : r.status === 'Late' ? 'warning' : 'danger'}>
                        {r.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{r.notes || 'Normal workday'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
