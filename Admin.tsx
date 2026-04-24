import { useEffect, useState } from 'react';
import { Users, Crown, DollarSign, Receipt, TrendingUp, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../lib/format';
import type { Profile, Transaction } from '../lib/database.types';

export default function Admin() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.is_admin) return;
    const fetchData = async () => {
      const [usersRes, txnRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }),
      ]);
      setUsers(usersRes.data || []);
      setTransactions(txnRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, [profile]);

  if (!profile?.is_admin) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <Shield className="w-16 h-16 text-neutral-700 mb-4" />
        <h2 className="text-white font-semibold text-xl mb-2">Access Restricted</h2>
        <p className="text-neutral-500">You don't have admin privileges to view this page.</p>
      </div>
    );
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const premiumUsers = users.filter((u) => u.is_premium);
  const inrRevenue = transactions.filter((t) => t.status === 'completed' && t.currency === 'INR').reduce((s, t) => s + Number(t.amount), 0);

  const recentUsers = users.slice(0, 10);
  const recentTxns = transactions.slice(0, 10);

  const txnsByGateway = transactions.reduce((acc, t) => {
    acc[t.payment_gateway] = (acc[t.payment_gateway] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { title: 'Total Users', value: users.length.toString(), icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
          { title: 'Premium Users', value: premiumUsers.length.toString(), icon: Crown, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { title: 'INR Revenue', value: formatCurrency(inrRevenue), icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { title: 'Total Transactions', value: transactions.length.toString(), icon: Receipt, color: 'text-pink-400', bg: 'bg-pink-500/10' },
        ].map(({ title, value, icon: Icon, color, bg }) => (
          <div key={title} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-neutral-500 text-xs uppercase tracking-wider">{title}</p>
              <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
            </div>
            <p className="text-white text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue breakdown */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <h3 className="text-white font-semibold mb-4">Revenue by Gateway</h3>
          <div className="space-y-3">
            {Object.entries(txnsByGateway).map(([gateway, count]) => {
              const gatewayRevenue = transactions
                .filter((t) => t.payment_gateway === gateway && t.status === 'completed')
                .reduce((s, t) => s + Number(t.amount), 0);
              return (
                <div key={gateway} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="text-neutral-300 text-sm capitalize">{gateway}</span>
                    <span className="text-neutral-600 text-xs">({count} txns)</span>
                  </div>
                  <span className="text-white text-sm font-medium">
                    {gatewayRevenue > 0 ? formatCurrency(gatewayRevenue) : '-'}
                  </span>
                </div>
              );
            })}
            {Object.keys(txnsByGateway).length === 0 && (
              <p className="text-neutral-600 text-sm">No transactions yet</p>
            )}
          </div>
        </div>

        {/* Conversion rate */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <h3 className="text-white font-semibold mb-4">Conversion Metrics</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-neutral-400">Free to Premium</span>
                <span className="text-white font-medium">
                  {users.length > 0 ? ((premiumUsers.length / users.length) * 100).toFixed(1) : 0}%
                </span>
              </div>
              <div className="h-2 bg-neutral-800 rounded-full">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full"
                  style={{ width: users.length > 0 ? `${(premiumUsers.length / users.length) * 100}%` : '0%' }}
                />
              </div>
            </div>
            <div className="pt-2 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">Monthly subscribers</span>
                <span className="text-white">{premiumUsers.filter((u) => u.plan_type === 'monthly').length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">Yearly subscribers</span>
                <span className="text-white">{premiumUsers.filter((u) => u.plan_type === 'yearly').length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* User growth */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <h3 className="text-white font-semibold mb-4">Quick Stats</h3>
          <div className="space-y-3">
            {[
              { label: 'Avg Revenue/User', value: users.length > 0 ? formatCurrency(inrRevenue / Math.max(premiumUsers.length, 1)) : '₹0' },
              { label: 'Free Users', value: (users.length - premiumUsers.length).toString() },
              { label: 'Successful Payments', value: transactions.filter((t) => t.status === 'completed').length.toString() },
              { label: 'Failed Payments', value: transactions.filter((t) => t.status === 'failed').length.toString() },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between items-center">
                <span className="text-neutral-500 text-sm">{label}</span>
                <span className="text-white text-sm font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Users table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-neutral-800 flex items-center justify-between">
          <h3 className="text-white font-semibold">Recent Users ({users.length})</h3>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-neutral-500 text-xs">{premiumUsers.length} premium</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-800">
                <th className="text-left p-4 text-neutral-500 text-xs uppercase">User</th>
                <th className="text-left p-4 text-neutral-500 text-xs uppercase">Status</th>
                <th className="text-left p-4 text-neutral-500 text-xs uppercase hidden md:table-cell">Plan</th>
                <th className="text-left p-4 text-neutral-500 text-xs uppercase hidden lg:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {recentUsers.map((u) => (
                <tr key={u.id} className="hover:bg-neutral-800/50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black font-bold text-xs shrink-0">
                        {u.full_name?.charAt(0)?.toUpperCase() || u.email?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <div>
                        <p className="text-white text-sm font-medium">{u.full_name || 'Unknown'}</p>
                        <p className="text-neutral-500 text-xs">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                      u.is_premium
                        ? 'bg-amber-500/10 text-amber-400'
                        : 'bg-neutral-800 text-neutral-500'
                    }`}>
                      {u.is_premium && <Crown className="w-3 h-3" />}
                      {u.is_premium ? 'Premium' : 'Free'}
                    </span>
                  </td>
                  <td className="p-4 hidden md:table-cell">
                    <span className="text-neutral-400 text-sm capitalize">{u.plan_type}</span>
                  </td>
                  <td className="p-4 hidden lg:table-cell">
                    <span className="text-neutral-500 text-sm">{formatDate(u.created_at)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transactions table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-neutral-800">
          <h3 className="text-white font-semibold">Recent Transactions ({transactions.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-800">
                <th className="text-left p-4 text-neutral-500 text-xs uppercase">Invoice</th>
                <th className="text-left p-4 text-neutral-500 text-xs uppercase">Gateway</th>
                <th className="text-left p-4 text-neutral-500 text-xs uppercase hidden sm:table-cell">Plan</th>
                <th className="text-right p-4 text-neutral-500 text-xs uppercase">Amount</th>
                <th className="text-left p-4 text-neutral-500 text-xs uppercase">Status</th>
                <th className="text-left p-4 text-neutral-500 text-xs uppercase hidden lg:table-cell">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {recentTxns.map((t) => (
                <tr key={t.id} className="hover:bg-neutral-800/50 transition-colors">
                  <td className="p-4">
                    <p className="text-white font-mono text-xs">{t.invoice_number}</p>
                    <p className="text-neutral-600 text-xs mt-0.5 truncate max-w-32">{t.payment_id}</p>
                  </td>
                  <td className="p-4">
                    <span className="text-neutral-300 text-sm capitalize">{t.payment_gateway}</span>
                  </td>
                  <td className="p-4 hidden sm:table-cell">
                    <span className="text-neutral-400 text-sm capitalize">{t.plan_type}</span>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-white font-medium">
                      {t.currency} {Number(t.amount).toLocaleString('en-IN')}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                      t.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                      t.status === 'pending' ? 'bg-amber-500/10 text-amber-400' :
                      'bg-red-500/10 text-red-400'
                    }`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="p-4 hidden lg:table-cell">
                    <span className="text-neutral-500 text-sm">{formatDate(t.created_at)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {recentTxns.length === 0 && (
            <div className="p-12 text-center">
              <TrendingUp className="w-10 h-10 text-neutral-700 mx-auto mb-2" />
              <p className="text-neutral-600 text-sm">No transactions yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
