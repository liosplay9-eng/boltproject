import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Crown, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/format';
import GoldButton from '../components/GoldButton';
import type { AiAdvice, Asset, Expense, IncomeEntry } from '../lib/database.types';

const SUGGESTED_QUESTIONS = [
  'How can I improve my savings rate?',
  'Should I invest in stocks or mutual funds?',
  'How to create an emergency fund?',
  'Best strategies to reduce monthly expenses?',
  'How much should I allocate to crypto?',
  'Tips for long-term wealth building in India?',
];

function generateAIResponse(question: string, context: { assets: Asset[]; expenses: Expense[]; income: IncomeEntry[] }): string {
  const totalAssets = context.assets.reduce((s, a) => s + Number(a.value), 0);
  const totalExpenses = context.expenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalIncome = context.income.reduce((s, i) => s + Number(i.amount), 0);
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome * 100) : 0;

  const q = question.toLowerCase();

  if (q.includes('savings') || q.includes('save')) {
    return `Based on your financial data, here's my analysis:

**Your Current Savings Rate: ${savingsRate.toFixed(1)}%**

${savingsRate < 20
  ? `Your savings rate is below the recommended 20%. Here are actionable steps to improve it:`
  : `Great job! Your savings rate is above 20%. Here are ways to optimize further:`
}

1. **50/30/20 Rule**: Allocate 50% to needs, 30% to wants, and 20% to savings/investments
2. **Automate Savings**: Set up automatic transfers to a savings account on salary day
3. **Track Every Expense**: You're already doing this — keep categorizing to find leaks
4. **Negotiate Bills**: Review your utilities, subscriptions, and insurance annually
5. **Emergency Fund First**: Aim for 6 months of expenses (₹${formatCurrency(totalExpenses * 6)})

${totalIncome > 0 ? `You could potentially save an additional ₹${formatCurrency(Math.max(0, totalIncome * 0.2 - (totalIncome - totalExpenses)).toFixed(0) as unknown as number)} per month to reach 20%.` : 'Add your income entries to get personalized savings targets.'}`;
  }

  if (q.includes('invest') || q.includes('stock') || q.includes('mutual')) {
    return `**Investment Strategy Recommendations**

Based on your portfolio of ${formatCurrency(totalAssets)}, here's a tailored approach:

**For Indian Investors — Recommended Allocation:**
1. **Equity Mutual Funds (40-60%)** — SIPs in Nifty 50 Index funds for long-term growth
2. **Direct Stocks (10-20%)** — Large-cap bluechips like TCS, Infosys, HDFC Bank
3. **Debt Funds (20-30%)** — For stability and liquidity
4. **Gold (5-10%)** — Sovereign Gold Bonds offer tax-free returns after 8 years
5. **International Funds (5-10%)** — US index funds for diversification

**Key Principles:**
- Start SIPs with as little as ₹500/month
- Rebalance your portfolio annually
- Invest through direct plans to save on expense ratios
- Consider ELSS for tax saving under Section 80C (up to ₹1.5L)

**Tools to Consider:** Zerodha Coin, Kuvera, or Groww for zero-commission investing.`;
  }

  if (q.includes('emergency') || q.includes('fund')) {
    return `**Building Your Emergency Fund**

An emergency fund is your financial safety net. Here's how to build one:

**Target Amount:** ${totalExpenses > 0 ? `₹${formatCurrency(totalExpenses * 6)} (6 months of your expenses)` : '3-6 months of monthly expenses'}

**Step-by-Step Plan:**
1. **Open a High-Yield Savings Account** — Look for accounts offering 6-7% interest
2. **Start Small** — Begin with ₹5,000-10,000 as a starter fund
3. **Automate Monthly Contributions** — Treat it like a bill you must pay
4. **Use Liquid Funds** — For amounts over ₹50,000, liquid mutual funds offer better returns than savings accounts
5. **Never Touch It** — Only for true emergencies (medical, job loss, urgent repairs)

**Timeline:** With consistent contributions, you can build a 6-month emergency fund in 12-18 months.

**Pro Tip:** Keep 1 month in savings account for instant access, rest in liquid funds for better returns.`;
  }

  if (q.includes('expense') || q.includes('budget') || q.includes('reduce')) {
    const topCategories = Object.entries(
      context.expenses.reduce((acc, e) => { acc[e.category] = (acc[e.category] || 0) + Number(e.amount); return acc; }, {} as Record<string, number>)
    ).sort((a, b) => b[1] - a[1]).slice(0, 3);

    return `**Expense Reduction Strategy**

${topCategories.length > 0 ? `Your top spending categories: ${topCategories.map(([cat, amt]) => `${cat} (${formatCurrency(amt)})`).join(', ')}` : ''}

**Quick Wins to Reduce Expenses:**
1. **Food & Dining** — Meal prep on weekends, reduce eating out to 2x/month, use grocery apps
2. **Transport** — Combine errands, use public transport when possible, carpool
3. **Subscriptions** — Audit and cancel unused subscriptions (avg Indian wastes ₹2,000+/month)
4. **Utilities** — Switch to LED, use appliances in off-peak hours, fix leaks
5. **Shopping** — 24-hour rule before non-essential purchases, use cashback apps

**Monthly Savings Potential:** ₹5,000-15,000 with disciplined expense tracking

**Tools:** Use UPI apps' spending analytics, set category-wise monthly limits.`;
  }

  if (q.includes('crypto')) {
    return `**Cryptocurrency Investment Guide for Indian Investors**

**Regulatory Note:** Crypto gains in India are taxed at 30% flat rate + 1% TDS on transactions over ₹10,000.

**Recommended Allocation:** Maximum 5-10% of your total portfolio

**Strategy:**
1. **Bitcoin (BTC) — 50-60% of crypto allocation** — Proven store of value, institutional adoption
2. **Ethereum (ETH) — 20-30%** — Smart contract platform, ecosystem play
3. **Large-cap Altcoins — 10-20%** — Only projects with real utility
4. **Avoid:** Meme coins, new launches, leverage trading

**Risk Management:**
- Never invest more than you can afford to lose entirely
- Dollar-cost average (buy fixed amount weekly/monthly)
- Store long-term holdings in hardware wallets
- Keep detailed records for tax compliance (ITR filing)

**Current Portfolio Context:** Your total assets are ${formatCurrency(totalAssets)}. ${totalAssets > 0 ? `Consider keeping crypto under ${formatCurrency(totalAssets * 0.1)}.` : 'Start small and learn the market.'}`;
  }

  if (q.includes('wealth') || q.includes('long-term') || q.includes('rich')) {
    return `**Long-Term Wealth Building Strategy — India Edition**

**The Wealth Formula:** Income - Expenses = Savings → Invested → Compounded

**Your 10-Year Wealth Building Roadmap:**

**Phase 1 (Year 1-2): Foundation**
- Build 6-month emergency fund
- Get term insurance (1 crore cover costs ~₹10,000/year in your 30s)
- Get health insurance (minimum ₹10 lakh family floater)
- Start SIPs in Nifty 50 Index Fund

**Phase 2 (Year 3-5): Growth**
- Maximize Section 80C (₹1.5L in ELSS/PPF)
- Invest in NPS (additional ₹50,000 deduction under 80CCD)
- Consider buying a home if renting exceeds 30% of income
- Diversify into international equity

**Phase 3 (Year 6-10): Acceleration**
- Increase SIP amounts with salary hikes (step-up SIPs)
- Build a dividend income portfolio
- Explore real estate investment trusts (REITs)
- Consider direct stock portfolio with 20+ blue-chip companies

**Power of Compounding:** ₹10,000/month invested for 20 years at 12% CAGR = **₹1 Crore+**`;
  }

  return `**WealthPro AI Analysis**

Thank you for your question: "${question}"

Based on your current financial profile:
- **Total Assets:** ${formatCurrency(totalAssets)}
- **Monthly Income:** ${formatCurrency(totalIncome)}
- **Monthly Expenses:** ${formatCurrency(totalExpenses)}
- **Savings Rate:** ${savingsRate.toFixed(1)}%

**General Wealth Recommendations:**

1. **Invest Early & Consistently** — Time in the market beats timing the market
2. **Diversify Your Portfolio** — Spread across equity, debt, gold, and real estate
3. **Tax Optimization** — Use 80C, 80D, and NPS to reduce tax liability
4. **Regular Review** — Rebalance your portfolio every 6-12 months
5. **Increase Financial Literacy** — Read about personal finance, follow SEBI guidelines

**Next Steps:**
- Add all your assets to get a complete portfolio picture
- Track expenses for at least 3 months to identify patterns
- Set specific, measurable financial goals
- Consider consulting a SEBI-registered investment advisor for personalized advice

Is there a specific aspect of your finances you'd like to explore further?`;
}

export default function AIAdvisor() {
  const { user, profile } = useAuth();
  const [history, setHistory] = useState<AiAdvice[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [context, setContext] = useState<{ assets: Asset[]; expenses: Expense[]; income: IncomeEntry[] }>({
    assets: [], expenses: [], income: [],
  });
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const fetchContext = async () => {
      const [a, e, i, h] = await Promise.all([
        supabase.from('assets').select('*').eq('user_id', user.id),
        supabase.from('expenses').select('*').eq('user_id', user.id),
        supabase.from('income_entries').select('*').eq('user_id', user.id),
        supabase.from('ai_advice').select('*').eq('user_id', user.id).order('created_at', { ascending: true }).limit(20),
      ]);
      setContext({ assets: a.data || [], expenses: e.data || [], income: i.data || [] });
      setHistory(h.data || []);
    };
    fetchContext();
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const handleAsk = async (q?: string) => {
    const finalQ = q || question;
    if (!finalQ.trim() || !user) return;
    setLoading(true);
    setQuestion('');

    const response = generateAIResponse(finalQ, context);

    await supabase.from('ai_advice').insert({
      user_id: user.id,
      question: finalQ,
      response,
    });

    setHistory(prev => [...prev, {
      id: Date.now().toString(),
      user_id: user.id,
      question: finalQ,
      response,
      created_at: new Date().toISOString(),
    }]);
    setLoading(false);
  };

  const isPremium = profile?.is_premium;
  const messageCount = history.length;

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)]">
      {/* Header */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
            <Bot className="w-5 h-5 text-black" />
          </div>
          <div>
            <h2 className="text-white font-semibold">AI Wealth Advisor</h2>
            <p className="text-neutral-500 text-xs">Powered by financial intelligence</p>
          </div>
        </div>
        {!isPremium && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-neutral-500">{Math.max(0, 5 - Math.floor(messageCount / 2))} free questions left</span>
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
        )}
      </div>

      {/* Chat area */}
      <div className="flex-1 bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {history.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center py-8">
              <Sparkles className="w-12 h-12 text-amber-400/40 mb-3" />
              <p className="text-neutral-400 font-medium mb-1">Ask your AI Wealth Advisor</p>
              <p className="text-neutral-600 text-sm mb-6">Get personalized financial advice based on your data</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
                {SUGGESTED_QUESTIONS.map((sq) => (
                  <button
                    key={sq}
                    onClick={() => handleAsk(sq)}
                    className="text-left p-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 hover:border-amber-500/30 text-neutral-300 text-xs transition-all"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>
          )}

          {history.map((item) => (
            <div key={item.id} className="space-y-3">
              {/* User message */}
              <div className="flex justify-end">
                <div className="max-w-xs lg:max-w-md bg-amber-500/10 border border-amber-500/20 rounded-2xl rounded-tr-sm px-4 py-3">
                  <p className="text-white text-sm">{item.question}</p>
                </div>
              </div>
              {/* AI response */}
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-black" />
                </div>
                <div className="flex-1 bg-neutral-800 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="text-neutral-200 text-sm leading-relaxed whitespace-pre-line">
                    {item.response.split('\n').map((line, i) => {
                      if (line.startsWith('**') && line.endsWith('**')) {
                        return <p key={i} className="text-amber-400 font-semibold mt-3 mb-1 first:mt-0">{line.replace(/\*\*/g, '')}</p>;
                      }
                      if (line.match(/^\d+\./)) {
                        return <p key={i} className="ml-2 mt-1">{line}</p>;
                      }
                      if (line.startsWith('- ')) {
                        return <p key={i} className="ml-2 mt-0.5 text-neutral-400">{line}</p>;
                      }
                      return line ? <p key={i} className="mt-1">{line}</p> : <br key={i} />;
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-black" />
              </div>
              <div className="bg-neutral-800 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1.5 items-center h-5">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        {!isPremium && messageCount >= 10 ? (
          <div className="p-4 border-t border-neutral-800 flex flex-col items-center gap-2">
            <Lock className="w-5 h-5 text-amber-400" />
            <p className="text-neutral-400 text-sm text-center">You've reached the free limit. Upgrade to Premium for unlimited AI advice.</p>
            <GoldButton size="sm">
              <Crown className="w-4 h-4" /> Upgrade to Premium
            </GoldButton>
          </div>
        ) : (
          <div className="p-4 border-t border-neutral-800">
            {history.length > 0 && (
              <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
                {SUGGESTED_QUESTIONS.slice(0, 3).map((sq) => (
                  <button
                    key={sq}
                    onClick={() => handleAsk(sq)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-400 text-xs transition-all"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-3">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAsk()}
                placeholder="Ask about your finances..."
                disabled={loading}
                className="flex-1 bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-neutral-600 focus:outline-none focus:border-amber-500/50 disabled:opacity-50"
              />
              <GoldButton onClick={() => handleAsk()} loading={loading} disabled={!question.trim()}>
                <Send className="w-4 h-4" />
              </GoldButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
