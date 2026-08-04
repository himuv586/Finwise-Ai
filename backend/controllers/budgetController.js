const pool = require('../config/database');

exports.getBudgets = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    const budgets = await pool.query(
      'SELECT * FROM budgets WHERE user_id = $1 ORDER BY category', [userId]
    );

    // Add current spending per category
    const budgetsWithSpending = await Promise.all(budgets.rows.map(async (budget) => {
      const spentResult = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) as spent
         FROM transactions WHERE user_id = $1 AND category = $2
         AND type = 'expense' AND date BETWEEN $3 AND $4`,
        [userId, budget.category, startOfMonth, endOfMonth]
      );
      const spent = parseFloat(spentResult.rows[0].spent);
      const limit = parseFloat(budget.monthly_limit);
      return {
        ...budget,
        spent,
        remaining: limit - spent,
        percentUsed: limit > 0 ? Math.min((spent / limit) * 100, 100).toFixed(1) : 0
      };
    }));

    res.json({ budgets: budgetsWithSpending });
  } catch (err) {
    console.error('Get budgets error:', err);
    res.status(500).json({ error: 'Failed to fetch budgets.' });
  }
};

exports.setBudget = async (req, res) => {
  try {
    const { category, monthly_limit } = req.body;
    const userId = req.user.id;

    if (!category || !monthly_limit) {
      return res.status(400).json({ error: 'Category and monthly_limit are required.' });
    }

    const result = await pool.query(
      `INSERT INTO budgets (user_id, category, monthly_limit)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, category)
       DO UPDATE SET monthly_limit = $3
       RETURNING *`,
      [userId, category, parseFloat(monthly_limit)]
    );

    res.status(201).json({ budget: result.rows[0] });
  } catch (err) {
    console.error('Set budget error:', err);
    res.status(500).json({ error: 'Failed to set budget.' });
  }
};

exports.deleteBudget = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      'DELETE FROM budgets WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Budget not found.' });
    }

    res.json({ message: 'Budget deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete budget.' });
  }
};
