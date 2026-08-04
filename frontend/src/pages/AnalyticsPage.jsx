import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import api from '../utils/api';
import { formatCurrency, formatDate } from '../utils/formatters';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card px-4 py-3 text-sm">
        <p className="text-fw-text-muted font-medium mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-mono">
            {formatCurrency(p.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function AnalyticsPage() {
  const [prediction, setPrediction] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [recurring, setRecurring] = useState([]);
  const [loadingPred, setLoadingPred] = useState(true);
  const [loadingAnom, setLoadingAnom] = useState(true);
  const [loadingRec, setLoadingRec] = useState(true);

  useEffect(() => {
    api.get('/ml/predict').then(res => setPrediction(res.data)).catch(console.error).finally(() => setLoadingPred(false));
    api.get('/ml/anomalies').then(res => setAnomalies(res.data.anomalies)).catch(console.error).finally(() => setLoadingAnom(false));
    api.get('/ml/recurring').then(res => setRecurring(res.data.recurring)).catch(console.error).finally(() => setLoadingRec(false));
  }, []);

  const chartData = prediction?.historicalData?.map((d, i) => ({
    month: new Date(d.month).toLocaleDateString('en-US', { month: 'short' }),
    Actual: parseFloat(d.total),
  })) || [];

  if (prediction?.prediction) {
    chartData.push({
      month: 'Next',
      Actual: null,
      Forecast: prediction.prediction
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-fw-text">AI Analytics</h1>
        <p className="text-fw-text-subtle mt-1">ML-powered insights about your spending patterns</p>
      </div>

      {/* Prediction Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 glass-card p-6">
          <h2 className="font-display text-lg font-semibold text-fw-text mb-2 flex items-center gap-2">
            <span className="text-fw-green">∿</span> Next Month Forecast
          </h2>
          <p className="text-fw-text-subtle text-xs mb-6">Linear Regression + WMA prediction</p>

          {loadingPred ? (
            <div className="h-32 shimmer rounded-xl" />
          ) : prediction?.prediction ? (
            <div className="text-center py-4">
              <motion.p
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="font-display text-4xl font-bold text-fw-green"
              >
                {formatCurrency(prediction.prediction)}
              </motion.p>
              <p className="text-fw-text-subtle text-sm mt-2 font-mono">predicted spending</p>

              <div className="mt-4 p-3 rounded-xl" style={{
                background: prediction.trend > 0 ? 'rgba(255,107,107,0.1)' : 'rgba(125,255,155,0.1)',
                border: `1px solid ${prediction.trend > 0 ? 'rgba(255,107,107,0.2)' : 'rgba(125,255,155,0.2)'}`
              }}>
                <p className="text-sm font-medium" style={{ color: prediction.trend > 0 ? '#ff6b6b' : '#7DFF9B' }}>
                  {prediction.trend > 0 ? '↑' : '↓'} {Math.abs(prediction.trend)}% vs last month
                </p>
                <p className="text-xs text-fw-text-subtle mt-0.5 capitalize">{prediction.trendDirection} trend</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-fw-text-subtle text-sm">{prediction?.message || 'Not enough data for prediction'}</p>
            </div>
          )}
        </div>

        {/* Trend Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <h2 className="font-display text-lg font-semibold text-fw-text mb-6">Spending Trend</h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7DFF9B" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7DFF9B" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FFD250" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#FFD250" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fill: '#9CA3AF', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 12, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="Actual" stroke="#7DFF9B" strokeWidth={2} fill="url(#colorActual)" dot={{ fill: '#7DFF9B', strokeWidth: 0, r: 4 }} connectNulls={false} />
                <Area type="monotone" dataKey="Forecast" stroke="#FFD250" strokeWidth={2} strokeDasharray="6 4" fill="url(#colorForecast)" dot={{ fill: '#FFD250', strokeWidth: 0, r: 5 }} connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-52 text-fw-text-subtle text-sm">
              Add more transactions to see spending trends
            </div>
          )}
          <div className="flex gap-6 mt-3 justify-end">
            <div className="flex items-center gap-1.5 text-xs text-fw-text-subtle">
              <div className="w-3 h-0.5 bg-fw-green" /> Actual
            </div>
            <div className="flex items-center gap-1.5 text-xs text-fw-text-subtle">
              <div className="w-3 h-0.5 bg-yellow-400 border-dashed" /> Forecast
            </div>
          </div>
        </div>
      </div>

      {/* Anomalies */}
      <div className="glass-card p-6">
        <h2 className="font-display text-lg font-semibold text-fw-text mb-6 flex items-center gap-2">
          <span>⚠</span> Anomaly Detection
          <span className="badge-red ml-1">{anomalies.length}</span>
        </h2>

        {loadingAnom ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-14 shimmer rounded-xl" />)}</div>
        ) : anomalies.length === 0 ? (
          <div className="flex items-center gap-4 p-4 rounded-xl" style={{ background: 'rgba(125,255,155,0.06)', border: '1px solid rgba(125,255,155,0.15)' }}>
            <span className="text-2xl text-fw-green">✓</span>
            <div>
              <p className="text-fw-text-muted font-medium">All transactions look normal</p>
              <p className="text-fw-text-subtle text-sm">No unusual spending patterns detected</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 text-fw-text-subtle text-xs font-mono uppercase">
                  <th className="text-left pb-3 pr-4">Description</th>
                  <th className="text-left pb-3 pr-4">Date</th>
                  <th className="text-left pb-3 pr-4">Category</th>
                  <th className="text-right pb-3 pr-4">Amount</th>
                  <th className="text-right pb-3">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {anomalies.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/2 transition-colors">
                    <td className="py-3 pr-4 text-fw-text font-medium">{tx.description || '—'}</td>
                    <td className="py-3 pr-4 text-fw-text-subtle font-mono text-xs">{formatDate(tx.date)}</td>
                    <td className="py-3 pr-4">
                      <span className="badge-yellow">{tx.category}</span>
                    </td>
                    <td className="py-3 pr-4 text-right text-red-400 font-mono font-bold">{formatCurrency(tx.amount)}</td>
                    <td className="py-3 text-right">
                      <span className="badge-red">{tx.anomalyScore ? (tx.anomalyScore * 100).toFixed(0) + '%' : 'High'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recurring / Subscriptions */}
      <div className="glass-card p-6">
        <h2 className="font-display text-lg font-semibold text-fw-text mb-6 flex items-center gap-2">
          <span>↻</span> Recurring & Subscriptions
          <span className="badge-green ml-1">{recurring.length}</span>
        </h2>

        {loadingRec ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-14 shimmer rounded-xl" />)}</div>
        ) : recurring.length === 0 ? (
          <p className="text-fw-text-subtle text-sm text-center py-8">No recurring transactions detected yet. Import more data to detect patterns.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recurring.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div>
                  <p className="text-fw-text text-sm font-medium">{tx.description || tx.category}</p>
                  <div className="flex gap-2 mt-1">
                    {tx.is_recurring && <span className="badge-yellow">Recurring</span>}
                    {tx.is_subscription && <span className="badge-green">Subscription</span>}
                  </div>
                </div>
                <p className="font-mono font-bold text-red-400">{formatCurrency(tx.amount)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}