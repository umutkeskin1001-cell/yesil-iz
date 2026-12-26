import {
  Apple,
  CupSoda,
  Droplets,
  FileText,
  Flame,
  GlassWater,
  Home,
  NotebookPen,
  Package,
  ShowerHead,
  Sprout,
  Trees,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Equivalent, MaterialKey, UtilityKey } from '../types';

export const MATERIAL_ICONS: Record<MaterialKey, LucideIcon> = {
  paper: FileText,
  plastic: CupSoda,
  metal: Package,
  glass: GlassWater,
  organic: Apple,
};

export const UTILITY_ICONS: Record<UtilityKey, LucideIcon> = {
  electricity: Zap,
  water: Droplets,
  gas: Flame,
};

export const EQUIVALENT_ICONS: Record<Equivalent['key'], LucideIcon> = {
  trees: Trees,
  notebooks: NotebookPen,
  bottles: CupSoda,
  showers: ShowerHead,
  homeDays: Home,
  compost: Sprout,
};
