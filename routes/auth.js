const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
require('dotenv').config();

// ── SIGN UP ──────────────────────────────────────────────────────────────────
router.post('/signup', async (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password)
        return res.status(400).json({ error: 'All fields are required.' });

    try {
        // Check if email already exists
        db.query('SELECT id FROM task_users WHERE email = ?', [email], async (err, results) => {
            if (err) return res.status(500).json({ error: 'Database error.' });
            if (results.length > 0)
                return res.status(409).json({ error: 'Email already registered.' });

            const hashedPassword = await bcrypt.hash(password, 10);
            db.query(
                'INSERT INTO task_users (username, email, password_hash) VALUES (?, ?, ?)',
                [username, email, hashedPassword],
                (err, result) => {
                    if (err) return res.status(500).json({ error: 'Failed to create user.' });
                    const token = jwt.sign(
                        { id: result.insertId, username, email },
                        process.env.JWT_SECRET,
                        { expiresIn: '7d' }
                    );
                    res.status(201).json({ token, user: { id: result.insertId, username, email } });
                }
            );
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// ── LOG IN ───────────────────────────────────────────────────────────────────
router.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password)
        return res.status(400).json({ error: 'Email and password are required.' });

    db.query('SELECT * FROM task_users WHERE email = ?', [email], async (err, results) => {
        if (err) return res.status(500).json({ error: 'Database error.' });
        if (results.length === 0)
            return res.status(401).json({ error: 'Invalid credentials.' });

        const user = results[0];
        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) return res.status(401).json({ error: 'Invalid credentials.' });

        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
    });
});

module.exports = router;
