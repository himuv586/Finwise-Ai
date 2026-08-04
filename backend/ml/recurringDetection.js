/**
 * Recurring & Subscription Detection
 * Detects transactions that appear regularly (weekly, monthly, etc.)
 */

const pool = require('../config/database');

const SUBSCRIPTION_KEYWORDS = [
  'netflix', 'spotify', 'hulu', 'disney+', 'amazon prime', 'apple',
  'google', 'microsoft', 'adobe', 'dropbox', 'icloud', 'youtube premium',
  'subscription', 'membership', 'monthly', 'annual', 'renewal',
  'nordvpn', 'lastpass', 'grammarly', 'slack', 'zoom', 'notion'
];

/**
 * Check if a description matches subscription patterns
 */
function isSubscriptionByKeyword(description) {
  const text = description.toLowerCase();
  return SUBSCRIPTION_KEYWORDS.some(keyword => text.includes(keyword));
}

/**
 * Group transactions by description similarity and amount
 */
function groupSimilarTransactions(transactions) {
  const groups = {};

  for (const tx of transactions) {
    const key = `${tx.description?.toLowerCase().trim()}-${Math.round(parseFloat(tx.amount))}`;
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(tx);
  }

  return groups;
}

/**
 * Check if a group of transactions is recurring
 * Criteria: same description + similar amount appearing 2+ times with regular intervals
 */
function isRecurring(transactions) {
  if (transactions.length < 2) return false;

  // Sort by date
  const sorted = transactions.sort((a, b) => new Date(a.date) - new Date(b.date));

  // Check intervals between transactions
  const intervals = [];
  for (let i = 1; i < sorted.length; i++) {
    const daysDiff = (new Date(sorted[i].date) - new Date(sorted[i-1].date)) / (1000 * 60 * 60 * 24);
    intervals.push(daysDiff);
  }

  if (intervals.length === 0) return false;

  const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const maxDeviation = 7; // Allow 7 days deviation for monthly recurring

  // Check for weekly (7 days), bi-weekly (14), monthly (30), quarterly (90)
  const patterns = [7, 14, 30, 90];
  for (const pattern of patterns) {
    if (Math.abs(avgInterval - pattern) <= maxDeviation) {
      return true;
    }
  }

  return false;
}

/**
 * Main function to detect and update recurring transactions
 */
async function detectRecurring(userId) {
  try {
    // Get recent transactions (3 months)
    const result = await pool.query(
      `SELECT * FROM transactions
       WHERE user_id = $1 AND type = 'expense'
       AND date >= NOW() - INTERVAL '3 months'
       ORDER BY description, date`,
      [userId]
    );

    if (result.rows.length < 4) return;

    const groups = groupSimilarTransactions(result.rows);

    for (const [key, transactions] of Object.entries(groups)) {
      if (transactions.length < 2) continue;

      const recurring = isRecurring(transactions);
      const sampleTx = transactions[0];
      const isSubscription = isSubscriptionByKeyword(sampleTx.description || '') || recurring;

      if (recurring || isSubscription) {
        // Update all transactions in this group
        for (const tx of transactions) {
          await pool.query(
            'UPDATE transactions SET is_recurring = $1, is_subscription = $2 WHERE id = $3',
            [recurring, isSubscription, tx.id]
          );
        }
      }
    }

    console.log(`✅ Recurring detection complete for user ${userId}`);
  } catch (err) {
    console.error('Recurring detection error:', err);
  }
}

module.exports = { detectRecurring, isRecurring, isSubscriptionByKeyword };
