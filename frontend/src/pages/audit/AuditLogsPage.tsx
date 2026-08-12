import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShieldCheck, Download, Search, Filter, RefreshCw, KeyRound, 
  UserCheck, DollarSign, Calendar, AlertTriangle, Eye, ChevronLeft, ChevronRight
} from 'lucide-react';
import { auditService, AuditLogItem, AuditLogPaginatedResponse } from '@/services/auditService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export const AuditLogsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [data, setData] = useState<AuditLogPaginatedResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Pagination State
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [resourceFilter, setResourceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Selected Log Inspector Modal
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditService.getLogs({
        page,
        size: 15,
        search: search || undefined,
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
        resource_type: resourceFilter !== 'ALL' ? resourceFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined
      });
      setData(res);
    } catch (err: any) {
      console.error('Failed to load audit logs:', err);
      toast('error', 'Audit Load Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setLoading(false);
    }
  }, [page, search, actionFilter, resourceFilter, statusFilter, toast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleExportCsv = async () => {
    try {
      await auditService.exportCsv();
      toast('success', 'Export Complete', 'Audit log CSV file downloaded successfully.');
    } catch (err: any) {
      toast('error', 'Export Failed', 'Unable to generate CSV audit trail.');
    }
  };

  const getActionBadgeColor = (action: string) => {
    if (action.startsWith('AUTH')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (action.startsWith('PAYROLL')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (action.startsWith('EMPLOYEE')) return 'bg-purple-50 text-purple-700 border-purple-200';
    if (action.startsWith('LEAVE')) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* HEADER COMMAND BANNER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30 uppercase tracking-widest flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> SECURITY COMPLIANCE
              </span>
              <span className="text-xs text-slate-400">NEUZEN AI HRMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              System Audit Logs & Compliance Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md">
              Immutable audit trail recording administrative operations, authentication events, payroll disbursements, and security access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            <Button
              variant="outline"
              size="lg"
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 font-bold"
              onClick={fetchLogs}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh Logs
            </Button>

            <Button
              variant="primary"
              size="lg"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-emerald-600/30"
              onClick={handleExportCsv}
              leftIcon={<Download className="w-5 h-5" />}
            >
              EXPORT CSV AUDIT TRAIL
            </Button>
          </div>
        </div>

        {/* AUDIT SUMMARY STATS */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Logged Events</span>
              <div className="flex items-center space-x-2 mt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xl font-bold text-white">{data.total} Events</span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Auth Events</span>
              <div className="flex items-center space-x-2 mt-1">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                <span className="text-xl font-bold text-white">{data.actions_summary['AUTH_LOGIN'] || 0} Logins</span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Payroll Disbursements</span>
              <div className="flex items-center space-x-2 mt-1">
                <DollarSign className="w-4 h-4 text-indigo-400" />
                <span className="text-xl font-bold text-white">{data.actions_summary['PAYROLL_PROCESS'] || 0} Runs</span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Active Audit Page</span>
              <div className="flex items-center space-x-2 mt-1">
                <Calendar className="w-4 h-4 text-purple-400" />
                <span className="text-xl font-bold text-white">Page {data.page} of {data.pages}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {/* Search Input */}
          <div className="sm:col-span-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search user, action, ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Action Filter */}
          <div>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="ALL">All Actions</option>
              <option value="AUTH_LOGIN">AUTH_LOGIN</option>
              <option value="EMPLOYEE_CREATE">EMPLOYEE_CREATE</option>
              <option value="LEAVE_APPROVE">LEAVE_APPROVE</option>
              <option value="PAYROLL_PROCESS">PAYROLL_PROCESS</option>
              <option value="CALENDAR_EVENT_CREATE">CALENDAR_EVENT_CREATE</option>
            </select>
          </div>

          {/* Resource Filter */}
          <div>
            <select
              value={resourceFilter}
              onChange={(e) => {
                setResourceFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="ALL">All Resources</option>
              <option value="User">User</option>
              <option value="Employee">Employee</option>
              <option value="Payroll">Payroll</option>
              <option value="LeaveRequest">LeaveRequest</option>
              <option value="CalendarEvent">CalendarEvent</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILURE">FAILURE</option>
              <option value="DENIED">DENIED</option>
            </select>
          </div>
        </div>
      </div>

      {/* AUDIT TRAIL DATA TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No Audit Logs Found"
            description="No system security audit records match your search or filter criteria."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Timestamp (UTC)</th>
                    <th className="p-4">User / Actor</th>
                    <th className="p-4">Action Type</th>
                    <th className="p-4">Resource Target</th>
                    <th className="p-4">IP Address</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-mono text-slate-500">{log.timestamp}</td>
                      <td className="p-4 font-semibold text-slate-900">{log.user_email}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-md text-[11px] font-mono border font-bold ${getActionBadgeColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="p-4 text-slate-700 font-medium">
                        {log.resource_type} <span className="text-slate-400 font-mono">#{log.resource_id}</span>
                      </td>
                      <td className="p-4 font-mono text-slate-500">{log.ip_address}</td>
                      <td className="p-4">
                        <Badge variant={log.status === 'SUCCESS' ? 'success' : 'danger'}>
                          {log.status}
                        </Badge>
                      </td>
                      <td className="p-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Showing {data.items.length} of {data.total} records
              </span>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-xs font-bold text-slate-700">
                  {page} / {data.pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data.pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* INSPECTOR MODAL: LOG DETAILS */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Audit Record Security Inspection"
      >
        {selectedLog && (
          <div className="space-y-4 text-slate-800 p-2">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-xs text-slate-400 font-mono">LOG ENTRY #{selectedLog.id}</span>
                <h3 className="text-lg font-bold text-slate-900">{selectedLog.action}</h3>
              </div>
              <Badge variant={selectedLog.status === 'SUCCESS' ? 'success' : 'danger'}>
                {selectedLog.status}
              </Badge>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs font-mono">
              <div><span className="text-slate-500">Timestamp:</span> <strong className="text-slate-900">{selectedLog.timestamp}</strong></div>
              <div><span className="text-slate-500">User Email:</span> <strong className="text-slate-900">{selectedLog.user_email}</strong></div>
              <div><span className="text-slate-500">Resource Target:</span> <strong className="text-slate-900">{selectedLog.resource_type} (ID: {selectedLog.resource_id})</strong></div>
              <div><span className="text-slate-500">IP Origin:</span> <strong className="text-slate-900">{selectedLog.ip_address}</strong></div>
            </div>

            <div className="space-y-1 text-xs">
              <span className="font-bold text-slate-700">Event Details & State Changes:</span>
              <pre className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-[11px] overflow-x-auto leading-relaxed">
                {selectedLog.details || 'No extended metadata payload recorded.'}
              </pre>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={() => setSelectedLog(null)}>
                Close Inspector
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
