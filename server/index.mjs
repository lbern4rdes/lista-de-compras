import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createId,
  getDb,
  hashPassword,
  initDb,
  normalizeCpf,
  verifyPassword,
} from './db.mjs';
import { adminMiddleware, authMiddleware, signToken } from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// === REALTIME SSE HUB ===
/** @type {Map<string, Set<import('express').Response>>} */
const sseClients = new Map();

function addSseClient(userId, res) {
  if (!sseClients.has(userId)) sseClients.set(userId, new Set());
  sseClients.get(userId).add(res);
}

function removeSseClient(userId, res) {
  const set = sseClients.get(userId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) sseClients.delete(userId);
}

function notifyUsers(userIds, payload) {
  const unique = new Set(userIds.filter(Boolean));
  const data = `event: sync\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const uid of unique) {
    const clients = sseClients.get(uid);
    if (!clients) continue;
    for (const res of clients) {
      try {
        res.write(data);
      } catch {
        // Ignore broken pipes
      }
    }
  }
}

async function getListMemberIds(listId) {
  const db = getDb();
  const list = await db.get('SELECT owner_id FROM shopping_lists WHERE id = ?', [listId]);
  if (!list) return [];
  const shares = await db.query('SELECT user_id FROM list_shares WHERE list_id = ?', [listId]);
  return [list.owner_id, ...shares.map((s) => s.user_id)];
}

async function assertListAccess(listId, userId, requireOwner = false) {
  const db = getDb();
  const list = await db.get('SELECT * FROM shopping_lists WHERE id = ?', [listId]);
  if (!list) return { ok: false, status: 404, error: 'Lista não encontrada.' };
  const isOwner = list.owner_id === userId;
  if (isOwner) return { ok: true, list, isOwner: true };
  if (requireOwner) {
    return { ok: false, status: 403, error: 'Apenas o dono da lista pode realizar esta ação.' };
  }
  const share = await db.get('SELECT id FROM list_shares WHERE list_id = ? AND user_id = ?', [
    listId,
    userId,
  ]);
  if (!share) return { ok: false, status: 403, error: 'Você não tem acesso a esta lista.' };
  return { ok: true, list, isOwner: false };
}

// === HEALTH ===
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, db: getDb().type });
});

// === AUTH ===
app.post('/api/auth/login', async (req, res) => {
  try {
    const cpf = normalizeCpf(req.body?.cpf);
    const password = String(req.body?.password || '');

    if (cpf.length !== 11 || !password) {
      return res.status(400).json({ error: 'Informe um CPF válido (11 dígitos) e a senha.' });
    }

    const db = getDb();
    const user = await db.get('SELECT * FROM users WHERE cpf = ?', [cpf]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'CPF ou senha inválidos.' });
    }

    const token = signToken({ userId: user.id });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        cpf: user.cpf,
        isAdmin: Boolean(user.is_admin),
        createdAt: Number(user.created_at),
      },
    });
  } catch (err) {
    console.error('[LOGIN ERROR]', err);
    res.status(500).json({ error: 'Erro interno ao fazer login.' });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// === REALTIME EVENTS (SSE) ===
app.get('/api/events', authMiddleware, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const userId = req.user.id;
  addSseClient(userId, res);
  res.write(`event: connected\ndata: ${JSON.stringify({ userId })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      // ignore
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeSseClient(userId, res);
  });
});

// === USERS & ADMIN ===
app.get('/api/users', authMiddleware, async (req, res) => {
  try {
    const db = getDb();
    const rows = await db.query(
      'SELECT id, name, cpf, is_admin, created_at FROM users ORDER BY created_at ASC'
    );
    res.json({
      users: rows.map((u) => ({
        id: u.id,
        name: u.name,
        cpf: u.cpf,
        isAdmin: Boolean(u.is_admin),
        createdAt: Number(u.created_at),
      })),
    });
  } catch (err) {
    console.error('[GET USERS]', err);
    res.status(500).json({ error: 'Erro ao listar usuários.' });
  }
});

app.post('/api/admin/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const cpf = normalizeCpf(req.body?.cpf);
    const password = String(req.body?.password || '');
    const isAdmin = Boolean(req.body?.isAdmin);

    if (!name) return res.status(400).json({ error: 'Informe o nome do usuário.' });
    if (cpf.length !== 11) return res.status(400).json({ error: 'CPF deve conter 11 dígitos.' });
    if (password.length < 4) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 4 caracteres.' });
    }

    const db = getDb();
    const existing = await db.get('SELECT id FROM users WHERE cpf = ?', [cpf]);
    if (existing) {
      return res.status(409).json({ error: 'Já existe um usuário cadastrado com este CPF.' });
    }

    const id = createId('user');
    const now = Date.now();
    await db.run(
      'INSERT INTO users (id, name, cpf, password_hash, is_admin, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, cpf, hashPassword(password), isAdmin ? 1 : 0, now]
    );

    res.status(201).json({
      user: { id, name, cpf, isAdmin, createdAt: now },
    });
  } catch (err) {
    console.error('[CREATE USER]', err);
    res.status(500).json({ error: 'Erro ao cadastrar usuário.' });
  }
});

app.delete('/api/admin/users/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'Você não pode excluir seu próprio usuário.' });
    }
    const db = getDb();
    await db.run('DELETE FROM users WHERE id = ?', [targetId]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE USER]', err);
    res.status(500).json({ error: 'Erro ao excluir usuário.' });
  }
});

// === FULL USER STATE ===
app.get('/api/state', authMiddleware, async (req, res) => {
  try {
    const db = getDb();
    const userId = req.user.id;

    const rawLists = await db.query(
      `SELECT DISTINCT l.id, l.owner_id, l.name, l.created_at, l.updated_at, u.name AS owner_name
       FROM shopping_lists l
       INNER JOIN users u ON u.id = l.owner_id
       LEFT JOIN list_shares s ON s.list_id = l.id
       WHERE l.owner_id = ? OR s.user_id = ?
       ORDER BY l.created_at DESC`,
      [userId, userId]
    );

    const listIds = rawLists.map((l) => l.id);
    if (listIds.length === 0) {
      return res.json({ lists: [], categories: [], items: [] });
    }

    const placeholders = listIds.map(() => '?').join(',');

    const rawShares = await db.query(
      `SELECT s.list_id, u.id, u.name, u.cpf
       FROM list_shares s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.list_id IN (${placeholders})`,
      listIds
    );

    const sharesByList = new Map();
    for (const sh of rawShares) {
      if (!sharesByList.has(sh.list_id)) sharesByList.set(sh.list_id, []);
      sharesByList.get(sh.list_id).push({ id: sh.id, name: sh.name, cpf: sh.cpf });
    }

    const rawCategories = await db.query(
      `SELECT id, list_id, name, icon, order_index, is_expanded
       FROM categories
       WHERE list_id IN (${placeholders})
       ORDER BY order_index ASC, id ASC`,
      listIds
    );

    const rawItems = await db.query(
      `SELECT id, list_id, category_id, name, quantity, unit, price, is_completed, created_at, updated_at
       FROM items
       WHERE list_id IN (${placeholders})
       ORDER BY created_at ASC`,
      listIds
    );

    res.json({
      lists: rawLists.map((l) => ({
        id: l.id,
        ownerId: l.owner_id,
        ownerName: l.owner_name,
        isOwner: l.owner_id === userId,
        name: l.name,
        createdAt: Number(l.created_at),
        updatedAt: Number(l.updated_at),
        sharedWith: sharesByList.get(l.id) || [],
      })),
      categories: rawCategories.map((c) => ({
        id: c.id,
        listId: c.list_id,
        name: c.name,
        icon: c.icon,
        orderIndex: Number(c.order_index),
        isExpanded: Boolean(c.is_expanded),
      })),
      items: rawItems.map((i) => ({
        id: i.id,
        listId: i.list_id,
        categoryId: i.category_id,
        name: i.name,
        quantity: Number(i.quantity),
        unit: i.unit,
        price: Number(i.price),
        isCompleted: Boolean(i.is_completed),
        createdAt: Number(i.created_at),
      })),
    });
  } catch (err) {
    console.error('[GET STATE]', err);
    res.status(500).json({ error: 'Erro ao carregar listas.' });
  }
});

// === LISTS CRUD ===
app.post('/api/lists', authMiddleware, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Nome da lista é obrigatório.' });
    const db = getDb();
    const id = createId('list');
    const now = Date.now();
    await db.run(
      'INSERT INTO shopping_lists (id, owner_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [id, req.user.id, name, now, now]
    );
    notifyUsers([req.user.id], { type: 'list_created', listId: id });
    res.status(201).json({
      list: {
        id,
        ownerId: req.user.id,
        ownerName: req.user.name,
        isOwner: true,
        name,
        createdAt: now,
        updatedAt: now,
        sharedWith: [],
      },
    });
  } catch (err) {
    console.error('[CREATE LIST]', err);
    res.status(500).json({ error: 'Erro ao criar lista.' });
  }
});

app.put('/api/lists/:id', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.id, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Nome da lista é obrigatório.' });
    const db = getDb();
    const now = Date.now();
    await db.run('UPDATE shopping_lists SET name = ?, updated_at = ? WHERE id = ?', [
      name,
      now,
      req.params.id,
    ]);
    const members = await getListMemberIds(req.params.id);
    notifyUsers(members, { type: 'list_updated', listId: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    console.error('[UPDATE LIST]', err);
    res.status(500).json({ error: 'Erro ao atualizar lista.' });
  }
});

app.delete('/api/lists/:id', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.id, req.user.id, true);
    if (!access.ok) return res.status(access.status).json({ error: access.error });
    const members = await getListMemberIds(req.params.id);
    const db = getDb();
    await db.run('DELETE FROM shopping_lists WHERE id = ?', [req.params.id]);
    notifyUsers(members, { type: 'list_deleted', listId: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE LIST]', err);
    res.status(500).json({ error: 'Erro ao excluir lista.' });
  }
});

// === LIST SHARES ===
app.post('/api/lists/:id/shares', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.id, req.user.id, true);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    const db = getDb();
    let targetUser = null;
    if (req.body?.userId) {
      targetUser = await db.get('SELECT id, name, cpf FROM users WHERE id = ?', [req.body.userId]);
    } else if (req.body?.cpf) {
      targetUser = await db.get('SELECT id, name, cpf FROM users WHERE cpf = ?', [
        normalizeCpf(req.body.cpf),
      ]);
    }

    if (!targetUser) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }
    if (targetUser.id === req.user.id) {
      return res.status(400).json({ error: 'Você já é o dono desta lista.' });
    }

    const existing = await db.get(
      'SELECT id FROM list_shares WHERE list_id = ? AND user_id = ?',
      [req.params.id, targetUser.id]
    );
    if (!existing) {
      await db.run(
        'INSERT INTO list_shares (id, list_id, user_id, created_at) VALUES (?, ?, ?, ?)',
        [createId('share'), req.params.id, targetUser.id, Date.now()]
      );
    }

    const members = await getListMemberIds(req.params.id);
    notifyUsers(members, { type: 'share_updated', listId: req.params.id });
    res.status(201).json({ sharedUser: targetUser });
  } catch (err) {
    console.error('[ADD SHARE]', err);
    res.status(500).json({ error: 'Erro ao compartilhar lista.' });
  }
});

app.delete('/api/lists/:id/shares/:userId', authMiddleware, async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const isSelfLeave = targetUserId === req.user.id;
    const access = await assertListAccess(req.params.id, req.user.id, !isSelfLeave);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    const membersBefore = await getListMemberIds(req.params.id);
    const db = getDb();
    await db.run('DELETE FROM list_shares WHERE list_id = ? AND user_id = ?', [
      req.params.id,
      targetUserId,
    ]);
    notifyUsers([...membersBefore, targetUserId], { type: 'share_updated', listId: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    console.error('[REMOVE SHARE]', err);
    res.status(500).json({ error: 'Erro ao remover compartilhamento.' });
  }
});

// === CATEGORIES ===
app.post('/api/lists/:listId/categories', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.listId, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    const name = String(req.body?.name || '').trim();
    const icon = String(req.body?.icon || '🛒').trim() || '🛒';
    if (!name) return res.status(400).json({ error: 'Nome da categoria é obrigatório.' });

    const db = getDb();
    const countRow = await db.get(
      'SELECT COALESCE(MAX(order_index), -1) AS max_order FROM categories WHERE list_id = ?',
      [req.params.listId]
    );
    const orderIndex = Number(countRow?.max_order ?? -1) + 1;
    const id = createId('cat');

    await db.run(
      'INSERT INTO categories (id, list_id, name, icon, order_index, is_expanded) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.params.listId, name, icon, orderIndex, 1]
    );

    const members = await getListMemberIds(req.params.listId);
    notifyUsers(members, { type: 'category_created', listId: req.params.listId });
    res.status(201).json({
      category: { id, listId: req.params.listId, name, icon, orderIndex, isExpanded: true },
    });
  } catch (err) {
    console.error('[CREATE CATEGORY]', err);
    res.status(500).json({ error: 'Erro ao criar categoria.' });
  }
});

app.put('/api/lists/:listId/categories/reorder', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.listId, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    const orderedIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
    const db = getDb();
    for (let i = 0; i < orderedIds.length; i++) {
      await db.run('UPDATE categories SET order_index = ? WHERE id = ? AND list_id = ?', [
        i,
        orderedIds[i],
        req.params.listId,
      ]);
    }

    const members = await getListMemberIds(req.params.listId);
    notifyUsers(members, { type: 'categories_reordered', listId: req.params.listId });
    res.json({ ok: true });
  } catch (err) {
    console.error('[REORDER CATEGORIES]', err);
    res.status(500).json({ error: 'Erro ao reordenar categorias.' });
  }
});

app.put('/api/categories/:id', authMiddleware, async (req, res) => {
  try {
    const db = getDb();
    const cat = await db.get('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    if (!cat) return res.status(404).json({ error: 'Categoria não encontrada.' });

    const access = await assertListAccess(cat.list_id, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : cat.name;
    const icon = req.body?.icon !== undefined ? String(req.body.icon).trim() || '🛒' : cat.icon;
    const isExpanded =
      req.body?.isExpanded !== undefined ? (req.body.isExpanded ? 1 : 0) : cat.is_expanded;

    await db.run('UPDATE categories SET name = ?, icon = ?, is_expanded = ? WHERE id = ?', [
      name,
      icon,
      isExpanded,
      req.params.id,
    ]);

    const members = await getListMemberIds(cat.list_id);
    notifyUsers(members, { type: 'category_updated', listId: cat.list_id });
    res.json({ ok: true });
  } catch (err) {
    console.error('[UPDATE CATEGORY]', err);
    res.status(500).json({ error: 'Erro ao atualizar categoria.' });
  }
});

app.delete('/api/categories/:id', authMiddleware, async (req, res) => {
  try {
    const db = getDb();
    const cat = await db.get('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    if (!cat) return res.status(404).json({ error: 'Categoria não encontrada.' });

    const access = await assertListAccess(cat.list_id, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    await db.run('DELETE FROM categories WHERE id = ?', [req.params.id]);
    const members = await getListMemberIds(cat.list_id);
    notifyUsers(members, { type: 'category_deleted', listId: cat.list_id });
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE CATEGORY]', err);
    res.status(500).json({ error: 'Erro ao excluir categoria.' });
  }
});

// === ITEMS ===
app.post('/api/lists/:listId/items', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.listId, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    const name = String(req.body?.name || '').trim();
    const categoryId = String(req.body?.categoryId || '');
    const quantity = Number(req.body?.quantity) > 0 ? Number(req.body.quantity) : 1;
    const unit = String(req.body?.unit || 'un').trim() || 'un';
    const price = Number(req.body?.price) >= 0 ? Number(req.body.price) : 0;

    if (!name || !categoryId) {
      return res.status(400).json({ error: 'Nome e categoria são obrigatórios.' });
    }

    const db = getDb();
    const id = createId('item');
    const now = Date.now();
    await db.run(
      'INSERT INTO items (id, list_id, category_id, name, quantity, unit, price, is_completed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, req.params.listId, categoryId, name, quantity, unit, price, 0, now, now]
    );

    const members = await getListMemberIds(req.params.listId);
    notifyUsers(members, { type: 'item_created', listId: req.params.listId });
    res.status(201).json({
      item: {
        id,
        listId: req.params.listId,
        categoryId,
        name,
        quantity,
        unit,
        price,
        isCompleted: false,
        createdAt: now,
      },
    });
  } catch (err) {
    console.error('[CREATE ITEM]', err);
    res.status(500).json({ error: 'Erro ao criar item.' });
  }
});

app.put('/api/items/:id', authMiddleware, async (req, res) => {
  try {
    const db = getDb();
    const item = await db.get('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Item não encontrado.' });

    const access = await assertListAccess(item.list_id, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    const name = req.body?.name !== undefined ? String(req.body.name).trim() : item.name;
    const categoryId = req.body?.categoryId !== undefined ? String(req.body.categoryId) : item.category_id;
    const quantity =
      req.body?.quantity !== undefined && Number(req.body.quantity) > 0
        ? Number(req.body.quantity)
        : Number(item.quantity);
    const unit = req.body?.unit !== undefined ? String(req.body.unit).trim() || 'un' : item.unit;
    const price =
      req.body?.price !== undefined && Number(req.body.price) >= 0
        ? Number(req.body.price)
        : Number(item.price);
    const isCompleted =
      req.body?.isCompleted !== undefined ? (req.body.isCompleted ? 1 : 0) : item.is_completed;
    const now = Date.now();

    await db.run(
      'UPDATE items SET category_id = ?, name = ?, quantity = ?, unit = ?, price = ?, is_completed = ?, updated_at = ? WHERE id = ?',
      [categoryId, name, quantity, unit, price, isCompleted, now, req.params.id]
    );

    const members = await getListMemberIds(item.list_id);
    notifyUsers(members, { type: 'item_updated', listId: item.list_id, itemId: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    console.error('[UPDATE ITEM]', err);
    res.status(500).json({ error: 'Erro ao atualizar item.' });
  }
});

app.delete('/api/items/:id', authMiddleware, async (req, res) => {
  try {
    const db = getDb();
    const item = await db.get('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Item não encontrado.' });

    const access = await assertListAccess(item.list_id, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    await db.run('DELETE FROM items WHERE id = ?', [req.params.id]);
    const members = await getListMemberIds(item.list_id);
    notifyUsers(members, { type: 'item_deleted', listId: item.list_id });
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE ITEM]', err);
    res.status(500).json({ error: 'Erro ao excluir item.' });
  }
});

app.post('/api/lists/:listId/items/bulk-delete', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.listId, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });
    const itemIds = Array.isArray(req.body?.itemIds) ? req.body.itemIds : [];
    const db = getDb();
    for (const id of itemIds) {
      await db.run('DELETE FROM items WHERE id = ? AND list_id = ?', [id, req.params.listId]);
    }
    const members = await getListMemberIds(req.params.listId);
    notifyUsers(members, { type: 'items_bulk_deleted', listId: req.params.listId });
    res.json({ ok: true });
  } catch (err) {
    console.error('[BULK DELETE]', err);
    res.status(500).json({ error: 'Erro ao excluir itens.' });
  }
});

app.post('/api/lists/:listId/items/bulk-complete', authMiddleware, async (req, res) => {
  try {
    const access = await assertListAccess(req.params.listId, req.user.id, false);
    if (!access.ok) return res.status(access.status).json({ error: access.error });
    const itemIds = Array.isArray(req.body?.itemIds) ? req.body.itemIds : [];
    const isCompleted = req.body?.isCompleted ? 1 : 0;
    const db = getDb();
    const now = Date.now();
    for (const id of itemIds) {
      await db.run(
        'UPDATE items SET is_completed = ?, updated_at = ? WHERE id = ? AND list_id = ?',
        [isCompleted, now, id, req.params.listId]
      );
    }
    const members = await getListMemberIds(req.params.listId);
    notifyUsers(members, { type: 'items_bulk_updated', listId: req.params.listId });
    res.json({ ok: true });
  } catch (err) {
    console.error('[BULK COMPLETE]', err);
    res.status(500).json({ error: 'Erro ao atualizar itens.' });
  }
});

// === BACKUP RESTORE INTO DB ===
app.post('/api/backup/restore', authMiddleware, async (req, res) => {
  try {
    const payload = req.body?.payload;
    const mode = req.body?.mode === 'replace' ? 'replace' : 'merge';
    if (!payload || !Array.isArray(payload.lists)) {
      return res.status(400).json({ error: 'Backup inválido.' });
    }

    const db = getDb();
    const userId = req.user.id;
    const now = Date.now();

    if (mode === 'replace') {
      await db.run('DELETE FROM shopping_lists WHERE owner_id = ?', [userId]);
    }

    const listIdMap = new Map();
    const catIdMap = new Map();

    for (const l of payload.lists) {
      const newListId = createId('list');
      listIdMap.set(l.id, newListId);
      await db.run(
        'INSERT INTO shopping_lists (id, owner_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        [newListId, userId, String(l.name || 'Lista Importada'), Number(l.createdAt) || now, now]
      );
    }

    for (const c of payload.categories || []) {
      const mappedListId = listIdMap.get(c.listId);
      if (!mappedListId) continue;
      const newCatId = createId('cat');
      catIdMap.set(c.id, newCatId);
      await db.run(
        'INSERT INTO categories (id, list_id, name, icon, order_index, is_expanded) VALUES (?, ?, ?, ?, ?, ?)',
        [
          newCatId,
          mappedListId,
          String(c.name || 'Categoria'),
          String(c.icon || '🛒'),
          Number(c.orderIndex) || 0,
          c.isExpanded === false ? 0 : 1,
        ]
      );
    }

    for (const i of payload.items || []) {
      const mappedListId = listIdMap.get(i.listId);
      const mappedCatId = catIdMap.get(i.categoryId);
      if (!mappedListId || !mappedCatId) continue;
      await db.run(
        'INSERT INTO items (id, list_id, category_id, name, quantity, unit, price, is_completed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          createId('item'),
          mappedListId,
          mappedCatId,
          String(i.name || 'Item'),
          Number(i.quantity) || 1,
          String(i.unit || 'un'),
          Number(i.price) || 0,
          i.isCompleted ? 1 : 0,
          Number(i.createdAt) || now,
          now,
        ]
      );
    }

    notifyUsers([userId], { type: 'backup_restored' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[RESTORE BACKUP]', err);
    res.status(500).json({ error: 'Erro ao restaurar backup.' });
  }
});

// === SERVE BUILT FRONTEND IN PRODUCTION (Hostinger) ===
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 3001);

initDb()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[SERVER] API + Realtime rodando na porta ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[SERVER] Falha ao iniciar banco de dados:', err);
    process.exit(1);
  });
