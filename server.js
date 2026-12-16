'use strict';
/*
 * Glamour Touch – Node.js backend (port of api.php + config.php).
 * Serves the static site from this folder and the JSON API at /api.php?action=...
 * (the same URL the frontend already calls) and /api?action=... .
 */
const cfg = require('./config');
process.env.TZ = cfg.timezone;

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const ROOT = __dirname;
const UPLOADS = path.join(ROOT, 'uploads');
fs.mkdirSync(UPLOADS, { recursive: true });

/* ================= DB ================= */
const pool = mysql.createPool({
  ...cfg.db,
  charset: 'utf8mb4',
  dateStrings: true,          // DATETIME/TIMESTAMP come back as 'YYYY-MM-DD HH:MM:SS' like PDO
  waitForConnections: true,
  connectionLimit: 10
});
const q = async (sql, params = []) => (await pool.query(sql, params))[0];
const one = async (sql, params) => (await q(sql, params))[0];
const col = async (sql, params) => { const r = await one(sql, params); return r ? Object.values(r)[0] : undefined; };

/* ================= helpers ================= */
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (status, msg) => { throw new HttpError(status, msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const val = (req, k, max = 65535) => {
  const v = String(req.body?.[k] ?? '').trim();
  if (v.length > max) fail(400, `${k} is too long (max ${max} characters)`);
  return v;
};
const mustPost = req => { if (req.method !== 'POST') fail(405, `HTTP 405: POST method required for ${req.query.action}`); };
const isNumeric = s => s !== '' && !isNaN(s) && isFinite(Number(s));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function imageExt(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
async function upload(req) {
  const f = req.file;
  if (!f || !f.size) return null;
  const ext = imageExt(f.buffer);
  if (!ext) fail(400, 'Only JPG, PNG or WEBP allowed');
  const name = crypto.randomBytes(8).toString('hex') + '.' + ext;
  await fs.promises.writeFile(path.join(UPLOADS, name), f.buffer);
  return name;
}
async function rmimg(n) {
  if (!n) return;
  try { await fs.promises.unlink(path.join(UPLOADS, path.basename(String(n)))); } catch { /* ignore */ }
}
const regenerate = req => new Promise((res, rej) => req.session.regenerate(e => (e ? rej(e) : res())));
const destroy = req => new Promise((res, rej) => req.session.destroy(e => (e ? rej(e) : res())));

/* ================= actions ================= */
const PUBLIC = new Set(['settings', 'products', 'services', 'gallery', 'reviews', 'book', 'message', 'add_review', 'login', 'me', 'logout']);

const actions = {
  /* ----- public ----- */
  settings: async () => Object.fromEntries((await q('SELECT skey,svalue FROM settings')).map(r => [r.skey, r.svalue])),
  products: () => q('SELECT * FROM products ORDER BY featured DESC, id DESC'),
  services: () => q('SELECT * FROM services ORDER BY id'),
  gallery: () => q('SELECT id,image,caption FROM gallery ORDER BY id DESC'),
  reviews: () => q('SELECT name,rating,text FROM reviews WHERE approved=1 ORDER BY id DESC LIMIT 12'),

  book: async req => {
    mustPost(req);
    const n = val(req, 'name', 100), p = val(req, 'phone', 30), s = val(req, 'service', 120);
    const d = val(req, 'appointment').replace('T', ' ');
    const ts = Date.parse(d.replace(' ', 'T'));
    if (!n || !p || !s || isNaN(ts)) fail(400, 'All fields are required');
    if (ts < Date.now() - 3600 * 1000) fail(400, 'Please choose a future date and time');
    await q('INSERT INTO bookings(name,phone,service,appointment) VALUES(?,?,?,?)', [n, p, s, d]);
    return { ok: true };
  },

  message: async req => {
    mustPost(req);
    const n = val(req, 'name', 100), e = val(req, 'email', 120), m = val(req, 'message');
    if (!n || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || !m) fail(400, 'Please enter a valid name, email and message');
    await q('INSERT INTO messages(name,email,message) VALUES(?,?,?)', [n, e, m]);
    return { ok: true };
  },

  add_review: async req => {
    mustPost(req);
    const n = val(req, 'name', 100), t = val(req, 'text'), r = parseInt(val(req, 'rating'), 10) || 0;
    if (!n || !t || r < 1 || r > 5) fail(400, 'Please enter your name, a rating and a review');
    await q('INSERT INTO reviews(name,rating,text) VALUES(?,?,?)', [n, r, t]);
    return { ok: true };
  },

  /* ----- auth ----- */
  login: async req => {
    if (req.method !== 'POST') fail(405, 'HTTP 405: Login requires a POST request.');
    // First run: create default admin if the table is empty
    if (!Number(await col('SELECT COUNT(*) c FROM admins'))) {
      await q('INSERT INTO admins(username,password) VALUES(?,?)', ['admin', await bcrypt.hash('ChangeMe123!', 10)]);
    }
    const u = await one('SELECT * FROM admins WHERE username=?', [val(req, 'username', 50)]);
    if (u && await bcrypt.compare(String(req.body?.password ?? ''), u.password)) {
      await regenerate(req);
      req.session.admin = u.id;
      return { ok: true };
    }
    await sleep(500);
    fail(401, 'Wrong username or password');
  },
  me: req => ({ admin: !!req.session.admin }),
  logout: async req => { await destroy(req); return { ok: true }; },

  /* ----- admin: dashboard ----- */
  stats: async () => {
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
    const today = ymd(days[0]);
    const map = Object.fromEntries((await q(
      "SELECT DATE(appointment) d, COUNT(*) c FROM bookings WHERE DATE(appointment) BETWEEN ? AND ? AND status<>'cancelled' GROUP BY d",
      [today, ymd(days[6])])).map(r => [r.d, Number(r.c)]));
    const cnt = async (sql, p) => Number(await col(sql, p));
    return {
      products: await cnt('SELECT COUNT(*) c FROM products'),
      services: await cnt('SELECT COUNT(*) c FROM services'),
      bookings: await cnt('SELECT COUNT(*) c FROM bookings'),
      today:    await cnt("SELECT COUNT(*) c FROM bookings WHERE DATE(appointment)=? AND status<>'cancelled'", [today]),
      pending:  await cnt("SELECT COUNT(*) c FROM bookings WHERE status='pending'"),
      unread:   await cnt('SELECT COUNT(*) c FROM messages WHERE is_read=0'),
      low:      await cnt('SELECT COUNT(*) c FROM products WHERE stock<=5'),
      week:     days.map(d => ({ d: `${d.toLocaleDateString('en-US', { weekday: 'short' })} ${d.getDate()}`, c: map[ymd(d)] || 0 })),
      cats:     (await q('SELECT category, COUNT(*) c FROM products GROUP BY category ORDER BY c DESC')).map(r => ({ ...r, c: Number(r.c) })),
      recent:   await q('SELECT * FROM bookings ORDER BY id DESC LIMIT 5')
    };
  },

  /* ----- admin: products ----- */
  save_product: async req => {
    mustPost(req);
    const id = parseInt(val(req, 'id'), 10) || 0, name = val(req, 'name', 150), cat = val(req, 'category', 50);
    const price = val(req, 'price'), old = val(req, 'old_price'), stock = parseInt(val(req, 'stock'), 10) || 0;
    const feat = val(req, 'featured') === '1' ? 1 : 0, desc = val(req, 'description');
    if (!name || !cat || !isNumeric(price)) fail(400, 'Name, category and price are required');
    const oldp = isNumeric(old) && Number(old) > 0 ? old : null;
    const img = await upload(req);
    if (id) {
      if (img) {
        await rmimg(await col('SELECT image FROM products WHERE id=?', [id]));
        await q('UPDATE products SET image=? WHERE id=?', [img, id]);
      }
      await q('UPDATE products SET name=?,category=?,price=?,old_price=?,stock=?,featured=?,description=? WHERE id=?',
        [name, cat, price, oldp, stock, feat, desc, id]);
    } else {
      await q('INSERT INTO products(name,category,price,old_price,stock,featured,description,image) VALUES(?,?,?,?,?,?,?,?)',
        [name, cat, price, oldp, stock, feat, desc, img]);
    }
    return { ok: true };
  },
  delete_product: async req => {
    mustPost(req);
    const id = parseInt(val(req, 'id'), 10) || 0;
    await rmimg(await col('SELECT image FROM products WHERE id=?', [id]));
    await q('DELETE FROM products WHERE id=?', [id]);
    return { ok: true };
  },

  /* ----- admin: services ----- */
  save_service: async req => {
    mustPost(req);
    const id = parseInt(val(req, 'id'), 10) || 0, name = val(req, 'name', 120), price = val(req, 'price');
    const icon = val(req, 'icon', 10) || '✨', type = val(req, 'type', 40);
    if (!name || !isNumeric(price)) fail(400, 'Name and price are required');
    if (!type) fail(400, 'Type is required');
    if (id) await q('UPDATE services SET name=?,icon=?,type=?,price=? WHERE id=?', [name, icon, type, price, id]);
    else    await q('INSERT INTO services(name,icon,type,price) VALUES(?,?,?,?)', [name, icon, type, price]);
    return { ok: true };
  },
  delete_service: async req => {
    mustPost(req);
    await q('DELETE FROM services WHERE id=?', [parseInt(val(req, 'id'), 10) || 0]);
    return { ok: true };
  },

  /* ----- admin: bookings ----- */
  bookings: () => q('SELECT * FROM bookings ORDER BY appointment DESC'),
  set_booking: async req => {
    mustPost(req);
    const st = val(req, 'status');
    if (!['pending', 'confirmed', 'done', 'cancelled'].includes(st)) fail(400, 'Invalid status');
    await q('UPDATE bookings SET status=? WHERE id=?', [st, parseInt(val(req, 'id'), 10) || 0]);
    return { ok: true };
  },
  delete_booking: async req => {
    mustPost(req);
    await q('DELETE FROM bookings WHERE id=?', [parseInt(val(req, 'id'), 10) || 0]);
    return { ok: true };
  },

  /* ----- admin: messages ----- */
  messages: () => q('SELECT * FROM messages ORDER BY id DESC'),
  read_message: async req => {
    mustPost(req);
    await q('UPDATE messages SET is_read=1 WHERE id=?', [parseInt(val(req, 'id'), 10) || 0]);
    return { ok: true };
  },
  delete_message: async req => {
    mustPost(req);
    await q('DELETE FROM messages WHERE id=?', [parseInt(val(req, 'id'), 10) || 0]);
    return { ok: true };
  },

  /* ----- admin: gallery ----- */
  add_gallery: async req => {
    mustPost(req);
    const img = await upload(req);
    if (!img) fail(400, 'Please choose an image');
    await q('INSERT INTO gallery(image,caption) VALUES(?,?)', [img, val(req, 'caption', 120)]);
    return { ok: true };
  },
  delete_gallery: async req => {
    mustPost(req);
    const id = parseInt(val(req, 'id'), 10) || 0;
    await rmimg(await col('SELECT image FROM gallery WHERE id=?', [id]));
    await q('DELETE FROM gallery WHERE id=?', [id]);
    return { ok: true };
  },

  /* ----- admin: reviews ----- */
  all_reviews: () => q('SELECT * FROM reviews ORDER BY id DESC'),
  set_review: async req => {
    mustPost(req);
    await q('UPDATE reviews SET approved=? WHERE id=?', [val(req, 'approved') === '1' ? 1 : 0, parseInt(val(req, 'id'), 10) || 0]);
    return { ok: true };
  },
  delete_review: async req => {
    mustPost(req);
    await q('DELETE FROM reviews WHERE id=?', [parseInt(val(req, 'id'), 10) || 0]);
    return { ok: true };
  },

  /* ----- admin: settings & password ----- */
  save_settings: async req => {
    mustPost(req);
    const keys = new Set((await q('SELECT skey FROM settings')).map(r => r.skey));
    for (const [k, raw] of Object.entries(req.body || {})) {
      if (!keys.has(k)) continue;
      const v = String(raw ?? '');
      if (k.startsWith('color') && !/^#[0-9a-fA-F]{6}$/.test(v)) continue;
      if (k === 'logo') {
        const img = await upload(req);
        if (img) {
          const cur = await col("SELECT svalue FROM settings WHERE skey='logo'");
          if (cur && cur !== img) await rmimg(cur);
          await q('UPDATE settings SET svalue=? WHERE skey=?', [img, k]);
        }
        continue;
      }
      await q('UPDATE settings SET svalue=? WHERE skey=?', [v.trim(), k]);
    }
    return { ok: true };
  },

  change_password: async req => {
    mustPost(req);
    const hash = await col('SELECT password FROM admins WHERE id=?', [req.session.admin]);
    if (!hash || !await bcrypt.compare(String(req.body?.current ?? ''), hash)) fail(400, 'Current password is wrong');
    const next = String(req.body?.new ?? '');
    if (next.length < 6) fail(400, 'New password must be at least 6 characters');
    await q('UPDATE admins SET password=? WHERE id=?', [await bcrypt.hash(next, 10), req.session.admin]);
    return { ok: true };
  }
};

/* ================= app ================= */
const app = express();
app.disable('x-powered-by');

// Allow the pages to call this API when they are opened through XAMPP Apache (http://localhost/...)
// or another local port. Only local origins are accepted, and cookies are allowed (same-site on localhost).
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.set({
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Requested-With',
      Vary: 'Origin'
    });
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(session({
  secret: cfg.sessionSecret,
  name: 'sid',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));

/* ----- JSON API (mounted before static so /api.php is never served as a file) ----- */
const multipart = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } }).single('image');

app.all(['/api.php', '/api'],
  express.urlencoded({ extended: false }),
  (req, res, next) => multipart(req, res, err => {
    if (!err) return next();
    if (err instanceof multer.MulterError) return next(new HttpError(400, 'Image upload failed (max 3MB)'));
    next(err);
  }),
  async (req, res, next) => {
    try {
      const a = String(req.query.action ?? '');
      const handler = actions[a];
      if (!handler) fail(404, 'Unknown action: ' + a);
      if (!PUBLIC.has(a) && !req.session.admin) fail(401, 'Unauthorized');
      res.json(await handler(req));
    } catch (e) { next(e); }
  });

/* ----- admin panel shortcut: http://localhost:3000/admin ----- */
app.get(['/admin', '/admin/'], (req, res) => res.redirect(req.session.admin ? '/dashboard.html' : '/login.html'));

/* ----- static site (index.html, css, js, uploads/) ----- */
// Never serve server-side / project files from the document root.
const BLOCKED = /^\/(server\.js|config\.js|package(-lock)?\.json|node_modules(\/|$)|database\.sql|README\.md|\.env.*|\.htaccess)$/i;
app.use((req, res, next) => (BLOCKED.test(req.path) ? res.status(404).end() : next()));
app.use(express.static(ROOT, { dotfiles: 'deny', index: 'index.html' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

/* ================= start ================= */
(async () => {
  try {
    await pool.query('SELECT 1');
  } catch (e) {
    console.error('Database connection failed. Check MySQL is running and import database.sql.\n' + e.message);
    process.exit(1);
  }
  app.listen(cfg.port, () => console.log(`Glamour Touch running at http://localhost:${cfg.port}`));
})();
