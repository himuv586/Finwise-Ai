const pool = require('../config/database');

exports.getGoals = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM goals WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );

    const goals = result.rows.map(goal => {
      const remaining = parseFloat(goal.target_amount) - parseFloat(goal.saved_amount);
      const progress = parseFloat(goal.target_amount) > 0
        ? (parseFloat(goal.saved_amount) / parseFloat(goal.target_amount)) * 100
        : 0;

      let monthsToGoal = null;
      let monthlyRequired = null;

      if (goal.deadline) {
        const now = new Date();
        const deadline = new Date(goal.deadline);
        const monthsLeft = Math.max(
          (deadline.getFullYear() - now.getFullYear()) * 12 +
          (deadline.getMonth() - now.getMonth()), 1
        );
        monthlyRequired = remaining > 0 ? (remaining / monthsLeft).toFixed(2) : 0;
        monthsToGoal = monthsLeft;
      }

      return {
        ...goal,
        remaining: remaining.toFixed(2),
        progress: progress.toFixed(1),
        monthsToGoal,
        monthlyRequired
      };
    });

    res.json({ goals });
  } catch (err) {
    console.error('Get goals error:', err);
    res.status(500).json({ error: 'Failed to fetch goals.' });
  }
};

exports.createGoal = async (req, res) => {
  try {
    const { goal_name, target_amount, saved_amount = 0, deadline } = req.body;
    const userId = req.user.id;

    if (!goal_name || !target_amount) {
      return res.status(400).json({ error: 'Goal name and target amount are required.' });
    }

    const result = await pool.query(
      `INSERT INTO goals (user_id, goal_name, target_amount, saved_amount, deadline)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, goal_name, parseFloat(target_amount), parseFloat(saved_amount), deadline || null]
    );

    res.status(201).json({ goal: result.rows[0] });
  } catch (err) {
    console.error('Create goal error:', err);
    res.status(500).json({ error: 'Failed to create goal.' });
  }
};

exports.updateGoal = async (req, res) => {
  try {
    const { id } = req.params;
    const { goal_name, target_amount, saved_amount, deadline } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `UPDATE goals SET
         goal_name = COALESCE($1, goal_name),
         target_amount = COALESCE($2, target_amount),
         saved_amount = COALESCE($3, saved_amount),
         deadline = COALESCE($4, deadline)
       WHERE id = $5 AND user_id = $6 RETURNING *`,
      [goal_name, target_amount, saved_amount, deadline, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Goal not found.' });
    }

    res.json({ goal: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update goal.' });
  }
};

exports.deleteGoal = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM goals WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Goal not found.' });
    }
    res.json({ message: 'Goal deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete goal.' });
  }
};
