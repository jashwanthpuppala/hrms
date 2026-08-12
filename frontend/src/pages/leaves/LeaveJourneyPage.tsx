import React, { useState, useEffect, useCallback } from 'react';
import { 
  Calendar, Plus, CheckCircle2, XCircle, Clock, AlertCircle, Search, Filter, 
  ChevronRight, ArrowRight, ShieldAlert, Sparkles, Layers, FileText, Check, X
} from 'lucide-react';
import { leaveService, LeaveJourneyResponse, LeaveRequest, LeaveBalance, LeaveListResponse } from '@/services/leaveService';
import { departmentService, Department } from '@/services/departmentService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export const LeaveJourneyPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const isManagement = user?.role === 'ADMIN' || user?.role === 'HR';

  // Employee State
  const [journeyData, setJourneyData] = useState<LeaveJourneyResponse | null>(null);
  const [loadingJourney, setLoadingJourney] = useState(true);

  // Apply Leave Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<string>('Casual');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Management State
  const [companyLeaves, setCompanyLeaves] = useState<LeaveRequest[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('Pending');
  const [filterType, setFilterType] = useState<string>('');
  const [filterDept, setFilterDept] = useState<number | undefined>(undefined);
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [companyPage, setCompanyPage] = useState(1);
  const [companyPages, setCompanyPages] = useState(1);
  const [companyTotal, setCompanyTotal] = useState(0);
  const [loadingCompany, setLoadingCompany] = useState(false);

  // Reject Modal State
  const [rejectingLeave, setRejectingLeave] = useState<LeaveRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [processingAction, setProcessingAction] = useState(false);

  // Fetch Employee Journey Data
  const fetchJourney = useCallback(async () => {
    setLoadingJourney(true);
    try {
      const res = await leaveService.getMyLeaveJourney();
      setJourneyData(res);
    } catch (err: any) {
      console.error('Failed to load leave journey:', err);
    } finally {
      setLoadingJourney(false);
    }
  }, []);

  // Fetch Management Operations Data
  const fetchManagementLeaves = useCallback(async () => {
    if (!isManagement) return;
    setLoadingCompany(true);
    try {
      const res = await leaveService.getCompanyLeaves({
        status: filterStatus || undefined,
        leave_type: filterType || undefined,
        department_id: filterDept,
        search: filterSearch || undefined,
        page: companyPage,
        size: 10
      });
      setCompanyLeaves(res.items);
      setCompanyPages(res.pages);
      setCompanyTotal(res.total);
    } catch (err: any) {
      console.error('Failed to load company leaves:', err);
    } finally {
      setLoadingCompany(false);
    }
  }, [isManagement, filterStatus, filterType, filterDept, filterSearch, companyPage]);

  useEffect(() => {
    fetchJourney();
  }, [fetchJourney]);

  useEffect(() => {
    if (isManagement) {
      fetchManagementLeaves();
      departmentService.getDepartments().then(setDepartments).catch(() => {});
    }
  }, [isManagement, fetchManagementLeaves]);

  // Calculate Duration & Balance Preview
  const calculateRequestedDays = () => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) return 0;
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const requestedDays = calculateRequestedDays();

  const getAvailableQuotaForType = () => {
    if (!journeyData?.balances) return 0;
    const b = journeyData.balances;
    if (leaveType === 'Casual') return b.casual_remaining;
    if (leaveType === 'Sick') return b.sick_remaining;
    if (leaveType === 'Annual') return b.annual_remaining;
    return 999;
  };

  const availableQuota = getAvailableQuotaForType();
  const remainingAfterApproval = availableQuota - requestedDays;
  const isInvalidRange = Boolean(startDate && endDate && new Date(endDate) < new Date(startDate));
  const isInsufficient = requestedDays > availableQuota;

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isInvalidRange || isInsufficient || requestedDays <= 0) return;

    setSubmitting(true);
    try {
      await leaveService.applyLeave({
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate,
        reason
      });
      toast('success', 'Leave Submitted', 'Your leave request has been submitted for manager review.');
      setIsApplyModalOpen(false);
      setStartDate('');
      setEndDate('');
      setReason('');
      await fetchJourney();
      if (isManagement) fetchManagementLeaves();
    } catch (err: any) {
      toast('error', 'Submission Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id: number) => {
    setProcessingAction(true);
    try {
      await leaveService.approveLeave(id);
      toast('success', 'Leave Approved', 'Leave request approved and balance automatically updated.');
      await fetchManagementLeaves();
      await fetchJourney();
    } catch (err: any) {
      toast('error', 'Approval Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectingLeave || !rejectionReason.trim()) return;

    setProcessingAction(true);
    try {
      await leaveService.rejectLeave(rejectingLeave.id, rejectionReason.trim());
      toast('success', 'Leave Rejected', 'Rejection decision and comment recorded.');
      setRejectingLeave(null);
      setRejectionReason('');
      await fetchManagementLeaves();
      await fetchJourney();
    } catch (err: any) {
      toast('error', 'Rejection Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* SECTION 1: EMPLOYEE LEAVE JOURNEY & BALANCE COCKPIT */}
      <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-indigo-900/50">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest">
                NEUZEN AI LEAVE JOURNEY
              </span>
              <span className="text-xs text-slate-400">Year {new Date().getFullYear()} Quota</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Leave & Absence Planning Console
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md">
              Review annual leave balances, plan time off, and track request progression.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30 self-start lg:self-center"
            onClick={() => setIsApplyModalOpen(true)}
            leftIcon={<Plus className="w-5 h-5" />}
          >
            APPLY FOR TIME OFF
          </Button>
        </div>

        {/* LEAVE BALANCE QUOTA CARDS */}
        {loadingJourney ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-800">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-24 bg-slate-800 rounded-2xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
            {/* Casual Leave */}
            <div className="bg-slate-800/60 backdrop-blur-md p-4 rounded-2xl border border-slate-700/50 space-y-2">
              <div className="flex justify-between items-center text-emerald-400 text-xs font-bold uppercase tracking-wider">
                <span>Casual Leave</span>
                <span>{journeyData?.balances.casual_remaining || 0} Days Left</span>
              </div>
              <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all" 
                  style={{ width: `${Math.min(100, ((journeyData?.balances.casual_used || 0) / (journeyData?.balances.casual_allocated || 12)) * 100)}%` }} 
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>Used: {journeyData?.balances.casual_used} d</span>
                <span>Total: {journeyData?.balances.casual_allocated} d</span>
              </div>
            </div>

            {/* Sick Leave */}
            <div className="bg-slate-800/60 backdrop-blur-md p-4 rounded-2xl border border-slate-700/50 space-y-2">
              <div className="flex justify-between items-center text-amber-400 text-xs font-bold uppercase tracking-wider">
                <span>Sick Leave</span>
                <span>{journeyData?.balances.sick_remaining || 0} Days Left</span>
              </div>
              <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-amber-500 h-full rounded-full transition-all" 
                  style={{ width: `${Math.min(100, ((journeyData?.balances.sick_used || 0) / (journeyData?.balances.sick_allocated || 10)) * 100)}%` }} 
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>Used: {journeyData?.balances.sick_used} d</span>
                <span>Total: {journeyData?.balances.sick_allocated} d</span>
              </div>
            </div>

            {/* Annual Leave */}
            <div className="bg-slate-800/60 backdrop-blur-md p-4 rounded-2xl border border-slate-700/50 space-y-2">
              <div className="flex justify-between items-center text-indigo-400 text-xs font-bold uppercase tracking-wider">
                <span>Annual Leave</span>
                <span>{journeyData?.balances.annual_remaining || 0} Days Left</span>
              </div>
              <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-indigo-500 h-full rounded-full transition-all" 
                  style={{ width: `${Math.min(100, ((journeyData?.balances.annual_used || 0) / (journeyData?.balances.annual_allocated || 15)) * 100)}%` }} 
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>Used: {journeyData?.balances.annual_used} d</span>
                <span>Total: {journeyData?.balances.annual_allocated} d</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: LEAVE OPERATIONS & DECISION CONSOLE (ADMIN / HR ONLY) */}
      {isManagement && (
        <div className="space-y-6 pt-4">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Layers className="w-5 h-5 text-indigo-600" /> Organizational Leave Operations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review employee leave applications, execute approvals, and record decision comments.
              </p>
            </div>
          </div>

          {/* HR Operations Filters & Table */}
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
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>

              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Leave Types</option>
                <option value="Casual">Casual</option>
                <option value="Sick">Sick</option>
                <option value="Annual">Annual</option>
              </select>

              <select
                value={filterDept || ''}
                onChange={(e) => setFilterDept(e.target.value ? Number(e.target.value) : undefined)}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Operations Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {loadingCompany ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-10 w-full rounded" />)}
              </div>
            ) : companyLeaves.length === 0 ? (
              <EmptyState
                title="No Leave Requests Found"
                description="No organizational leave requests match the selected filters."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Dates</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Reason</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {companyLeaves.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{r.employee_name}</p>
                          <p className="text-[11px] font-mono text-slate-500">{r.department_name} • {r.employee_code}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-700">{r.leave_type}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {r.start_date} to {r.end_date}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.total_days} days</td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{r.reason}</td>
                        <td className="py-3 px-4">
                          <Badge variant={r.status === 'Approved' ? 'success' : r.status === 'Pending' ? 'warning' : 'danger'}>
                            {r.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {r.status === 'Pending' ? (
                            <div className="flex items-center justify-end space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs px-2.5 py-1"
                                onClick={() => handleApprove(r.id)}
                                isLoading={processingAction}
                                leftIcon={<Check className="w-3.5 h-3.5" />}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-rose-200 text-rose-700 hover:bg-rose-50 text-xs px-2.5 py-1"
                                onClick={() => setRejectingLeave(r)}
                                isLoading={processingAction}
                                leftIcon={<X className="w-3.5 h-3.5" />}
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">
                              Reviewed by {r.reviewed_by_name || 'HR'}
                            </span>
                          )}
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

      {/* SECTION 3: PERSONAL LEAVE HISTORY & TIMELINE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" /> Personal Leave Request History
          </h3>
          <span className="text-xs text-slate-400">Sorted Recent First</span>
        </div>

        {loadingJourney ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-10 w-full rounded" />)}
          </div>
        ) : !journeyData?.recent_requests.length ? (
          <EmptyState
            title="No Leave History"
            description="You haven't submitted any leave applications yet."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Leave Type</th>
                  <th className="py-3 px-4">Start Date</th>
                  <th className="py-3 px-4">End Date</th>
                  <th className="py-3 px-4">Total Days</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Decision Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {journeyData.recent_requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{r.leave_type}</td>
                    <td className="py-3 px-4 text-slate-700">{r.start_date}</td>
                    <td className="py-3 px-4 text-slate-700">{r.end_date}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.total_days} d</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{r.reason}</td>
                    <td className="py-3 px-4">
                      <Badge variant={r.status === 'Approved' ? 'success' : r.status === 'Pending' ? 'warning' : 'danger'}>
                        {r.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">
                      {r.rejection_reason ? (
                        <span className="text-rose-600 font-medium">Reason: {r.rejection_reason}</span>
                      ) : r.reviewed_by_name ? (
                        <span>Approved by {r.reviewed_by_name}</span>
                      ) : (
                        <span className="text-amber-600 font-medium">Awaiting Manager Review</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: GUIDED APPLY LEAVE MODAL WITH DYNAMIC BALANCE PREVIEW */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title="Apply for Time Off"
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Leave Type</label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="Casual">Casual Leave (12 Days Allocated)</option>
              <option value="Sick">Sick Leave (10 Days Allocated)</option>
              <option value="Annual">Annual Leave (15 Days Allocated)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* DYNAMIC DURATION & QUOTA PREVIEW CARD */}
          {requestedDays > 0 && (
            <div className={`p-4 rounded-xl border space-y-2 transition-all ${
              isInvalidRange || isInsufficient 
                ? 'bg-rose-50 border-rose-200 text-rose-900' 
                : 'bg-indigo-50/60 border-indigo-100 text-indigo-950'
            }`}>
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" /> Quota Impact Preview
                </span>
                <span className="font-mono">{requestedDays} Days Requested</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-indigo-100/60 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">Available</span>
                  <span className="font-mono font-bold">{availableQuota} d</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Requested</span>
                  <span className="font-mono font-bold text-indigo-600">-{requestedDays} d</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">After Approval</span>
                  <span className={`font-mono font-bold ${remainingAfterApproval < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {remainingAfterApproval} d
                  </span>
                </div>
              </div>

              {isInvalidRange && (
                <p className="text-xs text-rose-600 font-semibold pt-1">
                  ⚠️ Invalid date range: End date must be on or after start date.
                </p>
              )}

              {isInsufficient && (
                <p className="text-xs text-rose-600 font-semibold pt-1">
                  ⚠️ Insufficient balance: Available balance ({availableQuota} d) is less than requested duration ({requestedDays} d).
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Leave</label>
            <textarea
              required
              rows={3}
              placeholder="State clear context for manager approval..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsApplyModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={submitting}
              disabled={isInvalidRange || isInsufficient || requestedDays <= 0}
            >
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: MANDATORY REJECTION REASON COMMENT MODAL */}
      <Modal
        isOpen={Boolean(rejectingLeave)}
        onClose={() => setRejectingLeave(null)}
        title="Reject Leave Request"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Please record a clear rejection reason for <strong className="text-slate-900">{rejectingLeave?.employee_name}</strong>'s {rejectingLeave?.leave_type} leave request.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rejection Comment (Required)</label>
            <textarea
              required
              rows={3}
              placeholder="Enter mandatory rejection feedback..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/20 resize-none"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectingLeave(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={processingAction}
              disabled={!rejectionReason.trim()}
              onClick={handleRejectSubmit}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
