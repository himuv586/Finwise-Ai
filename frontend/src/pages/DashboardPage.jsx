import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../utils/api';
import { formatCurrency, formatPercent, getCategoryColor } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import FinancialScoreCard from '../components/dashboard/FinancialScoreCard';

const StatCard = ({ label, value, sub, color = '#7DFF9B', icon, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="glass-card p-6"
  >
    <div className="flex items-start justify-between mb-3">
      <p className="text-fw-text-subtle text-sm font-medium">{label}</p>
      <span className="text-2xl">{icon}</span>
    </div>
    <p className="font-display text-2xl font-bold" style={{ color }}>{value}</p>
    {sub && <p className="text-fw-text-subtle text-xs mt-1 font-mono">{sub}</p>}
  </motion.div>
);

// Fixed tooltip — dark background, always readable
const CustomBarTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#0B1E16',
        border: '1px solid rgba(125,255,155,0.3)',
        borderRadius: '12px',
        padding: '12px 16px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
        minWidth: '180px'
      }}>
        <p style={{ color: '#9CA3AF', fontSize: '12px', fontFamily: 'DM Sans', marginBottom: '8px', fontWeight: '600' }}>
          {label}
        </p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontSize: '13px', fontFamily: 'JetBrains Mono', marginBottom: '2px' }}>
            {p.name}: {formatCurrency(p.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const CustomPieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#0B1E16',
        border: '1px solid rgba(125,255,155,0.3)',
        borderRadius: '12px',
        padding: '10px 14px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
      }}>
        <p style={{ color: payload[0].payload.fill || '#7DFF9B', fontSize: '13px', fontFamily: 'DM Sans', fontWeight: '600' }}>
          {payload[0].name}
        </p>
        <p style={{ color: '#D1D5DB', fontSize: '13px', fontFamily: 'JetBrains Mono' }}>
          {formatCurrency(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get('/analytics/dashboard')
      .then(res => {
        setData(res.data);
        setError('');
      })
      .catch(err => {
        console.error('Dashboard error:', err);
        setError('Failed to load dashboard data.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 shimmer rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="glass-card h-32 shimmer" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card h-80 shimmer" />
          <div className="lg:col-span-2 glass-card h-80 shimmer" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <p className="text-red-400 text-lg font-display font-bold">{error}</p>
        <button onClick={() => window.location.reload()} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  const summary = data?.summary || {};
  const totalIncome = parseFloat(summary.totalIncome) || 0;
  const totalExpense = parseFloat(summary.totalExpense) || 0;
  const savings = parseFloat(summary.savings) || 0;
  const savingsRate = parseFloat(summary.savingsRate) || 0;

  const categoryData = (data?.categoryBreakdown || [])
    .filter(c => parseFloat(c.total) > 0)
    .map(c => ({
      name: c.category || 'Other',
      value: parseFloat(c.total),
      fill: getCategoryColor(c.category)
    }));

  const monthlyData = (data?.monthlyTrend || []).map(m => ({
    month: m.month,
    Income: parseFloat(m.income) || 0,
    Expenses: parseFloat(m.expense) || 0
  }));

  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const monthName = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold text-fw-text">
          {greeting}, <span className="text-fw-green">{user?.name?.split(' ')[0]}</span>
        </h1>
        <p className="text-fw-text-subtle mt-1">Here's your financial overview for {monthName}</p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Income"
          value={formatCurrency(totalIncome)}
          sub={`${summary.periodLabel || "This month"}`}
          color="#7DFF9B"
          icon="↑"
          delay={0.05}
        />
        <StatCard
          label="Total Expenses"
          value={formatCurrency(totalExpense)}
          sub={`${summary.periodLabel || "This month"}`}
          color="#FF6B6B"
          icon="↓"
          delay={0.1}
        />
        <StatCard
          label="Net Savings"
          value={formatCurrency(savings)}
          sub={`${formatPercent(savingsRate)} savings rate`}
          color={savings >= 0 ? '#7DFF9B' : '#FF6B6B'}
          icon="◈"
          delay={0.15}
        />
        <StatCard
          label="Savings Rate"
          value={formatPercent(savingsRate)}
          sub={savingsRate >= 20 ? '🎉 Great job!' : savingsRate >= 10 ? 'Keep going!' : 'Room to improve'}
          color="#A3FF6B"
          icon="◎"
          delay={0.2}
        />
      </div>

      {/* Financial Score + Anomalies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FinancialScoreCard />
        </div>

        {/* Anomaly Alerts */}
        <div className="lg:col-span-2 glass-card p-6">
          <h2 className="font-display text-lg font-semibold text-fw-text mb-4 flex items-center gap-2">
            <span className="text-yellow-400">⚠</span> Anomaly Alerts
            {data?.recentAnomalies?.length > 0 && (
              <span className="badge-red ml-1">{data.recentAnomalies.length}</span>
            )}
          </h2>
          {data?.recentAnomalies?.length > 0 ? (
            <div className="space-y-3">
              {data.recentAnomalies.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl"
                  style={{ background: 'rgba(255,210,80,0.06)', border: '1px solid rgba(255,210,80,0.15)' }}>
                  <div>
                    <p className="text-fw-text text-sm font-medium">{tx.description || tx.category}</p>
                    <p className="text-fw-text-subtle text-xs font-mono mt-0.5">{tx.date}</p>
                  </div>
                  <span className="badge-yellow">{formatCurrency(tx.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="text-4xl mb-3 text-fw-green">✓</span>
              <p className="text-fw-text-muted font-medium">No anomalies detected</p>
              <p className="text-fw-text-subtle text-sm mt-1">Your spending looks normal</p>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Monthly Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <h2 className="font-display text-lg font-semibold text-fw-text mb-6">Income vs Expenses</h2>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyData} barGap={4} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#9CA3AF', fontSize: 12, fontFamily: 'DM Sans' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#9CA3AF', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `₹${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
                />
                <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'rgba(125,255,155,0.05)' }} />
                <Bar dataKey="Income" fill="#7DFF9B" radius={[6, 6, 0, 0]} maxBarSize={48} />
                <Bar dataKey="Expenses" fill="#FF6B6B" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <p className="text-fw-text-subtle text-sm">No transaction data yet</p>
              <p className="text-fw-text-subtle text-xs mt-1">Add transactions to see your chart</p>
            </div>
          )}
          {/* Legend */}
          <div className="flex gap-6 mt-2 justify-center">
            <div className="flex items-center gap-2 text-xs text-fw-text-subtle">
              <div className="w-3 h-3 rounded-sm bg-fw-green" /> Income
            </div>
            <div className="flex items-center gap-2 text-xs text-fw-text-subtle">
              <div className="w-3 h-3 rounded-sm bg-red-400" /> Expenses
            </div>
          </div>
        </motion.div>

        {/* Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass-card p-6"
        >
          <h2 className="font-display text-lg font-semibold text-fw-text mb-6">Spending by Category</h2>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span style={{ color: '#D1D5DB', fontSize: '12px', fontFamily: 'DM Sans' }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <p className="text-fw-text-subtle text-sm">No expense data yet</p>
              <p className="text-fw-text-subtle text-xs mt-1">Add expense transactions to see breakdown</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}