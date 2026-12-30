import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, key] = String(stored || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function normalizeCpf(cpf) {
  return String(cpf || '').replace(/\D/g, '');
}

export function createId(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

let adapter = null;

export async function initDb() {
  const client = (process.env.DB_CLIENT || (process.env.DB_HOST ? 'mysql' : 'sqlite')).toLowerCase();

  if (client === 'mysql') {
    const mysql = await import('mysql2/promise');
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: false,
    });

    adapter = {
      type: 'mysql',
      async query(sql, params = []) {
        const [rows] = await pool.execute(sql, params);
        return rows;
      },
      async get(sql, params = []) {
        const [rows] = await pool.execute(sql, params);
        return rows[0] || null;
      },
      async run(sql, params = []) {
        const [result] = await pool.execute(sql, params);
        return result;
      },
    };

    const schemaSql = fs.readFileSync(path.join(rootDir, 'schema.mysql.sql'), 'utf8');
    const statements = schemaSql
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('--'));
    for (const stmt of statements) {
      await adapter.run(stmt);
    }
    console.log('[DB] Conectado ao MySQL (Hostinger/remoto).');
  } else {
    const { DatabaseSync } = await import('node:sqlite');
    const dataDir = path.join(rootDir, 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    const dbPath = path.join(dataDir, 'lista_compras.db');
    const sqlite = new DatabaseSync(dbPath);
    sqlite.exec('PRAGMA foreign_keys = ON;');
    sqlite.exec('PRAGMA journal_mode = WAL;');

    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        cpf TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        is_admin INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS shopping_lists (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS list_shares (
        id TEXT PRIMARY KEY,
        list_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        UNIQUE(list_id, user_id),
        FOREIGN KEY (list_id) REFERENCES shopping_lists(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        list_id TEXT NOT NULL,
        name TEXT NOT NULL,
        icon TEXT NOT NULL DEFAULT '🛒',
        order_index INTEGER NOT NULL DEFAULT 0,
        is_expanded INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (list_id) REFERENCES shopping_lists(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY,
        list_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        name TEXT NOT NULL,
        quantity REAL NOT NULL DEFAULT 1,
        unit TEXT NOT NULL DEFAULT 'un',
        price REAL NOT NULL DEFAULT 0,
        is_completed INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (list_id) REFERENCES shopping_lists(id) ON DELETE CASCADE,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS item_templates (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        default_unit TEXT NOT NULL DEFAULT 'un',
        default_price REAL NOT NULL DEFAULT 0,
        category_name TEXT NOT NULL DEFAULT 'Geral',
        category_icon TEXT NOT NULL DEFAULT '🛒',
        usage_count INTEGER NOT NULL DEFAULT 1,
        last_used_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    adapter = {
      type: 'sqlite',
      async query(sql, params = []) {
        return sqlite.prepare(sql).all(...params);
      },
      async get(sql, params = []) {
        return sqlite.prepare(sql).get(...params) || null;
      },
      async run(sql, params = []) {
        return sqlite.prepare(sql).run(...params);
      },
    };
    console.log(`[DB] Conectado ao SQLite local (${dbPath}).`);
  }

  await seedDefaultAdmin();
  return adapter;
}

export function getDb() {
  if (!adapter) throw new Error('Database not initialized');
  return adapter;
}

async function seedDefaultAdmin() {
  const db = getDb();
  const adminCpf = normalizeCpf(process.env.DEFAULT_ADMIN_CPF || '00000000000');
  const adminName = process.env.DEFAULT_ADMIN_NAME || 'Administrador';
  const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';

  const existing = await db.get('SELECT id FROM users WHERE cpf = ?', [adminCpf]);
  if (existing) return;

  const adminId = 'user-admin';
  const now = Date.now();
  await db.run(
    'INSERT INTO users (id, name, cpf, password_hash, is_admin, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [adminId, adminName, adminCpf, hashPassword(adminPassword), 1, now]
  );

  // Seed initial sample list for the admin so the app isn't empty on first login
  const listId = 'list-inicial';
  await db.run(
    'INSERT INTO shopping_lists (id, owner_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    [listId, adminId, 'Supermercado Semanal', now, now]
  );

  const cats = [
    { id: 'cat-1', name: 'Hortifrúti', icon: '🍎', orderIndex: 0 },
    { id: 'cat-2', name: 'Açougue & Peixaria', icon: '🥩', orderIndex: 1 },
    { id: 'cat-3', name: 'Padaria & Grãos', icon: '🍞', orderIndex: 2 },
    { id: 'cat-4', name: 'Limpeza & Higiene', icon: '🧼', orderIndex: 3 },
  ];
  for (const c of cats) {
    await db.run(
      'INSERT INTO categories (id, list_id, name, icon, order_index, is_expanded) VALUES (?, ?, ?, ?, ?, ?)',
      [c.id, listId, c.name, c.icon, c.orderIndex, 1]
    );
  }

  const sampleItems = [
    { id: 'item-1', cat: 'cat-1', name: 'Maçã Gala', qty: 2, unit: 'kg', price: 8.5, done: 0 },
    { id: 'item-2', cat: 'cat-1', name: 'Banana Prata', qty: 1, unit: 'kg', price: 6.0, done: 1 },
    { id: 'item-3', cat: 'cat-2', name: 'Peito de Frango', qty: 1.5, unit: 'kg', price: 22.0, done: 0 },
    { id: 'item-4', cat: 'cat-3', name: 'Pão Francês', qty: 8, unit: 'un', price: 1.2, done: 0 },
    { id: 'item-5', cat: 'cat-4', name: 'Detergente Neutro', qty: 2, unit: 'un', price: 2.9, done: 1 },
  ];
  for (const it of sampleItems) {
    await db.run(
      'INSERT INTO items (id, list_id, category_id, name, quantity, unit, price, is_completed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [it.id, listId, it.cat, it.name, it.qty, it.unit, it.price, it.done, now, now]
    );
  }

  console.log(`[DB] Admin padrão criado -> CPF: ${adminCpf} | Senha: ${adminPassword}`);
}
