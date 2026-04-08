const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Get all contacts with balance summary
router.get('/', auth, (req, res) => {
  const contacts = db.prepare(`
    SELECT 
      c.*,
      COALESCE(SUM(t.total_price), 0) as total_billed,
      COALESCE(SUM(t.amount_paid), 0) as total_paid,
      COALESCE(SUM(t.total_price), 0) - COALESCE(SUM(t.amount_paid), 0) as balance_due,
      COUNT(t.id) as transaction_count
    FROM contacts c
    LEFT JOIN transactions t ON t.contact_id = c.id
    WHERE c.user_id = ?
    GROUP BY c.id
    ORDER BY c.created_at DESC
  `).all(req.user.id);
  res.json(contacts);
});

// Get single contact with full transaction history
router.get('/:id', auth, (req, res) => {
  const contact = db.prepare('SELECT * FROM contacts WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });

  const transactions = db.prepare(`
    SELECT 
      t.*,
      i.name as item_name,
      i.unit,
      i.category
    FROM transactions t
    JOIN items i ON i.id = t.item_id
    WHERE t.contact_id = ? AND t.user_id = ?
    ORDER BY t.date DESC
  `).all(req.params.id, req.user.id);

  const summary = db.prepare(`
    SELECT 
      COALESCE(SUM(total_price), 0) as total_billed,
      COALESCE(SUM(amount_paid), 0) as total_paid,
      COALESCE(SUM(total_price), 0) - COALESCE(SUM(amount_paid), 0) as balance_due
    FROM transactions WHERE contact_id = ? AND user_id = ?
  `).get(req.params.id, req.user.id);

  res.json({ contact, transactions, summary });
});

// Create contact
router.post('/', auth, (req, res) => {
  const { name, type, phone, email, address, notes } = req.body;
  const stmt = db.prepare(`
    INSERT INTO contacts (user_id, name, type, phone, email, address, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(req.user.id, name, type || 'Customer', phone || '', email || '', address || '', notes || '');
  res.json({ id: info.lastInsertRowid, name, type });
});

// Update contact
router.put('/:id', auth, (req, res) => {
  const { name, type, phone, email, address, notes } = req.body;
  db.prepare(`
    UPDATE contacts SET name=?, type=?, phone=?, email=?, address=?, notes=? WHERE id=? AND user_id=?
  `).run(name, type, phone, email, address, notes, req.params.id, req.user.id);
  res.json({ message: 'Contact updated' });
});

// Delete contact
router.delete('/:id', auth, (req, res) => {
  try {
    const txCount = db.prepare('SELECT COUNT(*) as count FROM transactions WHERE contact_id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (txCount.count > 0) {
      return res.status(400).json({ error: 'Cannot delete contact because they are linked to existing transactions.' });
    }
    
    db.prepare('DELETE FROM contacts WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ message: 'Contact deleted' });
  } catch (err) {
    console.error("Contact delete error:", err.message);
    res.status(400).json({ error: `Could not delete contact: ${err.message}` });
  }
});

// Record a payment against a contact
router.post('/:id/payments', auth, (req, res) => {
  const { transaction_id, amount, note } = req.body;
  const contact_id = req.params.id;

  // Insert into payments log
  db.prepare(`
    INSERT INTO payments (user_id, contact_id, transaction_id, amount, note) VALUES (?, ?, ?, ?, ?)
  `).run(req.user.id, contact_id, transaction_id || null, amount, note || '');

  // Update the amount_paid on the specific transaction if provided
  if (transaction_id) {
    db.prepare(`
      UPDATE transactions 
      SET amount_paid = MIN(total_price, amount_paid + ?)
      WHERE id = ? AND contact_id = ? AND user_id = ?
    `).run(amount, transaction_id, contact_id, req.user.id);
  } else {
    // Apply to oldest unpaid transaction first
    const unpaid = db.prepare(`
      SELECT id, total_price, amount_paid FROM transactions 
      WHERE contact_id = ? AND user_id = ? AND amount_paid < total_price
      ORDER BY date ASC LIMIT 1
    `).get(contact_id, req.user.id);
    if (unpaid) {
      db.prepare(`
        UPDATE transactions 
        SET amount_paid = MIN(total_price, amount_paid + ?)
        WHERE id = ? AND user_id = ?
      `).run(amount, unpaid.id, req.user.id);
    }
  }

  res.json({ message: 'Payment recorded' });
});

module.exports = router;
