import { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changePositive?: boolean;
  icon: ReactNode;
  gradient?: string;
}

export default function StatCard({ title, value, change, changePositive, icon, gradient }: StatCardProps) {
  return (
    <div className="relative bg-neutral-900 border border-neutral-800 rounded-2xl p-5 overflow-hidden group hover:border-amber-500/30 transition-all duration-300">
      <div className={`absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-300 ${gradient || 'bg-amber-500'}`} />
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-neutral-500 text-xs font-medium uppercase tracking-wider mb-1">{title}</p>
          <p className="text-white text-2xl font-bold truncate">{value}</p>
          {change && (
            <p className={`text-xs font-medium mt-1.5 ${changePositive ? 'text-emerald-400' : 'text-red-400'}`}>
              {change} vs last month
            </p>
          )}
        </div>
        <div className="ml-4 p-3 rounded-xl bg-neutral-800 group-hover:bg-amber-500/10 transition-colors duration-300 shrink-0">
          {icon}
        </div>
      </div>
    </div>
  );
}
