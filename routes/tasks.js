const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/authMiddleware');

// All task routes are protected
router.use(authMiddleware);

// ── GET ALL TASKS (with filters) ─────────────────────────────────────────────
router.get('/', (req, res) => {
    const userId = req.user.id;
    const { status, priority, category } = req.query;

    let query = 'SELECT * FROM tasks WHERE user_id = ?';
    const params = [userId];

    if (status && ['pending', 'completed'].includes(status)) {
        query += ' AND status = ?';
        params.push(status);
    }
    if (priority && ['high', 'medium', 'low'].includes(priority)) {
        query += ' AND priority = ?';
        params.push(priority);
    }
    if (category) {
        query += ' AND category = ?';
        params.push(category);
    }

    query += ' ORDER BY FIELD(priority, "high", "medium", "low"), due_date ASC';

    db.query(query, params, (err, results) => {
        if (err) return res.status(500).json({ error: 'Failed to fetch tasks.' });
        res.json(results);
    });
});

// ── GET DISTINCT CATEGORIES ──────────────────────────────────────────────────
router.get('/categories', (req, res) => {
    db.query(
        'SELECT DISTINCT category FROM tasks WHERE user_id = ? AND category IS NOT NULL AND category != ""',
        [req.user.id],
        (err, results) => {
            if (err) return res.status(500).json({ error: 'Failed to fetch categories.' });
            res.json(results.map(r => r.category));
        }
    );
});

// ── CREATE TASK ───────────────────────────────────────────────────────────────
router.post('/', (req, res) => {
    const { title, description, due_date, status, category, priority } = req.body;
    if (!title) return res.status(400).json({ error: 'Task title is required.' });

    const taskStatus = status || 'pending';
    const taskPriority = priority || 'medium';

    db.query(
        `INSERT INTO tasks (user_id, title, description, due_date, status, category, priority)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, title, description || null, due_date || null, taskStatus, category || null, taskPriority],
        (err, result) => {
            if (err) return res.status(500).json({ error: 'Failed to create task.' });
            db.query('SELECT * FROM tasks WHERE id = ?', [result.insertId], (err, rows) => {
                if (err) return res.status(500).json({ error: 'Task created but fetch failed.' });
                res.status(201).json(rows[0]);
            });
        }
    );
});

// ── UPDATE TASK ───────────────────────────────────────────────────────────────
router.put('/:id', (req, res) => {
    const { title, description, due_date, status, category, priority } = req.body;
    const taskId = req.params.id;
    const userId = req.user.id;

    // Verify ownership
    db.query('SELECT id FROM tasks WHERE id = ? AND user_id = ?', [taskId, userId], (err, results) => {
        if (err) return res.status(500).json({ error: 'Database error.' });
        if (results.length === 0) return res.status(404).json({ error: 'Task not found.' });

        const fields = [];
        const values = [];

        if (title !== undefined)       { fields.push('title = ?');       values.push(title); }
        if (description !== undefined) { fields.push('description = ?'); values.push(description); }
        if (due_date !== undefined)    { fields.push('due_date = ?');    values.push(due_date); }
        if (status !== undefined)      { fields.push('status = ?');      values.push(status); }
        if (category !== undefined)    { fields.push('category = ?');    values.push(category); }
        if (priority !== undefined)    { fields.push('priority = ?');    values.push(priority); }

        if (fields.length === 0) return res.status(400).json({ error: 'No fields to update.' });

        fields.push('updated_at = NOW()');
        values.push(taskId);

        db.query(
            `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`,
            values,
            (err) => {
                if (err) return res.status(500).json({ error: 'Failed to update task.' });
                db.query('SELECT * FROM tasks WHERE id = ?', [taskId], (err, rows) => {
                    if (err) return res.status(500).json({ error: 'Update succeeded but fetch failed.' });
                    res.json(rows[0]);
                });
            }
        );
    });
});

// ── DELETE TASK ───────────────────────────────────────────────────────────────
router.delete('/:id', (req, res) => {
    const taskId = req.params.id;
    const userId = req.user.id;

    db.query(
        'DELETE FROM tasks WHERE id = ? AND user_id = ?',
        [taskId, userId],
        (err, result) => {
            if (err) return res.status(500).json({ error: 'Failed to delete task.' });
            if (result.affectedRows === 0)
                return res.status(404).json({ error: 'Task not found.' });
            res.json({ message: 'Task deleted successfully.' });
        }
    );
});

module.exports = router;
