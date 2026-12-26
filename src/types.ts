export type MaterialKey = 'paper' | 'plastic' | 'metal' | 'glass' | 'organic';
export type UtilityKey = 'electricity' | 'water' | 'gas';
export type RangeKey = '6' | '12' | 'all';

export interface WasteValues {
  paper: number;
  plastic: number;
  metal: number;
  glass: number;
  organic: number;
}

export interface UtilityValues {
  usage: number;
  reference: number;
  bill: number;
  referenceBill: number;
}

export interface MonthlyRecord {
  month: string;
  note: string;
  waste: WasteValues;
  utilities: Record<UtilityKey, UtilityValues>;
  createdAt?: string;
  updatedAt?: string;
}

export interface UtilityImpact {
  usage: number;
  reference: number;
  bill: number;
  referenceBill: number;
  savedUsage: number;
  savingTl: number;
  co2SavedKg: number;
  energySavedKwh: number;
  waterSavedL: number;
}

export interface MonthImpact {
  month: string;
  note: string;
  byMaterial: Record<MaterialKey, number>;
  totalWasteKg: number;
  recycledCo2Kg: number;
  recycledEnergyKwh: number;
  recycledWaterL: number;
  utilities: Record<UtilityKey, UtilityImpact>;
  billSavingsTl: number;
  utilityCo2SavedKg: number;
  utilityEnergyKwh: number;
  utilityWaterSavedL: number;
  co2SavedKg: number;
  energySavedKwh: number;
  waterSavedL: number;
}

export interface Totals {
  months: number;
  byMaterial: Record<MaterialKey, number>;
  materialPct: Record<MaterialKey, number>;
  totalWasteKg: number;
  recycledCo2Kg: number;
  recycledEnergyKwh: number;
  recycledWaterL: number;
  billSavingsTl: number;
  utilityCo2SavedKg: number;
  utilityEnergyKwh: number;
  utilityWaterSavedL: number;
  co2SavedKg: number;
  energySavedKwh: number;
  waterSavedL: number;
  utilities: Record<UtilityKey, UtilityImpact>;
}

export interface Equivalent {
  key: 'trees' | 'notebooks' | 'bottles' | 'showers' | 'homeDays' | 'compost';
  value: number;
  unit: string;
  title: string;
  description: string;
}

export interface Summary {
  monthly: MonthImpact[];
  totals: Totals;
  equivalents: Equivalent[];
}

export interface User {
  id?: number;
  username: string;
}

export interface ImpactResponse {
  records: MonthlyRecord[];
  updatedAt: string | null;
}
