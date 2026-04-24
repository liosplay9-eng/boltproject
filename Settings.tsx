import { useState, useEffect } from 'react';
import { User, Mail, Shield, Crown, Download, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import GoldButton from '../components/GoldButton';

export default function Settings() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', newPass: '', confirm: '' });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    setFullName(profile?.full_name || '');
  }, [profile]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from('profiles').update({ full_name: fullName, updated_at: new Date().toISOString() }).eq('id', user.id);
    await refreshProfile();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleChangePassword = async () => {
    if (!passwordForm.newPass || passwordForm.newPass !== passwordForm.confirm) {
      setPwdError('Passwords do not match');
      return;
    }
    if (passwordForm.newPass.length < 6) {
      setPwdError('Password must be at least 6 characters');
      return;
    }
    setPwdSaving(true);
    setPwdError('');
    const { error } = await supabase.auth.updateUser({ password: passwordForm.newPass });
    setPwdSaving(false);
    if (error) setPwdError(error.message);
    else setPasswordForm({ current: '', newPass: '', confirm: '' });
  };

  const handleExportData = async () => {
    if (!user) return;
    const [assets, expenses, income, goals] = await Promise.all([
      supabase.from('assets').select('*').eq('user_id', user.id),
      supabase.from('expenses').select('*').eq('user_id', user.id),
      supabase.from('income_entries').select('*').eq('user_id', user.id),
      supabase.from('goals').select('*').eq('user_id', user.id),
    ]);
    const data = { assets: assets.data, expenses: expenses.data, income: income.data, goals: goals.data };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wealthpro-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Profile */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
            <User className="w-4 h-4 text-amber-400" />
          </div>
          <h2 className="text-white font-semibold">Profile Settings</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-600" />
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full bg-neutral-800/50 border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-neutral-500 text-sm cursor-not-allowed"
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <GoldButton onClick={handleSaveProfile} loading={saving} size="sm">
              {saved ? <><CheckCircle className="w-4 h-4" /> Saved!</> : 'Save Changes'}
            </GoldButton>
          </div>
        </div>
      </div>

      {/* Password */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <Shield className="w-4 h-4 text-blue-400" />
          </div>
          <h2 className="text-white font-semibold">Change Password</h2>
        </div>
        <div className="space-y-4">
          {pwdError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{pwdError}</div>
          )}
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">New Password</label>
            <input
              type="password"
              value={passwordForm.newPass}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
              placeholder="••••••••"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <div>
            <label className="block text-neutral-400 text-xs uppercase tracking-wider mb-1.5">Confirm Password</label>
            <input
              type="password"
              value={passwordForm.confirm}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
              placeholder="••••••••"
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500/50"
            />
          </div>
          <GoldButton onClick={handleChangePassword} loading={pwdSaving} size="sm">Update Password</GoldButton>
        </div>
      </div>

      {/* Subscription */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
          <h2 className="text-white font-semibold">Subscription</h2>
        </div>
        <div className="flex items-center justify-between p-4 bg-neutral-800/50 rounded-xl">
          <div>
            <p className="text-white font-medium capitalize">{profile?.plan_type || 'Free'} Plan</p>
            {profile?.is_premium && profile.plan_expires_at && (
              <p className="text-neutral-500 text-sm mt-0.5">
                Expires: {new Date(profile.plan_expires_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
            profile?.is_premium ? 'bg-amber-500/10 text-amber-400' : 'bg-neutral-700 text-neutral-400'
          }`}>
            {profile?.is_premium ? 'Active' : 'Free'}
          </span>
        </div>
      </div>

      {/* Data */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
            <Download className="w-4 h-4 text-emerald-400" />
          </div>
          <h2 className="text-white font-semibold">Data Management</h2>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-neutral-800/50 rounded-xl">
            <div>
              <p className="text-white text-sm font-medium">Export My Data</p>
              <p className="text-neutral-500 text-xs">Download all your financial data as JSON</p>
            </div>
            <button
              onClick={handleExportData}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm hover:bg-emerald-500/20 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          </div>
          <div className="flex items-center justify-between p-4 bg-neutral-800/50 rounded-xl">
            <div>
              <p className="text-white text-sm font-medium">Account</p>
              <p className="text-neutral-500 text-xs">Member since {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-IN') : '-'}</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
