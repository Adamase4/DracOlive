export type MovementType = 'ingres' | 'despesa';
export type MovementStatus = 'pagat' | 'pendent';
export type KpiBreakdownKey = 'saldo' | 'ingressos' | 'despeses' | 'banc';
export type SortColumn = 'date' | 'concept' | 'act' | 'status' | 'amount';
export type SortDirection = 'asc' | 'desc';
export type TabId = 'portada' | 'control' | 'moviments' | 'actes' | 'pendents' | 'informes';
export type FirebaseStatus = 'offline' | 'connecting' | 'synced' | 'error';

export interface Movement {
  id: string;
  date: string;
  type: MovementType;
  concept: string;
  amount: number;
  category: string;
  act: string;
  esdeveniment?: string;
  paymentMethod: string;
  status: MovementStatus;
  pendingReturn: boolean;
  member: string;
  notes?: string;
  receiptImage?: string;
  receiptStoragePath?: string;
}

export interface ActProject {
  id: string;
  name: string;
  date: string;
  budget: number;
  status: 'Actiu' | 'Tancat' | string;
  description?: string;
}

export interface ActWithTotals extends ActProject {
  budgetPercent: number;
  ingressos: number;
  despeses: number;
  balanc: number;
  movements: Movement[];
}

export interface MovementFilters {
  type: 'tots' | MovementType;
  category: string;
  act: string;
  event: string;
  status: 'tots' | 'pagat' | 'pendent' | 'retorn';
  payment: string;
  month: string;
}

export interface FilteredSummary {
  ingressos: number;
  despeses: number;
  net: number;
  count: number;
}

export interface TreasuryStats {
  ingressos: number;
  despeses: number;
  saldo: number;
  efectiu: number;
  banc: number;
  retornsPendentsTotal: number;
  facturesPendentsTotal: number;
  retornsList: Movement[];
  facturesList: Movement[];
  count: number;
}

export interface KpiPartida {
  label: string;
  amount: number;
  count: number;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface KpiBreakdownData {
  key: KpiBreakdownKey;
  title: string;
  subtitle: string;
  total: number;
  tone: 'positive' | 'negative' | 'gold' | 'sky';
  partidas: KpiPartida[];
  movements: Movement[];
  filterPreset: Partial<MovementFilters>;
}

export interface MonthlyPoint {
  name: string;
  monthIndex: number;
  Ingressos: number;
  Despeses: number;
}

export interface CashflowPoint {
  name: string;
  monthIndex: number;
  monthCode: string;
  net: number;
  cumulative: number;
  hasActivity: boolean;
}

export interface YearComparison {
  prevYear: string;
  hasPreviousData: boolean;
  saldoDeltaPct: number | null;
  ingressosDeltaPct: number | null;
  despesesDeltaPct: number | null;
}

export interface CategoryBreakdownItem {
  name: string;
  value: number;
}

export interface MovementFormState {
  date: string;
  type: MovementType;
  concept: string;
  amount: string;
  category: string;
  act: string;
  esdeveniment: string;
  paymentMethod: string;
  status: MovementStatus;
  pendingReturn: boolean;
  member: string;
  notes: string;
  receiptImage: string;
  receiptStoragePath?: string;
}

export interface ActFormState {
  name: string;
  date: string;
  budget: string;
  status: string;
  description: string;
}

export interface BarCloseFormState {
  act: string;
  date: string;
  label: string;
  b50: string;
  b20: string;
  b10: string;
  b5: string;
  coinsTotal: string;
  tpvTotal: string;
  initialFloat: string;
}

export interface BarCloseCalculation {
  billsSum: number;
  coins: number;
  cashCounted: number;
  netCash: number;
  tpv: number;
  initialFloat: number;
  grossTotal: number;
  netProfit: number;
}

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'danger' | 'warning';
  onConfirm: () => void | Promise<void>;
}

export interface ThemeClasses {
  bg: string;
  card: string;
  cardHover: string;
  subCard: string;
  heroSurface: string;
  heroSubCard: string;
  input: string;
  option: string;
  muted: string;
  header: string;
  pill: string;
  divider: string;
  divideList: string;
  accentText: string;
  accentBadge: string;
  incomeText: string;
  expenseText: string;
  amberText: string;
  roseText: string;
  emeraldText: string;
  skyText: string;
  subtleHover: string;
  primaryBtn: string;
  secondaryBtn: string;
  whatsappBtn: string;
  warningBtn: string;
  sidebarSurface: string;
  bottomNavSurface: string;
}
