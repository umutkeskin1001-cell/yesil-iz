/**
 * Yeşil İz — ortak hesaplama katmanı.
 * Hem Express API'si hem de React arayüzü bu dosyadaki katsayıları kullanır.
 * Tüm sonuçlar "yaklaşık" eğitim amaçlı değerlerdir.
 */

export const MONTH_NAMES_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

export const MONTH_SHORT_TR = [
  'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz',
  'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara',
];

/**
 * Atık türleri ve 1 kg geri dönüşümün yaklaşık karşılığı.
 * CO2: kg CO2e / kg, enerji: kWh / kg, su: litre / kg
 */
export const MATERIALS = [
  {
    key: 'paper',
    label: 'Kâğıt',
    color: '#3F8F68',
    soft: '#E4F1E9',
    co2PerKg: 1.1,
    energyKwhPerKg: 4.0,
    waterLPerKg: 15,
    tip: 'Kuru ve temiz tut; kartonu katlayıp küçült.',
    bin: 'Mavi kutu',
  },
  {
    key: 'plastic',
    label: 'Plastik',
    color: '#E6AC3E',
    soft: '#FCF0D6',
    co2PerKg: 1.5,
    energyKwhPerKg: 5.8,
    waterLPerKg: 0,
    tip: 'İçini boşalt, şişeyi ayakla ez, kapağını tak.',
    bin: 'Sarı kutu',
  },
  {
    key: 'metal',
    label: 'Metal',
    color: '#7595B3',
    soft: '#E8F0F6',
    co2PerKg: 6.0,
    energyKwhPerKg: 8.0,
    waterLPerKg: 0,
    tip: 'İçecek kutusunu durula ve mümkünse sıkıştır.',
    bin: 'Gri kutu',
  },
  {
    key: 'glass',
    label: 'Cam',
    color: '#4FAEA6',
    soft: '#E2F3F1',
    co2PerKg: 0.3,
    energyKwhPerKg: 1.2,
    waterLPerKg: 0,
    tip: 'Kırma, kapağını ayır ve cam kutusuna bırak.',
    bin: 'Yeşil kutu',
  },
  {
    key: 'organic',
    label: 'Organik',
    color: '#D98563',
    soft: '#FBE9E1',
    co2PerKg: 0.4,
    energyKwhPerKg: 0,
    waterLPerKg: 0,
    tip: 'Meyve-sebze artıklarını kompost kutusuna götür.',
    bin: 'Kompost kutusu',
  },
];

/**
 * Fatura kalemleri. Tüketim birimi başına önlenen karbon.
 */
export const UTILITIES = [
  {
    key: 'electricity',
    label: 'Elektrik',
    unit: 'kWh',
    color: '#E5AD3F',
    soft: '#FBF1D8',
    co2PerUnit: 0.44,
    consumptionText: 'tüketim',
  },
  {
    key: 'water',
    label: 'Su',
    unit: 'm³',
    color: '#5FA8CD',
    soft: '#E6F3F9',
    co2PerUnit: 0.4,
    consumptionText: 'tüketim',
  },
  {
    key: 'gas',
    label: 'Doğal gaz',
    unit: 'm³',
    color: '#DE8362',
    soft: '#FBE9E2',
    co2PerUnit: 2.0,
    consumptionText: 'tüketim',
  },
];

export const MATERIAL_BY_KEY = Object.fromEntries(MATERIALS.map((m) => [m.key, m]));
export const UTILITY_BY_KEY = Object.fromEntries(UTILITIES.map((u) => [u.key, u]));

/** 1 m³ doğal gazın yaklaşık enerji karşılığı (kWh) */
export const GAS_TO_KWH = 10.8;
/** Bir yetişkin ağacın yılda emdiği yaklaşık CO2 (kg) */
export const TREE_CO2_PER_YEAR = 21;
/** 80 yapraklık bir defterin yaklaşık ağırlığı (kg) */
export const NOTEBOOK_KG = 0.4;
/** 500 ml'lik bir pet şişenin yaklaşık ağırlığı (kg) */
export const PET_BOTTLE_KG = 0.028;
/** 5 dakikalık bir duşun yaklaşık su tüketimi (litre) */
export const SHOWER_LITERS = 50;
/** Bir evin günlük ortalama elektrik ihtiyacı (kWh) */
export const HOME_DAILY_KWH = 9;

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function clampNonNegative(value) {
  const n = toNumber(value);
  return n < 0 ? 0 : n;
}

/** Boş bir aylık kayıt iskeleti (formlar için). */
export function createEmptyRecord(month = '') {
  return {
    month,
    note: '',
    waste: Object.fromEntries(MATERIALS.map((m) => [m.key, 0])),
    utilities: Object.fromEntries(
      UTILITIES.map((u) => [u.key, { usage: 0, reference: 0, bill: 0, referenceBill: 0 }]),
    ),
  };
}

/**
 * API'ye gelen kaydı doğrular ve temizler.
 * Eksik sayısal alanlar 0 kabul edilir; negatif / sayı olmayan değerler reddedilir.
 */
export function normalizeRecord(payload = {}) {
  const errors = [];
  const body = payload && typeof payload === 'object' ? payload : {};

  const month = typeof body.month === 'string' ? body.month.trim() : '';
  if (!MONTH_RE.test(month)) {
    errors.push('Ay bilgisi YYYY-AA biçiminde olmalı (ör. 2026-11).');
  }

  let note = '';
  if (body.note != null) {
    if (typeof body.note !== 'string') {
      errors.push('Ay notu metin olmalı.');
    } else {
      note = body.note.trim();
      if (note.length > 240) errors.push('Ay notu en fazla 240 karakter olabilir.');
    }
  }

  const readNumber = (value, label) => {
    if (value === '' || value == null) return 0;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) {
      errors.push(`${label} 0 veya daha büyük bir sayı olmalı.`);
      return 0;
    }
    if (n > 1_000_000_000) {
      errors.push(`${label} çok büyük görünüyor.`);
      return 0;
    }
    return Math.round(n * 10000) / 10000;
  };

  const wasteSource = body.waste && typeof body.waste === 'object' ? body.waste : {};
  const waste = {};
  for (const m of MATERIALS) {
    waste[m.key] = readNumber(wasteSource[m.key], `${m.label} (kg)`);
  }

  const utilitiesSource = body.utilities && typeof body.utilities === 'object' ? body.utilities : {};
  const utilities = {};
  for (const u of UTILITIES) {
    const source =
      utilitiesSource[u.key] && typeof utilitiesSource[u.key] === 'object' ? utilitiesSource[u.key] : {};
    utilities[u.key] = {
      usage: readNumber(source.usage, `${u.label} tüketimi`),
      reference: readNumber(source.reference, `${u.label} referans tüketimi`),
      bill: readNumber(source.bill, `${u.label} faturası`),
      referenceBill: readNumber(source.referenceBill, `${u.label} referans faturası`),
    };
  }

  return {
    ok: errors.length === 0,
    errors,
    value: { month, note, waste, utilities },
  };
}

/**
 * Tek bir ayın ham kaydından tüm etki metriklerini üretir.
 * Tasarruf = referans (geçen yıl aynı ay) − bu ay. Negatifse "aşım" olur.
 */
export function computeImpact(record) {
  const byMaterial = {};
  let totalWasteKg = 0;
  let recycledCo2Kg = 0;
  let recycledEnergyKwh = 0;
  let recycledWaterL = 0;

  for (const m of MATERIALS) {
    const kg = clampNonNegative(record?.waste?.[m.key]);
    byMaterial[m.key] = kg;
    totalWasteKg += kg;
    recycledCo2Kg += kg * m.co2PerKg;
    recycledEnergyKwh += kg * m.energyKwhPerKg;
    recycledWaterL += kg * m.waterLPerKg;
  }

  const utilities = {};
  let billSavingsTl = 0;
  let utilityCo2SavedKg = 0;
  let utilityEnergyKwh = 0;
  let utilityWaterSavedL = 0;

  for (const u of UTILITIES) {
    const raw = record?.utilities?.[u.key] ?? {};
    const usage = clampNonNegative(raw.usage);
    const reference = clampNonNegative(raw.reference);
    const bill = clampNonNegative(raw.bill);
    const referenceBill = clampNonNegative(raw.referenceBill);

    const savedUsage = reference - usage;
    const savingTl = referenceBill - bill;
    const co2SavedKg = savedUsage * u.co2PerUnit;
    let energySavedKwh = 0;
    let waterSavedL = 0;

    if (u.key === 'electricity') energySavedKwh = savedUsage;
    if (u.key === 'gas') energySavedKwh = savedUsage * GAS_TO_KWH;
    if (u.key === 'water') waterSavedL = savedUsage * 1000;

    utilities[u.key] = {
      usage,
      reference,
      bill,
      referenceBill,
      savedUsage,
      savingTl,
      co2SavedKg,
      energySavedKwh,
      waterSavedL,
    };

    billSavingsTl += savingTl;
    utilityCo2SavedKg += co2SavedKg;
    utilityEnergyKwh += energySavedKwh;
    utilityWaterSavedL += waterSavedL;
  }

  return {
    month: record?.month ?? '',
    note: record?.note ?? '',
    byMaterial,
    totalWasteKg,
    recycledCo2Kg,
    recycledEnergyKwh,
    recycledWaterL,
    utilities,
    billSavingsTl,
    utilityCo2SavedKg,
    utilityEnergyKwh,
    utilityWaterSavedL,
    co2SavedKg: recycledCo2Kg + utilityCo2SavedKg,
    energySavedKwh: recycledEnergyKwh + utilityEnergyKwh,
    waterSavedL: recycledWaterL + utilityWaterSavedL,
  };
}

/** Hesaplanmış aylık etkileri dönem toplamına çevirir. */
export function aggregateTotals(monthly) {
  const totals = {
    months: monthly.length,
    byMaterial: Object.fromEntries(MATERIALS.map((m) => [m.key, 0])),
    materialPct: Object.fromEntries(MATERIALS.map((m) => [m.key, 0])),
    totalWasteKg: 0,
    recycledCo2Kg: 0,
    recycledEnergyKwh: 0,
    recycledWaterL: 0,
    billSavingsTl: 0,
    utilityCo2SavedKg: 0,
    utilityEnergyKwh: 0,
    utilityWaterSavedL: 0,
    co2SavedKg: 0,
    energySavedKwh: 0,
    waterSavedL: 0,
    utilities: Object.fromEntries(
      UTILITIES.map((u) => [
        u.key,
        {
          usage: 0,
          reference: 0,
          bill: 0,
          referenceBill: 0,
          savedUsage: 0,
          savingTl: 0,
          co2SavedKg: 0,
          energySavedKwh: 0,
          waterSavedL: 0,
        },
      ]),
    ),
  };

  for (const m of monthly) {
    for (const mat of MATERIALS) totals.byMaterial[mat.key] += m.byMaterial[mat.key];
    totals.totalWasteKg += m.totalWasteKg;
    totals.recycledCo2Kg += m.recycledCo2Kg;
    totals.recycledEnergyKwh += m.recycledEnergyKwh;
    totals.recycledWaterL += m.recycledWaterL;
    totals.billSavingsTl += m.billSavingsTl;
    totals.utilityCo2SavedKg += m.utilityCo2SavedKg;
    totals.utilityEnergyKwh += m.utilityEnergyKwh;
    totals.utilityWaterSavedL += m.utilityWaterSavedL;
    totals.co2SavedKg += m.co2SavedKg;
    totals.energySavedKwh += m.energySavedKwh;
    totals.waterSavedL += m.waterSavedL;

    for (const u of UTILITIES) {
      const dest = totals.utilities[u.key];
      const src = m.utilities[u.key];
      for (const field of Object.keys(dest)) dest[field] += src[field];
    }
  }

  for (const mat of MATERIALS) {
    totals.materialPct[mat.key] =
      totals.totalWasteKg > 0 ? (totals.byMaterial[mat.key] / totals.totalWasteKg) * 100 : 0;
  }

  return totals;
}

/** Toplamlardan tatlı, somut karşılıklar üretir. */
export function buildEquivalents(totals) {
  const positive = (n) => (Number.isFinite(n) && n > 0 ? n : 0);

  return [
    {
      key: 'trees',
      value: Math.round(positive(totals.co2SavedKg) / TREE_CO2_PER_YEAR),
      unit: 'ağaç-yıl',
      title: 'Ağaçlar kadar',
      description: 'Bir yetişkin ağacın bir yılda temizlediği karbon kadar.',
    },
    {
      key: 'notebooks',
      value: Math.round(positive(totals.byMaterial.paper) / NOTEBOOK_KG),
      unit: 'defter',
      title: 'Defterler kadar',
      description: '80 yapraklık bir defter için gereken kâğıt kadar.',
    },
    {
      key: 'bottles',
      value: Math.round(positive(totals.byMaterial.plastic) / PET_BOTTLE_KG),
      unit: 'pet şişe',
      title: 'Pet şişeler kadar',
      description: '500 ml’lik pet şişelerin toplam ağırlığı kadar.',
    },
    {
      key: 'showers',
      value: Math.round(positive(totals.waterSavedL) / SHOWER_LITERS),
      unit: 'duş',
      title: 'Duşlar kadar',
      description: '5 dakikalık bir duşta harcanan su kadar.',
    },
    {
      key: 'homeDays',
      value: Math.round(positive(totals.energySavedKwh) / HOME_DAILY_KWH),
      unit: 'ev günü',
      title: 'Ev enerjisi kadar',
      description: 'Bir evin günlük elektrik ihtiyacı kadar enerji.',
    },
    {
      key: 'compost',
      value: Math.round(positive(totals.byMaterial.organic)),
      unit: 'kg kompost',
      title: 'Bereketli kompost',
      description: 'Organik atıklardan toprağa kazandırılan kompost.',
    },
  ];
}

/** Aylık ham kayıt dizisini (eskiden yeniye sıralı) özetler. */
export function summarize(records = []) {
  const monthly = records.map(computeImpact);
  const totals = aggregateTotals(monthly);
  return { monthly, totals, equivalents: buildEquivalents(totals) };
}

/** Sayıyı güvenli biçimde yuvarlar. */
export function roundTo(value, digits = 0) {
  const f = 10 ** digits;
  return Math.round(toNumber(value) * f) / f;
}
