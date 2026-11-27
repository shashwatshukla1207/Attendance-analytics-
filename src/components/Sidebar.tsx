import {
  Award,
  BarChart3,
  Bot,
  Box,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { NavSectionId } from '../types/analytics';

interface SidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'academic-performance', label: 'Academic Performance', icon: BarChart3 },
  { id: 'attendance-analytics', label: 'Attendance Analytics', icon: CalendarCheck },
  { id: 'student-insights', label: 'Student Insights', icon: Users },
  { id: 'top-performers', label: 'Top Performers', icon: Award },
  { id: '3d-observatory', label: '3D Observatory', icon: Box },
  { id: 'ai-advisor', label: 'AI Advisor Chat', icon: Bot },
  { id: 'reports-export', label: 'Reports & Export', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNavigate = (id: NavSectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white/95 backdrop-blur-xl border-r border-slate-200/80 transition-all duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[78px]' : 'lg:w-[264px]'} w-[264px] shrink-0`}
        aria-label="Primary navigation"
      >
        {/* Brand lockup */}
        <div className="flex items-center justify-between gap-3 px-4 py-5 border-b border-slate-200/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.45)]">
              <GraduationCap className="h-5 w-5" strokeWidth={2} />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-heading text-[13.5px] font-extrabold tracking-[0.06em] text-[#0F172A] truncate">
                  STUDENTIQ ANALYTICS
                </div>
                <div className="text-[11.5px] text-[#64748B] truncate mt-0.5">
                  Academic Intelligence Platform
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {!collapsed && (
            <div className="px-3 pb-2 text-[11px] font-medium tracking-wide text-[#64748B]">
              Workspace
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  isActive
                    ? 'bg-slate-100 text-[#0F172A] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9)] font-semibold'
                    : 'text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#2563EB]'
                      : 'text-[#64748B] group-hover:text-[#0F172A]'
                  }`}
                  strokeWidth={1.8}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {isActive && !collapsed && (
                  <span
                    className="ml-auto h-1.5 w-1.5 rounded-full bg-[#2563EB] shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom collapse control */}
        <div className="hidden lg:flex items-center justify-between border-t border-slate-200/80 px-3 py-3.5">
          {!collapsed && (
            <span className="px-2 text-xs text-[#64748B] truncate">
              Academic Year 2026–27
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-2 text-[#475569] hover:border-slate-300 hover:bg-slate-100 hover:text-[#0F172A] transition-colors ${
              collapsed ? 'mx-auto' : ''
            }`}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
