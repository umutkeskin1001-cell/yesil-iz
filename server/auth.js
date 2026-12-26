import crypto from 'node:crypto';
import {
  insertSession,
  findSession,
  removeSession,
  removeOtherSessions,
} from './db.js';

export const SESSION_COOKIE = 'yesiliz_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 gün

const KEY_LEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/** Şifreyi rastgele tuzla scrypt kullanarak hashler. */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, KEY_LEN, SCRYPT_OPTIONS);
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

/** Düz metin şifreyi saklanan hash ile sabit zamanlı karşılaştırır. */
export function verifyPassword(password, stored) {
  try {
    if (typeof stored !== 'string') return false;
    const [scheme, saltHex, hashHex] = stored.split('$');
    if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    if (expected.length !== KEY_LEN) return false;
    const actual = crypto.scryptSync(String(password), salt, KEY_LEN, SCRYPT_OPTIONS);
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function parseCookies(header) {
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

export function startSession(adminId) {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  insertSession(tokenHash, adminId, expiresAt);
  return { token, tokenHash, expiresAt };
}

export function getSessionFromRequest(req) {
  const cookies = parseCookies(req.headers?.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token || typeof token !== 'string' || token.length < 32) return null;
  const tokenHash = hashToken(token);
  const session = findSession(tokenHash);
  if (!session) return null;
  if (Number(session.expires_at) <= Date.now()) {
    removeSession(tokenHash);
    return null;
  }
  return {
    admin: { id: Number(session.admin_id), username: session.username },
    tokenHash,
  };
}

export function endSessionByRequest(req) {
  const cookies = parseCookies(req.headers?.cookie);
  const token = cookies[SESSION_COOKIE];
  if (token) removeSession(hashToken(token));
}

export function endOtherSessions(adminId, keepTokenHash) {
  removeOtherSessions(adminId, keepTokenHash);
}

function useSecureCookie() {
  return process.env.COOKIE_SECURE === 'true';
}

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: useSecureCookie(),
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: useSecureCookie(),
    path: '/',
  });
}
