import React, { useState, useEffect, useCallback } from 'react';
import { 
  UserPlus, CheckCircle2, Clock, FileText, Search, Filter, Sparkles, 
  ChevronRight, ArrowRight, ShieldCheck, Mail, Phone, Building2, Briefcase, Printer
} from 'lucide-react';
import { onboardingService, OnboardingCandidate } from '@/services/onboardingService';
import { offerLetterService, OfferLetter } from '@/services/offerLetterService';
import { departmentService, Department } from '@/services/departmentService';
import { employeeService, Employee } from '@/services/employeeService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export const OnboardingPipelinePage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [candidates, setCandidates] = useState<OnboardingCandidate[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [managers, setManagers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterStage, setFilterStage] = useState<string>('');
  const [filterDept, setFilterDept] = useState<number | undefined>(undefined);
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Add Candidate Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [candidateName, setCandidateName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');
  const [deptId, setDeptId] = useState<number | ''>('');
  const [joiningDate, setJoiningDate] = useState('');
  const [salary, setSalary] = useState<number | ''>('');
  const [employmentType, setEmploymentType] = useState('Full-Time');
  const [reportingMgrId, setReportingMgrId] = useState<number | ''>('');
  const [submittingCandidate, setSubmittingCandidate] = useState(false);

  // Offer Letter Document Modal State
  const [viewOfferModal, setViewOfferModal] = useState<OfferLetter | null>(null);
  const [generatingOfferFor, setGeneratingOfferFor] = useState<OnboardingCandidate | null>(null);
  const [generating, setGenerating] = useState(false);

  const fetchPipeline = useCallback(async () => {
    setLoading(true);
    try {
      const res = await onboardingService.getPipeline({
        status: filterStage || undefined,
        department_id: filterDept,
        search: filterSearch || undefined,
        page,
        size: 10
      });
      setCandidates(res.items);
      setPages(res.pages);
    } catch (err: any) {
      console.error('Failed to load onboarding pipeline:', err);
    } finally {
      setLoading(false);
    }
  }, [filterStage, filterDept, filterSearch, page]);

  useEffect(() => {
    fetchPipeline();
    departmentService.getDepartments().then(setDepartments).catch(() => {});
    employeeService.getEmployees().then((res) => setManagers(res.items)).catch(() => {});
  }, [fetchPipeline]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptId || !salary) return;

    setSubmittingCandidate(true);
    try {
      await onboardingService.createCandidate({
        candidate_name: candidateName,
        email,
        phone,
        position,
        department_id: Number(deptId),
        joining_date: joiningDate,
        salary: Number(salary),
        employment_type: employmentType,
        reporting_manager_id: reportingMgrId ? Number(reportingMgrId) : undefined
      });
      toast('success', 'Candidate Added', 'New hire candidate initiated into onboarding pipeline.');
      setIsAddModalOpen(false);
      setCandidateName('');
      setEmail('');
      setPhone('');
      setPosition('');
      setJoiningDate('');
      setSalary('');
      await fetchPipeline();
    } catch (err: any) {
      toast('error', 'Add Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setSubmittingCandidate(false);
    }
  };

  const handleAdvanceStage = async (candidateId: number, currentStatus: string) => {
    const stageMap: Record<string, string> = {
      'Initiated': 'Documents Pending',
      'Documents Pending': 'In Progress',
      'In Progress': 'Completed'
    };

    const nextStage = stageMap[currentStatus];
    if (!nextStage) return;

    try {
      await onboardingService.updateStage(candidateId, nextStage);
      toast('success', 'Pipeline Advanced', `Candidate moved to ${nextStage} stage.`);
      await fetchPipeline();
    } catch (err: any) {
      toast('error', 'Stage Update Failed', err.response?.data?.detail || 'Server error');
    }
  };

  const handleGenerateOffer = async (candidate: OnboardingCandidate) => {
    setGeneratingOfferFor(candidate);
    setGenerating(true);
    try {
      const offer = await offerLetterService.generateOfferLetter(candidate.id);
      setViewOfferModal(offer);
      toast('success', 'Offer Letter Ready', 'Digital offer letter generated and ready for print/download.');
      await fetchPipeline();
    } catch (err: any) {
      toast('error', 'Generation Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setGenerating(false);
      setGeneratingOfferFor(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* HEADER COMMAND CENTER BANNER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest">
                TALENT ACQUISITION
              </span>
              <span className="text-xs text-slate-400">NEUZEN AI HRMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Talent Onboarding Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md">
              Manage new hire candidate workflows, advance onboarding stages, and issue digital offer letters.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30 self-start lg:self-center"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<UserPlus className="w-5 h-5" />}
          >
            INITIATE NEW CANDIDATE
          </Button>
        </div>

        {/* ONBOARDING PIPELINE STEPPER SUMMARY CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Stage 1</span>
            <span className="text-sm font-bold text-indigo-300 block mt-0.5">Initiated</span>
            <span className="text-xl font-bold text-white mt-1 block">
              {candidates.filter((c) => c.status === 'Initiated').length} Candidates
            </span>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Stage 2</span>
            <span className="text-sm font-bold text-amber-300 block mt-0.5">Docs Pending</span>
            <span className="text-xl font-bold text-white mt-1 block">
              {candidates.filter((c) => c.status === 'Documents Pending').length} Candidates
            </span>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Stage 3</span>
            <span className="text-sm font-bold text-emerald-300 block mt-0.5">In Progress</span>
            <span className="text-xl font-bold text-white mt-1 block">
              {candidates.filter((c) => c.status === 'In Progress').length} Candidates
            </span>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Stage 4</span>
            <span className="text-sm font-bold text-purple-300 block mt-0.5">Completed</span>
            <span className="text-xl font-bold text-white mt-1 block">
              {candidates.filter((c) => c.status === 'Completed').length} Candidates
            </span>
          </div>
        </div>
      </div>

      {/* FILTER BAR & PIPELINE DATA TABLE */}
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search candidate name or position..."
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={filterStage}
              onChange={(e) => setFilterStage(e.target.value)}
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Stages</option>
              <option value="Initiated">Initiated</option>
              <option value="Documents Pending">Documents Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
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

        {/* Pipeline Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-10 w-full rounded" />)}
            </div>
          ) : candidates.length === 0 ? (
            <EmptyState
              title="No Candidates in Pipeline"
              description="No onboarding candidate records match the selected filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-4">Position & Dept</th>
                    <th className="py-3 px-4">Joining Date</th>
                    <th className="py-3 px-4">Salary</th>
                    <th className="py-3 px-4">Stage Status</th>
                    <th className="py-3 px-4">Offer Letter</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {candidates.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{c.candidate_name}</p>
                        <p className="text-[11px] text-slate-500">{c.email} • {c.phone}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-800">{c.position}</p>
                        <p className="text-[11px] text-slate-500">{c.department_name}</p>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">{c.joining_date}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">${c.salary.toLocaleString()}/yr</td>
                      <td className="py-3 px-4">
                        <Badge variant={
                          c.status === 'Completed' ? 'success' : 
                          c.status === 'In Progress' ? 'info' : 
                          c.status === 'Documents Pending' ? 'warning' : 'neutral'
                        }>
                          {c.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        {c.has_offer_letter ? (
                          <span className="text-emerald-600 font-semibold flex items-center gap-1 text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Issued
                          </span>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs px-2.5 py-1"
                            onClick={() => handleGenerateOffer(c)}
                            isLoading={generatingOfferFor?.id === c.id}
                            leftIcon={<FileText className="w-3.5 h-3.5" />}
                          >
                            Generate
                          </Button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {c.status !== 'Completed' && (
                          <Button
                            variant="primary"
                            size="sm"
                            className="bg-indigo-600 hover:bg-indigo-700 text-xs px-3 py-1"
                            onClick={() => handleAdvanceStage(c.id, c.status)}
                            rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                          >
                            Advance Stage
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

      {/* MODAL 1: ADD CANDIDATE MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Initiate Candidate Onboarding"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. David Miller"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                placeholder="david.m@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                placeholder="+1 (555) 019-2834"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Position / Role</label>
              <input
                type="text"
                required
                placeholder="e.g. AI Research Scientist"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                required
                value={deptId}
                onChange={(e) => setDeptId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Joining Date</label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Salary ($ USD)</label>
              <input
                type="number"
                required
                min={0}
                placeholder="145000"
                value={salary}
                onChange={(e) => setSalary(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Contract">Contract</option>
                <option value="Intern">Intern</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submittingCandidate}>
              Initiate Candidate
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: PRINTABLE DIGITAL OFFER LETTER MODAL */}
      <Modal
        isOpen={Boolean(viewOfferModal)}
        onClose={() => setViewOfferModal(null)}
        title="Official Digital Offer Letter"
      >
        {viewOfferModal && (
          <div className="space-y-6 text-slate-800 p-2">
            {/* Letterhead Header */}
            <div className="border-b border-slate-200 pb-4 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-extrabold text-indigo-950 tracking-tight">NEUZEN AI INC.</h2>
                <p className="text-xs text-slate-500">Human Resources & Talent Acquisition Department</p>
                <p className="text-xs text-slate-500">500 Market St, San Francisco, CA 94105</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono font-bold text-indigo-600 block">OFFER-REF #{viewOfferModal.id}</span>
                <span className="text-xs text-slate-400">Date: {viewOfferModal.issued_date}</span>
              </div>
            </div>

            {/* Letter Body */}
            <div className="space-y-3 text-xs leading-relaxed">
              <p className="font-semibold text-slate-900">Dear {viewOfferModal.candidate_name},</p>
              <p className="text-slate-700">{viewOfferModal.terms}</p>
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1 my-4">
                <p className="font-bold text-slate-900 mb-2 border-b border-slate-200 pb-1">SUMMARY OF OFFER TERMS:</p>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div><span className="text-slate-500">Position:</span> <strong className="text-slate-900">{viewOfferModal.position}</strong></div>
                  <div><span className="text-slate-500">Department:</span> <strong className="text-slate-900">{viewOfferModal.department_name}</strong></div>
                  <div><span className="text-slate-500">Start Date:</span> <strong className="text-slate-900">{viewOfferModal.joining_date}</strong></div>
                  <div><span className="text-slate-500">Gross Compensation:</span> <strong className="text-slate-900">${viewOfferModal.salary.toLocaleString()} USD / Year</strong></div>
                  <div><span className="text-slate-500">Employment Type:</span> <strong className="text-slate-900">{viewOfferModal.employment_type}</strong></div>
                  <div><span className="text-slate-500">Reporting Manager:</span> <strong className="text-slate-900">{viewOfferModal.reporting_manager_name}</strong></div>
                </div>
              </div>
            </div>

            {/* Sign-off Footer */}
            <div className="pt-4 border-t border-slate-200 flex justify-between items-end">
              <div>
                <p className="text-[11px] text-slate-400">Authorized Digital Signature</p>
                <p className="text-sm font-extrabold text-slate-900 mt-1 font-serif italic">NEUZEN AI HR Executive</p>
              </div>

              <Button
                variant="primary"
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                onClick={() => window.print()}
                leftIcon={<Printer className="w-4 h-4" />}
              >
                Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
