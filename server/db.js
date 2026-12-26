import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.join(__dirname, 'data');

export const dataDir = process.env.YESILIZ_DATA_DIR
  ? path.resolve(process.env.YESILIZ_DATA_DIR)
  : defaultDataDir;

fs.mkdirSync(dataDir, { recursive: true });

export const dbPath = process.env.YESILIZ_DB_PATH
  ? path.resolve(process.env.YESILIZ_DB_PATH)
  : path.join(dataDir, 'yesiliz.db');

export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS monthly_records (
    month TEXT PRIMARY KEY,
    paper_kg REAL NOT NULL DEFAULT 0,
    plastic_kg REAL NOT NULL DEFAULT 0,
    metal_kg REAL NOT NULL DEFAULT 0,
    glass_kg REAL NOT NULL DEFAULT 0,
    organic_kg REAL NOT NULL DEFAULT 0,
    elec_usage REAL NOT NULL DEFAULT 0,
    elec_reference REAL NOT NULL DEFAULT 0,
    elec_bill REAL NOT NULL DEFAULT 0,
    elec_ref_bill REAL NOT NULL DEFAULT 0,
    water_usage REAL NOT NULL DEFAULT 0,
    water_reference REAL NOT NULL DEFAULT 0,
    water_bill REAL NOT NULL DEFAULT 0,
    water_ref_bill REAL NOT NULL DEFAULT 0,
    gas_usage REAL NOT NULL DEFAULT 0,
    gas_reference REAL NOT NULL DEFAULT 0,
    gas_bill REAL NOT NULL DEFAULT 0,
    gas_ref_bill REAL NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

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

/** Kayıt nesnesini SQL parametrelerine düzleştirir. */
function recordParams(record) {
  const w = record.waste;
  const u = record.utilities;
  return [
    record.month,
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

// ---------------------------------------------------------------------------
// Aylık kayıtlar
// ---------------------------------------------------------------------------

export function listRecords() {
  return db
    .prepare('SELECT * FROM monthly_records ORDER BY month ASC')
    .all()
    .map(rowToRecord);
}

export function getRecord(month) {
  const row = db.prepare('SELECT * FROM monthly_records WHERE month = ?').get(month);
  return rowToRecord(row);
}

export function recordExists(month) {
  const row = db.prepare('SELECT 1 AS ok FROM monthly_records WHERE month = ?').get(month);
  return Boolean(row);
}

export function countRecords() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM monthly_records').get();
  return Number(row?.count ?? 0);
}

export function insertRecord(record, timestamps = {}) {
  const createdAt = timestamps.createdAt ?? nowIso();
  const updatedAt = timestamps.updatedAt ?? createdAt;
  const sql = `
    INSERT INTO monthly_records (
      month,
      paper_kg, plastic_kg, metal_kg, glass_kg, organic_kg,
      elec_usage, elec_reference, elec_bill, elec_ref_bill,
      water_usage, water_reference, water_bill, water_ref_bill,
      gas_usage, gas_reference, gas_bill, gas_ref_bill,
      note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  db.prepare(sql).run(...recordParams(record), createdAt, updatedAt);
  return getRecord(record.month);
}

export function modifyRecord(month, record) {
  const updatedAt = nowIso();
  const sql = `
    UPDATE monthly_records SET
      paper_kg = ?, plastic_kg = ?, metal_kg = ?, glass_kg = ?, organic_kg = ?,
      elec_usage = ?, elec_reference = ?, elec_bill = ?, elec_ref_bill = ?,
      water_usage = ?, water_reference = ?, water_bill = ?, water_ref_bill = ?,
      gas_usage = ?, gas_reference = ?, gas_bill = ?, gas_ref_bill = ?,
      note = ?, updated_at = ?
    WHERE month = ?
  `;
  const w = record.waste;
  const u = record.utilities;
  const result = db
    .prepare(sql)
    .run(
      w.paper, w.plastic, w.metal, w.glass, w.organic,
      u.electricity.usage, u.electricity.reference, u.electricity.bill, u.electricity.referenceBill,
      u.water.usage, u.water.reference, u.water.bill, u.water.referenceBill,
      u.gas.usage, u.gas.reference, u.gas.bill, u.gas.referenceBill,
      record.note ?? '',
      updatedAt,
      month,
    );
  if (Number(result.changes) === 0) return null;
  return getRecord(month);
}

export function removeRecord(month) {
  const result = db.prepare('DELETE FROM monthly_records WHERE month = ?').run(month);
  return Number(result.changes) > 0;
}

export function clearMonthlyRecords() {
  const result = db.prepare('DELETE FROM monthly_records').run();
  return Number(result.changes);
}

// ---------------------------------------------------------------------------
// Yöneticiler
// ---------------------------------------------------------------------------

export function countAdmins() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM admins').get();
  return Number(row?.count ?? 0);
}

export function findAdminByUsername(username) {
  return db.prepare('SELECT * FROM admins WHERE username = ?').get(username) ?? null;
}

export function findAdminById(id) {
  return db
    .prepare('SELECT id, username, password_hash, created_at FROM admins WHERE id = ?')
    .get(id) ?? null;
}

export function insertAdmin(username, passwordHash) {
  const result = db
    .prepare('INSERT INTO admins (username, password_hash, created_at) VALUES (?, ?, ?)')
    .run(username, passwordHash, nowIso());
  return findAdminById(Number(result.lastInsertRowid));
}

export function setAdminPassword(adminId, passwordHash) {
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(passwordHash, adminId);
}

export function updateAdminUsername(adminId, username) {
  db.prepare('UPDATE admins SET username = ? WHERE id = ?').run(username, adminId);
}

// ---------------------------------------------------------------------------
// Oturumlar
// ---------------------------------------------------------------------------

export function insertSession(tokenHash, adminId, expiresAt) {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare(
    'INSERT INTO sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(tokenHash, adminId, expiresAt, Date.now());
}

export function findSession(tokenHash) {
  return (
    db
      .prepare(
        `SELECT s.token_hash, s.admin_id, s.expires_at, a.username, a.password_hash
         FROM sessions s
         JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ?`,
      )
      .get(tokenHash) ?? null
  );
}

export function removeSession(tokenHash) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function removeOtherSessions(adminId, keepTokenHash) {
  db.prepare('DELETE FROM sessions WHERE admin_id = ? AND token_hash != ?').run(adminId, keepTokenHash);
}

// ---------------------------------------------------------------------------
// Meta & sıfırlama
// ---------------------------------------------------------------------------

export function getMeta(key) {
  const row = db.prepare('SELECT value FROM app_meta WHERE key = ?').get(key);
  return row?.value ?? null;
}

export function setMeta(key, value) {
  db.prepare(
    'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, String(value));
}

export function clearAllData() {
  db.exec(`
    DELETE FROM sessions;
    DELETE FROM monthly_records;
    DELETE FROM admins;
    DELETE FROM app_meta;
  `);
}

export function closeDatabase() {
  try {
    db.close();
  } catch {
    // zaten kapalıysa yoksay
  }
}
