import type { MovementFilters, MovementType } from '../types/treasury';

export const APP_ID = import.meta.env.VITE_APP_ID || 'el-tresor-del-drac-v1';

export const STORAGE_KEY_MOVEMENTS = 'tresor_drac_movements_v2';
export const STORAGE_KEY_ACTS = 'tresor_drac_acts_v2';
export const STORAGE_KEY_EVENTS = 'tresor_drac_events_v2';
export const STORAGE_KEY_CATEGORIES_INGRES = 'tresor_drac_cat_ingres_v2';
export const STORAGE_KEY_CATEGORIES_DESPESA = 'tresor_drac_cat_despesa_v2';
export const STORAGE_KEY_YEARS = 'tresor_drac_years_v2';
export const STORAGE_KEY_DARK = 'tresor_drac_dark_v2';
export const STORAGE_KEY_FB_CUSTOM = 'tresor_drac_fb_custom_v2';
export const STORAGE_KEY_PIN_UNLOCKED = 'tresor_drac_pin_unlocked_v2';

export const DEFAULT_EVENT_LABEL = 'Sense esdeveniment específic';

export const DEFAULT_FILTERS: MovementFilters = {
  type: 'tots',
  category: 'totes',
  act: 'tots',
  event: 'tots',
  status: 'tots',
  payment: 'tots',
  month: 'tots',
};

export const MONTH_OPTIONS = [
  { code: '01', label: 'Gener' },
  { code: '02', label: 'Febrer' },
  { code: '03', label: 'Març' },
  { code: '04', label: 'Abril' },
  { code: '05', label: 'Maig' },
  { code: '06', label: 'Juny' },
  { code: '07', label: 'Juliol' },
  { code: '08', label: 'Agost' },
  { code: '09', label: 'Setembre' },
  { code: '10', label: 'Octubre' },
  { code: '11', label: 'Novembre' },
  { code: '12', label: 'Desembre' },
] as const;

export const CATEGORIES_INGRES = [
  'Barres',
  'Actuacions',
  'Subvencions',
  'Marxandatge',
  'Quotes',
  'Patrocinis',
  'Altres',
] as const;

export const CATEGORIES_DESPESA = [
  'Pirotècnia',
  'Barres',
  'Seguretat',
  'Assegurances',
  'Material',
  'Transport',
  'Marxandatge',
  'Dietes i Colles',
  'Gestió i Taxes',
  'Altres',
] as const;

export const ALL_CATEGORIES: string[] = Array.from(
  new Set<string>([...CATEGORIES_INGRES, ...CATEGORIES_DESPESA])
);

export const PAYMENT_METHODS = [
  'Transferència',
  'Caixa Efectiu',
  'Datàfon / TPV',
  'Targeta Colla',
  'Bizum',
  'Rebut domiciliat',
  'Avançat per membre',
] as const;

export const CHART_COLORS = [
  '#facc15',
  '#10b981',
  '#f59e0b',
  '#38bdf8',
  '#f43f5e',
  '#a78bfa',
  '#fb923c',
  '#34d399',
  '#e879f9',
] as const;

export interface QuickTemplate {
  id: string;
  label: string;
  type: MovementType;
  category: string;
  concept: string;
  paymentMethod: string;
}

export const QUICK_TEMPLATES: QuickTemplate[] = [
  {
    id: 'tpl-piro',
    label: '🔥 Pirotècnia',
    type: 'despesa',
    category: 'Pirotècnia',
    concept: 'Comanda Pirotècnia ',
    paymentMethod: 'Transferència',
  },
  {
    id: 'tpl-barra',
    label: '🍻 Reposició Barra',
    type: 'despesa',
    category: 'Barres',
    concept: 'Reposició begudes i gel ',
    paymentMethod: 'Targeta Colla',
  },
  {
    id: 'tpl-furgo',
    label: '🚐 Furgoneta / Gasoil',
    type: 'despesa',
    category: 'Transport',
    concept: 'Lloguer / Gasoil furgoneta ',
    paymentMethod: 'Targeta Colla',
  },
  {
    id: 'tpl-dietes',
    label: '🥪 Dietes Colla',
    type: 'despesa',
    category: 'Dietes i Colles',
    concept: 'Avituallament / Sopar colla ',
    paymentMethod: 'Caixa Efectiu',
  },
  {
    id: 'tpl-quota',
    label: '🎟️ Quota Soci',
    type: 'ingres',
    category: 'Quotes',
    concept: 'Quota membre colla - ',
    paymentMethod: 'Bizum',
  },
];
