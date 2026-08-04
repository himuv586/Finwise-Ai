import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import { formatCurrency, getCategoryColor, CATEGORIES } from '../utils/formatters';

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: CATEGORIES[0], monthly_limit: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchBudgets = async () => {
    setLoading(true);
    try {
      const res = await api.get('/budgets');
      setBudgets(res.data.budgets);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBudgets(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/budgets', form);
      setShowForm(false);
      setForm({ category: CATEGORIES[0], monthly_limit: '' });
      fetchBudgets();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save budget.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this budget?')) return;
    await api.delete(`/budgets/${id}`);
    fetchBudgets();
  };

  const totalBudget = budgets.reduce((sum, b) => sum + parseFloat(b.monthly_limit), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (b.spent || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-fw-text">Budget Planner</h1>
          <p className="text-fw-text-subtle mt-1">Set limits and track your spending per category</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Set Budget</button>
      </div>

      {/* Summary */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-card p-5">
            <p className="text-fw-text-subtle text-sm mb-1">Total Budget</p>
            <p className="font-display text-2xl font-bold text-fw-green">{formatCurrency(totalBudget)}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-fw-text-subtle text-sm mb-1">Total Spent</p>
            <p className="font-display text-2xl font-bold text-red-400">{formatCurrency(totalSpent)}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-fw-text-subtle text-sm mb-1">Remaining</p>
            <p className={`font-display text-2xl font-bold ${totalBudget - totalSpent >= 0 ? 'text-fw-green' : 'text-red-400'}`}>
              {formatCurrency(totalBudget - totalSpent)}
            </p>
          </div>
        </div>
      )}

      {/* Budget cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="glass-card h-40 shimmer" />)}
        </div>
      ) : budgets.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center py-20 text-center">
          <span className="text-5xl mb-4">◈</span>
          <p className="text-fw-text-muted font-display font-semibold text-lg">No budgets set</p>
          <p className="text-fw-text-subtle text-sm mt-1 mb-6">Create category budgets to track your spending limits</p>
          <button onClick={() => setShowForm(true)} className="btn-primary">Set Your First Budget</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((budget, i) => {
            const pct = parseFloat(budget.percentUsed || 0);
            const color = getCategoryColor(budget.category);
            const barColor = pct >= 90 ? '#FF6B6B' : pct >= 70 ? '#FFD250' : color;

            return (
              <motion.div
                key={budget.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card p-5"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold"
                      style={{ background: color + '25', color }}>
                      {budget.category?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-fw-text font-medium text-sm">{budget.category}</p>
                      <p className="text-fw-text-subtle text-xs font-mono">{pct}% used</p>
                    </div>
                  </div>
                  <button onClick={() => handleDelete(budget.id)} className="text-fw-text-subtle hover:text-red-400 transition-colors text-sm p-1">✕</button>
                </div>

                {/* Progress bar */}
                <div className="h-2 rounded-full mb-3" style={{ background: 'rgba(255,255,255,0.08)' }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: barColor, boxShadow: `0 0 8px ${barColor}60` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(pct, 100)}%` }}
                    transition={{ duration: 0.8, delay: i * 0.05 }}
                  />
                </div>

                <div className="flex justify-between text-xs font-mono text-fw-text-subtle">
                  <span className="text-fw-text-muted">{formatCurrency(budget.spent)} spent</span>
                  <span>{formatCurrency(budget.remaining)} left of {formatCurrency(budget.monthly_limit)}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={e => e.target === e.currentTarget && setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-card w-full max-w-md p-6"
            >
              <h2 className="font-display text-xl font-bold text-fw-text mb-5">Set Monthly Budget</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-fw-text-muted text-sm mb-1.5">Category</label>
                  <select className="input-field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-fw-text-muted text-sm mb-1.5">Monthly Limit (₹)</label>
                  <input type="number" step="0.01" min="1" className="input-field" placeholder="e.g. 500" value={form.monthly_limit} onChange={e => setForm({ ...form, monthly_limit: e.target.value })} required />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-ghost flex-1 py-2.5 text-sm">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 py-2.5 text-sm">Save Budget</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}