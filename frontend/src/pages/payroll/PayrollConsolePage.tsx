import React, { useState, useEffect, useCallback } from 'react';
import { 
  DollarSign, FileSpreadsheet, ShieldCheck, Printer, Search, Filter, 
  Sparkles, CheckCircle2, AlertCircle, ArrowUpRight, ArrowDownRight, 
  TrendingUp, Calendar, CreditCard, Building2, UserCheck, ChevronRight
} from 'lucide-react';
import { payrollService, PayrollRecord, PayslipDetail } from '@/services/payrollService';
import { departmentService, Department } from '@/services/departmentService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export const PayrollConsolePage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdminOrHR = user?.role === 'ADMIN' || user?.role === 'HR';

  const [payPeriod, setPayPeriod] = useState<string>('2026-08');
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [myRecords, setMyRecords] = useState<PayrollRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  // Financial Summary Totals
  const [totalNet, setTotalNet] = useState(0);
  const [totalTax, setTotalTax] = useState(0);
  const [totalDeductions, setTotalDeductions] = useState(0);

  // Filters
  const [filterDept, setFilterDept] = useState<number | undefined>(undefined);
  const [filterSearch, setFilterSearch] = useState<string>('');

  // Payslip Document Modal State
  const [activePayslip, setActivePayslip] = useState<PayslipDetail | null>(null);
  const [loadingPayslip, setLoadingPayslip] = useState(false);

  const fetchPayroll = useCallback(async () => {
    setLoading(true);
    try {
      if (isAdminOrHR) {
        const res = await payrollService.getCompanyPayroll({
          pay_period: payPeriod,
          department_id: filterDept,
          search: filterSearch || undefined,
          page: 1,
          size: 50
        });
        setPayrollRecords(res.items);
        setTotalNet(res.total_net_disbursed);
        setTotalTax(res.total_tax_collected);
        setTotalDeductions(res.total_deductions);
      } else {
        const res = await payrollService.getMyPayroll();
        setMyRecords(res);
      }
    } catch (err: any) {
      console.error('Failed to load payroll records:', err);
    } finally {
      setLoading(false);
    }
  }, [isAdminOrHR, payPeriod, filterDept, filterSearch]);

  useEffect(() => {
    fetchPayroll();
    if (isAdminOrHR) {
      departmentService.getDepartments().then(setDepartments).catch(() => {});
    }
  }, [fetchPayroll, isAdminOrHR]);

  const handleRunBatchPayroll = async () => {
    setProcessing(true);
    try {
      const res = await payrollService.processBatchPayroll(payPeriod);
      toast('success', 'Payroll Processed', `Successfully processed monthly batch payroll for ${payPeriod} (${res.length} statements generated).`);
      await fetchPayroll();
    } catch (err: any) {
      toast('error', 'Batch Processing Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setProcessing(false);
    }
  };

  const handleOpenPayslip = async (payslipId: number) => {
    setLoadingPayslip(true);
    try {
      const detail = await payrollService.getPayslip(payslipId);
      setActivePayslip(detail);
    } catch (err: any) {
      toast('error', 'Payslip Access Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setLoadingPayslip(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* HEADER FINANCIAL COMMAND BANNER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest">
                {isAdminOrHR ? 'FINANCIAL OPERATIONS' : 'PERSONAL COMPENSATION'}
              </span>
              <span className="text-xs text-slate-400">NEUZEN AI HRMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              {isAdminOrHR ? 'Payroll Processing & Disbursement Console' : 'My Personal Earnings & Payslip Vault'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md">
              {isAdminOrHR 
                ? 'Execute batch monthly compensation calculations, manage tax withholdings, and issue printable payslips.'
                : 'Access your historical earnings statements, breakdown of tax deductions, and official printable payslips.'
              }
            </p>
          </div>

          {isAdminOrHR && (
            <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
              <select
                value={payPeriod}
                onChange={(e) => setPayPeriod(e.target.value)}
                className="px-4 py-2.5 text-xs font-bold bg-slate-800 text-white border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="2026-08">Pay Period: August 2026</option>
                <option value="2026-07">Pay Period: July 2026</option>
                <option value="2026-06">Pay Period: June 2026</option>
                <option value="2026-05">Pay Period: May 2026</option>
              </select>

              <Button
                variant="primary"
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30"
                onClick={handleRunBatchPayroll}
                isLoading={processing}
                leftIcon={<DollarSign className="w-5 h-5" />}
              >
                RUN BATCH PAYROLL
              </Button>
            </div>
          )}
        </div>

        {/* FINANCIAL SUMMARY CARDS FOR ADMIN/HR */}
        {isAdminOrHR && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Net Payroll Disbursed</span>
              <div className="flex items-center space-x-2 mt-1">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <span className="text-2xl font-black text-white font-mono">
                  ${totalNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Tax Withheld (12%)</span>
              <div className="flex items-center space-x-2 mt-1">
                <TrendingUp className="w-5 h-5 text-indigo-400" />
                <span className="text-2xl font-black text-white font-mono">
                  ${totalTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Standard Deductions (5%)</span>
              <div className="flex items-center space-x-2 mt-1">
                <CreditCard className="w-5 h-5 text-amber-400" />
                <span className="text-2xl font-black text-white font-mono">
                  ${totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ADMIN/HR PAYROLL LEDGER TABLE */}
      {isAdminOrHR ? (
        <div className="space-y-4">
          {/* Filter Bar */}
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
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Payroll Ledger Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-10 w-full rounded" />)}
              </div>
            ) : payrollRecords.length === 0 ? (
              <EmptyState
                title="No Payroll Records Found"
                description={`No payroll calculations exist for pay period ${payPeriod}. Click 'RUN BATCH PAYROLL' to generate statements.`}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Department & Role</th>
                      <th className="py-3 px-4">Monthly Basic</th>
                      <th className="py-3 px-4">Allowances</th>
                      <th className="py-3 px-4">Deductions & Tax</th>
                      <th className="py-3 px-4">Net Salary</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Official Payslip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payrollRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{r.employee_name}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{r.employee_code}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-800">{r.designation}</p>
                          <p className="text-[11px] text-slate-500">{r.department_name}</p>
                        </td>
                        <td className="py-3 px-4 font-mono font-medium text-slate-800">${r.basic_salary.toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono text-emerald-600">+${r.allowances.toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono text-rose-600">-${(r.deductions + r.tax).toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 text-sm">${r.net_salary.toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <Badge variant="success">{r.payment_status}</Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {r.payslip_id ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs px-2.5 py-1"
                              onClick={() => handleOpenPayslip(r.payslip_id!)}
                              leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
                            >
                              View Payslip
                            </Button>
                          ) : (
                            <span className="text-slate-400 text-xs">Pending</span>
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
      ) : (
        /* EMPLOYEE PERSONAL PAYSLIP VAULT */
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Historical Earnings Statements</h2>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2].map((n) => <Skeleton key={n} className="h-10 w-full rounded" />)}
              </div>
            ) : myRecords.length === 0 ? (
              <EmptyState
                title="No Payslip History"
                description="Your payroll statements will appear here once processed by HR."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Pay Period</th>
                      <th className="py-3 px-4">Basic Salary</th>
                      <th className="py-3 px-4">Allowances</th>
                      <th className="py-3 px-4">Tax & Deductions</th>
                      <th className="py-3 px-4">Net Take-Home</th>
                      <th className="py-3 px-4">Disbursement Status</th>
                      <th className="py-3 px-4 text-right">Document</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">{r.pay_period}</td>
                        <td className="py-3 px-4 font-mono">${r.basic_salary.toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono text-emerald-600">+${r.allowances.toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono text-rose-600">-${(r.deductions + r.tax).toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 text-sm">${r.net_salary.toLocaleString()}</td>
                        <td className="py-3 px-4"><Badge variant="success">{r.payment_status}</Badge></td>
                        <td className="py-3 px-4 text-right">
                          {r.payslip_id && (
                            <Button
                              variant="primary"
                              size="sm"
                              className="bg-indigo-600 hover:bg-indigo-700 text-xs px-3 py-1"
                              onClick={() => handleOpenPayslip(r.payslip_id!)}
                              leftIcon={<Printer className="w-3.5 h-3.5" />}
                            >
                              View Statement
                            </Button>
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

      {/* MODAL: OFFICIAL NEUZEN AI PRINTABLE PAYSLIP DOCUMENT MODAL */}
      <Modal
        isOpen={Boolean(activePayslip)}
        onClose={() => setActivePayslip(null)}
        title="Official Statement of Earnings & Deductions"
      >
        {activePayslip && (
          <div className="space-y-6 text-slate-800 p-2">
            {/* Letterhead Header */}
            <div className="border-b border-slate-200 pb-4 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-extrabold text-indigo-950 tracking-tight">NEUZEN AI INC.</h2>
                <p className="text-xs text-slate-500">Corporate Finance & Payroll Operations</p>
                <p className="text-xs text-slate-500">500 Market St, San Francisco, CA 94105</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono font-bold text-indigo-600 block">{activePayslip.payslip_number}</span>
                <span className="text-xs text-slate-400">Pay Period: {activePayslip.pay_period}</span>
              </div>
            </div>

            {/* Employee Information */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-2 text-xs">
              <div><span className="text-slate-500">Employee Name:</span> <strong className="text-slate-900">{activePayslip.employee_name}</strong></div>
              <div><span className="text-slate-500">Employee Code:</span> <strong className="text-slate-900 font-mono">{activePayslip.employee_code}</strong></div>
              <div><span className="text-slate-500">Designation:</span> <strong className="text-slate-900">{activePayslip.designation}</strong></div>
              <div><span className="text-slate-500">Department:</span> <strong className="text-slate-900">{activePayslip.department_name}</strong></div>
              <div><span className="text-slate-500">Payment Status:</span> <strong className="text-emerald-600">{activePayslip.payment_status}</strong></div>
              <div><span className="text-slate-500">Payment Date:</span> <strong className="text-slate-900">{activePayslip.payment_date || 'Processed'}</strong></div>
            </div>

            {/* Earnings vs Deductions Breakdown */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold text-slate-700">EARNINGS</div>
                <div className="p-3 space-y-1 font-mono">
                  <div className="flex justify-between"><span>Basic Salary:</span> <span>${activePayslip.basic_salary.toLocaleString()}</span></div>
                  <div className="flex justify-between text-emerald-600"><span>Allowances (15%):</span> <span>+${activePayslip.allowances.toLocaleString()}</span></div>
                  <div className="flex justify-between text-emerald-600"><span>Bonus:</span> <span>+${activePayslip.bonus.toLocaleString()}</span></div>
                  <div className="border-t border-slate-200 pt-1 font-bold flex justify-between text-slate-900">
                    <span>Total Gross:</span> <span>${(activePayslip.basic_salary + activePayslip.allowances + activePayslip.bonus).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-100 px-3 py-1.5 font-bold text-slate-700">DEDUCTIONS</div>
                <div className="p-3 space-y-1 font-mono">
                  <div className="flex justify-between text-rose-600"><span>Federal Tax (12%):</span> <span>-${activePayslip.tax.toLocaleString()}</span></div>
                  <div className="flex justify-between text-rose-600"><span>Standard Deductions (5%):</span> <span>-${activePayslip.deductions.toLocaleString()}</span></div>
                  <div className="border-t border-slate-200 pt-1 font-bold flex justify-between text-slate-900">
                    <span>Total Deductions:</span> <span>-${(activePayslip.tax + activePayslip.deductions).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Net Pay Highlight Box */}
            <div className="bg-indigo-900 text-white p-4 rounded-xl flex justify-between items-center shadow-lg">
              <div>
                <span className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider block">NET DISBURSED COMPENSATION</span>
                <span className="text-xs text-indigo-200">Deposited to Employee Direct Bank Account</span>
              </div>
              <span className="text-2xl font-black font-mono text-emerald-400">
                ${activePayslip.net_salary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
              <span className="text-[11px] text-slate-400 font-mono">Generated: {activePayslip.generated_at}</span>
              <Button
                variant="primary"
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                onClick={() => window.print()}
                leftIcon={<Printer className="w-4 h-4" />}
              >
                Print / Save Payslip PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
