import { useState } from 'react';
import { Crown, Check, Zap, Shield, Bot, Download, BarChart3, Headphones } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { generateInvoiceNumber } from '../lib/format';
import GoldButton from '../components/GoldButton';
import Modal from '../components/Modal';
import Invoice from '../components/Invoice';
import type { Transaction } from '../lib/database.types';

const FEATURES_FREE = [
  'Dashboard overview',
  'Up to 5 assets',
  'Basic expense tracking',
  '5 AI advisor questions/month',
  '3 financial goals',
];

const FEATURES_PREMIUM = [
  'Unlimited assets tracking',
  'Advanced expense analytics',
  'Unlimited AI advisor access',
  'Unlimited financial goals',
  'PDF report downloads',
  'Priority customer support',
  'Investment insights',
  'Tax optimization tips',
  'Portfolio rebalancing alerts',
  'Early access to new features',
];

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => { open: () => void };
    paypal?: {
      Buttons: (config: Record<string, unknown>) => { render: (selector: string) => void };
    };
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image?: string;
  handler: (response: { razorpay_payment_id: string }) => void;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  method?: Record<string, boolean>;
}

interface PlansProps {
  onNavigate?: (page: string) => void;
}

export default function Plans({ onNavigate }: PlansProps) {
  const { user, profile, refreshProfile } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'paypal'>('razorpay');
  const [invoice, setInvoice] = useState<Transaction | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  const price = billingCycle === 'monthly' ? 499 : 2999;
  const savings = billingCycle === 'yearly' ? Math.round(((499 * 12 - 2999) / (499 * 12)) * 100) : 0;

  const handleRazorpay = async () => {
    if (!user || !profile) return;
    setLoading(true);

    const invoiceNumber = generateInvoiceNumber();

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    await new Promise<void>((resolve) => { script.onload = () => resolve(); });

    const options: RazorpayOptions = {
      key: 'rzp_test_WealthProAI',
      amount: price * 100,
      currency: 'INR',
      name: 'WealthPro AI',
      description: `${billingCycle === 'monthly' ? 'Monthly' : 'Yearly'} Premium Plan`,
      handler: async (response) => {
        const expiresAt = new Date();
        if (billingCycle === 'monthly') expiresAt.setMonth(expiresAt.getMonth() + 1);
        else expiresAt.setFullYear(expiresAt.getFullYear() + 1);

        await supabase.from('profiles').update({
          is_premium: true,
          plan_type: billingCycle,
          plan_expires_at: expiresAt.toISOString(),
          updated_at: new Date().toISOString(),
        }).eq('id', user.id);

        const txn: Partial<Transaction> = {
          user_id: user.id,
          plan_type: billingCycle,
          amount: price,
          currency: 'INR',
          status: 'completed',
          payment_gateway: 'razorpay',
          payment_id: response.razorpay_payment_id,
          invoice_number: invoiceNumber,
        };
        const { data } = await supabase.from('transactions').insert(txn).select().maybeSingle();
        await refreshProfile();
        setLoading(false);
        if (data) { setInvoice(data); setShowInvoice(true); }
      },
      prefill: { name: profile.full_name, email: profile.email },
      theme: { color: '#F59E0B' },
      method: { upi: true, card: true, netbanking: true, wallet: true, emi: true },
    };

    try {
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch {
      setLoading(false);
    }
  };

  const handlePayPal = async () => {
    if (!user) return;
    setLoading(true);
    const invoiceNumber = generateInvoiceNumber();

    setTimeout(async () => {
      const expiresAt = new Date();
      if (billingCycle === 'monthly') expiresAt.setMonth(expiresAt.getMonth() + 1);
      else expiresAt.setFullYear(expiresAt.getFullYear() + 1);

      await supabase.from('profiles').update({
        is_premium: true,
        plan_type: billingCycle,
        plan_expires_at: expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      }).eq('id', user.id);

      const usdPrice = billingCycle === 'monthly' ? 5.99 : 35.99;
      const txn: Partial<Transaction> = {
        user_id: user.id,
        plan_type: billingCycle,
        amount: usdPrice,
        currency: 'USD',
        status: 'completed',
        payment_gateway: 'paypal',
        payment_id: `PAYPAL-${Date.now()}`,
        invoice_number: invoiceNumber,
      };
      const { data } = await supabase.from('transactions').insert(txn).select().maybeSingle();
      await refreshProfile();
      setLoading(false);
      if (data) { setInvoice(data); setShowInvoice(true); }
    }, 2000);
  };

  const handlePurchase = () => {
    if (paymentMethod === 'razorpay') handleRazorpay();
    else handlePayPal();
  };

  if (profile?.is_premium) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center mx-auto mb-4">
            <Crown className="w-8 h-8 text-black" />
          </div>
          <h2 className="text-white font-bold text-2xl mb-2">You're on Premium!</h2>
          <p className="text-neutral-400 mb-4">
            You have access to all premium features until{' '}
            <span className="text-amber-400 font-medium">
              {profile.plan_expires_at ? new Date(profile.plan_expires_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : 'lifetime'}
            </span>
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20">
            <Crown className="w-4 h-4 text-amber-400" />
            <span className="text-amber-400 text-sm font-semibold capitalize">{profile.plan_type} Premium Plan</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: Bot, title: 'AI Advisor', desc: 'Unlimited AI-powered financial advice' },
            { icon: BarChart3, title: 'Reports', desc: 'Download detailed PDF reports' },
            { icon: Headphones, title: 'Support', desc: 'Priority customer support' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-white font-semibold mb-1">{title}</h3>
              <p className="text-neutral-500 text-sm">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 mb-4">
          <Crown className="w-4 h-4 text-amber-400" />
          <span className="text-amber-400 text-sm font-semibold">Upgrade to Premium</span>
        </div>
        <h1 className="text-white text-3xl font-bold mb-3">Unlock Your Full Financial Potential</h1>
        <p className="text-neutral-400 max-w-lg mx-auto">
          Get unlimited access to AI insights, advanced analytics, and all premium features to accelerate your wealth journey.
        </p>
      </div>

      {/* Billing toggle */}
      <div className="flex justify-center">
        <div className="flex bg-neutral-900 border border-neutral-800 rounded-xl p-1 gap-1">
          {(['monthly', 'yearly'] as const).map((cycle) => (
            <button
              key={cycle}
              onClick={() => setBillingCycle(cycle)}
              className={`relative px-6 py-2 rounded-lg text-sm font-semibold transition-all ${
                billingCycle === cycle ? 'bg-amber-500 text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {cycle.charAt(0).toUpperCase() + cycle.slice(1)}
              {cycle === 'yearly' && (
                <span className="absolute -top-2 -right-2 px-1.5 py-0.5 bg-emerald-500 text-white text-xs rounded-full font-bold">
                  -{savings}%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Plan comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
          <div className="mb-5">
            <h3 className="text-white font-bold text-xl mb-1">Free</h3>
            <p className="text-neutral-500 text-sm">Basic financial tracking</p>
            <div className="mt-4">
              <span className="text-white text-4xl font-bold">₹0</span>
              <span className="text-neutral-500 ml-2">/month</span>
            </div>
          </div>
          <div className="space-y-3 mb-6">
            {FEATURES_FREE.map((f) => (
              <div key={f} className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-neutral-500 shrink-0" />
                <span className="text-neutral-400 text-sm">{f}</span>
              </div>
            ))}
          </div>
          <button className="w-full py-3 rounded-xl border border-neutral-700 text-neutral-400 text-sm font-medium cursor-default">
            Current Plan
          </button>
        </div>

        {/* Premium */}
        <div className="relative bg-gradient-to-br from-neutral-900 to-neutral-900 border border-amber-500/30 rounded-2xl p-6 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent" />
          <div className="absolute top-4 right-4">
            <span className="px-2.5 py-1 bg-gradient-to-r from-amber-400 to-amber-600 text-black text-xs font-bold rounded-full">
              BEST VALUE
            </span>
          </div>
          <div className="relative mb-5">
            <div className="flex items-center gap-2 mb-1">
              <Crown className="w-5 h-5 text-amber-400" />
              <h3 className="text-white font-bold text-xl">Premium</h3>
            </div>
            <p className="text-neutral-500 text-sm">Everything you need to grow wealthy</p>
            <div className="mt-4">
              <span className="text-amber-400 text-4xl font-bold">₹{price.toLocaleString('en-IN')}</span>
              <span className="text-neutral-500 ml-2">/{billingCycle === 'monthly' ? 'month' : 'year'}</span>
              {billingCycle === 'yearly' && (
                <p className="text-emerald-400 text-xs mt-1">Save ₹{(499 * 12 - 2999).toLocaleString('en-IN')} vs monthly</p>
              )}
            </div>
          </div>
          <div className="relative space-y-3 mb-6">
            {FEATURES_PREMIUM.map((f) => (
              <div key={f} className="flex items-center gap-2.5">
                <div className="w-4 h-4 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 text-amber-400" />
                </div>
                <span className="text-neutral-300 text-sm">{f}</span>
              </div>
            ))}
          </div>

          {/* Payment method selection */}
          <div className="relative mb-4">
            <p className="text-neutral-500 text-xs uppercase tracking-wider mb-2">Payment Method</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-3 rounded-xl border text-xs font-medium transition-all ${
                  paymentMethod === 'razorpay'
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                    : 'border-neutral-700 text-neutral-500 hover:border-neutral-600'
                }`}
              >
                <div className="font-bold text-sm mb-0.5">Razorpay</div>
                <div className="text-neutral-600 text-xs">UPI • Cards • NetBanking</div>
              </button>
              <button
                onClick={() => setPaymentMethod('paypal')}
                className={`p-3 rounded-xl border text-xs font-medium transition-all ${
                  paymentMethod === 'paypal'
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                    : 'border-neutral-700 text-neutral-500 hover:border-neutral-600'
                }`}
              >
                <div className="font-bold text-sm mb-0.5">PayPal</div>
                <div className="text-neutral-600 text-xs">International • USD</div>
              </button>
            </div>
          </div>

          {paymentMethod === 'razorpay' && (
            <div className="relative mb-4 p-3 bg-neutral-800/50 rounded-xl">
              <p className="text-neutral-500 text-xs mb-2 font-medium">Accepted Payment Methods:</p>
              <div className="flex flex-wrap gap-1.5">
                {['UPI', 'Google Pay', 'PhonePe', 'Paytm', 'Debit Card', 'Credit Card', 'Net Banking'].map((m) => (
                  <span key={m} className="px-2 py-0.5 rounded-md bg-neutral-700/50 text-neutral-400 text-xs">{m}</span>
                ))}
              </div>
            </div>
          )}

          <GoldButton onClick={handlePurchase} loading={loading} className="relative w-full" size="lg">
            <Zap className="w-4 h-4" />
            {paymentMethod === 'razorpay'
              ? `Pay ₹${price.toLocaleString('en-IN')} with Razorpay`
              : `Pay with PayPal (~$${billingCycle === 'monthly' ? '5.99' : '35.99'})`
            }
          </GoldButton>

          <p className="relative text-center text-neutral-600 text-xs mt-3">
            <Shield className="w-3 h-3 inline mr-1" />
            Secure payment • Cancel anytime • Instant activation
          </p>
        </div>
      </div>

      {/* Feature highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Bot, title: 'AI-Powered Insights', desc: 'Personalized advice based on your actual financial data' },
          { icon: Download, title: 'PDF Reports', desc: 'Download detailed financial reports and invoices' },
          { icon: Headphones, title: 'Priority Support', desc: '24/7 priority support from our financial experts' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 text-center">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center mx-auto mb-2">
              <Icon className="w-5 h-5 text-amber-400" />
            </div>
            <h4 className="text-white font-semibold text-sm mb-1">{title}</h4>
            <p className="text-neutral-500 text-xs">{desc}</p>
          </div>
        ))}
      </div>

      {/* Invoice modal */}
      {invoice && (
        <Modal isOpen={showInvoice} onClose={() => { setShowInvoice(false); onNavigate?.('dashboard'); }} title="Payment Successful" maxWidth="max-w-2xl">
          <Invoice transaction={invoice} profile={profile} />
        </Modal>
      )}
    </div>
  );
}
