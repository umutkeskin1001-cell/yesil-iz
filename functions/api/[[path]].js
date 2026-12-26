import { MONTH_RE, normalizeRecord } from '../../shared/impact.js';
import {
  hashPasswordWeb,
  randomHex,
  sha256Hex,
  verifyPasswordWeb,
} from '../../shared/password.js';

const SESSION_COOKIE = 'yesiliz_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_TTL_SEC = 7 * 24 * 60 * 60;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const MAX_JSON_BYTES = 100 * 1024;
const DUMMY_PBKDF2_HASH =
  'pbkdf2$100000$00112233445566778899aabbccddeeff$00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';

function nowIso() {
  return new Date().toISOString();
}

function rowToRecord(row) {
  if (!row) return null;
  return {
    month: row.month,
    note: row.note ?? '',
    waste: {
      paper: row.paper_kg,
      plastic: row.plastic_kg,
      metal: row.metal_kg,
      glass: row.glass_kg,
      organic: row.organic_kg,
    },
    utilities: {
      electricity: {
        usage: row.elec_usage,
        reference: row.elec_reference,
        bill: row.elec_bill,
        referenceBill: row.elec_ref_bill,
      },
      water: {
        usage: row.water_usage,
        reference: row.water_reference,
        bill: row.water_bill,
        referenceBill: row.water_ref_bill,
      },
      gas: {
        usage: row.gas_usage,
        reference: row.gas_reference,
        bill: row.gas_bill,
        referenceBill: row.gas_ref_bill,
      },
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function recordParams(record) {
  const w = record.waste;
  const u = record.utilities;
  return [
    w.paper,
    w.plastic,
    w.metal,
    w.glass,
    w.organic,
    u.electricity.usage,
    u.electricity.reference,
    u.electricity.bill,
    u.electricity.referenceBill,
    u.water.usage,
    u.water.reference,
    u.water.bill,
    u.water.referenceBill,
    u.gas.usage,
    u.gas.reference,
    u.gas.bill,
    u.gas.referenceBill,
    record.note ?? '',
  ];
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  return new Response(JSON.stringify(data), { status, headers });
}

function parseCookies(header) {
  const out = {};
  if (!header || typeof header !== 'string') return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (!name) continue;
    let value = part.slice(idx + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    try {
      out[name] = decodeURIComponent(value);
    } catch {
      out[name] = value;
    }
  }
  return out;
}

function buildSessionCookie(request, value, maxAgeSeconds) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

async function readJsonBody(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_JSON_BYTES) {
    return { error: jsonResponse({ error: 'Gönderilen veri çok büyük.' }, 413) };
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_JSON_BYTES) {
    return { error: jsonResponse({ error: 'Gönderilen veri çok büyük.' }, 413) };
  }
  if (!text) return { data: {} };
  try {
    return { data: JSON.parse(text) };
  } catch {
    return { error: jsonResponse({ error: 'Geçersiz istek gövdesi.' }, 400) };
  }
}

async function ensureAdminFromEnv(db, env) {
  const countRow = await db.prepare('SELECT COUNT(*) AS count FROM admins').first();
  if (Number(countRow?.count ?? 0) > 0) return;
  const password = typeof env.ADMIN_PASSWORD === 'string' ? env.ADMIN_PASSWORD : '';
  if (!password) return;
  const username =
    typeof env.ADMIN_USERNAME === 'string' && env.ADMIN_USERNAME.trim()
      ? env.ADMIN_USERNAME.trim()
      : 'admin';
  const hash = await hashPasswordWeb(password);
  await db
    .prepare('INSERT OR IGNORE INTO admins (username, password_hash, created_at) VALUES (?, ?, ?)')
    .bind(username, hash, nowIso())
    .run();
}

async function getSession(db, request) {
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE];
  if (!token || typeof token !== 'string' || token.length < 32) return null;
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT s.token_hash, s.admin_id, s.expires_at, a.username
       FROM sessions s
       JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (Number(row.expires_at) <= Date.now()) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  return {
    admin: { id: Number(row.admin_id), username: row.username },
    tokenHash,
  };
}

async function requireAdmin(db, request) {
  const session = await getSession(db, request);
  if (!session) {
    return {
      error: jsonResponse({ error: 'Bu işlem için yönetici girişi gerekiyor.' }, 401),
    };
  }
  return { session };
}

async function listRecords(db) {
  const { results } = await db.prepare('SELECT * FROM monthly_records ORDER BY month ASC').all();
  return (results ?? []).map(rowToRecord);
}

async function getRecord(db, month) {
  const row = await db.prepare('SELECT * FROM monthly_records WHERE month = ?').bind(month).first();
  return rowToRecord(row);
}

async function checkRateLimit(db, ip) {
  const now = Date.now();
  const row = await db.prepare('SELECT attempts, reset_at FROM login_attempts WHERE ip = ?').bind(ip).first();
  if (!row || Number(row.reset_at) <= now) {
    return { blocked: false, attempts: 0, resetAt: now + LOGIN_WINDOW_MS };
  }
  const attempts = Number(row.attempts ?? 0);
  if (attempts >= LOGIN_MAX_ATTEMPTS) {
    const minutes = Math.max(1, Math.ceil((Number(row.reset_at) - now) / 60000));
    return { blocked: true, minutes };
  }
  return { blocked: false, attempts, resetAt: Number(row.reset_at) };
}

async function recordFailedLogin(db, ip, current) {
  const now = Date.now();
  const resetAt = current.resetAt > now ? current.resetAt : now + LOGIN_WINDOW_MS;
  const attempts = current.attempts + 1;
  await db
    .prepare(
      'INSERT INTO login_attempts (ip, attempts, reset_at) VALUES (?, ?, ?) ON CONFLICT(ip) DO UPDATE SET attempts = excluded.attempts, reset_at = excluded.reset_at',
    )
    .bind(ip, attempts, resetAt)
    .run();
}

export async function onRequest(context) {
  const { request, env } = context;
  const db = env.DB;

  if (!db) {
    return jsonResponse({ error: 'Veritabanı bağlantısı (DB) yapılandırılmamış.' }, 500);
  }

  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  try {
    // Herkese açık sağlık & veri uç noktaları
    if (method === 'GET' && path === '/api/health') {
      return jsonResponse({ ok: true });
    }

    if (method === 'GET' && path === '/api/impact') {
      const records = await listRecords(db);
      const updatedAt = records.reduce(
        (latest, record) => (record.updatedAt && record.updatedAt > latest ? record.updatedAt : latest),
        '',
      );
      return jsonResponse({ records, updatedAt: updatedAt || null });
    }

    // Kimlik doğrulama
    if (method === 'POST' && path === '/api/auth/login') {
      await ensureAdminFromEnv(db, env);

      const ip = request.headers.get('cf-connecting-ip') || 'bilinmeyen';
      const limit = await checkRateLimit(db, ip);
      if (limit.blocked) {
        return jsonResponse(
          { error: `Çok fazla hatalı deneme yapıldı. Lütfen ${limit.minutes} dakika sonra tekrar deneyin.` },
          429,
          { 'Retry-After': String(limit.minutes * 60) },
        );
      }

      const parsed = await readJsonBody(request);
      if (parsed.error) return parsed.error;
      const { username, password } = parsed.data ?? {};
      if (
        typeof username !== 'string' ||
        typeof password !== 'string' ||
        !username.trim() ||
        password.length === 0
      ) {
        return jsonResponse({ error: 'Kullanıcı adı ve şifre zorunludur.' }, 400);
      }
      if (username.length > 80 || password.length > 200) {
        return jsonResponse({ error: 'Giriş bilgileri çok uzun.' }, 400);
      }

      const admin = await db
        .prepare('SELECT id, username, password_hash FROM admins WHERE username = ?')
        .bind(username.trim())
        .first();

      const passwordOk = await verifyPasswordWeb(
        password,
        admin ? admin.password_hash : DUMMY_PBKDF2_HASH,
      );

      if (!admin || !passwordOk) {
        await recordFailedLogin(db, ip, limit);
        return jsonResponse({ error: 'Kullanıcı adı veya şifre hatalı.' }, 401);
      }

      const now = Date.now();
      const token = randomHex(32);
      const tokenHash = await sha256Hex(token);
      const expiresAt = now + SESSION_TTL_MS;

      await db.batch([
        db.prepare('DELETE FROM login_attempts WHERE ip = ? OR reset_at <= ?').bind(ip, now),
        db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
        db
          .prepare('INSERT INTO sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
          .bind(tokenHash, admin.id, expiresAt, now),
      ]);

      return jsonResponse({ user: { username: admin.username } }, 200, {
        'Set-Cookie': buildSessionCookie(request, token, SESSION_TTL_SEC),
      });
    }

    if (method === 'GET' && path === '/api/auth/me') {
      const session = await getSession(db, request);
      if (!session) return jsonResponse({ error: 'Oturum bulunamadı.' }, 401);
      return jsonResponse({ user: session.admin });
    }

    if (method === 'POST' && path === '/api/auth/logout') {
      const cookies = parseCookies(request.headers.get('cookie'));
      const token = cookies[SESSION_COOKIE];
      if (token) {
        const tokenHash = await sha256Hex(token);
        await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      }
      return jsonResponse({ ok: true }, 200, {
        'Set-Cookie': buildSessionCookie(request, '', 0),
      });
    }

    if (method === 'POST' && path === '/api/auth/change-password') {
      const auth = await requireAdmin(db, request);
      if (auth.error) return auth.error;

      const parsed = await readJsonBody(request);
      if (parsed.error) return parsed.error;
      const { currentPassword, newPassword } = parsed.data ?? {};
      if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
        return jsonResponse({ error: 'Mevcut ve yeni şifre zorunludur.' }, 400);
      }
      if (newPassword.length < 8) {
        return jsonResponse({ error: 'Yeni şifre en az 8 karakter olmalı.' }, 400);
      }
      if (newPassword.length > 128) {
        return jsonResponse({ error: 'Yeni şifre en fazla 128 karakter olabilir.' }, 400);
      }
      if (currentPassword === newPassword) {
        return jsonResponse({ error: 'Yeni şifre mevcut şifreden farklı olmalı.' }, 400);
      }

      const admin = await db
        .prepare('SELECT id, password_hash FROM admins WHERE id = ?')
        .bind(auth.session.admin.id)
        .first();
      if (!admin || !(await verifyPasswordWeb(currentPassword, admin.password_hash))) {
        return jsonResponse({ error: 'Mevcut şifreniz hatalı.' }, 400);
      }

      const newHash = await hashPasswordWeb(newPassword);
      await db.batch([
        db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').bind(newHash, admin.id),
        db
          .prepare('DELETE FROM sessions WHERE admin_id = ? AND token_hash != ?')
          .bind(admin.id, auth.session.tokenHash),
      ]);
      return jsonResponse({ ok: true, message: 'Şifreniz başarıyla güncellendi.' });
    }

    // Yönetici kayıt CRUD
    if (method === 'GET' && path === '/api/admin/records') {
      const auth = await requireAdmin(db, request);
      if (auth.error) return auth.error;
      return jsonResponse({ records: await listRecords(db) });
    }

    if (method === 'POST' && path === '/api/admin/records') {
      const auth = await requireAdmin(db, request);
      if (auth.error) return auth.error;

      const parsed = await readJsonBody(request);
      if (parsed.error) return parsed.error;
      const normalized = normalizeRecord(parsed.data ?? {});
      if (!normalized.ok) {
        return jsonResponse({ error: normalized.errors[0], errors: normalized.errors }, 400);
      }
      const { month } = normalized.value;
      const exists = await db
        .prepare('SELECT 1 AS ok FROM monthly_records WHERE month = ?')
        .bind(month)
        .first();
      if (exists) {
        return jsonResponse(
          { error: 'Bu ay için zaten bir kayıt var. Mevcut kaydı düzenleyebilirsiniz.' },
          409,
        );
      }

      const stamp = nowIso();
      await db
        .prepare(
          `INSERT INTO monthly_records (
            month,
            paper_kg, plastic_kg, metal_kg, glass_kg, organic_kg,
            elec_usage, elec_reference, elec_bill, elec_ref_bill,
            water_usage, water_reference, water_bill, water_ref_bill,
            gas_usage, gas_reference, gas_bill, gas_ref_bill,
            note, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(month, ...recordParams(normalized.value), stamp, stamp)
        .run();

      return jsonResponse({ record: await getRecord(db, month) }, 201);
    }

    if (method === 'DELETE' && path === '/api/admin/records') {
      const auth = await requireAdmin(db, request);
      if (auth.error) return auth.error;
      const res = await db.prepare('DELETE FROM monthly_records').run();
      return jsonResponse({ ok: true, deleted: Number(res?.meta?.changes ?? 0) });
    }

    if (path.startsWith('/api/admin/records/')) {
      const month = decodeURIComponent(path.slice('/api/admin/records/'.length));
      if (!month || month.includes('/')) {
        return jsonResponse({ error: 'API uç noktası bulunamadı.' }, 404);
      }

      if (method === 'PUT') {
        const auth = await requireAdmin(db, request);
        if (auth.error) return auth.error;
        if (!MONTH_RE.test(month)) {
          return jsonResponse({ error: 'Ay bilgisi YYYY-AA biçiminde olmalı.' }, 400);
        }
        const exists = await db
          .prepare('SELECT 1 AS ok FROM monthly_records WHERE month = ?')
          .bind(month)
          .first();
        if (!exists) {
          return jsonResponse({ error: 'Bu aya ait bir kayıt bulunamadı.' }, 404);
        }
        const parsed = await readJsonBody(request);
        if (parsed.error) return parsed.error;
        const payload =
          parsed.data && typeof parsed.data === 'object' ? { ...parsed.data, month } : { month };
        const normalized = normalizeRecord(payload);
        if (!normalized.ok) {
          return jsonResponse({ error: normalized.errors[0], errors: normalized.errors }, 400);
        }

        await db
          .prepare(
            `UPDATE monthly_records SET
              paper_kg = ?, plastic_kg = ?, metal_kg = ?, glass_kg = ?, organic_kg = ?,
              elec_usage = ?, elec_reference = ?, elec_bill = ?, elec_ref_bill = ?,
              water_usage = ?, water_reference = ?, water_bill = ?, water_ref_bill = ?,
              gas_usage = ?, gas_reference = ?, gas_bill = ?, gas_ref_bill = ?,
              note = ?, updated_at = ?
            WHERE month = ?`,
          )
          .bind(...recordParams(normalized.value), nowIso(), month)
          .run();

        return jsonResponse({ record: await getRecord(db, month) });
      }

      if (method === 'DELETE') {
        const auth = await requireAdmin(db, request);
        if (auth.error) return auth.error;
        if (!MONTH_RE.test(month)) {
          return jsonResponse({ error: 'Ay bilgisi YYYY-AA biçiminde olmalı.' }, 400);
        }
        const res = await db.prepare('DELETE FROM monthly_records WHERE month = ?').bind(month).run();
        if (Number(res?.meta?.changes ?? 0) === 0) {
          return jsonResponse({ error: 'Bu aya ait bir kayıt bulunamadı.' }, 404);
        }
        return jsonResponse({ ok: true, month });
      }
    }

    return jsonResponse({ error: 'API uç noktası bulunamadı.' }, 404);
  } catch (err) {
    console.error('Beklenmeyen API hatası:', err);
    return jsonResponse({ error: 'Sunucuda beklenmeyen bir hata oluştu.' }, 500);
  }
}
