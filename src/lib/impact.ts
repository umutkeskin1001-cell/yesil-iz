import {
  MATERIALS as rawMaterials,
  UTILITIES as rawUtilities,
  MATERIAL_BY_KEY as rawMaterialByKey,
  UTILITY_BY_KEY as rawUtilityByKey,
  computeImpact as rawComputeImpact,
  summarize as rawSummarize,
  aggregateTotals as rawAggregateTotals,
  buildEquivalents as rawBuildEquivalents,
  normalizeRecord as rawNormalizeRecord,
  createEmptyRecord as rawCreateEmptyRecord,
  MONTH_RE,
  GAS_TO_KWH,
  TREE_CO2_PER_YEAR,
  NOTEBOOK_KG,
  PET_BOTTLE_KG,
  SHOWER_LITERS,
  HOME_DAILY_KWH,
} from '../../shared/impact.js';
import type {
  Equivalent,
  MaterialKey,
  MonthImpact,
  MonthlyRecord,
  Totals,
  UtilityKey,
} from '../types';

export interface MaterialMeta {
  key: MaterialKey;
  label: string;
  color: string;
  soft: string;
  co2PerKg: number;
  energyKwhPerKg: number;
  waterLPerKg: number;
  tip: string;
  bin: string;
}

export interface UtilityMeta {
  key: UtilityKey;
  label: string;
  unit: string;
  color: string;
  soft: string;
  co2PerUnit: number;
  consumptionText: string;
}

export interface NormalizedRecordResult {
  ok: boolean;
  errors: string[];
  value: MonthlyRecord;
}

export const MATERIALS = rawMaterials as MaterialMeta[];
export const UTILITIES = rawUtilities as UtilityMeta[];
export const MATERIAL_BY_KEY = rawMaterialByKey as Record<MaterialKey, MaterialMeta>;
export const UTILITY_BY_KEY = rawUtilityByKey as Record<UtilityKey, UtilityMeta>;
export const computeImpact = rawComputeImpact as (record: MonthlyRecord) => MonthImpact;
export const summarize = rawSummarize as (records: MonthlyRecord[]) => {
  monthly: MonthImpact[];
  totals: Totals;
  equivalents: Equivalent[];
};
export const aggregateTotals = rawAggregateTotals as (monthly: MonthImpact[]) => Totals;
export const buildEquivalents = rawBuildEquivalents as (totals: Totals) => Equivalent[];
export const normalizeRecord = rawNormalizeRecord as (payload: unknown) => NormalizedRecordResult;
export const createEmptyRecord = rawCreateEmptyRecord as unknown as (month?: string) => MonthlyRecord;

export {
  MONTH_RE,
  GAS_TO_KWH,
  TREE_CO2_PER_YEAR,
  NOTEBOOK_KG,
  PET_BOTTLE_KG,
  SHOWER_LITERS,
  HOME_DAILY_KWH,
};
