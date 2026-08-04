const pool = require('../config/database');

// Helper: get date range — last 30 days rolling window
// This avoids the "new month = zero data" problem
function getDateRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const startOfMonth = `${year}-${month}-01`;
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  const endOfMonth = `${year}-${month}-${lastDay}`;

  // Last 30 days rolling
  const last30 = new Date(now);
  last30.setDate(last30.getDate() - 30);
  const last30str = last30.toISOString().split('T')[0];
  const todayStr = now.toISOString().split('T')[0];

  return { startOfMonth, endOfMonth, last30: last30str, today: todayStr };
}

exports.getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { startOfMonth, endOfMonth, last30, today } = getDateRange();

    // First try current calendar month
    let incomeResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM transactions 
       WHERE user_id = $1 AND type = 'income'
       AND date::date >= $2::date AND date::date <= $3::date`,
      [userId, startOfMonth, endOfMonth]
    );

    let expenseResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM transactions 
       WHERE user_id = $1 AND type = 'expense'
       AND date::date >= $2::date AND date::date <= $3::date`,
      [userId, startOfMonth, endOfMonth]
    );

    let totalIncome = parseFloat(incomeResult.rows[0].total) || 0;
    let totalExpense = parseFloat(expenseResult.rows[0].total) || 0;
    let periodLabel = 'This month';
    let queryStart = startOfMonth;
    let queryEnd = endOfMonth;

    // If no data this month, fall back to last 30 days
    if (totalIncome === 0 && totalExpense === 0) {
      incomeResult = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) as total
         FROM transactions 
         WHERE user_id = $1 AND type = 'income'
         AND date::date >= $2::date AND date::date <= $3::date`,
        [userId, last30, today]
      );

      expenseResult = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) as total
         FROM transactions 
         WHERE user_id = $1 AND type = 'expense'
         AND date::date >= $2::date AND date::date <= $3::date`,
        [userId, last30, today]
      );

      totalIncome = parseFloat(incomeResult.rows[0].total) || 0;
      totalExpense = parseFloat(expenseResult.rows[0].total) || 0;
      periodLabel = 'Last 30 days';
      queryStart = last30;
      queryEnd = today;
    }

    // If still no data, get ALL time data
    if (totalIncome === 0 && totalExpense === 0) {
      incomeResult = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) as total
         FROM transactions WHERE user_id = $1 AND type = 'income'`,
        [userId]
      );
      expenseResult = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) as total
         FROM transactions WHERE user_id = $1 AND type = 'expense'`,
        [userId]
      );
      totalIncome = parseFloat(incomeResult.rows[0].total) || 0;
      totalExpense = parseFloat(expenseResult.rows[0].total) || 0;
      periodLabel = 'All time';
      queryStart = '2000-01-01';
      queryEnd = today;
    }

    const savings = totalIncome - totalExpense;

    console.log(`Dashboard [${periodLabel}]: Income=${totalIncome}, Expense=${totalExpense}`);

    // Category breakdown for the active period
    const categoryResult = await pool.query(
      `SELECT category, SUM(amount) as total
       FROM transactions 
       WHERE user_id = $1 AND type = 'expense'
       AND date::date >= $2::date AND date::date <= $3::date
       GROUP BY category ORDER BY total DESC`,
      [userId, queryStart, queryEnd]
    );

    // Monthly trend (last 6 months) — always show regardless of period
    const monthlyResult = await pool.query(
      `SELECT
         TO_CHAR(date::date, 'Mon YYYY') as month,
         DATE_TRUNC('month', date::date) as month_date,
         SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
       FROM transactions
       WHERE user_id = $1 AND date::date >= (CURRENT_DATE - INTERVAL '6 months')
       GROUP BY TO_CHAR(date::date, 'Mon YYYY'), DATE_TRUNC('month', date::date)
       ORDER BY month_date ASC`,
      [userId]
    );

    // If no data in last 6 months, get all monthly data
    let monthlyData = monthlyResult.rows;
    if (monthlyData.length === 0) {
      const allMonthlyResult = await pool.query(
        `SELECT
           TO_CHAR(date::date, 'Mon YYYY') as month,
           DATE_TRUNC('month', date::date) as month_date,
           SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
           SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
         FROM transactions
         WHERE user_id = $1
         GROUP BY TO_CHAR(date::date, 'Mon YYYY'), DATE_TRUNC('month', date::date)
         ORDER BY month_date ASC`,
        [userId]
      );
      monthlyData = allMonthlyResult.rows;
    }

    // Recent anomalies
    const anomaliesResult = await pool.query(
      `SELECT * FROM transactions
       WHERE user_id = $1 AND is_anomaly = TRUE
       ORDER BY date DESC LIMIT 5`,
      [userId]
    );

    res.json({
      summary: {
        totalIncome,
        totalExpense,
        savings,
        savingsRate: totalIncome > 0 ? ((savings / totalIncome) * 100).toFixed(1) : 0,
        periodLabel
      },
      categoryBreakdown: categoryResult.rows,
      monthlyTrend: monthlyData,
      recentAnomalies: anomaliesResult.rows
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard data.' });
  }
};

exports.getFinancialScore = async (req, res) => {
  try {
    const userId = req.user.id;
    const { startOfMonth, endOfMonth, last30, today } = getDateRange();

    // Try current month first, fall back to last 30 days
    let statsResult = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
       FROM transactions 
       WHERE user_id = $1 AND date::date >= $2::date AND date::date <= $3::date`,
      [userId, startOfMonth, endOfMonth]
    );

    let income = parseFloat(statsResult.rows[0].income) || 0;
    let expense = parseFloat(statsResult.rows[0].expense) || 0;

    // Fallback to last 30 days
    if (income === 0 && expense === 0) {
      statsResult = await pool.query(
        `SELECT
           COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
           COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
         FROM transactions 
         WHERE user_id = $1 AND date::date >= $2::date AND date::date <= $3::date`,
        [userId, last30, today]
      );
      income = parseFloat(statsResult.rows[0].income) || 0;
      expense = parseFloat(statsResult.rows[0].expense) || 0;
    }

    // Fallback to all time
    if (income === 0 && expense === 0) {
      statsResult = await pool.query(
        `SELECT
           COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
           COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
         FROM transactions WHERE user_id = $1`,
        [userId]
      );
      income = parseFloat(statsResult.rows[0].income) || 0;
      expense = parseFloat(statsResult.rows[0].expense) || 0;
    }

    const savings = income - expense;
    const savingsRatio = income > 0 ? Math.min((savings / income) * 100, 100) : 0;

    // Budget discipline
    const budgetsResult = await pool.query(
      'SELECT * FROM budgets WHERE user_id = $1', [userId]
    );
    let budgetDiscipline = 50;
    if (budgetsResult.rows.length > 0) {
      let withinBudget = 0;
      for (const budget of budgetsResult.rows) {
        const spentResult = await pool.query(
          `SELECT COALESCE(SUM(amount), 0) as spent FROM transactions
           WHERE user_id = $1 AND category = $2 AND type = 'expense'`,
          [userId, budget.category]
        );
        const spent = parseFloat(spentResult.rows[0].spent);
        if (spent <= parseFloat(budget.monthly_limit)) withinBudget++;
      }
      budgetDiscipline = (withinBudget / budgetsResult.rows.length) * 100;
    }

    // Emergency fund
    const totalSavingsResult = await pool.query(
      `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END), 0) as net
       FROM transactions WHERE user_id = $1`,
      [userId]
    );
    const netSavings = parseFloat(totalSavingsResult.rows[0].net) || 0;
    const emergencyFundTarget = expense * 3;
    const emergencyFund = emergencyFundTarget > 0
      ? Math.min((netSavings / emergencyFundTarget) * 100, 100)
      : 50;

    // Debt ratio
    const debtRatio = income > 0 ? Math.max(100 - (expense / income) * 100, 0) : 0;

    const score = (
      (savingsRatio * 0.4) +
      (budgetDiscipline * 0.3) +
      (emergencyFund * 0.2) +
      (debtRatio * 0.1)
    );

    const riskLabel = score <= 40 ? 'High Risk' : score <= 70 ? 'Moderate' : 'Stable';

    await pool.query(
      `INSERT INTO financial_scores (user_id, score, savings_ratio, budget_discipline, emergency_fund, debt_ratio, risk_label)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [userId, score.toFixed(2), savingsRatio.toFixed(2), budgetDiscipline.toFixed(2),
       emergencyFund.toFixed(2), debtRatio.toFixed(2), riskLabel]
    );

    res.json({
      score: parseFloat(score.toFixed(2)),
      riskLabel,
      breakdown: {
        savingsRatio: parseFloat(savingsRatio.toFixed(2)),
        budgetDiscipline: parseFloat(budgetDiscipline.toFixed(2)),
        emergencyFund: parseFloat(emergencyFund.toFixed(2)),
        debtRatio: parseFloat(debtRatio.toFixed(2))
      }
    });
  } catch (err) {
    console.error('Financial score error:', err);
    res.status(500).json({ error: 'Failed to calculate financial score.' });
  }
};

exports.getScoreHistory = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT score, risk_label, calculated_at
       FROM financial_scores WHERE user_id = $1
       ORDER BY calculated_at DESC LIMIT 10`,
      [req.user.id]
    );
    res.json({ history: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch score history.' });
  }
};