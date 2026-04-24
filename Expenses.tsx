import { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Receipt, ArrowUpRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../lib/format';
import Modal from '../components/Modal';
import GoldButton from '../components/GoldButton';
import type { Expense, IncomeEntry } from '../lib/database.types';

const EXPENSE_CATEGORIES = [
  'food', 'transport', 'housing', 'utilities', 'entertainment',
  'healthcare', 'education', 'clothing', 'travel', 'investment', 'emi', 'other'
];

const INCOME_CATEGORIES = ['salary', 'freelance', 'business', 'investment', 'rental', 'other'];

const CATEGORY_COLORS: Record<string, string> = {
  food: '#F59E0B', transport: '#3B82F6', housing: '#EC4899', utilities: '#8B5CF6',
  entertainment: '#10B981', healthcare: '#EF4444', education: '#F97316',
  clothing: '#06B6D4', travel: '#84CC16', investment: '#6366F1', emi: '#E11D48', other: '#6B7280',
  salary: '#10B981', freelance: '#3B82F6', business: '#F59E0B', rental: '#EC4899',
};

const INITIAL_EXPENSE = { title: '', amount: '', category: 'food', date: new Date().toISOString().split('T')[0], notes: '' };
const INITIAL_INCOME = { title: '', amount: '', category: 'salary', date: new Date().toISOString().split('T')[0], notes: '' };

export default function Expenses() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'expenses' | 'income'>('expenses');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<IncomeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Expense | IncomeEntry | null>(null);
  const [form, setForm] = useState(INITIAL_EXPENSE);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchData = async () => {
    if (!user) return;
    const [expRes, incRes] = await Promise.all([
      supabase.from('expenses').select('*').eq('user_id', user.id).order('date', { ascending: false }),
      supabase.from('income_entries').select('*').eq('user_id', user.id).order('date', { ascending: false }),
    ]);
    setExpenses(expRes.data || []);
    setIncome(incRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [user]);

  const openAdd = () => {
    setEditItem(null);
    setForm(tab === 'expenses' ? { ...INITIAL_EXPENSE } : { ...INITIAL_INCOME });
    setModalOpen(true);
  };

  const openEdit = (item: Expense | IncomeEntry) => {
    setEditItem(item);
    setForm({ title: item.title, amount: String(item.amount), category: item.category, date: item.date, notes: item.notes });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user || !form.title || !form.amount) return;
    setSaving(true);
    const payload = {
      user_id: user.id,
      title: form.title,
      amount: parseFloat(form.amount),
      category: form.category,
      date: form.date,
      notes: form.notes,
    };
    const table = tab === 'expenses' ? 'expenses' : 'income_entries';
    if (editItem) {
      await supabase.from(table).update(payload).eq('id', editItem.id);
    } else {
      await supabase.from(table).insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    fetchData();
  };

  const handleDelete = async (id: string) => {
    const table = tab === 'expenses' ? 'expenses' : 'income_entries';
    await supabase.from(table).delete().eq('id', id);
    setDeleteId(null);
    fetchData();
  };

  const currentData = tab === 'expenses' ? expenses : income;
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalIncome = income.reduce((s, i) => s + Number(i.amount), 0);
  const net = totalIncome - totalExpenses;

  const categories = tab === 'expenses' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const categoryTotals = currentData.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + Number(item.amount);
    return acc;
  }, {} as Record<string, number>);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <p className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Total Income</p>
          <p className="text-emerald-400 text-2xl font-bold">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <p className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Total Expenses</p>
          <p className="text-red-400 text-2xl font-bold">{formatCurrency(totalExpenses)}</p>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <p className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Net Balance</p>
          <p className={`text-2xl font-bold ${net >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatCurrency(Math.abs(net))}</p>
          <p className="text-neutral-600 text-xs mt-0.5">{net >= 0 ? 'Surplus' : 'Deficit'}</p>
        </div>
      </div>

      {/* Category breakdown */}
      {Object.keys(categoryTotals).length > 0 && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <h3 className="text-white font-semibold mb-4">Category Breakdown</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => (
              <div key={cat} className="flex flex-col items-center p-3 rounded-xl bg-neutral-800/50">
                <div
                  className="w-3 h-3 rounded-full mb-1.5"
                  style={{ background: CATEGORY_COLORS[cat] || '#6B7280' }}
                />
                <p className="text-neutral-400 text-xs capitalize text-center">{cat}</p>
                <p className="text-white text-sm font-semibold mt-0.5">{formatCurrency(amt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab + list */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-neutral-800">
          <div className="flex bg-neutral-800 rounded-xl p-1 gap-1">
            {(['expenses', 'income'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  tab === t ? 'bg-amber-500 text-black' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <GoldButton onClick={openAdd} size="sm">
            <Plus className="w-4 h-4" /> Add {tab === 'expenses' ? 'Expense' : 'Income'}
          </GoldButton>
        </div>

        {currentData.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="w-12 h-12 text-neutral-700 mx-auto mb-3" />
            <p className="text-neutral-400 font-medium">No {tab} yet</p>
            <p className="text-neutral-600 text-sm mt-1">Start tracking your {tab} to get insights</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-800">
            {currentData.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 hover:bg-neutral-800/50 transition-colors group">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `${CATEGORY_COLORS[item.category] || '#6B7280'}20` }}
                  >
                    {tab === 'expenses'
                      ? <Receipt className="w-4 h-4" style={{ color: CATEGORY_COLORS[item.category] || '#6B7280' }} />
                      : <ArrowUpRight className="w-4 h-4" style={{ color: CATEGORY_COLORS[item.category] || '#6B7280' }} />
                    }
                  </div>
                  <div className="min-w-0">
                    <p className="text-white text-sm font-medium truncate">{item.title}</p>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-xs px-1.5 py-0.5 rounded-md capitalize"
                        style={{ background: `${CATEGORY_COLORS[item.category] || '#6B7280'}20`, color: CATEGORY_COLORS[item.category] || '#6B7280' }}
                      >
                        {item.category}
                      </span>
                      <span className="text-neutral-600 text-xs">{formatDate(item.date)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`font-semibold text-sm ${tab === 'expenses' ? 'text-red-400' : 'text-emerald-400'}`}>
                    {tab === 'expenses' ? '-' : '+'}{formatCurrency(item.amount)}
                  </span>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg text-neutral-500 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteId(item.id)}
                      className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`${editItem ? 'Edit' : 'Add'} ${tab === 'expenses' ? 'Expense' : 'Income'}`}>
        <div className="space-y-4">
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={tab === 'expenses' ? 'e.g., Grocery shopping' : 'e.g., Monthly salary'}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Amount (₹) *</label>
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500/50"
            >
              {categories.map((c) => (
                <option key={c} value={c} className="bg-neutral-900 capitalize">{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="Optional..."
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50 resize-none"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-neutral-700 text-neutral-400 text-sm hover:text-white transition-all">Cancel</button>
            <GoldButton onClick={handleSave} loading={saving} className="flex-1">{editItem ? 'Save' : 'Add'}</GoldButton>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete" maxWidth="max-w-sm">
        <p className="text-neutral-400 text-sm mb-5">Delete this entry? This cannot be undone.</p>
        <div className="flex gap-3">
          <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl border border-neutral-700 text-neutral-400 text-sm hover:text-white transition-all">Cancel</button>
          <button onClick={() => deleteId && handleDelete(deleteId)} className="flex-1 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm hover:bg-red-500/20 transition-all">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
