import { useEffect, useState } from 'react';
import {
  Plus, Pencil, Trash2, Banknote, Building2, TrendingUp,
  Bitcoin, Gem, Home
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/format';
import Modal from '../components/Modal';
import GoldButton from '../components/GoldButton';
import type { Asset } from '../lib/database.types';

const ASSET_TYPES = [
  { id: 'cash', label: 'Cash', icon: Banknote, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  { id: 'bank', label: 'Bank', icon: Building2, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  { id: 'stocks', label: 'Stocks', icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { id: 'crypto', label: 'Crypto', icon: Bitcoin, color: 'text-orange-400', bg: 'bg-orange-500/10' },
  { id: 'gold', label: 'Gold', icon: Gem, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
  { id: 'real_estate', label: 'Real Estate', icon: Home, color: 'text-pink-400', bg: 'bg-pink-500/10' },
];

const INITIAL_FORM = { name: '', type: 'cash', value: '', quantity: '1', purchase_price: '', symbol: '', notes: '' };

export default function Assets() {
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAsset, setEditAsset] = useState<Asset | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchAssets = async () => {
    if (!user) return;
    const { data } = await supabase.from('assets').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setAssets(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchAssets(); }, [user]);

  const openAdd = () => { setEditAsset(null); setForm(INITIAL_FORM); setModalOpen(true); };
  const openEdit = (a: Asset) => {
    setEditAsset(a);
    setForm({ name: a.name, type: a.type, value: String(a.value), quantity: String(a.quantity), purchase_price: String(a.purchase_price), symbol: a.symbol, notes: a.notes });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user || !form.name || !form.value) return;
    setSaving(true);
    const payload = {
      user_id: user.id,
      name: form.name,
      type: form.type as Asset['type'],
      value: parseFloat(form.value),
      quantity: parseFloat(form.quantity) || 1,
      purchase_price: parseFloat(form.purchase_price) || 0,
      symbol: form.symbol,
      notes: form.notes,
      updated_at: new Date().toISOString(),
    };
    if (editAsset) {
      await supabase.from('assets').update(payload).eq('id', editAsset.id);
    } else {
      await supabase.from('assets').insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    fetchAssets();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('assets').delete().eq('id', id);
    setDeleteId(null);
    fetchAssets();
  };

  const filtered = filterType === 'all' ? assets : assets.filter((a) => a.type === filterType);
  const totalByType = assets.reduce((acc, a) => { acc[a.type] = (acc[a.type] || 0) + Number(a.value); return acc; }, {} as Record<string, number>);
  const totalValue = assets.reduce((s, a) => s + Number(a.value), 0);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {ASSET_TYPES.map(({ id, label, icon: Icon, color, bg }) => (
          <button
            key={id}
            onClick={() => setFilterType(filterType === id ? 'all' : id)}
            className={`p-4 rounded-xl border text-left transition-all duration-200 ${
              filterType === id
                ? 'border-amber-500/40 bg-amber-500/5'
                : 'border-neutral-800 bg-neutral-900 hover:border-neutral-700'
            }`}
          >
            <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center mb-2`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <p className="text-neutral-400 text-xs">{label}</p>
            <p className="text-white text-sm font-semibold mt-0.5">
              {formatCurrency(totalByType[id] || 0)}
            </p>
          </button>
        ))}
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-white font-semibold text-lg">
            {filterType === 'all' ? 'All Assets' : `${ASSET_TYPES.find(t => t.id === filterType)?.label} Assets`}
            <span className="ml-2 text-neutral-500 text-sm font-normal">({filtered.length})</span>
          </h2>
          <p className="text-neutral-500 text-sm">Total: {formatCurrency(totalValue)}</p>
        </div>
        <GoldButton onClick={openAdd} size="sm">
          <Plus className="w-4 h-4" /> Add Asset
        </GoldButton>
      </div>

      {/* Asset list */}
      {filtered.length === 0 ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center">
          <TrendingUp className="w-12 h-12 text-neutral-700 mx-auto mb-3" />
          <p className="text-neutral-400 font-medium">No assets yet</p>
          <p className="text-neutral-600 text-sm mt-1">Add your first asset to start tracking your portfolio</p>
          <GoldButton onClick={openAdd} size="sm" className="mt-4">
            <Plus className="w-4 h-4" /> Add Asset
          </GoldButton>
        </div>
      ) : (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-800">
                  <th className="text-left p-4 text-neutral-500 text-xs uppercase tracking-wider font-medium">Asset</th>
                  <th className="text-left p-4 text-neutral-500 text-xs uppercase tracking-wider font-medium">Type</th>
                  <th className="text-right p-4 text-neutral-500 text-xs uppercase tracking-wider font-medium">Current Value</th>
                  <th className="text-right p-4 text-neutral-500 text-xs uppercase tracking-wider font-medium hidden md:table-cell">Purchase Price</th>
                  <th className="text-right p-4 text-neutral-500 text-xs uppercase tracking-wider font-medium hidden sm:table-cell">Gain/Loss</th>
                  <th className="p-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {filtered.map((asset) => {
                  const typeInfo = ASSET_TYPES.find((t) => t.id === asset.type)!;
                  const Icon = typeInfo?.icon || TrendingUp;
                  const gainLoss = asset.purchase_price > 0
                    ? ((asset.value - asset.purchase_price) / asset.purchase_price) * 100
                    : null;

                  return (
                    <tr key={asset.id} className="hover:bg-neutral-800/50 transition-colors group">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg ${typeInfo?.bg || 'bg-neutral-800'} flex items-center justify-center shrink-0`}>
                            <Icon className={`w-4 h-4 ${typeInfo?.color || 'text-neutral-400'}`} />
                          </div>
                          <div>
                            <p className="text-white text-sm font-medium">{asset.name}</p>
                            {asset.symbol && <p className="text-neutral-500 text-xs">{asset.symbol}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${typeInfo?.bg || 'bg-neutral-800'} ${typeInfo?.color || 'text-neutral-400'}`}>
                          {typeInfo?.label || asset.type}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <p className="text-white font-semibold text-sm">{formatCurrency(asset.value)}</p>
                        {asset.quantity > 1 && (
                          <p className="text-neutral-500 text-xs">Qty: {asset.quantity}</p>
                        )}
                      </td>
                      <td className="p-4 text-right hidden md:table-cell">
                        <p className="text-neutral-400 text-sm">
                          {asset.purchase_price > 0 ? formatCurrency(asset.purchase_price) : '-'}
                        </p>
                      </td>
                      <td className="p-4 text-right hidden sm:table-cell">
                        {gainLoss !== null ? (
                          <span className={`text-sm font-medium ${gainLoss >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {gainLoss >= 0 ? '+' : ''}{gainLoss.toFixed(2)}%
                          </span>
                        ) : (
                          <span className="text-neutral-600 text-sm">-</span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEdit(asset)}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteId(asset.id)}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editAsset ? 'Edit Asset' : 'Add Asset'}>
        <div className="space-y-4">
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Asset Type</label>
            <div className="grid grid-cols-3 gap-2">
              {ASSET_TYPES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setForm({ ...form, type: id })}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium transition-all ${
                    form.type === id
                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                      : 'border-neutral-800 text-neutral-500 hover:border-neutral-700 hover:text-neutral-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Asset Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., HDFC Bank Account"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
            />
          </div>
          {(form.type === 'stocks' || form.type === 'crypto') && (
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Symbol / Ticker</label>
              <input
                type="text"
                value={form.symbol}
                onChange={(e) => setForm({ ...form, symbol: e.target.value.toUpperCase() })}
                placeholder="e.g., RELIANCE, BTC"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Current Value (₹) *</label>
              <input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder="0"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <div>
              <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Purchase Price (₹)</label>
              <input
                type="number"
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
                placeholder="0"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Quantity / Units</label>
            <input
              type="number"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              placeholder="1"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional notes..."
              rows={2}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50 resize-none"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-neutral-700 text-neutral-400 text-sm hover:text-white hover:border-neutral-600 transition-all"
            >
              Cancel
            </button>
            <GoldButton onClick={handleSave} loading={saving} className="flex-1">
              {editAsset ? 'Save Changes' : 'Add Asset'}
            </GoldButton>
          </div>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Asset" maxWidth="max-w-sm">
        <p className="text-neutral-400 text-sm mb-5">Are you sure you want to delete this asset? This action cannot be undone.</p>
        <div className="flex gap-3">
          <button
            onClick={() => setDeleteId(null)}
            className="flex-1 py-2.5 rounded-xl border border-neutral-700 text-neutral-400 text-sm hover:text-white transition-all"
          >
            Cancel
          </button>
          <button
            onClick={() => deleteId && handleDelete(deleteId)}
            className="flex-1 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm hover:bg-red-500/20 transition-all"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
