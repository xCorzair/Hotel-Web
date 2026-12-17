import { BookOpen, CheckSquare, Home, Layers, TrendingUp } from 'lucide-react';
import { NavDestination } from '../types/hoteltalk';

interface NavbarProps {
  activeNav: NavDestination;
  onNavigate: (dest: NavDestination) => void;
  onStartLearning: () => void;
  hasStartedAny: boolean;
  dailyCount: number;
  dailyTarget: number;
}

const NAV_ITEMS: Array<{ id: NavDestination; label: string; mobileLabel: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
  { id: 'vocabulary', label: 'Vocabulary', mobileLabel: 'Words', icon: BookOpen },
  { id: 'practice', label: 'Practice', mobileLabel: 'Practice', icon: Layers },
  { id: 'quiz', label: 'Quiz', mobileLabel: 'Quiz', icon: CheckSquare },
  { id: 'progress', label: 'My Progress', mobileLabel: 'Progress', icon: TrendingUp },
];

export function Navbar({
  activeNav,
  onNavigate,
  onStartLearning,
  hasStartedAny,
  dailyCount,
  dailyTarget,
}: NavbarProps) {
  return (
    <>
      {/* Desktop & Mobile Top Header (52px on mobile, 68px on desktop) */}
      <header className="sticky top-0 z-30 bg-[#FFFEFA]/95 backdrop-blur-md border-b border-[#14283F]/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 md:h-17 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-lg md:text-xl font-bold tracking-tight text-[#14283F] whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity min-h-[44px] flex items-center cursor-pointer"
          >
            HotelTalk
          </button>

          {/* Zone 2: 5 Single-Line Navigation Links (Desktop) */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#14283F] font-semibold'
                      : 'text-[#526377] hover:text-[#14283F]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#D7A84B]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Desktop) / Daily Goal summary (Mobile) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onStartLearning}
              className="hidden md:inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#FFFEFA] bg-[#14283F] hover:bg-[#203C58] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {hasStartedAny ? 'Continue Learning' : 'Start Learning'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              aria-label={`Daily goal: ${dailyCount} of ${dailyTarget} words today. Open progress.`}
              className="md:hidden text-xs font-medium text-[#203044] tabular-nums min-h-[44px] px-2 flex items-center whitespace-nowrap cursor-pointer"
            >
              Goal: {dailyCount}/{dailyTarget}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (64px height; combined sticky <= 116px / 13.7% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#FFFEFA]/95 backdrop-blur-md border-t border-[#14283F]/10"
      >
        <div className="grid grid-cols-5 h-full max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors cursor-pointer ${
                  isActive ? 'text-[#14283F] font-semibold' : 'text-[#526377]'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${isActive ? 'text-[#14283F]' : 'text-[#526377]'}`}
                  strokeWidth={isActive ? 2.4 : 1.8}
                  aria-hidden="true"
                />
                <span className="text-[11px] leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
