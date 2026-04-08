const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Get all categories
router.get('/', auth, (req, res) => {
  const categories = db.prepare('SELECT * FROM categories').all();
  res.json(categories);
});

// Add category
router.post('/', auth, (req, res) => {
  const { name, unit } = req.body;
  try {
    const stmt = db.prepare('INSERT INTO categories (name, unit) VALUES (?, ?)');
    const info = stmt.run(name, unit || 'Sqft');
    res.json({ id: info.lastInsertRowid, name, unit: unit || 'Sqft' });
  } catch (err) {
    res.status(400).json({ error: 'Category already exists or invalid data' });
  }
});

// Delete category
router.delete('/:id', auth, (req, res) => {
  try {
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(400).json({ error: 'Cannot delete category that is in use' });
  }
});

module.exports = router;
