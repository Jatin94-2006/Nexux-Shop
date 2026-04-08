const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Get all transactions (with optional contact name)
router.get('/', auth, (req, res) => {
  const transactions = db.prepare(`
    SELECT t.*, i.name as item_name, u.username as recorder,
           c.name as contact_name, c.type as contact_type
    FROM transactions t
    JOIN items i ON t.item_id = i.id
    JOIN users u ON t.user_id = u.id
    LEFT JOIN contacts c ON t.contact_id = c.id
    WHERE t.user_id = ?
    ORDER BY t.date DESC
  `).all(req.user.id);
  res.json(transactions);
});

// Record transaction
router.post('/', auth, (req, res) => {
  const { item_id, type, quantity, unit_price, total_price, contact_id, amount_paid, other_taxes, tax_type, tax_rate, discount_rate, discount_type } = req.body;
  
  if (!item_id || !type || !quantity || !unit_price || !total_price) {
    return res.status(400).json({ error: 'Missing required transaction fields' });
  }

  if (quantity <= 0 || unit_price < 0 || total_price < 0 || (amount_paid && amount_paid < 0) || (other_taxes && other_taxes < 0) || (tax_rate && tax_rate < 0)) {
    return res.status(400).json({ error: 'Quantity must be positive and prices/taxes cannot be negative.' });
  }

  // Update item stock (and ensure item belongs to user)
  const item = db.prepare('SELECT stock_quantity FROM items WHERE id = ? AND user_id = ?').get(item_id, req.user.id);
  if (!item) return res.status(404).json({ error: 'Item not found in your inventory' });

  let newStock = item.stock_quantity;
  if (type === 'Sale') {
    if (item.stock_quantity < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }
    newStock -= quantity;
  } else if (type === 'Purchase') {
    newStock += quantity;
  }

  const insertTransaction = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO transactions (item_id, user_id, contact_id, type, quantity, unit_price, total_price, amount_paid, other_taxes, tax_type, tax_rate, discount_rate, discount_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      item_id,
      req.user.id,
      contact_id || null,
      type,
      quantity,
      unit_price,
      total_price,
      amount_paid || 0,
      other_taxes || 0,
      tax_type || 'Percent',
      tax_rate || 0,
      discount_rate || 0,
      discount_type || 'Percent'
    );

    db.prepare('UPDATE items SET stock_quantity = ? WHERE id = ? AND user_id = ?').run(newStock, item_id, req.user.id);
    return result;
  });

  try {
    const result = insertTransaction();
    res.json({ message: 'Transaction recorded successfully', newStock, id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record transaction' });
  }
});

// Purge All Transactions
router.delete('/all', auth, (req, res) => {
  try {
    const purge = db.transaction(() => {
      // 1. Delete all payments associated with user
      db.prepare('DELETE FROM payments WHERE user_id = ?').run(req.user.id);

      // 2. Delete all transactions associated with user
      db.prepare('DELETE FROM transactions WHERE user_id = ?').run(req.user.id);
    });

    purge();
    res.json({ message: 'All transactions and payments have been purged.' });
  } catch (err) {
    console.error('Purge error:', err.message);
    res.status(500).json({ error: 'Failed to purge transaction history' });
  }
});

// Delete transaction with stock reversal
router.delete('/:id', auth, (req, res) => {
  const { id } = req.params;
  
  try {
    const transaction = db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!transaction) return res.status(404).json({ error: 'Transaction not found' });

    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(transaction.item_id);
    if (!item) return res.status(404).json({ error: 'Associated item not found' });

    let newStock = item.stock_quantity;
    if (transaction.type === 'Sale') {
      newStock += transaction.quantity;
    } else if (transaction.type === 'Purchase') {
      newStock -= transaction.quantity;
      if (newStock < 0) {
        return res.status(400).json({ 
          error: `Cannot delete this purchase. It would result in negative stock (${newStock.toFixed(4)} ${item.unit}s). You have already sold some of these items.` 
        });
      }
    }

    const deleteTx = db.transaction(() => {
      // 1. Revert Stock
      db.prepare('UPDATE items SET stock_quantity = ? WHERE id = ?').run(newStock, item.id);
      
      // 2. Delete linked payments
      db.prepare('DELETE FROM payments WHERE transaction_id = ? AND user_id = ?').run(id, req.user.id);
      
      // 3. Delete the transaction
      db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?').run(id, req.user.id);
    });

    deleteTx();
    res.json({ message: 'Transaction deleted and stock reverted', newStock });
  } catch (err) {
    console.error('Delete transaction error:', err.message);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

module.exports = router;
