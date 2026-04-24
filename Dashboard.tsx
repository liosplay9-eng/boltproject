import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Wallet, PieChart, ArrowUpRight, ArrowDownRight, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/format';
import StatCard from '../components/StatCard';
import type { Asset, Expense, IncomeEntry } from '../lib/database.types';

const ASSET_COLORS: Record<string, string> = {
  cash: '#F59E0B',
  bank: '#3B82F6',
  stocks: '#10B981',
  crypto: '#8B5CF6',
  gold: '#EAB308',
  real_estate: '#EC4899',
};

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<IncomeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const [assetsRes, expensesRes, incomeRes] = await Promise.all([
        supabase.from('assets').select('*').eq('user_id', user.id),
        supabase.from('expenses').select('*').eq('user_id', user.id).order('date', { ascending: false }).limit(5),
        supabase.from('income_entries').select('*').eq('user_id', user.id),
      ]);
      setAssets(assetsRes.data || []);
      setExpenses(expensesRes.data || []);
      setIncome(incomeRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const totalAssets = assets.reduce((s, a) => s + Number(a.value), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalIncome = income.reduce((s, i) => s + Number(i.amount), 0);
  const netWorth = totalAssets;

  const assetsByType = assets.reduce((acc, a) => {
    acc[a.type] = (acc[a.type] || 0) + Number(a.value);
    return acc;
  }, {} as Record<string, number>);

  const expensesByCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
    return acc;
  }, {} as Record<string, number>);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const assetTypeEntries = Object.entries(assetsByType);
  const maxAssetValue = Math.max(...assetTypeEntries.map(([, v]) => v), 1);

  return (
    <div className="space-y-6">
      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Net Worth"
          value={formatCurrency(netWorth)}
          icon={<Wallet className="w-5 h-5 text-amber-400" />}
        />
        <StatCard
          title="Total Assets"
          value={formatCurrency(totalAssets)}
          icon={<TrendingUp className="w-5 h-5 text-emerald-400" />}
        />
        <StatCard
          title="Monthly Income"
          value={formatCurrency(totalIncome)}
          icon={<ArrowUpRight className="w-5 h-5 text-blue-400" />}
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(totalExpenses)}
          icon={<ArrowDownRight className="w-5 h-5 text-red-400" />}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Asset Allocation */}
        <div className="xl:col-span-2 bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-white font-semibold text-lg">Asset Allocation</h2>
              <p className="text-neutral-500 text-sm mt-0.5">Your portfolio breakdown</p>
            </div>
            <button
              onClick={() => onNavigate('assets')}
              className="flex items-center gap-1.5 text-amber-400 text-sm hover:text-amber-300 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Asset
            </button>
          </div>

          {assetTypeEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <PieChart className="w-12 h-12 text-neutral-700 mb-3" />
              <p className="text-neutral-500 text-sm">No assets yet. Add your first asset to see your portfolio.</p>
              <button
                onClick={() => onNavigate('assets')}
                className="mt-4 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400 text-sm hover:bg-amber-500/20 transition-colors"
              >
                Add Assets
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {assetTypeEntries.map(([type, value]) => {
                const pct = totalAssets > 0 ? (value / totalAssets) * 100 : 0;
                return (
                  <div key={type}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ background: ASSET_COLORS[type] || '#6B7280' }}
                        />
                        <span className="text-neutral-300 text-sm capitalize">{type.replace('_', ' ')}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-neutral-500 text-xs">{pct.toFixed(1)}%</span>
                        <span className="text-white text-sm font-medium">{formatCurrency(value)}</span>
                      </div>
                    </div>
                    <div className="h-2 bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${(value / maxAssetValue) * 100}%`,
                          background: ASSET_COLORS[type] || '#6B7280',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick stats */}
        <div className="space-y-4">
          {/* Savings rate */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <h3 className="text-neutral-400 text-xs uppercase tracking-wider font-medium mb-3">Savings Rate</h3>
            {totalIncome > 0 ? (
              <>
                <p className="text-white text-3xl font-bold">
                  {Math.max(0, ((totalIncome - totalExpenses) / totalIncome * 100)).toFixed(1)}%
                </p>
                <div className="mt-3 h-2 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
                    style={{ width: `${Math.max(0, Math.min(100, ((totalIncome - totalExpenses) / totalIncome * 100)))}%` }}
                  />
                </div>
                <p className="mt-2 text-neutral-500 text-xs">
                  Saving {formatCurrency(Math.max(0, totalIncome - totalExpenses))} / month
                </p>
              </>
            ) : (
              <p className="text-neutral-600 text-sm">Add income entries to see savings rate</p>
            )}
          </div>

          {/* Top expense categories */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-neutral-400 text-xs uppercase tracking-wider font-medium">Top Expenses</h3>
              <button onClick={() => onNavigate('expenses')} className="text-amber-400 text-xs hover:text-amber-300">
                View all
              </button>
            </div>
            {Object.entries(expensesByCategory).length === 0 ? (
              <p className="text-neutral-600 text-sm">No expenses logged yet</p>
            ) : (
              <div className="space-y-2.5">
                {Object.entries(expensesByCategory)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 4)
                  .map(([cat, amt]) => (
                    <div key={cat} className="flex items-center justify-between">
                      <span className="text-neutral-300 text-sm capitalize">{cat}</span>
                      <span className="text-white text-sm font-medium">{formatCurrency(amt)}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-white font-semibold text-lg">Recent Expenses</h2>
          <button onClick={() => onNavigate('expenses')} className="text-amber-400 text-sm hover:text-amber-300 flex items-center gap-1">
            View all <TrendingDown className="w-4 h-4" />
          </button>
        </div>
        {expenses.length === 0 ? (
          <p className="text-neutral-600 text-sm text-center py-8">No expenses recorded yet</p>
        ) : (
          <div className="space-y-3">
            {expenses.slice(0, 5).map((expense) => (
              <div key={expense.id} className="flex items-center justify-between p-3 rounded-xl bg-neutral-800/50 hover:bg-neutral-800 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center">
                    <ArrowDownRight className="w-4 h-4 text-red-400" />
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{expense.title}</p>
                    <p className="text-neutral-500 text-xs capitalize">{expense.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-red-400 text-sm font-semibold">-{formatCurrency(expense.amount)}</p>
                  <p className="text-neutral-600 text-xs">{new Date(expense.date).toLocaleDateString('en-IN')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
