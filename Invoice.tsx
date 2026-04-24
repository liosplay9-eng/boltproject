import { useRef } from 'react';
import { Download, CheckCircle, TrendingUp } from 'lucide-react';
import GoldButton from './GoldButton';
import type { Transaction } from '../lib/database.types';
import type { Profile } from '../lib/database.types';

interface InvoiceProps {
  transaction: Transaction;
  profile: Profile | null;
}

export default function Invoice({ transaction, profile }: InvoiceProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    const element = invoiceRef.current;
    if (!element) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${transaction.invoice_number}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Segoe UI', sans-serif; background: #0a0a0a; color: #fff; padding: 40px; }
            .invoice { max-width: 700px; margin: 0 auto; background: #171717; border: 1px solid #262626; border-radius: 16px; padding: 40px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
            .logo { display: flex; align-items: center; gap: 12px; }
            .logo-icon { width: 40px; height: 40px; background: linear-gradient(135deg, #F59E0B, #D97706); border-radius: 10px; display: flex; align-items: center; justify-content: center; }
            .logo-text { font-size: 20px; font-weight: bold; }
            .logo-sub { font-size: 11px; color: #F59E0B; }
            .invoice-title { text-align: right; }
            .invoice-title h2 { font-size: 28px; font-weight: bold; color: #F59E0B; }
            .invoice-title p { color: #737373; font-size: 13px; margin-top: 4px; }
            .divider { height: 1px; background: #262626; margin: 24px 0; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
            .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin-bottom: 4px; }
            .value { font-size: 14px; color: #fff; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 32px; }
            .table th { text-align: left; padding: 10px 12px; background: #262626; font-size: 11px; text-transform: uppercase; color: #737373; }
            .table td { padding: 14px 12px; border-bottom: 1px solid #1c1c1c; font-size: 14px; }
            .amount-row { background: #1c1c1c; }
            .total-row td { font-size: 16px; font-weight: bold; color: #F59E0B; padding-top: 16px; }
            .badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; background: #052e16; border: 1px solid #166534; border-radius: 50px; color: #4ade80; font-size: 12px; font-weight: 600; }
            .footer { text-align: center; color: #525252; font-size: 12px; margin-top: 32px; }
          </style>
        </head>
        <body>
          <div class="invoice">
            <div class="header">
              <div class="logo">
                <div class="logo-icon"></div>
                <div>
                  <div class="logo-text">WealthPro</div>
                  <div class="logo-sub">AI PREMIUM</div>
                </div>
              </div>
              <div class="invoice-title">
                <h2>INVOICE</h2>
                <p>#${transaction.invoice_number}</p>
                <div style="margin-top: 8px;" class="badge">&#10003; PAID</div>
              </div>
            </div>
            <div class="divider"></div>
            <div class="grid">
              <div>
                <div class="label">Bill To</div>
                <div class="value">${profile?.full_name || 'Customer'}</div>
                <div style="color: #737373; font-size: 13px; margin-top: 2px;">${profile?.email || ''}</div>
              </div>
              <div style="text-align: right;">
                <div class="label">Invoice Date</div>
                <div class="value">${new Date(transaction.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
                <div style="margin-top: 8px;" class="label">Payment Via</div>
                <div class="value" style="text-transform: capitalize;">${transaction.payment_gateway}</div>
              </div>
            </div>
            <table class="table">
              <thead><tr><th>Description</th><th>Plan</th><th style="text-align: right;">Amount</th></tr></thead>
              <tbody>
                <tr class="amount-row">
                  <td>WealthPro AI Premium Access</td>
                  <td style="text-transform: capitalize;">${transaction.plan_type}</td>
                  <td style="text-align: right; font-weight: 600;">${transaction.currency} ${Number(transaction.amount).toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr class="total-row">
                  <td colspan="2">Total Paid</td>
                  <td style="text-align: right;">${transaction.currency} ${Number(transaction.amount).toLocaleString('en-IN')}</td>
                </tr>
              </tfoot>
            </table>
            <div class="footer">
              <p>Thank you for choosing WealthPro AI Premium</p>
              <p style="margin-top: 4px;">Payment ID: ${transaction.payment_id}</p>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      {/* Success banner */}
      <div className="flex flex-col items-center text-center py-4">
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-3">
          <CheckCircle className="w-8 h-8 text-emerald-400" />
        </div>
        <h3 className="text-white text-xl font-bold">Payment Successful!</h3>
        <p className="text-neutral-400 text-sm mt-1">Your account has been upgraded to Premium</p>
      </div>

      {/* Invoice */}
      <div ref={invoiceRef} className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-black" />
            </div>
            <div>
              <p className="text-white font-bold">WealthPro AI</p>
              <p className="text-amber-400 text-xs">PREMIUM</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-amber-400 text-xl font-bold">INVOICE</p>
            <p className="text-neutral-500 text-xs mt-0.5">#{transaction.invoice_number}</p>
          </div>
        </div>

        <div className="h-px bg-neutral-700" />

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-neutral-500 text-xs uppercase tracking-wider mb-0.5">Bill To</p>
            <p className="text-white font-medium">{profile?.full_name || 'Customer'}</p>
            <p className="text-neutral-400 text-xs">{profile?.email}</p>
          </div>
          <div className="text-right">
            <p className="text-neutral-500 text-xs uppercase tracking-wider mb-0.5">Date</p>
            <p className="text-white">{new Date(transaction.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            <p className="text-neutral-400 text-xs mt-1 capitalize">{transaction.payment_gateway}</p>
          </div>
        </div>

        <div className="bg-neutral-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-700">
                <th className="text-left p-3 text-neutral-500 text-xs uppercase">Description</th>
                <th className="text-right p-3 text-neutral-500 text-xs uppercase">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-3">
                  <p className="text-white font-medium">WealthPro AI Premium</p>
                  <p className="text-neutral-500 text-xs capitalize">{transaction.plan_type} subscription</p>
                </td>
                <td className="p-3 text-right text-white font-semibold">
                  {transaction.currency} {Number(transaction.amount).toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-neutral-700 bg-neutral-800/80">
                <td className="p-3 text-amber-400 font-bold">Total Paid</td>
                <td className="p-3 text-right text-amber-400 font-bold text-lg">
                  {transaction.currency} {Number(transaction.amount).toLocaleString('en-IN')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-neutral-600">
          <span>Payment ID: {transaction.payment_id}</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <CheckCircle className="w-3 h-3" /> Verified
          </span>
        </div>
      </div>

      <GoldButton onClick={handleDownload} className="w-full" size="lg">
        <Download className="w-4 h-4" />
        Download Invoice PDF
      </GoldButton>
    </div>
  );
}
