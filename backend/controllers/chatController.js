const pool = require('../config/database');

// Smart rule-based financial advisor — no API key needed
function generateAdvice(message, financialData) {
  const msg = message.toLowerCase();
  const { income, expense, savings, savingsRate, categories, goals, budgets } = financialData;

  const topCategory = categories[0]?.category || 'Unknown';
  const topCategoryAmount = parseFloat(categories[0]?.total || 0).toFixed(0);

  // ─── Spending / Expenses ───────────────────────────────────────────────
  if (msg.includes('spend') || msg.includes('expense') || msg.includes('spending')) {
    if (expense === 0) return `You haven't recorded any expenses this month yet. Start adding your transactions so I can give you personalized advice! 📊`;
    return `This month you've spent **₹${expense.toFixed(2)}** across all categories.\n\n` +
      `Your biggest expense is **${topCategory}** at ₹${topCategoryAmount}.\n\n` +
      (categories.length > 1 ? `Top 3 categories:\n${categories.slice(0,3).map((c,i) => `${i+1}. ${c.category}: ₹${parseFloat(c.total).toFixed(0)}`).join('\n')}\n\n` : '') +
      (expense > income * 0.8 ? `⚠️ You're spending ${((expense/income)*100).toFixed(0)}% of your income. Try to keep expenses below 70% of income.` :
       `✅ Good control! You're spending ${((expense/income)*100).toFixed(0)}% of your income.`);
  }

  // ─── Income ────────────────────────────────────────────────────────────
  if (msg.includes('income') || msg.includes('earn') || msg.includes('salary')) {
    if (income === 0) return `No income recorded this month yet. Add your salary or income transactions to get started! 💰`;
    return `Your total income this month is **₹${income.toFixed(2)}**.\n\n` +
      `After expenses of ₹${expense.toFixed(2)}, you have **₹${savings.toFixed(2)}** left.\n\n` +
      `💡 Tip: Try to diversify income sources — freelancing, investments, or side projects can boost your financial security.`;
  }

  // ─── Savings ───────────────────────────────────────────────────────────
  if (msg.includes('sav') || msg.includes('save')) {
    if (income === 0) return `Add your income transactions first so I can calculate your savings rate! 📈`;
    const rate = parseFloat(savingsRate);
    let advice = `Your current savings this month: **₹${savings.toFixed(2)}** (${rate.toFixed(1)}% of income)\n\n`;
    if (rate >= 30) advice += `🌟 Excellent! You're saving ${rate.toFixed(1)}% of your income. Financial experts recommend 20%+ so you're doing great!\n\n💡 Consider investing your savings in index funds or SIP for long-term growth.`;
    else if (rate >= 20) advice += `✅ Good job! You're saving ${rate.toFixed(1)}% which meets the recommended 20% threshold.\n\n💡 Try to push towards 30% by cutting discretionary spending.`;
    else if (rate >= 10) advice += `📈 You're saving ${rate.toFixed(1)}%. The goal is 20%. To improve:\n1. Cut your top expense (${topCategory})\n2. Cancel unused subscriptions\n3. Cook at home more often`;
    else advice += `⚠️ Only saving ${rate.toFixed(1)}% this month. Aim for at least 20%.\n\nQuick wins:\n1. Reduce ${topCategory} spending by 20%\n2. Set a strict daily budget\n3. Use the 50/30/20 rule: 50% needs, 30% wants, 20% savings`;
    return advice;
  }

  // ─── Budget ────────────────────────────────────────────────────────────
  if (msg.includes('budget')) {
    if (budgets.length === 0) return `You haven't set any budgets yet! Go to the **Budgets** page and set monthly limits for each spending category.\n\n💡 A good starting point:\n- Food & Dining: ₹5,000\n- Transportation: ₹2,000\n- Entertainment: ₹1,500\n- Shopping: ₹3,000`;
    const overBudget = budgets.filter(b => parseFloat(b.spent || 0) > parseFloat(b.monthly_limit));
    const underBudget = budgets.filter(b => parseFloat(b.spent || 0) <= parseFloat(b.monthly_limit));
    return `You have **${budgets.length} budgets** set up.\n\n` +
      (overBudget.length > 0 ? `🔴 Over budget (${overBudget.length}):\n${overBudget.map(b => `• ${b.category}: spent ₹${parseFloat(b.spent).toFixed(0)} of ₹${parseFloat(b.monthly_limit).toFixed(0)}`).join('\n')}\n\n` : '') +
      (underBudget.length > 0 ? `✅ Within budget (${underBudget.length}):\n${underBudget.map(b => `• ${b.category}: ₹${parseFloat(b.spent||0).toFixed(0)} of ₹${parseFloat(b.monthly_limit).toFixed(0)}`).join('\n')}` : '');
  }

  // ─── Goals ─────────────────────────────────────────────────────────────
  if (msg.includes('goal') || msg.includes('target') || msg.includes('achieve')) {
    if (goals.length === 0) return `You haven't set any savings goals yet! Go to the **Goals** page to create goals like Emergency Fund, Vacation, or New Phone.\n\n💡 Start with an Emergency Fund of 3-6 months of expenses (₹${(expense * 4).toFixed(0)} recommended for you).`;
    return `You have **${goals.length} active goals**:\n\n` +
      goals.map(g => {
        const pct = parseFloat(g.target_amount) > 0 ? ((parseFloat(g.saved_amount) / parseFloat(g.target_amount)) * 100).toFixed(0) : 0;
        const remaining = parseFloat(g.target_amount) - parseFloat(g.saved_amount);
        return `🎯 **${g.goal_name}**\n   Progress: ${pct}% (₹${parseFloat(g.saved_amount).toFixed(0)} / ₹${parseFloat(g.target_amount).toFixed(0)})\n   Still need: ₹${remaining.toFixed(0)}`;
      }).join('\n\n') +
      (savings > 0 ? `\n\n💡 With your current monthly savings of ₹${savings.toFixed(0)}, you could reach your goals faster by automating transfers on payday.` : '');
  }

  // ─── Tips / Improve / Help ─────────────────────────────────────────────
  if (msg.includes('tip') || msg.includes('improve') || msg.includes('help') || msg.includes('advice') || msg.includes('suggest')) {
    const tips = [];
    if (savingsRate < 20) tips.push(`💰 Increase savings to 20% — you're currently at ${parseFloat(savingsRate).toFixed(1)}%`);
    if (goals.length === 0) tips.push(`🎯 Set savings goals on the Goals page`);
    if (budgets.length === 0) tips.push(`📋 Create budgets to track category-wise spending`);
    if (topCategory === 'Food & Dining' && parseFloat(topCategoryAmount) > 5000) tips.push(`🍽️ Your food spending is high (₹${topCategoryAmount}) — try meal prepping`);
    tips.push(`📈 Invest 10-15% of income in mutual funds or SIP`);
    tips.push(`🏦 Keep 3-6 months expenses as emergency fund`);
    tips.push(`💳 Pay credit card bills in full every month`);
    tips.push(`📱 Review and cancel unused subscriptions`);
    return `Here are personalized tips for you:\n\n${tips.map((t, i) => `${i + 1}. ${t}`).join('\n')}`;
  }

  // ─── Investment ────────────────────────────────────────────────────────
  if (msg.includes('invest') || msg.includes('mutual fund') || msg.includes('sip') || msg.includes('stock')) {
    return `Great question about investing! Here's a simple roadmap for Indian investors:\n\n` +
      `1. 🏦 **Emergency Fund first** — Save 6 months of expenses (₹${(expense * 6).toFixed(0)}) in FD or liquid fund\n` +
      `2. 📈 **SIP in Index Funds** — Start with Nifty 50 index fund, even ₹500/month helps\n` +
      `3. 💰 **PPF** — ₹1.5L/year for tax saving + guaranteed returns\n` +
      `4. 📊 **ELSS Funds** — Tax saving mutual funds with 3 year lock-in\n` +
      `5. 🏠 **NPS** — For retirement planning with extra tax benefits\n\n` +
      (savings > 0 ? `💡 You're saving ₹${savings.toFixed(0)}/month — even ₹${(savings * 0.5).toFixed(0)} invested monthly can grow significantly over 10 years!` :
       `💡 Focus on increasing your savings first before investing.`);
  }

  // ─── Emergency Fund ────────────────────────────────────────────────────
  if (msg.includes('emergency') || msg.includes('fund')) {
    const target = expense * 6;
    return `An emergency fund should cover **6 months of expenses**.\n\n` +
      `Based on your spending of ₹${expense.toFixed(0)}/month:\n` +
      `🎯 **Your emergency fund target: ₹${target.toFixed(0)}**\n\n` +
      `Where to keep it:\n` +
      `1. High-interest savings account\n` +
      `2. Liquid mutual fund\n` +
      `3. Short-term FD\n\n` +
      (savings > 0 ? `At your current savings rate of ₹${savings.toFixed(0)}/month, you'd build this in **${Math.ceil(target / savings)} months**.` :
       `Start by saving at least ₹${(target / 12).toFixed(0)}/month towards this goal.`);
  }

  // ─── Financial score / health ──────────────────────────────────────────
  if (msg.includes('score') || msg.includes('health') || msg.includes('financial health')) {
    return `Your financial health is calculated based on 4 factors:\n\n` +
      `1. 💰 **Savings Ratio (40%)** — How much you save vs earn\n` +
      `2. 📋 **Budget Discipline (30%)** — Staying within category budgets\n` +
      `3. 🏦 **Emergency Fund (20%)** — Having 3-6 months reserves\n` +
      `4. 💳 **Debt Ratio (10%)** — Keeping expenses manageable\n\n` +
      `Check your **Dashboard** to see your current score and what's dragging it down.`;
  }

  // ─── Reduce expenses ───────────────────────────────────────────────────
  if (msg.includes('reduc') || msg.includes('cut') || msg.includes('less')) {
    return `Here's how to reduce your expenses:\n\n` +
      (topCategory ? `🎯 **Focus on ${topCategory}** (your biggest spend at ₹${topCategoryAmount}/month):\n` : '') +
      `• Cook at home instead of eating out\n` +
      `• Cancel unused subscriptions (Netflix, apps)\n` +
      `• Use public transport when possible\n` +
      `• Buy groceries in bulk\n` +
      `• Set a daily spending limit\n` +
      `• Wait 24hrs before non-essential purchases\n\n` +
      `💡 Even cutting 10% from each category would save you ₹${(expense * 0.1).toFixed(0)}/month!`;
  }

  // ─── Greeting ──────────────────────────────────────────────────────────
  if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey') || msg.includes('namaste')) {
    return `Hello! 👋 I'm your FinWise AI advisor.\n\n` +
      `Here's your quick summary:\n` +
      `💰 Income this month: ₹${income.toFixed(0)}\n` +
      `💸 Expenses: ₹${expense.toFixed(0)}\n` +
      `🏦 Savings: ₹${savings.toFixed(0)} (${parseFloat(savingsRate).toFixed(1)}%)\n\n` +
      `What would you like help with? You can ask me about:\n` +
      `• Your spending habits\n• Savings strategies\n• Budget advice\n• Investment tips\n• Your goals`;
  }

  // ─── Default ───────────────────────────────────────────────────────────
  return `I can help you with your personal finances! Here's your current snapshot:\n\n` +
    `💰 **Income:** ₹${income.toFixed(0)}\n` +
    `💸 **Expenses:** ₹${expense.toFixed(0)}\n` +
    `🏦 **Savings:** ₹${savings.toFixed(0)} (${parseFloat(savingsRate).toFixed(1)}%)\n` +
    `🎯 **Goals:** ${goals.length} active\n\n` +
    `Try asking me:\n` +
    `• "How is my spending this month?"\n` +
    `• "How can I improve my savings?"\n` +
    `• "Give me investment tips"\n` +
    `• "How to reduce my expenses?"\n` +
    `• "How long to reach my goals?"`;
}

exports.chat = async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user.id;

    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    // Get financial context
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const startOfMonth = `${year}-${month}-01`;
    const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
    const endOfMonth = `${year}-${month}-${lastDay}`;

    const statsResult = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as expense
       FROM transactions 
       WHERE user_id = $1 AND date::date >= $2::date AND date::date <= $3::date`,
      [userId, startOfMonth, endOfMonth]
    );

    const categoriesResult = await pool.query(
      `SELECT category, SUM(amount) as total
       FROM transactions WHERE user_id = $1 AND type='expense'
       AND date::date >= $2::date AND date::date <= $3::date
       GROUP BY category ORDER BY total DESC LIMIT 5`,
      [userId, startOfMonth, endOfMonth]
    );

    const goalsResult = await pool.query(
      'SELECT goal_name, target_amount, saved_amount, deadline FROM goals WHERE user_id = $1',
      [userId]
    );

    const budgetsResult = await pool.query(
      `SELECT b.category, b.monthly_limit,
         COALESCE(SUM(t.amount), 0) as spent
       FROM budgets b
       LEFT JOIN transactions t ON t.user_id = b.user_id 
         AND t.category = b.category AND t.type = 'expense'
         AND t.date::date >= $2::date AND t.date::date <= $3::date
       WHERE b.user_id = $1
       GROUP BY b.category, b.monthly_limit`,
      [userId, startOfMonth, endOfMonth]
    );

    const income = parseFloat(statsResult.rows[0].income) || 0;
    const expense = parseFloat(statsResult.rows[0].expense) || 0;
    const savings = income - expense;
    const savingsRate = income > 0 ? ((savings / income) * 100).toFixed(1) : 0;

    const financialData = {
      income,
      expense,
      savings,
      savingsRate,
      categories: categoriesResult.rows,
      goals: goalsResult.rows,
      budgets: budgetsResult.rows
    };

    const reply = generateAdvice(message, financialData);

    res.json({ reply });

  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: `Chat error: ${err.message}` });
  }
};