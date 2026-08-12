import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Clock, 
  CalendarDays, 
  FileSpreadsheet, 
  UserCheck, 
  Award, 
  Bell, 
  Shield, 
  ChevronLeft,
  Building2,
  Settings
} from 'lucide-react';
import { UserRole } from '@/types';
import { useAuth } from '@/context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (val: boolean) => void;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'HR', 'EMPLOYEE'] },
  { label: 'Employees', path: '/employees', icon: Users, roles: ['ADMIN', 'HR'] },
  { label: 'Attendance', path: '/attendance', icon: Clock, roles: ['ADMIN', 'HR', 'EMPLOYEE'] },
  { label: 'Leave Requests', path: '/leaves', icon: CalendarDays, roles: ['ADMIN', 'HR', 'EMPLOYEE'] },
  { label: 'Onboarding', path: '/onboarding', icon: UserCheck, roles: ['ADMIN', 'HR'] },
  { label: 'Offer Letters', path: '/offer-letters', icon: Award, roles: ['ADMIN', 'HR'] },
  { label: 'Payroll & Payslips', path: '/payroll', icon: FileSpreadsheet, roles: ['ADMIN', 'HR', 'EMPLOYEE'] },
  { label: 'HR Calendar', path: '/calendar', icon: CalendarDays, roles: ['ADMIN', 'HR', 'EMPLOYEE'] },
  { label: 'Notifications', path: '/notifications', icon: Bell, roles: ['ADMIN', 'HR', 'EMPLOYEE'] },
  { label: 'System Settings', path: '/settings', icon: Settings, roles: ['ADMIN'] },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen
}) => {
  const { user } = useAuth();
  const role: UserRole = user?.role || 'EMPLOYEE';

  const filteredNav = navItems.filter(item => item.roles.includes(role));

  const content = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-800">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-bold text-white text-base tracking-tight truncate">NEUZEN AI</span>
              <span className="text-[10px] text-indigo-400 font-bold tracking-wider uppercase">HRMS Platform</span>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Role Badge Header */}
      {!collapsed && (
        <div className="px-4 py-3 border-b border-slate-800/60 bg-slate-950/40">
          <div className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/50">
            <Shield className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              {role} Workspace
            </span>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {filteredNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `
                flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group
                ${isActive 
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30' 
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                }
              `}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 shrink-0 transition-colors ${collapsed ? 'mx-auto' : 'mr-3'}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Branding */}
      {!collapsed && (
        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-500 text-center font-medium">
          NEUZEN AI HRMS v1.0
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`hidden md:block fixed inset-y-0 left-0 z-30 transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'}`}>
        {content}
      </aside>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          className="md:hidden fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside className={`md:hidden fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {content}
      </aside>
    </>
  );
};
