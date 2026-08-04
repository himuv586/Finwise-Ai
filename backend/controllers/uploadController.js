const csv = require('csv-parser');
const fs = require('fs');
const pool = require('../config/database');
const { categorizeTransaction } = require('../ml/categorizer');
const { detectAnomaly } = require('../ml/anomalyDetection');
const { detectRecurring } = require('../ml/recurringDetection');

exports.uploadCSV = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No CSV file uploaded.' });
  }

  const userId = req.user.id;
  const filePath = req.file.path;
  const results = [];

  try {
    // Parse CSV
    await new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => results.push(row))
        .on('end', resolve)
        .on('error', reject);
    });

    if (results.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'CSV file is empty.' });
    }

    // Get average for anomaly detection
    const avgResult = await pool.query(
      'SELECT AVG(amount) as avg_amount FROM transactions WHERE user_id = $1 AND type = $2',
      [userId, 'expense']
    );
    const avgAmount = parseFloat(avgResult.rows[0].avg_amount) || 0;

    // Process and insert transactions
    const transactions = [];
    const errors = [];

    for (const [idx, row] of results.entries()) {
      try {
        // Flexible CSV column mapping
        const amount = parseFloat(row.amount || row.Amount || row.AMOUNT || 0);
        const description = row.description || row.Description || row.DESCRIPTION || row.memo || row.Memo || '';
        const date = row.date || row.Date || row.DATE || row.transaction_date || new Date().toISOString().split('T')[0];
        const type = (row.type || row.Type || '').toLowerCase() === 'income' ? 'income' : 'expense';

        if (!amount || amount <= 0) {
          errors.push(`Row ${idx + 1}: Invalid amount`);
          continue;
        }

        const category = categorizeTransaction(description);
        const isAnomaly = detectAnomaly(amount, avgAmount);

        transactions.push([userId, amount, type, category, description, date, isAnomaly]);
      } catch (err) {
        errors.push(`Row ${idx + 1}: ${err.message}`);
      }
    }

    if (transactions.length > 0) {
      // Bulk insert
      const insertPromises = transactions.map(t =>
        pool.query(
          `INSERT INTO transactions (user_id, amount, type, category, description, date, is_anomaly)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          t
        )
      );
      const inserted = await Promise.allSettled(insertPromises);
      const successCount = inserted.filter(r => r.status === 'fulfilled').length;

      // Run recurring detection
      await detectRecurring(userId);

      // Clean up file
      fs.unlinkSync(filePath);

      res.json({
        message: `Successfully imported ${successCount} transactions.`,
        imported: successCount,
        failed: transactions.length - successCount + errors.length,
        errors: errors.slice(0, 10)
      });
    } else {
      fs.unlinkSync(filePath);
      res.status(400).json({ error: 'No valid transactions found in CSV.', errors });
    }
  } catch (err) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Failed to process CSV file.' });
  }
};
