const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Get all items
router.get('/', auth, (req, res) => {
  const items = db.prepare('SELECT * FROM items WHERE user_id = ?').all(req.user.id);
  res.json(items);
});

// Add item
router.post('/', auth, (req, res) => {
  try {
    const { name, category, unit, sqft_per_unit, thickness, finish, stock_quantity, purchase_price_per_unit, selling_price_per_unit, tax_rate, tax_type, discount_rate, discount_type, dimensions, length, width } = req.body;
    
    if (!name || !purchase_price_per_unit || !selling_price_per_unit) {
      return res.status(400).json({ error: "Name, Purchase Price, and Selling Price are required." });
    }

    if (stock_quantity < 0 || purchase_price_per_unit < 0 || selling_price_per_unit < 0 || tax_rate < 0 || discount_rate < 0) {
      return res.status(400).json({ error: "Numeric values (stock, price, tax, discount) cannot be negative." });
    }

    const stmt = db.prepare(`
      INSERT INTO items (user_id, name, category, unit, sqft_per_unit, thickness, finish, stock_quantity, purchase_price_per_unit, selling_price_per_unit, tax_rate, tax_type, discount_rate, discount_type, dimensions, length, width)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const info = stmt.run(req.user.id, name, category, unit, sqft_per_unit || null, thickness || '', finish || '', stock_quantity || 0, purchase_price_per_unit, selling_price_per_unit, tax_rate || 0, tax_type || 'Percent', discount_rate || 0, discount_type || 'Percent', dimensions || '', length || null, width || null);
    res.json({ id: info.lastInsertRowid });
  } catch (err) {
    console.error("Item creation error:", err.message);
    res.status(400).json({ error: `Could not save item: ${err.message}` });
  }
});

// Update item
router.put('/:id', auth, (req, res) => {
  try {
    const { name, category, unit, sqft_per_unit, thickness, finish, stock_quantity, purchase_price_per_unit, selling_price_per_unit, tax_rate, tax_type, discount_rate, discount_type, dimensions, length, width } = req.body;
    
    if (stock_quantity < 0 || purchase_price_per_unit < 0 || selling_price_per_unit < 0 || tax_rate < 0 || discount_rate < 0) {
      return res.status(400).json({ error: "Numeric values (stock, price, tax, discount) cannot be negative." });
    }

    const stmt = db.prepare(`
      UPDATE items SET name=?, category=?, unit=?, sqft_per_unit=?, thickness=?, finish=?, stock_quantity=?, purchase_price_per_unit=?, selling_price_per_unit=?, tax_rate=?, tax_type=?, discount_rate=?, discount_type=?, dimensions=?, length=?, width=?
      WHERE id=? AND user_id=?
    `);
    
    stmt.run(name, category, unit, sqft_per_unit || null, thickness || '', finish || '', stock_quantity || 0, purchase_price_per_unit, selling_price_per_unit, tax_rate || 0, tax_type || 'Percent', discount_rate || 0, discount_type || 'Percent', dimensions || '', length || null, width || null, req.params.id, req.user.id);
    res.json({ message: 'Item updated' });
  } catch (err) {
    console.error("Item update error:", err.message);
    res.status(400).json({ error: `Could not update item: ${err.message}` });
  }
});

// Delete item
router.delete('/:id', auth, (req, res) => {
  try {
    const txCount = db.prepare('SELECT COUNT(*) as count FROM transactions WHERE item_id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (txCount.count > 0) {
      return res.status(400).json({ error: 'Cannot delete item because it has associated transactions.' });
    }
    
    db.prepare('DELETE FROM items WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ message: 'Item deleted' });
  } catch (err) {
    console.error("Item delete error:", err.message);
    res.status(400).json({ error: `Could not delete item: ${err.message}` });
  }
});

module.exports = router;
