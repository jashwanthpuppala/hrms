import React, { useState, useEffect, useCallback } from 'react';
import { 
  Sliders, Building2, Clock, Calendar, Shield, Save, CheckCircle2, 
  Lock, Globe, Mail, Phone, MapPin, Users
} from 'lucide-react';
import { settingsService, SystemSetting, RoleItem } from '@/services/settingsService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

export const SystemSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'COMPANY' | 'SHIFTS' | 'LEAVES' | 'RBAC' | 'SECURITY'>('COMPANY');
  const [settings, setSettings] = useState<SystemSetting | null>(null);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<SystemSetting>>({});

  const fetchSettingsAndRoles = useCallback(async () => {
    setLoading(true);
    try {
      const [st, rl] = await Promise.all([
        settingsService.getSettings(),
        settingsService.getRoles()
      ]);
      setSettings(st);
      setFormData(st);
      setRoles(rl);
    } catch (err: any) {
      console.error('Failed to load settings:', err);
      toast('error', 'Sync Failed', 'Could not load system settings.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSettingsAndRoles();
  }, [fetchSettingsAndRoles]);

  const handleInputChange = (field: keyof SystemSetting, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast('error', 'Access Denied', 'Only Admin accounts can modify system settings.');
      return;
    }

    setSaving(true);
    try {
      const updated = await settingsService.updateSettings(formData);
      setSettings(updated);
      setFormData(updated);
      toast('success', 'Settings Saved', 'System configuration updated successfully.');
    } catch (err: any) {
      toast('error', 'Save Failed', err.response?.data?.detail || 'Server error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* HEADER COMMAND BANNER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest flex items-center gap-1">
                <Sliders className="w-3 h-3" /> ENTERPRISE GOVERNANCE
              </span>
              <span className="text-xs text-slate-400">NEUZEN AI HRMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              System Settings & RBAC Management Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Configure corporate entity details, operational work shifts, statutory leave allocation quotas, role-based access privileges, and security parameters.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Button
                variant="primary"
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30"
                onClick={handleSaveSettings}
                isLoading={saving}
                leftIcon={<Save className="w-5 h-5" />}
              >
                SAVE SYSTEM CONFIGURATION
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* TABBED CONTROLS */}
      <div className="space-y-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center gap-2">
          {[
            { key: 'COMPANY', label: 'Company Profile', icon: <Building2 className="w-4 h-4" /> },
            { key: 'SHIFTS', label: 'Work Shifts & Hours', icon: <Clock className="w-4 h-4" /> },
            { key: 'LEAVES', label: 'Leave Quotas & Policy', icon: <Calendar className="w-4 h-4" /> },
            { key: 'RBAC', label: 'RBAC & Roles Matrix', icon: <Shield className="w-4 h-4" /> },
            { key: 'SECURITY', label: 'Security & Audit Logs', icon: <Lock className="w-4 h-4" /> }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl flex items-center space-x-2 transition-all ${
                activeTab === tab.key
                  ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* TAB CONTENTS */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs p-6 sm:p-8">
          {loading ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              
              {/* TAB 1: COMPANY PROFILE */}
              {activeTab === 'COMPANY' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-base font-extrabold text-slate-900">Corporate Identity & Address</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Primary organization details displayed on official payslips and offer letters</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-indigo-600" /> Organization Name
                      </label>
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={formData.company_name || ''}
                        onChange={(e) => handleInputChange('company_name', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-indigo-600" /> Corporate Support Email
                      </label>
                      <input
                        type="email"
                        disabled={!isAdmin}
                        value={formData.company_email || ''}
                        onChange={(e) => handleInputChange('company_email', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-indigo-600" /> Official Phone Line
                      </label>
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={formData.company_phone || ''}
                        onChange={(e) => handleInputChange('company_phone', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-indigo-600" /> Company Website URL
                      </label>
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={formData.company_website || ''}
                        onChange={(e) => handleInputChange('company_website', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-indigo-600" /> Corporate Headquarters Address
                      </label>
                      <textarea
                        rows={3}
                        disabled={!isAdmin}
                        value={formData.company_address || ''}
                        onChange={(e) => handleInputChange('company_address', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: SHIFTS & HOURS */}
              {activeTab === 'SHIFTS' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-base font-extrabold text-slate-900">Work Shift Schedule & Operating Parameters</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Standard daily check-in/out hours for automated attendance tracking</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Standard Work Start Time (Check-in)</label>
                      <input
                        type="time"
                        disabled={!isAdmin}
                        value={formData.work_start_time || '09:00'}
                        onChange={(e) => handleInputChange('work_start_time', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Standard Work End Time (Check-out)</label>
                      <input
                        type="time"
                        disabled={!isAdmin}
                        value={formData.work_end_time || '18:00'}
                        onChange={(e) => handleInputChange('work_end_time', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Platform System Timezone</label>
                      <select
                        disabled={!isAdmin}
                        value={formData.timezone || 'UTC'}
                        onChange={(e) => handleInputChange('timezone', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      >
                        <option value="UTC">UTC (Coordinated Universal Time)</option>
                        <option value="EST">EST (Eastern Standard Time)</option>
                        <option value="PST">PST (Pacific Standard Time)</option>
                        <option value="IST">IST (Indian Standard Time)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Default Payroll Currency</label>
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={formData.currency || 'USD ($)'}
                        onChange={(e) => handleInputChange('currency', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: LEAVE QUOTAS & POLICY */}
              {activeTab === 'LEAVES' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-base font-extrabold text-slate-900">Annual Leave Quotas & Approval Governance</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Default yearly leave balances allocated to newly onboarded employees</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                      <label className="block text-xs font-extrabold text-indigo-900 mb-1">Casual Leave Yearly Quota</label>
                      <input
                        type="number"
                        disabled={!isAdmin}
                        value={formData.casual_leave_quota || 12}
                        onChange={(e) => handleInputChange('casual_leave_quota', parseInt(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-indigo-200 rounded-xl font-bold text-slate-900"
                      />
                      <span className="text-[10px] text-indigo-600 mt-1 block">Days per calendar year</span>
                    </div>

                    <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100">
                      <label className="block text-xs font-extrabold text-purple-900 mb-1">Sick Leave Yearly Quota</label>
                      <input
                        type="number"
                        disabled={!isAdmin}
                        value={formData.sick_leave_quota || 10}
                        onChange={(e) => handleInputChange('sick_leave_quota', parseInt(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-purple-200 rounded-xl font-bold text-slate-900"
                      />
                      <span className="text-[10px] text-purple-600 mt-1 block">Days per calendar year</span>
                    </div>

                    <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                      <label className="block text-xs font-extrabold text-emerald-900 mb-1">Earned Leave Yearly Quota</label>
                      <input
                        type="number"
                        disabled={!isAdmin}
                        value={formData.earned_leave_quota || 15}
                        onChange={(e) => handleInputChange('earned_leave_quota', parseInt(e.target.value))}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-emerald-200 rounded-xl font-bold text-slate-900"
                      />
                      <span className="text-[10px] text-emerald-600 mt-1 block">Days per calendar year</span>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Auto-Approve Employee Leave Requests</h4>
                      <p className="text-[11px] text-slate-500">Automatically approve leave requests under 2 days without requiring manual HR review</p>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={formData.auto_approve_leaves || false}
                        onChange={(e) => handleInputChange('auto_approve_leaves', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 4: RBAC ROLES MATRIX */}
              {activeTab === 'RBAC' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-base font-extrabold text-slate-900">Role-Based Access Control (RBAC) Permissions Matrix</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Enforced system permissions and role assignments across platform modules</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {roles.map((r) => (
                      <div key={r.id} className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <Badge variant={r.name === 'ADMIN' ? 'danger' : r.name === 'HR' ? 'warning' : 'info'}>
                            {r.name} ROLE
                          </Badge>
                          <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-indigo-600" /> {r.user_count} Users
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-slate-900">{r.description}</h4>

                        <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs text-slate-600">
                          {r.name === 'ADMIN' && (
                            <>
                              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Full System Administrative Access
                              </div>
                              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Audit Logs & Security Compliance
                              </div>
                              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> System Settings Configuration
                              </div>
                            </>
                          )}

                          {r.name === 'HR' && (
                            <>
                              <div className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Employee Lifecycle Management
                              </div>
                              <div className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Onboarding & Offer Letters
                              </div>
                              <div className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Leave & Payroll Disbursement
                              </div>
                            </>
                          )}

                          {r.name === 'EMPLOYEE' && (
                            <>
                              <div className="flex items-center gap-1.5 text-slate-700">
                                <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" /> Attendance Check-in/out
                              </div>
                              <div className="flex items-center gap-1.5 text-slate-700">
                                <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" /> Leave Balance & Request Submission
                              </div>
                              <div className="flex items-center gap-1.5 text-slate-700">
                                <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" /> Personal Payslip Statements View
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: SECURITY & AUDIT */}
              {activeTab === 'SECURITY' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-base font-extrabold text-slate-900">Platform Security & Audit Engine Parameters</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Security policy toggles and automated audit event capture configuration</p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Enable Automated Security Audit Trail Logging</h4>
                      <p className="text-[11px] text-slate-500">Record all authentication attempts, payroll runs, and settings changes into immutable PostgreSQL audit logs</p>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={formData.audit_logging_enabled || true}
                        onChange={(e) => handleInputChange('audit_logging_enabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center space-x-3">
                    <Shield className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-emerald-900">Platform Security Hardening Active</h4>
                      <p className="text-[11px] text-emerald-700">BCrypt password hashing, JWT stateless session handling, CORS header restrictions, and RBAC guards active.</p>
                    </div>
                  </div>
                </div>
              )}

            </form>
          )}
        </div>
      </div>
    </div>
  );
};
