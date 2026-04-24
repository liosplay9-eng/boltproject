import { Menu, Bell, Crown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const pageTitles: Record<string, string> = {
  dashboard: 'Dashboard',
  assets: 'Assets',
  expenses: 'Expense Tracker',
  advisor: 'AI Wealth Advisor',
  goals: 'Goal Planner',
  plans: 'Premium Plans',
  admin: 'Admin Dashboard',
  settings: 'Settings',
};

interface TopBarProps {
  onMenuToggle: () => void;
  currentPage: string;
}

export default function TopBar({ onMenuToggle, currentPage }: TopBarProps) {
  const { profile } = useAuth();

  return (
    <header className="h-16 bg-neutral-900/95 backdrop-blur border-b border-neutral-800 flex items-center justify-between px-4 md:px-6 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="lg:hidden text-neutral-400 hover:text-white transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-white font-semibold text-lg">{pageTitles[currentPage] || 'WealthPro AI'}</h1>
      </div>

      <div className="flex items-center gap-3">
        {!profile?.is_premium && (
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20">
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-amber-400 text-xs font-semibold">Upgrade to Premium</span>
          </div>
        )}
        <button className="relative p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-400 rounded-full" />
        </button>
      </div>
    </header>
  );
}
