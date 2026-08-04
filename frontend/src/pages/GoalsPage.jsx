import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import { formatCurrency, formatDate } from '../utils/formatters';

const GOAL_COLORS = ['#7DFF9B', '#66E38A', '#A3FF6B', '#45B7D1', '#FF8C42', '#DDA0DD', '#FFD250'];

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [form, setForm] = useState({ goal_name: '', target_amount: '', saved_amount: '', deadline: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchGoals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/goals');
      setGoals(res.data.goals);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchGoals(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editGoal) {
        await api.put(`/goals/${editGoal.id}`, form);
      } else {
        await api.post('/goals', form);
      }
      setShowForm(false);
      setEditGoal(null);
      setForm({ goal_name: '', target_amount: '', saved_amount: '', deadline: '' });
      fetchGoals();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save goal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (goal) => {
    setEditGoal(goal);
    setForm({
      goal_name: goal.goal_name,
      target_amount: goal.target_amount,
      saved_amount: goal.saved_amount,
      deadline: goal.deadline?.split('T')[0] || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this goal?')) return;
    await api.delete(`/goals/${id}`);
    fetchGoals();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-fw-text">Savings Goals</h1>
          <p className="text-fw-text-subtle mt-1">Plan and track your financial milestones</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditGoal(null); setForm({ goal_name: '', target_amount: '', saved_amount: '', deadline: '' }); }} className="btn-primary">
          + New Goal
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="glass-card h-64 shimmer" />)}
        </div>
      ) : goals.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center py-20 text-center">
          <span className="text-5xl mb-4 animate-float inline-block">◎</span>
          <p className="text-fw-text-muted font-display font-semibold text-lg">No goals yet</p>
          <p className="text-fw-text-subtle text-sm mt-1 mb-6">Set a savings goal to start building your future</p>
          <button onClick={() => setShowForm(true)} className="btn-primary">Create First Goal</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {goals.map((goal, i) => {
            const color = GOAL_COLORS[i % GOAL_COLORS.length];
            const pct = parseFloat(goal.progress || 0);
            const completed = pct >= 100;

            return (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="glass-card p-6 flex flex-col"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-5">
                  <div>
                    <h3 className="font-display font-bold text-fw-text text-lg leading-tight">{goal.goal_name}</h3>
                    {goal.deadline && (
                      <p className="text-fw-text-subtle text-xs font-mono mt-1">
                        Deadline: {formatDate(goal.deadline)}
                      </p>
                    )}
                  </div>
                  {completed && (
                    <span className="badge-green text-xs">✓ Done!</span>
                  )}
                </div>

                {/* Circular progress */}
                <div className="flex justify-center my-4">
                  <div className="relative w-28 h-28">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                      <motion.circle
                        cx="50" cy="50" r="42"
                        fill="none"
                        stroke={color}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 42}
                        strokeDashoffset={2 * Math.PI * 42}
                        className="score-ring"
                        animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - pct / 100) }}
                        transition={{ duration: 1.2, delay: i * 0.07 }}
                        style={{ filter: `drop-shadow(0 0 6px ${color}60)` }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display font-bold text-xl" style={{ color }}>{Math.round(pct)}%</span>
                    </div>
                  </div>
                </div>

                {/* Amounts */}
                <div className="flex justify-between items-center mb-4">
                  <div className="text-center">
                    <p className="text-fw-text-subtle text-xs">Saved</p>
                    <p className="font-display font-bold text-fw-text text-base">{formatCurrency(goal.saved_amount)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-fw-text-subtle text-xs">Target</p>
                    <p className="font-display font-bold text-fw-text text-base">{formatCurrency(goal.target_amount)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-fw-text-subtle text-xs">Remaining</p>
                    <p className="font-display font-bold text-fw-text text-base">{formatCurrency(goal.remaining)}</p>
                  </div>
                </div>

                {/* Monthly required */}
                {goal.monthlyRequired && parseFloat(goal.monthlyRequired) > 0 && (
                  <div className="p-3 rounded-xl text-center mb-4" style={{ background: `${color}15`, border: `1px solid ${color}25` }}>
                    <p className="text-xs text-fw-text-subtle">Save</p>
                    <p className="font-display font-bold" style={{ color }}>{formatCurrency(goal.monthlyRequired)}/mo</p>
                    <p className="text-xs text-fw-text-subtle">for {goal.monthsToGoal} months</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 mt-auto">
                  <button onClick={() => handleEdit(goal)} className="btn-ghost flex-1 text-xs py-2">Edit</button>
                  <button onClick={() => handleDelete(goal.id)} className="flex-1 text-xs py-2 rounded-xl text-red-400 hover:bg-red-500/10 transition-all border border-transparent hover:border-red-500/20">Delete</button>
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
              <h2 className="font-display text-xl font-bold text-fw-text mb-5">
                {editGoal ? 'Edit Goal' : 'New Savings Goal'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-fw-text-muted text-sm mb-1.5">Goal Name</label>
                  <input type="text" className="input-field" placeholder="e.g. Emergency Fund, Vacation, New Car" value={form.goal_name} onChange={e => setForm({ ...form, goal_name: e.target.value })} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-fw-text-muted text-sm mb-1.5">Target Amount (₹)</label>
                    <input type="number" step="0.01" min="1" className="input-field" placeholder="10000" value={form.target_amount} onChange={e => setForm({ ...form, target_amount: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-fw-text-muted text-sm mb-1.5">Already Saved (₹)</label>
                    <input type="number" step="0.01" min="0" className="input-field" placeholder="0" value={form.saved_amount} onChange={e => setForm({ ...form, saved_amount: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-fw-text-muted text-sm mb-1.5">Deadline (optional)</label>
                  <input type="date" className="input-field" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-ghost flex-1 py-2.5 text-sm">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 py-2.5 text-sm">{editGoal ? 'Update' : 'Create'} Goal</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}