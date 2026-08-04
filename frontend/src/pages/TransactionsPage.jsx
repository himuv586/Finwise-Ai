import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import { formatCurrency, formatDate, getCategoryColor, CATEGORIES } from '../utils/formatters';

const TYPES = ['all', 'income', 'expense'];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ type: 'all', category: '', page: 1 });
  const [showForm, setShowForm] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [form, setForm] = useState({ amount: '', type: 'expense', category: '', description: '', date: new Date().toISOString().split('T')[0] });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, limit: 20 };
      if (filters.type !== 'all') params.type = filters.type;
      if (filters.category) params.category = filters.category;
      const res = await api.get('/transactions', { params });
      setTransactions(res.data.transactions);
      setTotal(res.data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (editTx) {
        await api.put(`/transactions/${editTx.id}`, form);
      } else {
        await api.post('/transactions', form);
      }
      setShowForm(false);
      setEditTx(null);
      setForm({ amount: '', type: 'expense', category: '', description: '', date: new Date().toISOString().split('T')[0] });
      fetchTransactions();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (tx) => {
    setEditTx(tx);
    setForm({
      amount: tx.amount,
      type: tx.type,
      category: tx.category || '',
      description: tx.description || '',
      date: tx.date?.split('T')[0] || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/transactions/${id}`);
      fetchTransactions();
    } catch (err) {
      alert('Failed to delete transaction.');
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-fw-text">Transactions</h1>
          <p className="text-fw-text-subtle mt-1">{total} total transactions</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditTx(null); setForm({ amount: '', type: 'expense', category: '', description: '', date: new Date().toISOString().split('T')[0] }); }}
          className="btn-primary"
        >
          + Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        <div className="flex gap-1">
          {TYPES.map(t => (
            <button
              key={t}
              onClick={() => setFilters({ ...filters, type: t, page: 1 })}
              className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${filters.type === t ? 'bg-fw-green text-fw-bg-dark' : 'text-fw-text-subtle hover:text-fw-text'}`}
            >
              {t}
            </button>
          ))}
        </div>
        <select
          value={filters.category}
          onChange={e => setFilters({ ...filters, category: e.target.value, page: 1 })}
          className="input-field w-auto text-sm py-2"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Transaction list */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(5)].map((_, i) => <div key={i} className="h-14 shimmer rounded-xl" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="text-5xl mb-4">◈</span>
            <p className="text-fw-text-muted font-display font-semibold text-lg">No transactions found</p>
            <p className="text-fw-text-subtle text-sm mt-1">Add one above or import a CSV file</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {transactions.map((tx, i) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center gap-4 px-6 py-4 hover:bg-white/3 transition-colors group"
              >
                {/* Category dot */}
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-fw-bg-dark text-sm font-bold"
                  style={{ background: getCategoryColor(tx.category) + '30', border: `1px solid ${getCategoryColor(tx.category)}40` }}>
                  <span style={{ color: getCategoryColor(tx.category) }}>
                    {tx.category?.charAt(0) || '?'}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-fw-text text-sm font-medium truncate">{tx.description || tx.category}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-fw-text-subtle text-xs font-mono">{formatDate(tx.date)}</p>
                    {tx.category && (
                      <span className="text-xs px-1.5 py-0.5 rounded-md" style={{ background: getCategoryColor(tx.category) + '20', color: getCategoryColor(tx.category) }}>
                        {tx.category}
                      </span>
                    )}
                    {tx.is_recurring && <span className="badge-yellow text-xs">Recurring</span>}
                    {tx.is_anomaly && <span className="badge-red text-xs">Anomaly</span>}
                  </div>
                </div>

                <div className="text-right flex-shrink-0">
                  <p className={`font-display font-bold text-base ${tx.type === 'income' ? 'text-fw-green' : 'text-red-400'}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleEdit(tx)} className="p-1.5 rounded-lg hover:bg-white/10 text-fw-text-subtle hover:text-fw-text transition-all text-xs">✎</button>
                  <button onClick={() => handleDelete(tx.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-fw-text-subtle hover:text-red-400 transition-all text-xs">✕</button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))} disabled={filters.page === 1} className="btn-ghost py-2 px-4 text-sm disabled:opacity-40">←</button>
          <span className="text-fw-text-subtle text-sm font-mono">Page {filters.page} of {totalPages}</span>
          <button onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))} disabled={filters.page === totalPages} className="btn-ghost py-2 px-4 text-sm disabled:opacity-40">→</button>
        </div>
      )}

      {/* Add/Edit Modal */}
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
              <h2 className="font-display text-xl font-bold text-fw-text mb-5">
                {editTx ? 'Edit Transaction' : 'Add Transaction'}
              </h2>

              {error && (
                <div className="mb-4 px-4 py-3 rounded-xl text-sm text-red-400" style={{ background: 'rgba(255,107,107,0.1)', border: '1px solid rgba(255,107,107,0.2)' }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-fw-text-muted text-sm mb-1.5">Amount (₹)</label>
                    <input type="number" step="0.01" min="0" className="input-field" placeholder="0.00" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-fw-text-muted text-sm mb-1.5">Type</label>
                    <select className="input-field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-fw-text-muted text-sm mb-1.5">Category</label>
                  <select className="input-field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    <option value="">Auto-detect</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-fw-text-muted text-sm mb-1.5">Description</label>
                  <input type="text" className="input-field" placeholder="e.g. Grocery run at Walmart" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div>
                  <label className="block text-fw-text-muted text-sm mb-1.5">Date</label>
                  <input type="date" className="input-field" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-ghost flex-1 py-2.5 text-sm">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 py-2.5 text-sm flex items-center justify-center gap-2">
                    {submitting ? <div className="w-4 h-4 border-2 border-fw-bg-dark/40 border-t-fw-bg-dark rounded-full animate-spin" /> : null}
                    {editTx ? 'Update' : 'Add'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}