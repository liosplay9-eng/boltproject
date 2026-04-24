import {
  LayoutDashboard, Receipt, Bot, Target,
  Settings, LogOut, Crown, X, TrendingUp, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assets', label: 'Assets', icon: TrendingUp },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'advisor', label: 'AI Advisor', icon: Bot },
  { id: 'goals', label: 'Goal Planner', icon: Target },
  { id: 'plans', label: 'Premium Plans', icon: Crown },
];

export default function Sidebar({ currentPage, onNavigate, isOpen, onClose }: SidebarProps) {
  const { profile, signOut } = useAuth();

  return (
    <aside
      className={`fixed top-0 left-0 h-full w-64 bg-neutral-900 border-r border-gold-900/30 z-30 flex flex-col transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
    >
      {/* Logo */}
      <div className="flex items-center justify-between p-6 border-b border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-black" />
          </div>
          <div>
            <span className="text-white font-bold text-lg leading-none">WealthPro</span>
            <span className="block text-amber-400 text-xs font-semibold tracking-wider">AI</span>
          </div>
        </div>
        <button onClick={onClose} className="lg:hidden text-neutral-400 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black font-bold text-sm">
            {profile?.full_name?.charAt(0)?.toUpperCase() || profile?.email?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-white text-sm font-semibold truncate">{profile?.full_name || 'User'}</p>
            <div className="flex items-center gap-1">
              {profile?.is_premium ? (
                <>
                  <Crown className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-400 text-xs capitalize">{profile.plan_type} Premium</span>
                </>
              ) : (
                <span className="text-neutral-500 text-xs">Free Plan</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
              ${currentPage === id
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
              }`}
          >
            <Icon className="w-4.5 h-4.5 shrink-0" style={{ width: '18px', height: '18px' }} />
            {label}
          </button>
        ))}

        {profile?.is_admin && (
          <button
            onClick={() => onNavigate('admin')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
              ${currentPage === 'admin'
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
              }`}
          >
            <ShieldCheck style={{ width: '18px', height: '18px' }} className="shrink-0" />
            Admin Panel
          </button>
        )}
      </nav>

      {/* Bottom actions */}
      <div className="px-3 py-4 border-t border-neutral-800 space-y-1">
        <button
          onClick={() => onNavigate('settings')}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
        >
          <Settings style={{ width: '18px', height: '18px' }} />
          Settings
        </button>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut style={{ width: '18px', height: '18px' }} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
