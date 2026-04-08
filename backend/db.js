const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'database.sqlite'));

// Create Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user'
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- Tiles, Marble, Granite
    unit TEXT NOT NULL, -- Box, Sqft
    sqft_per_unit REAL, -- For Tiles (Sqft per Box), null for Marble/Granite
    thickness TEXT,
    finish TEXT,
    stock_quantity REAL DEFAULT 0, -- Boxes for Tiles, Sqft for Marble/Granite
    dimensions TEXT,
    length REAL,
    width REAL,
    purchase_price_per_unit REAL NOT NULL,
    selling_price_per_unit REAL NOT NULL,
    tax_rate REAL DEFAULT 0,
    tax_type TEXT DEFAULT 'Percent',
    discount_rate REAL DEFAULT 0,
    discount_type TEXT DEFAULT 'Percent'
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    unit TEXT DEFAULT 'Sqft'
  );

  -- Internal Pre-population if empty
  INSERT OR IGNORE INTO categories (name, unit) VALUES ('Tiles', 'Box'), ('Marble', 'Sqft'), ('Granite', 'Sqft');

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'Customer', -- Customer or Supplier
    phone TEXT,
    email TEXT,
    address TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    contact_id INTEGER,  -- Optional: linked customer/supplier
    type TEXT NOT NULL, -- Purchase, Sale
    quantity REAL NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    amount_paid REAL DEFAULT 0,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    tax_type TEXT DEFAULT 'Percent',
    discount_rate REAL DEFAULT 0,
    discount_type TEXT DEFAULT 'Percent',
    FOREIGN KEY (item_id) REFERENCES items(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (contact_id) REFERENCES contacts(id)
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    contact_id INTEGER NOT NULL,
    transaction_id INTEGER,
    amount REAL NOT NULL,
    note TEXT,
    date DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

try {
  db.exec("ALTER TABLE items ADD COLUMN dimensions TEXT");
} catch(e) {}
try {
  db.exec("ALTER TABLE items ADD COLUMN length REAL");
} catch(e) {}
try {
  db.exec("ALTER TABLE items ADD COLUMN width REAL");
} catch(e) {}
try {
  db.exec("ALTER TABLE transactions ADD COLUMN other_taxes REAL DEFAULT 0");
} catch(e) {}
try {
  db.exec("ALTER TABLE items ADD COLUMN tax_type TEXT DEFAULT 'Percent'");
} catch(e) {}
try {
  db.exec("ALTER TABLE transactions ADD COLUMN tax_type TEXT DEFAULT 'Percent'");
} catch(e) {}
try {
  db.exec("ALTER TABLE items ADD COLUMN discount_type TEXT DEFAULT 'Percent'");
} catch(e) {}
try {
  db.exec("ALTER TABLE transactions ADD COLUMN discount_type TEXT DEFAULT 'Percent'");
} catch(e) {}
try {
  db.exec("ALTER TABLE transactions ADD COLUMN discount_rate REAL DEFAULT 0");
} catch(e) {}
try {
  db.exec("ALTER TABLE transactions ADD COLUMN tax_rate REAL DEFAULT 0");
} catch(e) {}

module.exports = db;
