import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../../utils/api';
import { getRiskColor } from '../../utils/formatters';

export default function FinancialScoreCard() {
  const [scoreData, setScoreData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/score')
      .then(res => setScoreData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="glass-card h-full shimmer min-h-[280px]" />;

  const score = scoreData?.score || 0;
  const label = scoreData?.riskLabel || 'N/A';
  const breakdown = scoreData?.breakdown || {};
  const color = getRiskColor(label);

  // SVG circle gauge
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div className="glass-card p-6 h-full">
      <h2 className="font-display text-lg font-semibold text-fw-text mb-6">Financial Health Score</h2>

      {/* Gauge */}
      <div className="flex justify-center mb-6">
        <div className="relative w-36 h-36">
          <svg className="w-full h-full" viewBox="0 0 128 128">
            {/* Background circle */}
            <circle cx="64" cy="64" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
            {/* Score arc */}
            <motion.circle
              cx="64" cy="64" r={radius}
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference}
              className="score-ring"
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
              style={{ filter: `drop-shadow(0 0 8px ${color}80)` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span
              className="font-display text-3xl font-bold"
              style={{ color }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {Math.round(score)}
            </motion.span>
            <span className="text-fw-text-subtle text-xs font-mono">/100</span>
          </div>
        </div>
      </div>

      {/* Risk Label */}
      <div className="text-center mb-6">
        <span className="px-4 py-1.5 rounded-full text-sm font-display font-semibold"
          style={{
            background: `${color}20`,
            color,
            border: `1px solid ${color}40`
          }}>
          {label}
        </span>
      </div>

      {/* Breakdown */}
      <div className="space-y-3">
        {[
          { label: 'Savings Ratio', value: breakdown.savingsRatio, weight: '40%' },
          { label: 'Budget Discipline', value: breakdown.budgetDiscipline, weight: '30%' },
          { label: 'Emergency Fund', value: breakdown.emergencyFund, weight: '20%' },
          { label: 'Debt Ratio', value: breakdown.debtRatio, weight: '10%' },
        ].map((item) => (
          <div key={item.label}>
            <div className="flex justify-between items-center mb-1">
              <span className="text-fw-text-subtle text-xs">{item.label}</span>
              <span className="text-fw-text-muted text-xs font-mono">{Math.round(item.value || 0)}%</span>
            </div>
            <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={{ width: 0 }}
                animate={{ width: `${item.value || 0}%` }}
                transition={{ duration: 1, delay: 0.5 }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
