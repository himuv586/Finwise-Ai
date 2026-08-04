const pool = require('../config/database');
const { categorizeTransaction } = require('../ml/categorizer');
const { detectAnomaly } = require('../ml/anomalyDetection');

exports.getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 20, type, category, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;
    const userId = req.user.id;

    let query = 'SELECT * FROM transactions WHERE user_id = $1';
    const params = [userId];
    let paramIdx = 2;

    if (type) { query += ` AND type = $${paramIdx++}`; params.push(type); }
    if (category) { query += ` AND category = $${paramIdx++}`; params.push(category); }
    if (startDate) { query += ` AND date >= $${paramIdx++}`; params.push(startDate); }
    if (endDate) { query += ` AND date <= $${paramIdx++}`; params.push(endDate); }

    query += ` ORDER BY date DESC, created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Count total
    let countQuery = 'SELECT COUNT(*) FROM transactions WHERE user_id = $1';
    const countParams = [userId];
    const countResult = await pool.query(countQuery, countParams);

    res.json({
      transactions: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ error: 'Failed to fetch transactions.' });
  }
};

exports.addTransaction = async (req, res) => {
  try {
    const { amount, type, category, description, date } = req.body;
    const userId = req.user.id;

    if (!amount || !type || !date) {
      return res.status(400).json({ error: 'Amount, type, and date are required.' });
    }

    // Auto-categorize if no category provided
    const finalCategory = category || categorizeTransaction(description || '');

    // Anomaly detection
    const avgResult = await pool.query(
      'SELECT AVG(amount) as avg_amount FROM transactions WHERE user_id = $1 AND type = $2',
      [userId, type]
    );
    const avgAmount = parseFloat(avgResult.rows[0].avg_amount) || 0;
    const isAnomaly = detectAnomaly(parseFloat(amount), avgAmount);

    const result = await pool.query(
      `INSERT INTO transactions (user_id, amount, type, category, description, date, is_anomaly)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, parseFloat(amount), type, finalCategory, description || '', date, isAnomaly]
    );

    res.status(201).json({
      transaction: result.rows[0],
      anomalyAlert: isAnomaly ? 'This transaction is unusually high!' : null
    });
  } catch (err) {
    console.error('Add transaction error:', err);
    res.status(500).json({ error: 'Failed to add transaction.' });
  }
};

exports.updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, type, category, description, date } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `UPDATE transactions
       SET amount = COALESCE($1, amount),
           type = COALESCE($2, type),
           category = COALESCE($3, category),
           description = COALESCE($4, description),
           date = COALESCE($5, date)
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [amount, type, category, description, date, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    res.json({ transaction: result.rows[0] });
  } catch (err) {
    console.error('Update transaction error:', err);
    res.status(500).json({ error: 'Failed to update transaction.' });
  }
};

exports.deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    res.json({ message: 'Transaction deleted successfully.' });
  } catch (err) {
    console.error('Delete transaction error:', err);
    res.status(500).json({ error: 'Failed to delete transaction.' });
  }
};
