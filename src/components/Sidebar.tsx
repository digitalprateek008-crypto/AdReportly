import React, { useState } from 'react';
import {
  BarChart3,
  FilePlus2,
  HelpCircle,
  History,
  LayoutDashboard,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { AgencySettings, AppRoute } from '../types/report';

interface SidebarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  settings: AgencySettings;
}

const NAV_ITEMS: Array<{
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchRoutes?: AppRoute[];
}> = [
  { route: 'overview', label: 'Overview', icon: LayoutDashboard },
  {
    route: 'upload',
    label: 'Create New Report',
    icon: FilePlus2,
    matchRoutes: ['upload', 'mapping', 'configure', 'analytics', 'pdf'],
  },
  { route: 'history', label: 'Report History', icon: History },
  { route: 'clients', label: 'Clients', icon: Users },
  { route: 'settings', label: 'Settings', icon: Settings },
  { route: 'help', label: 'Help & Support', icon: HelpCircle },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate,
  settings,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = settings.userName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0]?.toUpperCase() || '')
    .slice(0, 2)
    .join('') || 'AR';

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const isActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.route === currentRoute) return true;
    return item.matchRoutes?.includes(currentRoute) ?? false;
  };

  return (
    <>
      {/* Mobile Top Header */}
      <header className="no-print lg:hidden flex items-center justify-between px-4 py-3 border-b border-[#E5E7EB] bg-white sticky top-0 z-30">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="w-8 h-8 rounded-md bg-[#2563EB] text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <span className="font-semibold text-[15px] text-[#111827] whitespace-nowrap">
            AdReportly
          </span>
        </button>
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E5E7EB] text-[#111827] hover:bg-[#F9FAFB]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print ${
          mobileOpen ? 'fixed inset-y-0 left-0 flex' : 'hidden'
        } lg:flex w-64 shrink-0 border-r border-[#E5E7EB] bg-white min-h-screen flex-col justify-between z-40`}
      >
        <div className="p-6 flex flex-col gap-8">
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md"
          >
            <div className="w-9 h-9 rounded-md bg-[#2563EB] text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-[15px] text-[#111827] leading-tight whitespace-nowrap">
                AdReportly
              </span>
              <span className="text-[12px] text-[#6A707E] whitespace-nowrap">
                Meta Ads Studio
              </span>
            </div>
          </button>

          {/* Nav Links */}
          <nav aria-label="Main Navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-colors duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-[#EFF6FF] text-[#003EA8] font-medium'
                      : 'text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? 'text-[#2563EB]' : 'text-[#6A707E]'
                    }`}
                  />
                  <span className="text-[14px] leading-5">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile */}
        <div className="p-4 border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => handleNav('settings')}
            className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-[#F9FAFB] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#003EA8] flex items-center justify-center shrink-0 font-medium text-[12px]">
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-medium text-[14px] text-[#111827] truncate">
                {settings.userName || 'Agency User'}
              </span>
              <span className="text-[12px] text-[#6A707E] truncate">
                {settings.agencyName} · {settings.timeZone}
              </span>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
};
