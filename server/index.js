import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  listRecords,
  recordExists,
  insertRecord,
  modifyRecord,
  removeRecord,
  clearMonthlyRecords,
  findAdminByUsername,
  findAdminById,
  setAdminPassword,
} from './db.js';
import {
  hashPassword,
  verifyPassword,
  startSession,
  getSessionFromRequest,
  endSessionByRequest,
  endOtherSessions,
  setSessionCookie,
  clearSessionCookie,
} from './auth.js';
import { ensureAdmin, ensureSeedData } from './seed.js';
import { normalizeRecord, MONTH_RE } from '../shared/impact.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

// ---------------------------------------------------------------------------
// Başlangıç: yönetici + örnek veriler (yalnızca ilk kurulumda)
// ---------------------------------------------------------------------------
const createdAdmin = ensureAdmin();
const seededCount = ensureSeedData();

// ---------------------------------------------------------------------------
// Uygulama
// ---------------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (isProd) {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
  }
  next();
});

app.use(express.json({ limit: '100kb' }));

// ---------------------------------------------------------------------------
// Giriş denemesi sınırlayıcı (bellekte, IP başına)
// ---------------------------------------------------------------------------
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const loginAttempts = new Map();
const DUMMY_HASH = hashPassword(crypto.randomBytes(12).toString('hex'));

function getAttemptEntry(ip) {
  const now = Date.now();
  const existing = loginAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    const fresh = { count: 0, resetAt: now + LOGIN_WINDOW_MS };
    loginAttempts.set(ip, fresh);
    return fresh;
  }
  return existing;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of loginAttempts) {
    if (entry.resetAt <= now) loginAttempts.delete(key);
  }
}, 10 * 60 * 1000).unref();

// ---------------------------------------------------------------------------
// Auth yardımcıları
// ---------------------------------------------------------------------------
function requireAdmin(req, res, next) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({ error: 'Bu işlem için yönetici girişi gerekiyor.' });
  }
  req.admin = session.admin;
  req.sessionTokenHash = session.tokenHash;
  return next();
}

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------
app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || req.socket?.remoteAddress || 'bilinmeyen';
  const entry = getAttemptEntry(ip);
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    const minutes = Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 60000));
    res.setHeader('Retry-After', String(minutes * 60));
    return res.status(429).json({
      error: `Çok fazla hatalı deneme yapıldı. Lütfen ${minutes} dakika sonra tekrar deneyin.`,
    });
  }

  const { username, password } = req.body ?? {};
  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    password.length === 0
  ) {
    return res.status(400).json({ error: 'Kullanıcı adı ve şifre zorunludur.' });
  }
  if (username.length > 80 || password.length > 200) {
    return res.status(400).json({ error: 'Giriş bilgileri çok uzun.' });
  }

  const admin = findAdminByUsername(username.trim());
  // Yönetici bulunamasa bile scrypt çalıştırarak zamanlama farkını azalt.
  const passwordOk = verifyPassword(password, admin ? admin.password_hash : DUMMY_HASH);
  if (!admin || !passwordOk) {
    entry.count += 1;
    loginAttempts.set(ip, entry);
    return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
  }

  loginAttempts.delete(ip);
  const { token } = startSession(admin.id);
  setSessionCookie(res, token);
  return res.json({ user: { username: admin.username } });
});

app.get('/api/auth/me', (req, res) => {
  const session = getSessionFromRequest(req);
  if (!session) return res.status(401).json({ error: 'Oturum bulunamadı.' });
  return res.json({ user: session.admin });
});

app.post('/api/auth/logout', (req, res) => {
  endSessionByRequest(req);
  clearSessionCookie(res);
  return res.json({ ok: true });
});

app.post('/api/auth/change-password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({ error: 'Mevcut ve yeni şifre zorunludur.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'Yeni şifre en az 8 karakter olmalı.' });
  }
  if (newPassword.length > 128) {
    return res.status(400).json({ error: 'Yeni şifre en fazla 128 karakter olabilir.' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'Yeni şifre mevcut şifreden farklı olmalı.' });
  }

  const admin = findAdminById(req.admin.id);
  if (!admin || !verifyPassword(currentPassword, admin.password_hash)) {
    return res.status(400).json({ error: 'Mevcut şifreniz hatalı.' });
  }

  setAdminPassword(admin.id, hashPassword(newPassword));
  endOtherSessions(admin.id, req.sessionTokenHash);
  return res.json({ ok: true, message: 'Şifreniz başarıyla güncellendi.' });
});

// ---------------------------------------------------------------------------
// Herkese açık API
// ---------------------------------------------------------------------------
app.get('/api/impact', (req, res) => {
  const records = listRecords();
  const updatedAt = records.reduce(
    (latest, record) => (record.updatedAt && record.updatedAt > latest ? record.updatedAt : latest),
    '',
  );
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ records, updatedAt: updatedAt || null });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

// ---------------------------------------------------------------------------
// Yönetici API
// ---------------------------------------------------------------------------
app.get('/api/admin/records', requireAdmin, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ records: listRecords() });
});

app.post('/api/admin/records', requireAdmin, (req, res) => {
  const normalized = normalizeRecord(req.body ?? {});
  if (!normalized.ok) {
    return res.status(400).json({ error: normalized.errors[0], errors: normalized.errors });
  }
  const { month } = normalized.value;
  if (recordExists(month)) {
    return res.status(409).json({
      error: 'Bu ay için zaten bir kayıt var. Mevcut kaydı düzenleyebilirsiniz.',
    });
  }
  const record = insertRecord(normalized.value);
  return res.status(201).json({ record });
});

app.put('/api/admin/records/:month', requireAdmin, (req, res) => {
  const { month } = req.params;
  if (!MONTH_RE.test(month)) {
    return res.status(400).json({ error: 'Ay bilgisi YYYY-AA biçiminde olmalı.' });
  }
  if (!recordExists(month)) {
    return res.status(404).json({ error: 'Bu aya ait bir kayıt bulunamadı.' });
  }
  const payload = req.body && typeof req.body === 'object' ? { ...req.body, month } : { month };
  const normalized = normalizeRecord(payload);
  if (!normalized.ok) {
    return res.status(400).json({ error: normalized.errors[0], errors: normalized.errors });
  }
  const record = modifyRecord(month, normalized.value);
  if (!record) return res.status(404).json({ error: 'Bu aya ait bir kayıt bulunamadı.' });
  return res.json({ record });
});

app.delete('/api/admin/records/:month', requireAdmin, (req, res) => {
  const { month } = req.params;
  if (!MONTH_RE.test(month)) {
    return res.status(400).json({ error: 'Ay bilgisi YYYY-AA biçiminde olmalı.' });
  }
  const removed = removeRecord(month);
  if (!removed) return res.status(404).json({ error: 'Bu aya ait bir kayıt bulunamadı.' });
  return res.json({ ok: true, month });
});

app.delete('/api/admin/records', requireAdmin, (req, res) => {
  const deleted = clearMonthlyRecords();
  return res.json({ ok: true, deleted });
});

// API için 404 (HTML dönmemesi gereken yol)
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API uç noktası bulunamadı.' });
});

// ---------------------------------------------------------------------------
// Arayüz: geliştirmede Vite middleware, üretimde derlenmiş statik dosyalar
// ---------------------------------------------------------------------------
if (isProd) {
  const distDir = path.resolve(__dirname, '..', 'dist');
  const indexFile = path.join(distDir, 'index.html');

  if (!fs.existsSync(indexFile)) {
    console.error('dist/index.html bulunamadı. Önce "npm run build" çalıştırın.');
  }

  app.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (filePath.includes(`${path.sep}fonts${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=604800');
        }
      },
    }),
  );

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(indexFile);
  });
} else {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

// ---------------------------------------------------------------------------
// Hata yakalayıcı
// ---------------------------------------------------------------------------
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Gönderilen veri çok büyük.' });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Geçersiz istek gövdesi.' });
  }
  console.error('Beklenmeyen hata:', err);
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ error: 'Sunucuda beklenmeyen bir hata oluştu.' });
  }
  return res.status(500).send('Sunucuda beklenmeyen bir hata oluştu.');
});

// ---------------------------------------------------------------------------
// Sunucuyu başlat
// ---------------------------------------------------------------------------
const server = app.listen(PORT, () => {
  const mode = isProd ? 'üretim' : 'geliştirme';
  console.log(`\n🌱 Yeşil İz (${mode}) hazır: http://localhost:${PORT}`);
  if (createdAdmin) {
    console.log(
      `   Yönetici hesabı oluşturuldu: ${createdAdmin.username}${
        process.env.ADMIN_PASSWORD ? ' (şifre ADMIN_PASSWORD ile belirlendi)' : ' / yesiliz2026'
      }`,
    );
  }
  if (seededCount > 0) console.log(`   ${seededCount} aylık örnek veri yüklendi.`);
  console.log('   Yönetici paneli: /admin\n');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} kullanımda. PORT=3001 npm run dev gibi farklı bir port deneyin.`);
  } else {
    console.error('Sunucu başlatılamadı:', err);
  }
  process.exit(1);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
