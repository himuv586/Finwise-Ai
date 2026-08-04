/**
 * Spending Prediction using Linear Regression (ARIMA-simplified)
 * Predicts next month's spending based on historical data
 */

/**
 * Simple linear regression
 * @param {number[]} y - Array of spending values
 * @returns {{ slope: number, intercept: number }}
 */
function linearRegression(y) {
  const n = y.length;
  const x = Array.from({ length: n }, (_, i) => i + 1);

  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((acc, xi, i) => acc + xi * y[i], 0);
  const sumX2 = x.reduce((acc, xi) => acc + xi * xi, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  return { slope, intercept };
}

/**
 * Weighted Moving Average - gives more weight to recent data
 */
function weightedMovingAverage(data, periods = 3) {
  if (data.length < periods) {
    return data.reduce((a, b) => a + b, 0) / data.length;
  }

  const recent = data.slice(-periods);
  const weights = Array.from({ length: periods }, (_, i) => i + 1);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  return recent.reduce((acc, val, i) => acc + val * weights[i], 0) / totalWeight;
}

/**
 * Predict next month's spending
 * @param {number[]} historicalSpendings - Array of monthly spending values (oldest to newest)
 * @returns {number} Predicted spending for next month
 */
function predictNextMonth(historicalSpendings) {
  if (historicalSpendings.length === 0) return 0;
  if (historicalSpendings.length === 1) return historicalSpendings[0];

  // Linear regression prediction
  const { slope, intercept } = linearRegression(historicalSpendings);
  const linearPrediction = intercept + slope * (historicalSpendings.length + 1);

  // Weighted moving average prediction
  const wmaPrediction = weightedMovingAverage(historicalSpendings, 3);

  // Ensemble: 60% linear regression + 40% WMA
  const prediction = 0.6 * linearPrediction + 0.4 * wmaPrediction;

  // Apply bounds: prediction shouldn't exceed 2x max or go below 0
  const maxSpending = Math.max(...historicalSpendings) * 2;
  const bounded = Math.max(0, Math.min(prediction, maxSpending));

  return parseFloat(bounded.toFixed(2));
}

/**
 * Calculate month-over-month growth rate
 */
function calculateGrowthRate(data) {
  if (data.length < 2) return 0;
  const recent = data[data.length - 1];
  const prev = data[data.length - 2];
  if (prev === 0) return 0;
  return ((recent - prev) / prev) * 100;
}

/**
 * Generate forecast for next N months
 */
function forecastMultipleMonths(historicalSpendings, months = 3) {
  const forecast = [];
  const working = [...historicalSpendings];

  for (let i = 0; i < months; i++) {
    const nextValue = predictNextMonth(working);
    forecast.push(nextValue);
    working.push(nextValue);
  }

  return forecast;
}

module.exports = { predictNextMonth, forecastMultipleMonths, calculateGrowthRate };
