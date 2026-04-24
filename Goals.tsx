import { useEffect, useState } from 'react';
import { Plus, Target, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/format';
import Modal from '../components/Modal';
import GoldButton from '../components/GoldButton';
import type { Goal } from '../lib/database.types';

const CATEGORIES = ['savings', 'retirement', 'education', 'home', 'vehicle', 'travel', 'emergency', 'investment', 'other'];

const CATEGORY_ICONS: Record<string, string> = {
  savings: '💰', retirement: '👴', education: '🎓', home: '🏡',
  vehicle: '🚗', travel: '✈️', emergency: '🛡️', investment: '📈', other: '🎯',
};

const INITIAL_FORM = {
  title: '', target_amount: '', current_amount: '', target_date: '', category: 'savings', description: '',
};

export default function Goals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [updateId, setUpdateId] = useState<string | null>(null);
  const [updateAmount, setUpdateAmount] = useState('');

  const fetchGoals = async () => {
    if (!user) return;
    const { data } = await supabase.from('goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setGoals(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchGoals(); }, [user]);

  const openAdd = () => { setEditGoal(null); setForm(INITIAL_FORM); setModalOpen(true); };
  const openEdit = (g: Goal) => {
    setEditGoal(g);
    setForm({
      title: g.title, target_amount: String(g.target_amount), current_amount: String(g.current_amount),
      target_date: g.target_date || '', category: g.category, description: g.description,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user || !form.title || !form.target_amount) return;
    setSaving(true);
    const payload = {
      user_id: user.id,
      title: form.title,
      target_amount: parseFloat(form.target_amount),
      current_amount: parseFloat(form.current_amount) || 0,
      target_date: form.target_date || null,
      category: form.category,
      description: form.description,
      updated_at: new Date().toISOString(),
    };
    if (editGoal) {
      await supabase.from('goals').update(payload).eq('id', editGoal.id);
    } else {
      await supabase.from('goals').insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    fetchGoals();
  };

  const handleUpdateProgress = async () => {
    if (!updateId || !updateAmount) return;
    await supabase.from('goals').update({
      current_amount: parseFloat(updateAmount),
      updated_at: new Date().toISOString(),
    }).eq('id', updateId);
    setUpdateId(null);
    setUpdateAmount('');
    fetchGoals();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('goals').delete().eq('id', id);
    setDeleteId(null);
    fetchGoals();
  };

  const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);
  const totalCurrent = goals.reduce((s, g) => s + Number(g.current_amount), 0);
  const completedGoals = goals.filter((g) => g.current_amount >= g.target_amount).length;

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
          <p className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Total Goals</p>
          <p className="text-white text-2xl font-bold">{goals.length}</p>
          <p className="text-neutral-600 text-xs mt-1">{completedGoals} completed</p>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <p className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Total Target</p>
          <p className="text-white text-2xl font-bold">{formatCurrency(totalTarget)}</p>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <p className="text-neutral-500 text-xs uppercase tracking-wider mb-1">Total Saved</p>
          <p className="text-amber-400 text-2xl font-bold">{formatCurrency(totalCurrent)}</p>
          {totalTarget > 0 && (
            <p className="text-neutral-600 text-xs mt-1">
              {((totalCurrent / totalTarget) * 100).toFixed(1)}% achieved
            </p>
          )}
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-white font-semibold text-lg">Your Goals</h2>
        <GoldButton onClick={openAdd} size="sm">
          <Plus className="w-4 h-4" /> Add Goal
        </GoldButton>
      </div>

      {/* Goals grid */}
      {goals.length === 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center">
          <Target className="w-12 h-12 text-neutral-700 mx-auto mb-3" />
          <p className="text-neutral-400 font-medium">No goals yet</p>
          <p className="text-neutral-600 text-sm mt-1">Set your first financial goal to start planning</p>
          <GoldButton onClick={openAdd} size="sm" className="mt-4">
            <Plus className="w-4 h-4" /> Create Goal
          </GoldButton>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {goals.map((goal) => {
            const pct = goal.target_amount > 0 ? Math.min(100, (goal.current_amount / goal.target_amount) * 100) : 0;
            const isComplete = goal.current_amount >= goal.target_amount;
            const remaining = goal.target_amount - goal.current_amount;
            const daysLeft = goal.target_date
              ? Math.ceil((new Date(goal.target_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null;

            return (
              <div key={goal.id} className={`bg-neutral-900 border rounded-2xl p-5 group hover:border-amber-500/30 transition-all duration-300 ${isComplete ? 'border-emerald-500/30' : 'border-neutral-800'}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{CATEGORY_ICONS[goal.category] || '🎯'}</span>
                    <div>
                      <h3 className="text-white font-semibold text-sm">{goal.title}</h3>
                      <span className="text-neutral-500 text-xs capitalize">{goal.category}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setUpdateId(goal.id); setUpdateAmount(String(goal.current_amount)); }}
                      className="p-1.5 rounded-lg text-neutral-500 hover:text-amber-400 hover:bg-amber-500/10 transition-all text-xs"
                      title="Update progress"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => openEdit(goal)} className="p-1.5 rounded-lg text-neutral-500 hover:text-amber-400 hover:bg-amber-500/10 transition-all">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteId(goal.id)} className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {goal.description && (
                  <p className="text-neutral-500 text-xs mb-3 line-clamp-2">{goal.description}</p>
                )}

                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-amber-400 font-semibold text-sm">{formatCurrency(goal.current_amount)}</span>
                    <span className="text-neutral-500 text-xs">of {formatCurrency(goal.target_amount)}</span>
                  </div>
                  <div className="h-2 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${isComplete ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : 'bg-gradient-to-r from-amber-500 to-amber-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${isComplete ? 'text-emerald-400' : 'text-white'}`}>
                    {isComplete ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Goal Achieved!
                      </span>
                    ) : (
                      `${pct.toFixed(1)}% complete`
                    )}
                  </span>
                  <div className="text-right">
                    {!isComplete && <p className="text-neutral-500 text-xs">{formatCurrency(remaining)} left</p>}
                    {daysLeft !== null && (
                      <p className={`text-xs ${daysLeft < 0 ? 'text-red-400' : daysLeft < 30 ? 'text-amber-400' : 'text-neutral-500'}`}>
                        {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editGoal ? 'Edit Goal' : 'Add Goal'}>
        <div className="space-y-4">
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Category</label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setForm({ ...form, category: cat })}
                  className={`flex items-center gap-1.5 p-2.5 rounded-xl border text-xs font-medium transition-all ${
                    form.category === cat
                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                      : 'border-neutral-800 text-neutral-500 hover:border-neutral-700 hover:text-neutral-300'
                  }`}
                >
                  <span>{CATEGORY_ICONS[cat]}</span>
                  <span className="capitalize">{cat}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Goal Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Buy a house"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Target Amount (₹) *</label>
              <input
                type="number"
                value={form.target_amount}
                onChange={(e) => setForm({ ...form, target_amount: e.target.value })}
                placeholder="0"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Saved So Far (₹)</label>
              <input
                type="number"
                value={form.current_amount}
                onChange={(e) => setForm({ ...form, current_amount: e.target.value })}
                placeholder="0"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Target Date</label>
            <input
              type="date"
              value={form.target_date}
              onChange={(e) => setForm({ ...form, target_date: e.target.value })}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              placeholder="Why is this goal important?"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50 resize-none"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-neutral-700 text-neutral-400 text-sm hover:text-white transition-all">Cancel</button>
            <GoldButton onClick={handleSave} loading={saving} className="flex-1">{editGoal ? 'Save' : 'Add Goal'}</GoldButton>
          </div>
        </div>
      </Modal>

      {/* Update progress modal */}
      <Modal isOpen={!!updateId} onClose={() => setUpdateId(null)} title="Update Progress" maxWidth="max-w-sm">
        <div className="space-y-4">
          <p className="text-neutral-400 text-sm">Enter the current amount saved towards this goal:</p>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Current Amount (₹)</label>
            <input
              type="number"
              value={updateAmount}
              onChange={(e) => setUpdateAmount(e.target.value)}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setUpdateId(null)} className="flex-1 py-2.5 rounded-xl border border-neutral-700 text-neutral-400 text-sm hover:text-white transition-all">Cancel</button>
            <GoldButton onClick={handleUpdateProgress} className="flex-1">Update</GoldButton>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Goal" maxWidth="max-w-sm">
        <p className="text-neutral-400 text-sm mb-5">Delete this goal? This action cannot be undone.</p>
        <div className="flex gap-3">
          <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl border border-neutral-700 text-neutral-400 text-sm hover:text-white transition-all">Cancel</button>
          <button onClick={() => deleteId && handleDelete(deleteId)} className="flex-1 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm hover:bg-red-500/20 transition-all">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
