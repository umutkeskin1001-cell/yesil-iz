import {
  countAdmins,
  countRecords,
  insertAdmin,
  insertRecord,
  getMeta,
  setMeta,
  clearAllData,
} from './db.js';
import { hashPassword } from './auth.js';

const SEED_MONTHS = 18;
const ELECTRICITY_PRICE = 3.6; // TL / kWh
const WATER_PRICE = 36; // TL / m³
const GAS_PRICE = 13.5; // TL / m³

const LATEST_YEAR_NOTES = {
  1: 'Yeni yılın ilk ayında tasarruf edilen elektrikle iki sınıfın aylık aydınlatması karşılandı.',
  2: 'Kütüphanedeki “oku ve paylaş” kampanyası 210 kg kâğıdı geri kazandırdı.',
  3: '22 Mart Dünya Su Günü’nde koridorlara su ayak izi afişleri asıldı.',
  4: 'Bahar temizliğinde bahçeden toplanan organik atıklar komposta dönüştü.',
  5: 'Sınıflar arası geri dönüşüm yarışını 7-A sınıfı 236 kg ile kazandı.',
  6: 'Dönem sonu şenliğindeki geri dönüşüm stantları büyük ilgi gördü.',
  7: 'Yaz okulu öğrencileri pet şişe kapaklarından rengârenk bir pano yaptı.',
  8: 'Atölyede eski defter yaprakları geri dönüştürülerek not kâğıdına dönüştü.',
  9: 'Yeni gelen 5. sınıflara “Kutuna sahip çık” oryantasyon turu düzenlendi.',
  10: 'Velilerin de katıldığı cumartesi toplama gününde 420 kg atık toplandı.',
  11: '5-A sınıfı 214 kg kâğıt toplayarak ayın şampiyonu oldu; bahçeye iki yeni fidan diktik.',
  12: 'Kış tatili öncesi tüm sınıflarda “boşa akmasın” su kontrolü yapıldı.',
};

const PREVIOUS_YEAR_NOTES = {
  6: 'Kâğıt toplama kutusu ilk kez dolup taştı; yaz öncesi güzel bir final oldu.',
  7: 'Yaz okulundaki gönüllü öğrenciler plastik ve cam toplamaya devam etti.',
  8: 'Sıcak havaya rağmen kompost kutusu düzenli beslendi, organik atık azalmadı.',
  9: 'Yeni eğitim yılında tüm sınıflara renkli geri dönüşüm kutuları yerleştirildi.',
  10: '4. sınıflar mahalle esnafından 180 kg kâğıt toplayarak aya damga vurdu.',
  11: 'Kutuların üzerine “Dur, atma!” etiketleri yapıştırıldı; cam toplamada rekor kırıldı.',
  12: 'Kış soğuğuna rağmen metal kutuları en çok toplayan sınıf 6-B oldu.',
};

const WASTE_SEASON = { 1: 0.96, 2: 0.94, 3: 1.02, 4: 1.04, 5: 1.0, 6: 0.94, 7: 0.86, 8: 0.88, 9: 1.02, 10: 1.05, 11: 1.04, 12: 0.98 };
const WATER_SEASON = { 1: 126, 2: 124, 3: 132, 4: 138, 5: 146, 6: 156, 7: 162, 8: 158, 9: 144, 10: 136, 11: 132, 12: 128 };
const GAS_SEASON = { 1: 760, 2: 690, 3: 470, 4: 280, 5: 150, 6: 75, 7: 55, 8: 60, 9: 120, 10: 260, 11: 460, 12: 680 };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value) {
  return Math.round(value);
}

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function addMonths(date, delta) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1));
}

function lastCompletedMonth(now = new Date()) {
  return addMonths(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)), -1);
}

/**
 * 18 aylık örnek veri üretir. Son ay, bugünden önceki tamamlanmış aydır.
 * Değerler gerçekçi ve öğretici olsun diye mevsimsellik + artan katılım içerir.
 */
export function buildSeedRecords(now = new Date()) {
  const end = lastCompletedMonth(now);
  const start = addMonths(end, -(SEED_MONTHS - 1));
  const rng = mulberry32(20260614);
  const latestYear = end.getUTCFullYear();
  const records = [];

  for (let i = 0; i < SEED_MONTHS; i += 1) {
    const date = addMonths(start, i);
    const year = date.getUTCFullYear();
    const monthNum = date.getUTCMonth() + 1;
    const t = i / (SEED_MONTHS - 1);

    // --- Geri dönüşüm ---
    const totalBase = 960 + 390 * t + (rng() - 0.5) * 80;
    const totalWaste = round(totalBase * WASTE_SEASON[monthNum]);
    const paperShare = 0.445 + 0.025 * Math.sin(i * 0.85 + 0.4);
    const plasticShare = 0.225 + 0.012 * Math.cos(i * 1.1);
    const metalShare = 0.125 + 0.01 * Math.sin(i * 0.7 + 1.2);
    const glassShare = 0.1 + 0.008 * Math.cos(i * 0.9 + 0.5);
    const paper = round(totalWaste * paperShare);
    const plastic = round(totalWaste * plasticShare);
    const metal = round(totalWaste * metalShare);
    const glass = round(totalWaste * glassShare);
    const organic = Math.max(0, totalWaste - (paper + plastic + metal + glass));

    // --- Elektrik ---
    const elecBase =
      monthNum === 1 || monthNum === 2 || monthNum === 12 ? 6700 : monthNum >= 6 && monthNum <= 8 ? 5900 : 5650;
    const elecRef = round(elecBase * (1 + 0.012 * i) + (rng() - 0.5) * 360);
    const elecRate = clamp(0.07 + 0.085 * t + (rng() - 0.5) * 0.024, 0.04, 0.24);
    const elecUsage = round(elecRef * (1 - elecRate));
    const elecRefBill = round(elecRef * ELECTRICITY_PRICE);
    const elecBill = round(elecUsage * ELECTRICITY_PRICE);

    // --- Su ---
    const waterRef = round(
      WATER_SEASON[monthNum] * (1 + 0.01 * i) * (1.02 + 0.03 * t) + (rng() - 0.5) * 14,
    );
    const waterRate = clamp(0.055 + 0.08 * t + (rng() - 0.5) * 0.024, 0.03, 0.22);
    const waterUsage = round(waterRef * (1 - waterRate));
    const waterRefBill = round(waterRef * WATER_PRICE);
    const waterBill = round(waterUsage * WATER_PRICE);

    // --- Doğal gaz ---
    const gasRef = round(
      GAS_SEASON[monthNum] * (1 + 0.011 * i) * (1.03 + 0.04 * t) + (rng() - 0.5) * 28,
    );
    const gasRate = clamp(0.06 + 0.09 * t + (rng() - 0.5) * 0.028, 0.035, 0.25);
    const gasUsage = round(gasRef * (1 - gasRate));
    const gasRefBill = round(gasRef * GAS_PRICE);
    const gasBill = round(gasUsage * GAS_PRICE);

    // --- Not & zaman damgası ---
    const note =
      year === latestYear
        ? LATEST_YEAR_NOTES[monthNum]
        : PREVIOUS_YEAR_NOTES[monthNum] ?? LATEST_YEAR_NOTES[monthNum];

    const next = addMonths(date, 1);
    let stamp = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth(), 3, 9, 0, 0));
    if (stamp.getTime() > now.getTime()) {
      stamp = new Date(now.getTime() - 60 * 60 * 1000);
    }

    records.push({
      month: monthKey(date),
      note: note ?? '',
      waste: { paper, plastic, metal, glass, organic },
      utilities: {
        electricity: { usage: elecUsage, reference: elecRef, bill: elecBill, referenceBill: elecRefBill },
        water: { usage: waterUsage, reference: waterRef, bill: waterBill, referenceBill: waterRefBill },
        gas: { usage: gasUsage, reference: gasRef, bill: gasBill, referenceBill: gasRefBill },
      },
      createdAt: stamp.toISOString(),
      updatedAt: stamp.toISOString(),
    });
  }

  return records;
}

/** Yönetici hesabı yoksa ortam değişkenlerinden (veya varsayılandan) oluşturur. */
export function ensureAdmin() {
  if (countAdmins() > 0) return null;
  const username = (process.env.ADMIN_USERNAME || 'admin').trim() || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'yesiliz2026';
  const admin = insertAdmin(username, hashPassword(password));
  return admin;
}

/** Örnek verileri yalnızca ilk kurulumda yükler. */
export function seedSampleData(now = new Date()) {
  const records = buildSeedRecords(now);
  for (const record of records) {
    insertRecord(record, { createdAt: record.createdAt, updatedAt: record.updatedAt });
  }
  setMeta('seeded', '1');
  setMeta('seeded_at', new Date().toISOString());
  return records.length;
}

export function ensureSeedData(now = new Date()) {
  if (getMeta('seeded') === '1') return 0;
  if (countRecords() > 0) {
    setMeta('seeded', '1');
    return 0;
  }
  return seedSampleData(now);
}

/** Her şeyi sıfırlar, varsayılan yöneticiyi ve örnek verileri yeniden kurar. */
export function resetEverything(now = new Date()) {
  clearAllData();
  const admin = ensureAdmin();
  const count = seedSampleData(now);
  return { admin, count };
}
