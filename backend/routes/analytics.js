const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Helper: get SQLite date filter string based on range param
function getDateFilter(range) {
  switch (range) {
    case 'week':  return "date >= date('now', '-7 days')";
    case 'year':  return "date >= date('now', '-365 days')";
    case 'month':
    default:      return "date >= date('now', '-30 days')";
  }
}

// Get summary stats (supports ?range=week|month|year)
router.get('/stats', auth, (req, res) => {
  const dateFilter = getDateFilter(req.query.range);

  const sales = db.prepare(`SELECT COALESCE(SUM(total_price), 0) as total FROM transactions WHERE type='Sale' AND user_id=? AND ${dateFilter}`).get(req.user.id)?.total || 0;
  const purchases = db.prepare(`SELECT COALESCE(SUM(total_price), 0) as total FROM transactions WHERE type='Purchase' AND user_id=? AND ${dateFilter}`).get(req.user.id)?.total || 0;
  const otherTaxes = db.prepare(`SELECT COALESCE(SUM(other_taxes), 0) as total FROM transactions WHERE user_id=? AND ${dateFilter}`).get(req.user.id)?.total || 0;
  const stock = db.prepare("SELECT COUNT(*) as total FROM items WHERE stock_quantity > 0 AND user_id=?").get(req.user.id)?.total || 0;

  // Category-wise stock distribution
  const categories = db.prepare("SELECT category, COUNT(*) as count FROM items WHERE user_id=? GROUP BY category").all(req.user.id);

  // Low stock items (stock_quantity <= 5)
  const lowStockItems = db.prepare(`
    SELECT id, name, category, unit, stock_quantity 
    FROM items 
    WHERE user_id=? AND stock_quantity <= 5 
    ORDER BY stock_quantity ASC
  `).all(req.user.id);

  res.json({
    totalSales: sales,
    totalPurchases: purchases,
    totalOtherTaxes: otherTaxes,
    netProfit: sales - purchases,
    totalStockCount: stock,
    categories,
    lowStockItems,
  });
});

// Time-series chart data (supports ?range=week|month|year)
router.get('/charts', auth, (req, res) => {
  const dateFilter = getDateFilter(req.query.range);

  const salesData = db.prepare(`
    SELECT date(date) as day, SUM(total_price) as total
    FROM transactions 
    WHERE type='Sale' AND user_id=? AND ${dateFilter}
    GROUP BY day
    ORDER BY day ASC
  `).all(req.user.id);

  const purchaseData = db.prepare(`
    SELECT date(date) as day, SUM(total_price) as total
    FROM transactions 
    WHERE type='Purchase' AND user_id=? AND ${dateFilter}
    GROUP BY day
    ORDER BY day ASC
  `).all(req.user.id);

  res.json({ sales: salesData, purchases: purchaseData });
});

// Monthly profit breakdown (last 6 months)
router.get('/monthly', auth, (req, res) => {
  const salesByMonth = db.prepare(`
    SELECT strftime('%Y-%m', date) as month, COALESCE(SUM(total_price), 0) as total
    FROM transactions
    WHERE type='Sale' AND user_id=? AND date >= date('now', '-6 months')
    GROUP BY month
    ORDER BY month ASC
  `).all(req.user.id);

  const purchasesByMonth = db.prepare(`
    SELECT strftime('%Y-%m', date) as month, COALESCE(SUM(total_price), 0) as total
    FROM transactions
    WHERE type='Purchase' AND user_id=? AND date >= date('now', '-6 months')
    GROUP BY month
    ORDER BY month ASC
  `).all(req.user.id);

  // Build unified month list
  const monthsSet = new Set([
    ...salesByMonth.map(r => r.month),
    ...purchasesByMonth.map(r => r.month),
  ]);
  const months = Array.from(monthsSet).sort();

  const result = months.map(month => {
    const sale = salesByMonth.find(s => s.month === month)?.total || 0;
    const purchase = purchasesByMonth.find(p => p.month === month)?.total || 0;
    const profit = sale - purchase;
    const margin = sale > 0 ? ((profit / sale) * 100).toFixed(1) : 0;
    return { month, sales: sale, purchases: purchase, profit, margin: parseFloat(margin) };
  });

  res.json(result);
});

// Stock turnover: ratio = sold_qty / avg_stock per item
router.get('/turnover', auth, (req, res) => {
  const turnover = db.prepare(`
    SELECT 
      i.name,
      i.category,
      i.stock_quantity as current_stock,
      COALESCE(SUM(CASE WHEN t.type='Sale' THEN t.quantity ELSE 0 END), 0) as sold_qty
    FROM items i
    LEFT JOIN transactions t ON t.item_id = i.id AND t.user_id = i.user_id
    WHERE i.user_id=?
    GROUP BY i.id
    ORDER BY sold_qty DESC
    LIMIT 6
  `).all(req.user.id);

  res.json(turnover);
});

module.exports = router;
