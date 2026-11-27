import React from 'react';
import { ArrowLeft, CheckCircle2, Home, LineChart, User } from 'lucide-react';
import { getInitials } from '../services/storage';

export type TabRoute = 'home' | 'check-in' | 'insights' | 'profile';
export type ActiveView = TabRoute | 'analysis';

interface NavigationShellProps {
  activeView: ActiveView;
  userName: string;
  avatarColor: string;
  onNavigate: (view: ActiveView) => void;
  onBackFromAnalysis: () => void;
  children: React.ReactNode;
}

const VIEW_TITLES: Record<ActiveView, string> = {
  home: 'Home',
  'check-in': 'Check In',
  insights: 'Insights',
  profile: 'Profile',
  analysis: 'Your Analysis',
};

const NAV_ITEMS: Array<{
  id: TabRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'check-in', label: 'Check-in', icon: CheckCircle2 },
  { id: 'insights', label: 'Insights', icon: LineChart },
  { id: 'profile', label: 'Profile', icon: User },
];

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeView,
  userName,
  avatarColor,
  onNavigate,
  onBackFromAnalysis,
  children,
}) => {
  const isAnalysis = activeView === 'analysis';
  const initials = getInitials(userName);

  return (
    <div className="min-h-dvh w-full flex justify-center bg-[#eef1f8]">
      {/* Installable-looking 430px mobile app frame */}
      <div className="w-full max-w-[430px] min-h-dvh bg-surface text-on-surface flex flex-col relative shadow-[0_0_40px_rgba(21,28,39,0.08)]">
        {/* Top App Bar */}
        <header className="sticky top-0 z-50 bg-surface/85 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
          <div className="h-16 px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {isAnalysis && (
                <button
                  type="button"
                  onClick={onBackFromAnalysis}
                  aria-label="Go back"
                  className="w-11 h-11 -ml-2.5 flex items-center justify-center rounded-full text-on-surface hover:text-primary transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <h1 className="font-display text-[18px] leading-6 font-semibold text-on-surface truncate">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open profile"
              title={`${userName} — Profile`}
              className="w-8 h-8 rounded-full text-white flex items-center justify-center text-[11px] font-semibold shrink-0 shadow-xs active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: avatarColor }}
            >
              {initials}
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main
          className={`flex-1 w-full px-5 pt-4 bg-surface ${
            isAnalysis ? 'pb-10 pb-safe' : 'pb-24'
          }`}
        >
          {children}
        </main>

        {/* Fixed Bottom Tab Bar (matching Stitch 4-tab layout; hidden on Analysis stack view) */}
        {!isAnalysis && (
          <nav
            aria-label="Bottom navigation"
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-50 pb-safe bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_-1px_8px_rgba(0,0,0,0.04)]"
          >
            <div className="flex justify-around items-center h-16 px-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex flex-col items-center justify-center gap-1 min-w-[44px] min-h-[44px] w-16 h-16 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-primary'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <Icon className="w-[22px] h-[22px]" />
                    <span className="text-[11px] leading-[14px] tracking-[0.02em] font-medium whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
};
