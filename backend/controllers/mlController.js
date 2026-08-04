const pool = require('../config/database');
const { predictNextMonth } = require('../ml/spendingPredictor');
const { getAnomalies } = require('../ml/anomalyDetection');

exports.getPrediction = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get last 6 months of expense data
    const result = await pool.query(
      `SELECT
         DATE_TRUNC('month', date) as month,
         SUM(amount) as total
       FROM transactions
       WHERE user_id = $1 AND type = 'expense'
       AND date >= NOW() - INTERVAL '6 months'
       GROUP BY DATE_TRUNC('month', date)
       ORDER BY month ASC`,
      [userId]
    );

    if (result.rows.length < 2) {
      return res.json({
        prediction: null,
        message: 'Not enough data to make a prediction. Please add at least 2 months of transactions.'
      });
    }

    const monthlySpendings = result.rows.map(r => parseFloat(r.total));
    const prediction = predictNextMonth(monthlySpendings);

    const lastMonth = monthlySpendings[monthlySpendings.length - 1];
    const trend = ((prediction - lastMonth) / lastMonth * 100).toFixed(1);

    res.json({
      prediction: parseFloat(prediction.toFixed(2)),
      trend: parseFloat(trend),
      trendDirection: trend > 0 ? 'increasing' : 'decreasing',
      historicalData: result.rows.map(r => ({
        month: r.month,
        total: parseFloat(r.total)
      }))
    });
  } catch (err) {
    console.error('Prediction error:', err);
    res.status(500).json({ error: 'Failed to generate prediction.' });
  }
};

exports.getAnomalyReport = async (req, res) => {
  try {
    const userId = req.user.id;
    const anomalies = await getAnomalies(userId);
    res.json({ anomalies });
  } catch (err) {
    console.error('Anomaly report error:', err);
    res.status(500).json({ error: 'Failed to fetch anomaly report.' });
  }
};

exports.getRecurringTransactions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM transactions
       WHERE user_id = $1 AND (is_recurring = TRUE OR is_subscription = TRUE)
       ORDER BY amount DESC`,
      [req.user.id]
    );
    res.json({ recurring: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch recurring transactions.' });
  }
};
