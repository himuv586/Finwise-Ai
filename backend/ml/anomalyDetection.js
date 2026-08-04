/**
 * Anomaly Detection using Z-Score method
 * Transactions > 3 standard deviations from mean are flagged as anomalies
 */

const pool = require('../config/database');

/**
 * Detect if a single transaction amount is anomalous
 * @param {number} amount - The transaction amount to check
 * @param {number} avgAmount - Historical average amount
 * @param {number} stdDev - Standard deviation (optional)
 * @returns {boolean}
 */
function detectAnomaly(amount, avgAmount, stdDev = null) {
  if (!avgAmount || avgAmount === 0) {
    return false; // Not enough data
  }

  if (stdDev !== null && stdDev > 0) {
    // Z-score method
    const zScore = Math.abs((amount - avgAmount) / stdDev);
    return zScore > 3;
  }

  // Fallback: simple threshold (3x average)
  return amount > avgAmount * 3;
}

/**
 * Isolation Forest-inspired scoring (simplified)
 * Uses relative deviation to compute anomaly score
 */
function computeAnomalyScore(amount, amounts) {
  if (amounts.length < 2) return 0;

  const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
  const variance = amounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / amounts.length;
  const stdDev = Math.sqrt(variance);

  if (stdDev === 0) return 0;

  const zScore = Math.abs((amount - mean) / stdDev);
  // Normalize to 0-1 range
  return Math.min(zScore / 5, 1);
}

/**
 * Get all anomalous transactions for a user
 */
async function getAnomalies(userId) {
  try {
    // Get all expense transactions
    const result = await pool.query(
      `SELECT * FROM transactions
       WHERE user_id = $1 AND type = 'expense'
       ORDER BY date DESC LIMIT 100`,
      [userId]
    );

    if (result.rows.length < 5) {
      return result.rows.filter(r => r.is_anomaly);
    }

    const amounts = result.rows.map(r => parseFloat(r.amount));
    const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const variance = amounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / amounts.length;
    const stdDev = Math.sqrt(variance);

    // Flag anomalies using Z-score
    const anomalies = result.rows.filter(tx => {
      const amount = parseFloat(tx.amount);
      if (stdDev === 0) return false;
      const zScore = Math.abs((amount - mean) / stdDev);
      return zScore > 2.5; // Using 2.5 for better sensitivity
    });

    // Update anomaly flags in DB
    for (const tx of result.rows) {
      const isAnomaly = anomalies.some(a => a.id === tx.id);
      if (isAnomaly !== tx.is_anomaly) {
        await pool.query(
          'UPDATE transactions SET is_anomaly = $1 WHERE id = $2',
          [isAnomaly, tx.id]
        );
      }
    }

    return anomalies.map(tx => ({
      ...tx,
      anomalyScore: computeAnomalyScore(parseFloat(tx.amount), amounts),
      deviation: stdDev > 0 ? ((parseFloat(tx.amount) - mean) / stdDev).toFixed(2) : 0
    }));
  } catch (err) {
    console.error('Anomaly detection error:', err);
    return [];
  }
}

module.exports = { detectAnomaly, computeAnomalyScore, getAnomalies };
