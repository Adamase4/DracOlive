import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Flame,
  Zap,
  Search,
  Calendar,
  CalendarDays,
  Plus,
  ScanLine,
  Sun,
  Moon,
  Compass,
  Smartphone,
  ArrowUpRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Share2,
  Copy,
  Check,
  LayoutDashboard,
  Receipt,
  FolderKanban,
  FileText,
  Download,
  Trash2,
  Edit3,
  X,
  Cloud,
  CloudOff,
  RefreshCw,
  Lock,
  Unlock,
  ShieldCheck,
  Camera,
  Image,
  Eye,
  Printer,
  Wallet,
  TrendingUp,
  TrendingDown,
  Sparkles,
  HandCoins,
  Calculator,
  Coins,
  Landmark,
  Banknote,
  Command,
  Filter
} from 'lucide-react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  doc,
  collection,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
  getDocs
} from 'firebase/firestore';

// ============================================================================
// CONFIGURACIÓ DE FIREBASE (ENGANXA AQUÍ LES TEVES 6 CLAUS DEL PROJECTE)
// ============================================================================
const MANUAL_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBa5CNX9QBfUR7XVIdJSJwAY6h5_rEBCAU",
  authDomain: "el-tresor-del-drac.firebaseapp.com",
  projectId: "el-tresor-del-drac",
  storageBucket: "el-tresor-del-drac.firebasestorage.app",
  messagingSenderId: "697839585559",
  appId: "1:697839585559:web:cc8569cda4363128cf4f52"
};

const APP_ID = 'el-tresor-del-drac-v1';
const STORAGE_KEY_MOVEMENTS = 'tresor_drac_movements_v2';
const STORAGE_KEY_ACTS = 'tresor_drac_acts_v2';
const STORAGE_KEY_EVENTS = 'tresor_drac_events_v2';
const STORAGE_KEY_CATEGORIES_INGRES = 'tresor_drac_cat_ingres_v2';
const STORAGE_KEY_CATEGORIES_DESPESA = 'tresor_drac_cat_despesa_v2';
const STORAGE_KEY_YEARS = 'tresor_drac_years_v2';
const STORAGE_KEY_DARK = 'tresor_drac_dark_v2';
const STORAGE_KEY_FB_CUSTOM = 'tresor_drac_fb_custom_v2';
const STORAGE_KEY_PIN_UNLOCKED = 'tresor_drac_pin_unlocked_v2';

// ============================================================================
// TIPUS ESTRICTES I SEGURETAT (SANITITZACIÓ I VALIDACIÓ DE TIQUETS)
// ============================================================================
type MovementType = 'ingres' | 'despesa';
type MovementStatus = 'pagat' | 'pendent';
type KpiBreakdownKey = 'saldo' | 'ingressos' | 'despeses' | 'banc';
type SortColumn = 'date' | 'concept' | 'act' | 'status' | 'amount';
type SortDirection = 'asc' | 'desc';

interface Movement {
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
}

interface ActProject {
  id: string;
  name: string;
  date: string;
  budget: number;
  status: string;
  description?: string;
}

interface MovementFilters {
  type: 'tots' | MovementType;
  category: string;
  act: string;
  event: string;
  status: 'tots' | 'pagat' | 'pendent' | 'retorn';
  payment: string;
}

interface FilteredSummary {
  ingressos: number;
  despeses: number;
  net: number;
  count: number;
}

interface KpiPartida {
  label: string;
  amount: number;
  count: number;
  tone: 'positive' | 'negative' | 'neutral';
}

interface KpiBreakdownData {
  key: KpiBreakdownKey;
  title: string;
  subtitle: string;
  total: number;
  tone: 'positive' | 'negative' | 'gold' | 'sky';
  partidas: KpiPartida[];
  movements: Movement[];
  filterPreset: Partial<MovementFilters>;
}

const DEFAULT_FILTERS: MovementFilters = {
  type: 'tots',
  category: 'totes',
  act: 'tots',
  event: 'tots',
  status: 'tots',
  payment: 'tots'
};

/** Sanititza la cadena de cerca eliminant caràcters de control i espais sobrants */
function sanitizeSearchQuery(raw: string): string {
  return raw
    .replace(/[<>\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Valida que la URL o Data URI del tiquet sigui segura abans de renderitzar-la */
function isValidReceiptSrc(src?: string): boolean {
  if (!src || typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// ============================================================================
// EMBLEMA HOLOGRÀFIC DEL DRAC (SVG ORIGINAL AMB BRILLANTOR ESPECULAR)
// ============================================================================
const DracEmblem = ({ size = 'md' }: { size?: 'md' | 'lg' }) => {
  const dims = size === 'lg' ? 'w-16 h-16 rounded-2xl' : 'w-10 h-10 rounded-xl';
  const svgDims = size === 'lg' ? 'w-10 h-10' : 'w-6 h-6';
  return (
    <div className="relative group shrink-0">
      <div
        className={`absolute -inset-1 ${
          size === 'lg' ? 'rounded-3xl' : 'rounded-2xl'
        } bg-gradient-to-tr from-yellow-400/35 via-emerald-400/20 to-amber-300/35 blur-md opacity-80 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
      />
      <div
        className={`relative ${dims} bg-gradient-to-br from-[#2b521e] via-[#172e10] to-[#0b1708] border border-yellow-300/55 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_10px_25px_-5px_rgba(250,204,21,0.28)] flex items-center justify-center overflow-hidden`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(254,240,138,0.25),transparent_60%)] pointer-events-none" />
        <svg viewBox="0 0 64 64" fill="none" className={`${svgDims} relative z-10 drop-shadow-[0_2px_8px_rgba(250,204,21,0.45)]`} aria-hidden="true">
          <path
            d="M36 8C26 12 20 20 22 30C16 28 13 22 15 16C10 22 10 33 17 40C22 45 20 52 15 56C25 56 35 51 39 42C44 44 50 42 53 37C47 38 43 35 43 30C48 28 52 23 52 17C47 20 42 20 39 17C41 13 40 10 36 8Z"
            fill="#FACC15"
          />
          <path
            d="M46 13L50 10L49 15L54 16L49 18"
            stroke="#FEF08A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="33" cy="22" r="2.2" fill="#14200F" />
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// DADES OFICIALS VERIFICADES (83 MOVIMENTS · EXERCICIS 2025–2026)
// ============================================================================
const INITIAL_ACTS: ActProject[] = [
  { id: 'act-1', name: 'Nit de les Bèsties III', date: '2026-10-31', budget: 4500, status: 'Actiu', description: 'Correfoc central, barra popular i espectacle pirotècnic de tardor.' },
  { id: 'act-2', name: 'Correfoc Montcada i Reixac', date: '2026-11-07', budget: 1250, status: 'Tancat', description: 'Sortida convidada i cercavila de foc nocturna.' },
  { id: 'act-3', name: "Festa Major d'Estiu", date: '2026-08-16', budget: 2500, status: 'Tancat', description: 'Correfoc de Festa Major, taller infantil i venda de marxandatge.' },
  { id: 'act-4', name: 'Correfoc de Sant Joan', date: '2026-06-24', budget: 1800, status: 'Tancat', description: 'Encesa de la foguera, cercavila i barra de revetlla.' },
  { id: 'act-5', name: 'Trobada de Bèsties de Foc', date: '2026-05-18', budget: 1300, status: 'Tancat', description: 'Trobada intercomarcal de bèsties i tabalers.' },
  { id: 'act-6', name: 'Fira Medieval', date: '2026-04-12', budget: 900, status: 'Tancat', description: 'Animació de carrer i cercavila de foc històric.' },
  { id: 'act-7', name: 'Subvencions i Convenis', date: '2026-09-15', budget: 5000, status: 'Actiu', description: 'Ajuts públics culturals i convenis anuals.' },
  { id: 'act-8', name: 'Gestió i Estructura Colla', date: '2026-01-15', budget: 3500, status: 'Actiu', description: 'Quotes, assegurances, manteniment del Drac i material de seguretat.' }
];

const INITIAL_EVENTS = [
  'Sense esdeveniment específic',
  'Correfoc Central',
  'Barra Nocturna',
  'Tabalada i Cercavila',
  'Encesa de Lluïment',
  'Taller Infantil de Foc',
  'Sopar de Germanor',
  'Assaig General',
  'Assemblea de Colla'
];

const INITIAL_MOVEMENTS: Movement[] = [
  { id: 'MOV-001', date: '2026-11-07', type: 'despesa', concept: 'Furgo Montcada', amount: 82.01, category: 'Transport', act: 'Correfoc Montcada i Reixac', esdeveniment: 'Correfoc Central', paymentMethod: 'Avançat per membre', status: 'pagat', pendingReturn: true, member: 'Adán', notes: 'Avançat per Adán. Pendent de retorn.', receiptImage: '' },
  { id: 'MOV-002', date: '2026-10-31', type: 'despesa', concept: 'Seguretat', amount: 163.35, category: 'Seguretat', act: 'Nit de les Bèsties III', esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pendent', pendingReturn: false, member: 'Tresoreria', notes: 'Factura pendent de pagament.', receiptImage: '' },
  { id: 'MOV-003', date: '2026-10-31', type: 'ingres', concept: 'Recaptació Barra Principal - Nit de les Bèsties III', amount: 3842.50, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Tancament caixa barra nit.', receiptImage: '' },
  { id: 'MOV-004', date: '2026-10-31', type: 'ingres', concept: 'Recaptació Barra Tarda - Nit de les Bèsties III', amount: 1420.80, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Tabalada i Cercavila', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Torn tarda tabalada i cercavila.', receiptImage: '' },
  { id: 'MOV-005', date: '2026-10-31', type: 'ingres', concept: 'Venda Tickets Entrepans Barra Nit Bèsties', amount: 420.00, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Planxa entrepans calents.', receiptImage: '' },
  { id: 'MOV-006', date: '2026-10-31', type: 'ingres', concept: 'Venda Marxandatge - Nit de les Bèsties III', amount: 685.00, category: 'Marxandatge', act: 'Nit de les Bèsties III', esdeveniment: 'Correfoc Central', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Marxandatge', notes: 'Samarretes i mocadors a plaça.', receiptImage: '' },
  { id: 'MOV-007', date: '2026-10-31', type: 'despesa', concept: 'Pirotècnia Igual - Comanda Nit de les Bèsties', amount: 1845.50, category: 'Pirotècnia', act: 'Nit de les Bèsties III', esdeveniment: 'Encesa de Lluïment', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Carretilles, sortidors i traca final.', receiptImage: '' },
  { id: 'MOV-008', date: '2026-10-31', type: 'despesa', concept: 'Reposició Begudes i Gel Barra Nit de les Bèsties', amount: 612.40, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Compra dissabte tarda.', receiptImage: '' },
  { id: 'MOV-009', date: '2026-10-31', type: 'despesa', concept: 'Gels i Supermercat Nit de les Bèsties', amount: 114.85, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Llimones, gel i estris barra.', receiptImage: '' },
  { id: 'MOV-010', date: '2026-10-31', type: 'despesa', concept: 'Ambulància Preventiva Nit de les Bèsties III', amount: 450.00, category: 'Seguretat', act: 'Nit de les Bèsties III', esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Servei sanitari preventiu obligatori.', receiptImage: '' },
  { id: 'MOV-011', date: '2026-10-31', type: 'despesa', concept: 'Sopar Colles Convidades Nit de les Bèsties', amount: 485.60, category: 'Dietes i Colles', act: 'Nit de les Bèsties III', esdeveniment: 'Sopar de Germanor', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Avituallament 85 membres colles.', receiptImage: '' },
  { id: 'MOV-012', date: '2026-10-31', type: 'despesa', concept: 'Esmorzar Muntatge Escenari i Barra', amount: 76.40, category: 'Dietes i Colles', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Equip muntatge matí.', receiptImage: '' },
  { id: 'MOV-013', date: '2026-10-30', type: 'despesa', concept: 'Lloguer Equip de So i Llums Nit de les Bèsties', amount: 780.00, category: 'Material', act: 'Nit de les Bèsties III', esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Sonorització plaça i il·luminació.', receiptImage: '' },
  { id: 'MOV-014', date: '2026-10-30', type: 'despesa', concept: 'Fiança Lloguer Equip So (Recuperada)', amount: 200.00, category: 'Material', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Dipòsit inicial equip so.', receiptImage: '' },
  { id: 'MOV-015', date: '2026-11-04', type: 'ingres', concept: 'Retorn Fiança Lloguer Equip So', amount: 200.00, category: 'Altres', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Devolució dipòsit material so.', receiptImage: '' },
  { id: 'MOV-016', date: '2026-10-29', type: 'ingres', concept: 'Recaptació Guardioles Comerços Barri', amount: 185.00, category: 'Patrocinis', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Recollida 6 guardioles establiments.', receiptImage: '' },
  { id: 'MOV-017', date: '2026-10-29', type: 'despesa', concept: 'Compra Cinta Balisar, Brides i Cinta Americana', amount: 64.20, category: 'Material', act: 'Nit de les Bèsties III', esdeveniment: 'Correfoc Central', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Senyalització recorregut foc.', receiptImage: '' },
  { id: 'MOV-018', date: '2026-10-28', type: 'despesa', concept: 'Impremta Ràpida - Cartells i Polseres', amount: 182.47, category: 'Material', act: 'Nit de les Bèsties III', esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Impressió cartells A2 i polseres.', receiptImage: '' },
  { id: 'MOV-019', date: '2026-10-28', type: 'ingres', concept: 'Venda Bosses Tela Drac (5 uds)', amount: 25.00, category: 'Marxandatge', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Marxandatge', notes: 'Tote bags serigrafiades.', receiptImage: '' },
  { id: 'MOV-020', date: '2026-10-27', type: 'ingres', concept: 'Venda Dessuadores Infantil (4 uds)', amount: 75.00, category: 'Marxandatge', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Bizum', status: 'pagat', pendingReturn: false, member: 'Comissió Marxandatge', notes: 'Talles infantils colla.', receiptImage: '' },
  { id: 'MOV-021', date: '2026-10-26', type: 'ingres', concept: 'Venda Dessuadores Colla (8 uds)', amount: 200.00, category: 'Marxandatge', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Bizum', status: 'pagat', pendingReturn: false, member: 'Comissió Marxandatge', notes: 'Comanda interna membres.', receiptImage: '' },
  { id: 'MOV-022', date: '2026-10-25', type: 'despesa', concept: 'Ferreteria: Cargols, Pinces i Malla Drac', amount: 94.30, category: 'Material', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Recanvis punts de foc.', receiptImage: '' },
  { id: 'MOV-023', date: '2026-10-24', type: 'despesa', concept: 'Aigua i Refrescos Assaig General', amount: 38.60, category: 'Dietes i Colles', act: 'Nit de les Bèsties III', esdeveniment: 'Assaig General', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Assaig coreografia foc i tabals.', receiptImage: '' },
  { id: 'MOV-024', date: '2026-10-22', type: 'despesa', concept: 'Piles, Llanterna Frontal i Walkie-Talkies', amount: 129.90, category: 'Material', act: 'Nit de les Bèsties III', esdeveniment: 'Correfoc Central', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Comunicació caps de colla.', receiptImage: '' },
  { id: 'MOV-025', date: '2026-10-20', type: 'despesa', concept: 'Got Reutilitzable Serigrafiat (500 uds)', amount: 275.00, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Gots ecològics amb escut colla.', receiptImage: '' },
  { id: 'MOV-026', date: '2026-10-18', type: 'ingres', concept: 'Patrocini Bar La Plaça', amount: 150.00, category: 'Patrocinis', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Patrocini trobada tabals.', receiptImage: '' },
  { id: 'MOV-027', date: '2026-10-15', type: 'despesa', concept: 'Taxa Ocupació Via Pública i Permisos Ajuntament', amount: 145.00, category: 'Gestió i Taxes', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Permís espectacle pirotècnic i barra.', receiptImage: '' },
  { id: 'MOV-028', date: '2026-10-14', type: 'ingres', concept: 'Patrocini Taller Mecànic Vallès', amount: 250.00, category: 'Patrocinis', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Col·laboració programa actes.', receiptImage: '' },
  { id: 'MOV-029', date: '2026-10-10', type: 'ingres', concept: 'Patrocini Comerç Local - Forn de Pa Sant Jordi', amount: 300.00, category: 'Patrocinis', act: 'Nit de les Bèsties III', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Logotip cartell oficial.', receiptImage: '' },
  { id: 'MOV-030', date: '2026-10-05', type: 'ingres', concept: 'Quota Nou Membre Alta Octubre', amount: 40.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Bizum', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Alta portador.', receiptImage: '' },
  { id: 'MOV-031', date: '2026-11-03', type: 'ingres', concept: 'Retorn Envàs Cascos Cerveceria', amount: 25.00, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Devolució caixes buides.', receiptImage: '' },
  { id: 'MOV-032', date: '2026-11-01', type: 'despesa', concept: 'Distribuïdora Begudes Vallès - Barra', amount: 842.80, category: 'Barres', act: 'Nit de les Bèsties III', esdeveniment: 'Barra Nocturna', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Albarà begudes barra nocturna.', receiptImage: '' },
  { id: 'MOV-033', date: '2026-11-07', type: 'ingres', concept: 'Actuació Correfoc Montcada i Reixac', amount: 1250.00, category: 'Actuacions', act: 'Correfoc Montcada i Reixac', esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Factura emesa a comissió festes.', receiptImage: '' },
  { id: 'MOV-034', date: '2026-11-06', type: 'despesa', concept: 'Pirotècnia Correfoc Montcada i Reixac', amount: 640.00, category: 'Pirotècnia', act: 'Correfoc Montcada i Reixac', esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Material pirotècnic sortida.', receiptImage: '' },
  { id: 'MOV-035', date: '2026-11-07', type: 'despesa', concept: 'Entrepans i Aigua Colla Correfoc Montcada', amount: 112.00, category: 'Dietes i Colles', act: 'Correfoc Montcada i Reixac', esdeveniment: 'Correfoc Central', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Avituallament post-correfoc.', receiptImage: '' },
  { id: 'MOV-036', date: '2026-11-07', type: 'despesa', concept: 'Peatges Autopista Desplaçament Montcada', amount: 18.40, category: 'Transport', act: 'Correfoc Montcada i Reixac', esdeveniment: 'Correfoc Central', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Anada i tornada autopista.', receiptImage: '' },
  { id: 'MOV-037', date: '2026-09-25', type: 'ingres', concept: 'Quotes Socis Colla (2n Semestre 2026)', amount: 920.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Rebut domiciliat', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: '23 membres actius x 40 €.', receiptImage: '' },
  { id: 'MOV-038', date: '2026-09-30', type: 'despesa', concept: 'Comissions Bancàries Trimestrals (T1-T3 2026)', amount: 54.00, category: 'Gestió i Taxes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Rebut domiciliat', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Manteniment compte entitat.', receiptImage: '' },
  { id: 'MOV-039', date: '2026-09-15', type: 'ingres', concept: 'Subvenció Ajuntament Cultura Popular 2026', amount: 2650.00, category: 'Subvencions', act: 'Subvencions i Convenis', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Resolució subvenció entitats culturals.', receiptImage: '' },
  { id: 'MOV-040', date: '2026-09-12', type: 'despesa', concept: 'Compra 4 Extintors Pols ABC + Revisió', amount: 198.00, category: 'Seguretat', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Normativa seguretat correfocs.', receiptImage: '' },
  { id: 'MOV-041', date: '2026-09-08', type: 'ingres', concept: 'Quota Nou Membre Alta Setembre', amount: 40.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Bizum', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Alta secció tabalers.', receiptImage: '' },
  { id: 'MOV-042', date: '2026-09-04', type: 'despesa', concept: 'Neteja i Bugaderia Roba Ignífuga Colla', amount: 95.00, category: 'Material', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Rentat especial dessuadores foc.', receiptImage: '' },
  { id: 'MOV-043', date: '2026-08-18', type: 'ingres', concept: 'Donatiu Col·laborador Anònim Festa Major', amount: 150.00, category: 'Patrocinis', act: "Festa Major d'Estiu", esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Aportació voluntària.', receiptImage: '' },
  { id: 'MOV-044', date: '2026-08-17', type: 'ingres', concept: 'Venda Marxandatge Festa Major', amount: 410.50, category: 'Marxandatge', act: "Festa Major d'Estiu", esdeveniment: 'Correfoc Central', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Marxandatge', notes: 'Samarretes edició estiu.', receiptImage: '' },
  { id: 'MOV-045', date: '2026-08-16', type: 'ingres', concept: "Actuació Correfoc Festa Major d'Estiu", amount: 1850.00, category: 'Actuacions', act: "Festa Major d'Estiu", esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Caixet actuació central Festa Major.', receiptImage: '' },
  { id: 'MOV-046', date: '2026-08-16', type: 'ingres', concept: 'Venda Xapes i Adhesius Colla', amount: 45.00, category: 'Marxandatge', act: "Festa Major d'Estiu", esdeveniment: 'Correfoc Central', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Marxandatge', notes: 'Marxandatge petit.', receiptImage: '' },
  { id: 'MOV-047', date: '2026-08-16', type: 'despesa', concept: 'Lloguer Furgoneta Transport Drac - Festa Major', amount: 245.00, category: 'Transport', act: "Festa Major d'Estiu", esdeveniment: 'Correfoc Central', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Furgoneta gran volum 2 dies.', receiptImage: '' },
  { id: 'MOV-048', date: '2026-08-15', type: 'despesa', concept: 'Carbó i Estopa Encesa Caldera Drac', amount: 46.50, category: 'Pirotècnia', act: "Festa Major d'Estiu", esdeveniment: 'Correfoc Central', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Consumibles encesa.', receiptImage: '' },
  { id: 'MOV-049', date: '2026-08-14', type: 'despesa', concept: "Pirotècnia Festa Major d'Estiu", amount: 1480.00, category: 'Pirotècnia', act: "Festa Major d'Estiu", esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Comanda pirotècnia homologada CE.', receiptImage: '' },
  { id: 'MOV-050', date: '2026-07-20', type: 'despesa', concept: 'Compra Samarretes Colla Marxandatge (150 uds)', amount: 675.00, category: 'Marxandatge', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Estampació serigrafia 3 tintes.', receiptImage: '' },
  { id: 'MOV-051', date: '2026-07-10', type: 'despesa', concept: 'Compra Bossa Ignífuga Transport Pirotècnia', amount: 135.00, category: 'Seguretat', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Saca homologada ADR.', receiptImage: '' },
  { id: 'MOV-052', date: '2026-07-05', type: 'ingres', concept: 'Taller Infantil Pintacares i Dracs', amount: 350.00, category: 'Actuacions', act: "Festa Major d'Estiu", esdeveniment: 'Taller Infantil de Foc', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Activitat familiar associació veïns.', receiptImage: '' },
  { id: 'MOV-053', date: '2026-06-24', type: 'ingres', concept: 'Recaptació Barra Correfoc Sant Joan', amount: 1145.40, category: 'Barres', act: 'Correfoc de Sant Joan', esdeveniment: 'Barra Nocturna', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Revetlla de Sant Joan.', receiptImage: '' },
  { id: 'MOV-054', date: '2026-06-24', type: 'ingres', concept: 'Venda Mocadors Sant Joan', amount: 125.00, category: 'Marxandatge', act: 'Correfoc de Sant Joan', esdeveniment: 'Correfoc Central', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Comissió Marxandatge', notes: '25 mocadors venuts.', receiptImage: '' },
  { id: 'MOV-055', date: '2026-06-23', type: 'despesa', concept: 'Reposició Begudes Barra Sant Joan', amount: 418.25, category: 'Barres', act: 'Correfoc de Sant Joan', esdeveniment: 'Barra Nocturna', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Comissió Barra', notes: 'Begudes, gots i gel revetlla.', receiptImage: '' },
  { id: 'MOV-056', date: '2026-06-22', type: 'despesa', concept: 'Pirotècnia Correfoc de Sant Joan', amount: 1120.00, category: 'Pirotècnia', act: 'Correfoc de Sant Joan', esdeveniment: 'Correfoc Central', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Sortidors drac i carretilles.', receiptImage: '' },
  { id: 'MOV-057', date: '2026-06-20', type: 'ingres', concept: 'Subvenció Diputació Material Pirotècnic', amount: 2200.00, category: 'Subvencions', act: 'Subvencions i Convenis', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Ajut específic cultura tradicional i foc.', receiptImage: '' },
  { id: 'MOV-058', date: '2026-06-15', type: 'despesa', concept: 'Farmaciola Cremades i Primers Auxilis', amount: 88.75, category: 'Seguretat', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Apòsits hidrogel i sèrum fisiològic.', receiptImage: '' },
  { id: 'MOV-059', date: '2026-06-11', type: 'ingres', concept: 'Quota Soci Col·laborador - Família Serra', amount: 30.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Bizum', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Quota anual simpatitzant.', receiptImage: '' },
  { id: 'MOV-060', date: '2026-06-08', type: 'despesa', concept: 'Taller Reparació Tambors i Baquetes Tabalers', amount: 215.00, category: 'Material', act: 'Gestió i Estructura Colla', esdeveniment: 'Tabalada i Cercavila', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Pegats nous i baquetes fusta.', receiptImage: '' },
  { id: 'MOV-061', date: '2026-05-29', type: 'ingres', concept: 'Actuació Cercavila Escola Bressol', amount: 250.00, category: 'Actuacions', act: 'Trobada de Bèsties de Foc', esdeveniment: 'Taller Infantil de Foc', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Cercavila sense foc per infants.', receiptImage: '' },
  { id: 'MOV-062', date: '2026-05-18', type: 'ingres', concept: 'Actuació Trobada de Bèsties de Foc', amount: 950.00, category: 'Actuacions', act: 'Trobada de Bèsties de Foc', esdeveniment: 'Encesa de Lluïment', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Desplaçament i encesa conjunta.', receiptImage: '' },
  { id: 'MOV-063', date: '2026-05-18', type: 'despesa', concept: 'Benzina Furgoneta Trobada de Bèsties', amount: 68.50, category: 'Transport', act: 'Trobada de Bèsties de Foc', esdeveniment: 'Encesa de Lluïment', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Repostatge anada i tornada.', receiptImage: '' },
  { id: 'MOV-064', date: '2026-05-16', type: 'despesa', concept: 'Pirotècnia Trobada de Bèsties de Foc', amount: 890.00, category: 'Pirotècnia', act: 'Trobada de Bèsties de Foc', esdeveniment: 'Encesa de Lluïment', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Encesa lluïment bèsties.', receiptImage: '' },
  { id: 'MOV-065', date: '2026-05-04', type: 'ingres', concept: 'Quota Soci Col·laborador - Família Soler', amount: 30.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Bizum', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Quota anual simpatitzant.', receiptImage: '' },
  { id: 'MOV-066', date: '2026-05-02', type: 'despesa', concept: 'Compra Mocadors Personalitzats Colla (200 uds)', amount: 360.00, category: 'Marxandatge', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Mocadors cotó vermell i groc.', receiptImage: '' },
  { id: 'MOV-067', date: '2026-04-22', type: 'ingres', concept: 'Quota Soci Col·laborador - Família Puig', amount: 30.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Quota anual simpatitzant.', receiptImage: '' },
  { id: 'MOV-068', date: '2026-04-20', type: 'ingres', concept: 'Quota Soci Col·laborador - Família Martí', amount: 30.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Quota anual simpatitzant.', receiptImage: '' },
  { id: 'MOV-069', date: '2026-04-12', type: 'ingres', concept: 'Actuació Cercavila Fira Medieval', amount: 750.00, category: 'Actuacions', act: 'Fira Medieval', esdeveniment: 'Tabalada i Cercavila', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Cercavila inaugural i cloenda.', receiptImage: '' },
  { id: 'MOV-070', date: '2026-04-12', type: 'despesa', concept: 'Dietes Tabalers i Portadors Fira Medieval', amount: 135.00, category: 'Dietes i Colles', act: 'Fira Medieval', esdeveniment: 'Tabalada i Cercavila', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Dinar grup actuació migdia.', receiptImage: '' },
  { id: 'MOV-071', date: '2026-04-12', type: 'despesa', concept: 'Gasoil Furgoneta Fira Medieval', amount: 52.30, category: 'Transport', act: 'Fira Medieval', esdeveniment: 'Tabalada i Cercavila', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Transport bèstia.', receiptImage: '' },
  { id: 'MOV-072', date: '2026-04-11', type: 'despesa', concept: 'Pirotècnia Cercavila Fira Medieval', amount: 320.00, category: 'Pirotècnia', act: 'Fira Medieval', esdeveniment: 'Tabalada i Cercavila', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Sortidors freds i bengales.', receiptImage: '' },
  { id: 'MOV-073', date: '2026-04-05', type: 'despesa', concept: 'Manteniment i Pintura Ignífuga Drac', amount: 430.00, category: 'Material', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Repàs fibra de vidre i vernís ignífug.', receiptImage: '' },
  { id: 'MOV-074', date: '2026-03-18', type: 'despesa', concept: 'Compra 12 Cascos i Ulleres Protecció Ignífuga', amount: 396.00, category: 'Material', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Equipament EPI nous membres.', receiptImage: '' },
  { id: 'MOV-075', date: '2026-03-10', type: 'ingres', concept: 'Quotes Socis Colla (1r Semestre 2026)', amount: 960.00, category: 'Quotes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Rebut domiciliat', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: '24 membres actius x 40 €.', receiptImage: '' },
  { id: 'MOV-076', date: '2026-02-14', type: 'despesa', concept: 'Domini Web i Allotjament Anual Colla', amount: 48.40, category: 'Gestió i Taxes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Targeta Colla', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Renovació anual domini.', receiptImage: '' },
  { id: 'MOV-077', date: '2026-02-15', type: 'despesa', concept: 'Assegurança Responsabilitat Civil i Pirotècnia', amount: 520.00, category: 'Assegurances', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Rebut domiciliat', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Pòlissa anual obligatòria colla.', receiptImage: '' },
  { id: 'MOV-078', date: '2026-01-20', type: 'despesa', concept: 'Còpies Claus Local Assaig', amount: 24.00, category: 'Material', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: '4 jocs de claus junta.', receiptImage: '' },
  { id: 'MOV-079', date: '2025-12-31', type: 'ingres', concept: 'Saldo Inicial Traspassat Exercici 2025', amount: 234.17, category: 'Altres', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Tancament comptable 2025.', receiptImage: '' },
  { id: 'MOV-080', date: '2025-12-30', type: 'despesa', concept: 'Ajust Quadratura Caixa 2025', amount: 439.14, category: 'Gestió i Taxes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Transferència', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Regularització tancament 2025.', receiptImage: '' },
  { id: 'MOV-081', date: '2025-12-20', type: 'ingres', concept: 'Venda Loteria de Nadal Colla (Liquidació)', amount: 480.00, category: 'Marxandatge', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Benefici participacions Nadal 2025.', receiptImage: '' },
  { id: 'MOV-082', date: '2025-11-29', type: 'despesa', concept: 'Sopar Germanor Colla - Temporada 2025', amount: 380.00, category: 'Dietes i Colles', act: 'Gestió i Estructura Colla', esdeveniment: 'Sopar de Germanor', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Subvenció parcial sopar anual.', receiptImage: '' },
  { id: 'MOV-083', date: '2025-11-15', type: 'despesa', concept: 'Material Oficina, Carpetes i Talonaris Rifa', amount: 42.15, category: 'Gestió i Taxes', act: 'Gestió i Estructura Colla', esdeveniment: 'Sense esdeveniment específic', paymentMethod: 'Caixa Efectiu', status: 'pagat', pendingReturn: false, member: 'Tresoreria', notes: 'Impressió talonaris Nadal 2025.', receiptImage: '' }
];

const CATEGORIES_INGRES = ['Barres', 'Actuacions', 'Subvencions', 'Marxandatge', 'Quotes', 'Patrocinis', 'Altres'];
const CATEGORIES_DESPESA = ['Pirotècnia', 'Barres', 'Seguretat', 'Assegurances', 'Material', 'Transport', 'Marxandatge', 'Dietes i Colles', 'Gestió i Taxes', 'Altres'];
const PAYMENT_METHODS = ['Transferència', 'Caixa Efectiu', 'Datàfon / TPV', 'Targeta Colla', 'Bizum', 'Rebut domiciliat', 'Avançat per membre'];
const CHART_COLORS = ['#facc15', '#10b981', '#f59e0b', '#38bdf8', '#f43f5e', '#a78bfa', '#fb923c', '#34d399', '#e879f9'];

const QUICK_TEMPLATES = [
  { id: 'tpl-piro', label: '🔥 Pirotècnia', type: 'despesa' as MovementType, category: 'Pirotècnia', concept: 'Comanda Pirotècnia ', paymentMethod: 'Transferència' },
  { id: 'tpl-barra', label: '🍻 Reposició Barra', type: 'despesa' as MovementType, category: 'Barres', concept: 'Reposició begudes i gel ', paymentMethod: 'Targeta Colla' },
  { id: 'tpl-furgo', label: '🚐 Furgoneta / Gasoil', type: 'despesa' as MovementType, category: 'Transport', concept: 'Lloguer / Gasoil furgoneta ', paymentMethod: 'Targeta Colla' },
  { id: 'tpl-dietes', label: '🥪 Dietes Colla', type: 'despesa' as MovementType, category: 'Dietes i Colles', concept: 'Avituallament / Sopar colla ', paymentMethod: 'Caixa Efectiu' },
  { id: 'tpl-quota', label: '🎟️ Quota Soci', type: 'ingres' as MovementType, category: 'Quotes', concept: 'Quota membre colla - ', paymentMethod: 'Bizum' }
];

// ============================================================================
// UTILITATS DE FORMAT I COMPRESSIÓ D'IMATGES
// ============================================================================
const formatEUR = (val: number | string) => {
  const num = Number(val) || 0;
  const formatted = new Intl.NumberFormat('ca-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(num));
  return `${num < 0 ? '-' : ''}${formatted} €`;
};

/** Formata imports d'entrada / ingrés amb el signe "+" visible */
const formatPosEUR = (val: number | string) => {
  const num = Math.abs(Number(val) || 0);
  return num > 0 ? `+${formatEUR(num)}` : formatEUR(0);
};

/** Formata imports de sortida / despesa / pendent amb el signe "-" visible */
const formatNegEUR = (val: number | string) => {
  const num = Math.abs(Number(val) || 0);
  return num > 0 ? formatEUR(-num) : formatEUR(0);
};

const formatDateShort = (iso?: string) => {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

// ============================================================================
// GRÀFICS SVG INTERACTIUS NATIUS (COMPATIBLES AMB REACT 18 I REACT 19)
// ============================================================================
const SparklineChart = ({
  data,
  dataKey,
  color,
  gradientId
}: {
  data: Array<{ name: string; Ingressos: number; Despeses: number }>;
  dataKey: 'Ingressos' | 'Despeses';
  color: string;
  gradientId: string;
}) => {
  const values = data.map((d) => Number(d[dataKey]) || 0);
  const max = Math.max(...values, 1);
  const width = 200;
  const height = 40;
  const padY = 4;
  const stepX = values.length > 1 ? width / (values.length - 1) : width;

  const points = values.map((v, i) => ({
    x: i * stepX,
    y: height - padY - (v / max) * (height - padY * 2)
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`
      : '';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.45" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
      {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
};

const MonthlyBarChart = ({
  data,
  darkMode
}: {
  data: Array<{ name: string; monthIndex: number; Ingressos: number; Despeses: number }>;
  darkMode: boolean;
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const rawMax = Math.max(
    ...data.map((d) => Math.max(Number(d.Ingressos) || 0, Number(d.Despeses) || 0)),
    100
  );
  const stepUnit = rawMax > 5000 ? 1000 : rawMax > 1000 ? 500 : 250;
  const maxVal = Math.ceil(rawMax / stepUnit) * stepUnit;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const svgW = 640;
  const svgH = 260;
  const padL = 56;
  const padR = 14;
  const padT = 18;
  const padB = 30;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / Math.max(data.length, 1);
  const barW = Math.min(14, slotW * 0.34);

  const hoveredItem = hoveredIdx !== null ? data[hoveredIdx] : null;
  const hoveredNet = hoveredItem
    ? Math.round(((Number(hoveredItem.Ingressos) || 0) - (Number(hoveredItem.Despeses) || 0)) * 100) / 100
    : 0;

  return (
    <div className="relative w-full select-none">
      {hoveredItem && (
        <div
          className={`absolute top-1 right-2 z-20 rounded-xl border px-3 py-2 text-xs shadow-xl pointer-events-none backdrop-blur-md ${
            darkMode
              ? 'bg-[#0a1508]/95 border-yellow-400/40 text-white'
              : 'bg-white/95 border-amber-500/40 text-[#14200f]'
          }`}
        >
          <div className={`font-extrabold mb-1 ${darkMode ? 'text-yellow-400' : 'text-amber-700'}`}>
            {hoveredItem.name}
          </div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className="opacity-75">Ingressos:</span>
            <span className={`font-extrabold ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
              {formatPosEUR(hoveredItem.Ingressos)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className="opacity-75">Despeses:</span>
            <span className={`font-extrabold ${darkMode ? 'text-red-400' : 'text-red-600'}`}>
              {formatNegEUR(hoveredItem.Despeses)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 num-tabular mt-1 pt-1 border-t border-white/10">
            <span className="opacity-75">Balanç:</span>
            <span
              className={`font-extrabold ${
                hoveredNet > 0
                  ? darkMode
                    ? 'text-green-400'
                    : 'text-green-600'
                  : hoveredNet < 0
                  ? darkMode
                    ? 'text-red-400'
                    : 'text-red-600'
                  : ''
              }`}
            >
              {hoveredNet > 0 ? '+' : ''}
              {formatEUR(hoveredNet)}
            </span>
          </div>
        </div>
      )}

      <div className="h-64 w-full">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full" role="img" aria-label="Evolució Mensual Ingressos vs Despeses">
          <defs>
            <linearGradient id="fintechBarInSvg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ade80" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#16a34a" stopOpacity="0.7" />
            </linearGradient>
            <linearGradient id="fintechBarOutSvg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f87171" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0.7" />
            </linearGradient>
          </defs>

          {ticks.map((t) => {
            const y = padT + chartH - t * chartH;
            const labelVal = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke={darkMode ? 'rgba(255,255,255,0.08)' : '#e2ebe0'}
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill={darkMode ? 'rgba(255,255,255,0.55)' : '#4b5563'}
                >
                  {labelVal >= 1000 ? `${(labelVal / 1000).toFixed(labelVal % 1000 === 0 ? 0 : 1)}k` : labelVal}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const slotX = padL + idx * slotW;
            const centerX = slotX + slotW / 2;
            const incH = Math.max(0, ((Number(d.Ingressos) || 0) / maxVal) * chartH);
            const expH = Math.max(0, ((Number(d.Despeses) || 0) / maxVal) * chartH);
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={d.name}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx((prev) => (prev === idx ? null : idx))}
                className="cursor-pointer"
              >
                <rect
                  x={slotX + 2}
                  y={padT}
                  width={Math.max(slotW - 4, 4)}
                  height={chartH}
                  rx="8"
                  fill={isHovered ? (darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(20,32,15,0.05)') : 'transparent'}
                />
                {incH > 0 && (
                  <rect
                    x={centerX - barW - 2}
                    y={padT + chartH - incH}
                    width={barW}
                    height={incH}
                    rx="4"
                    fill="url(#fintechBarInSvg)"
                    opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                  />
                )}
                {expH > 0 && (
                  <rect
                    x={centerX + 2}
                    y={padT + chartH - expH}
                    width={barW}
                    height={expH}
                    rx="4"
                    fill="url(#fintechBarOutSvg)"
                    opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                  />
                )}
                <text
                  x={centerX}
                  y={svgH - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isHovered ? '800' : '600'}
                  fill={
                    isHovered
                      ? darkMode
                        ? '#facc15'
                        : '#b45309'
                      : darkMode
                      ? 'rgba(255,255,255,0.55)'
                      : '#4b5563'
                  }
                >
                  {d.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex items-center justify-center gap-6 text-xs font-bold mt-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-green-400" />
          <span className={darkMode ? 'text-green-400' : 'text-green-600'}>Ingressos</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-red-400" />
          <span className={darkMode ? 'text-red-400' : 'text-red-600'}>Despeses</span>
        </span>
      </div>
    </div>
  );
};

const CategoryDonutChart = ({
  data,
  totalDespeses,
  darkMode,
  mutedClass,
  dividerClass,
  expenseTextClass
}: {
  data: Array<{ name: string; value: number }>;
  totalDespeses: number;
  darkMode: boolean;
  mutedClass: string;
  dividerClass: string;
  expenseTextClass: string;
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const radius = 68;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = data.map((item, idx) => {
    const ratio = total > 0 ? item.value / total : 0;
    const length = Math.max(0, ratio * circumference - (data.length > 1 ? 3 : 0));
    const offset = -cumulativeOffset;
    cumulativeOffset += ratio * circumference;
    return {
      ...item,
      idx,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      percent: Math.round(ratio * 100),
      dasharray: `${length} ${circumference}`,
      dashoffset: offset
    };
  });

  const activeSeg = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="flex flex-col justify-between flex-1 gap-3">
      <div className="h-56 w-full relative flex items-center justify-center">
        <svg viewBox="0 0 200 200" className="w-48 h-48 -rotate-90" role="img" aria-label="Distribució de Despeses per Categoria">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(20,32,15,0.08)'}
            strokeWidth="22"
          />
          {segments.map((seg) => (
            <circle
              key={seg.name}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoveredIdx === seg.idx ? '26' : '22'}
              strokeDasharray={seg.dasharray}
              strokeDashoffset={seg.dashoffset}
              strokeLinecap="butt"
              opacity={hoveredIdx === null || hoveredIdx === seg.idx ? 1 : 0.35}
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx((prev) => (prev === seg.idx ? null : seg.idx))}
              className="cursor-pointer transition-all duration-200"
            />
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8">
          <span className={`text-[10px] font-extrabold uppercase tracking-widest truncate max-w-[120px] ${mutedClass}`}>
            {activeSeg ? `${activeSeg.name} (${activeSeg.percent}%)` : 'Despesa Total'}
          </span>
          <span className={`font-display font-black text-base sm:text-lg num-tabular mt-0.5 ${expenseTextClass}`}>
            {formatNegEUR(activeSeg ? activeSeg.value : totalDespeses)}
          </span>
        </div>
      </div>

      <div className={`grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t text-xs ${dividerClass}`}>
        {segments.slice(0, 6).map((cat) => (
          <div
            key={cat.name}
            onMouseEnter={() => setHoveredIdx(cat.idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`flex items-center justify-between gap-2 min-w-0 rounded-lg px-1.5 py-0.5 transition cursor-pointer ${
              hoveredIdx === cat.idx ? (darkMode ? 'bg-white/10' : 'bg-black/5') : ''
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <span className="truncate font-semibold">{cat.name}</span>
            </div>
            <span className={`font-bold num-tabular shrink-0 ${expenseTextClass}`}>
              {formatNegEUR(cat.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const normalizeHeaderKey = (raw: string): string =>
  String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const parseSmartAmount = (raw: unknown): number => {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  let str = String(raw ?? '').trim();
  if (!str) return 0;
  let isNeg = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    isNeg = true;
    str = str.slice(1, -1);
  }
  str = str.replace(/[€$\s\u00A0A-Za-z]/g, '');
  if (str.startsWith('-')) {
    isNeg = true;
    str = str.slice(1);
  } else if (str.startsWith('+')) {
    str = str.slice(1);
  }
  if (!str) return 0;
  const lastComma = str.lastIndexOf(',');
  const lastDot = str.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    if (/^\d{1,3}(,\d{3})+$/.test(str)) {
      str = str.replace(/,/g, '');
    } else {
      str = str.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    if (/^\d{1,3}(\.\d{3})+$/.test(str)) {
      str = str.replace(/\./g, '');
    }
  }
  const num = parseFloat(str);
  if (isNaN(num)) return 0;
  return isNeg ? -Math.abs(num) : num;
};

const parseSmartDate = (raw: unknown): string => {
  const str = String(raw ?? '').trim();
  if (!str) return '';
  // Data sèrie d'Excel (ex: 46333)
  if (/^\d{5}(\.\d+)?$/.test(str)) {
    const serial = Math.floor(parseFloat(str));
    if (serial >= 25000 && serial <= 70000) {
      const utcMs = Date.UTC(1899, 11, 30) + serial * 86400000;
      return new Date(utcMs).toISOString().slice(0, 10);
    }
  }
  // Format ISO YYYY-MM-DD o YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  // Format europeu DD/MM/YYYY, DD-MM-YYYY o DD/MM/YY
  const euMatch = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (euMatch) {
    const year = euMatch[3].length === 2 ? `20${euMatch[3]}` : euMatch[3];
    return `${year}-${euMatch[2].padStart(2, '0')}-${euMatch[1].padStart(2, '0')}`;
  }
  return '';
};

const colLettersToIndex = (ref: string): number => {
  const letters = ref.replace(/[^A-Za-z]/g, '').toUpperCase();
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
};

/** Llegeix totes les fulles d'un fitxer Excel (.xlsx) sense dependències externes */
const extractSheetsFromXlsx = async (buffer: ArrayBuffer): Promise<string[][][]> => {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  if (bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    throw new Error('Format .xls antic. Desa l’Excel com a .xlsx o .csv i torna-ho a provar.');
  }
  if (bytes.length < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new Error('El fitxer no té estructura vàlida d’Excel (.xlsx).');
  }

  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('No s’ha pogut llegir l’índex intern de l’Excel (.xlsx).');
  }

  const cdCount = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map<string, { method: number; compSize: number; localOffset: number }>();

  for (let i = 0; i < cdCount; i++) {
    if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localOffset = view.getUint32(cdOffset + 42, true);
    const name = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    entries.set(name, { method, compSize, localOffset });
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  const readZipText = async (path: string): Promise<string | null> => {
    const entry = entries.get(path);
    if (!entry) return null;
    const lh = entry.localOffset;
    if (lh + 30 > bytes.length || view.getUint32(lh, true) !== 0x04034b50) return null;
    const lhNameLen = view.getUint16(lh + 26, true);
    const lhExtraLen = view.getUint16(lh + 28, true);
    const dataStart = lh + 30 + lhNameLen + lhExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + entry.compSize);
    if (entry.method === 0) return decoder.decode(rawSlice);
    if (entry.method === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Aquest navegador no suporta .xlsx directe. Desa el fitxer com a CSV.');
      }
      const stream = new Blob([rawSlice]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(stream).text();
    }
    return null;
  };

  const sharedStrings: string[] = [];
  const ssXml = await readZipText('xl/sharedStrings.xml');
  if (ssXml) {
    const ssDoc = new DOMParser().parseFromString(ssXml, 'application/xml');
    const siNodes = Array.from(ssDoc.getElementsByTagNameNS('*', 'si'));
    siNodes.forEach((si) => {
      const tNodes = Array.from(si.getElementsByTagNameNS('*', 't'));
      sharedStrings.push(tNodes.map((t) => t.textContent || '').join(''));
    });
  }

  const sheetPaths = Array.from(entries.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const sheets: string[][][] = [];
  for (const path of sheetPaths) {
    const xml = await readZipText(path);
    if (!xml) continue;
    const docXml = new DOMParser().parseFromString(xml, 'application/xml');
    const rowNodes = Array.from(docXml.getElementsByTagNameNS('*', 'row'));
    const rows: string[][] = [];
    rowNodes.forEach((rowNode) => {
      const cells: string[] = [];
      const cNodes = Array.from(rowNode.getElementsByTagNameNS('*', 'c'));
      cNodes.forEach((cNode) => {
        const ref = cNode.getAttribute('r') || '';
        const colIdx = ref ? colLettersToIndex(ref) : cells.length;
        const cellType = cNode.getAttribute('t') || '';
        let val = '';
        if (cellType === 's') {
          const vNode = cNode.getElementsByTagNameNS('*', 'v')[0];
          const idx = parseInt(vNode?.textContent || '', 10);
          val = !isNaN(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
        } else if (cellType === 'inlineStr') {
          const tNodes = Array.from(cNode.getElementsByTagNameNS('*', 't'));
          val = tNodes.map((t) => t.textContent || '').join('');
        } else {
          const vNode = cNode.getElementsByTagNameNS('*', 'v')[0];
          val = vNode?.textContent || '';
        }
        while (cells.length < colIdx) cells.push('');
        cells[colIdx] = val.trim();
      });
      if (cells.some((c) => c !== '')) rows.push(cells);
    });
    if (rows.length > 0) sheets.push(rows);
  }
  return sheets;
};

/** Llegeix un CSV detectant UTF-8 / Windows-1252 i separador (; , o tab) */
const extractRowsFromCsv = (buffer: ArrayBuffer): string[][] => {
  let raw = new TextDecoder('utf-8').decode(buffer);
  if (raw.includes('\uFFFD')) {
    try {
      raw = new TextDecoder('windows-1252').decode(buffer);
    } catch {
      // ignore fallback
    }
  }
  raw = raw.replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const sample = lines.slice(0, 5).join('\n');
  const countChar = (ch: string) => (sample.match(new RegExp(ch === '\t' ? '\t' : `\\${ch}`, 'g')) || []).length;
  const semiCount = countChar(';');
  const tabCount = countChar('\t');
  const commaCount = countChar(',');
  const sep = tabCount > semiCount && tabCount > commaCount ? '\t' : semiCount >= commaCount ? ';' : ',';

  const parseLine = (line: string): string[] => {
    const cols: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  };

  return lines.map(parseLine).filter((r) => r.some((c) => c !== ''));
};

/** Mapeja automàticament qualsevol taula Excel/CSV a l'estructura de Moviments */
const mapRowsToMovements = (rows: string[][]): Movement[] => {
  if (!rows || rows.length < 2) return [];

  const matchCol = (headers: string[], patterns: RegExp[], exclude: number[] = []): number => {
    for (let i = 0; i < headers.length; i++) {
      if (exclude.includes(i)) continue;
      if (patterns.some((p) => p.test(headers[i]))) return i;
    }
    return -1;
  };

  let bestHeaderIdx = 0;
  let bestScore = -1;
  const scanLimit = Math.min(rows.length, 15);
  for (let i = 0; i < scanLimit; i++) {
    const norm = rows[i].map(normalizeHeaderKey);
    let score = 0;
    if (norm.some((h) => /^(data|fecha|date|dia)\b/.test(h))) score += 2;
    if (norm.some((h) => /(concept|descrip|detall|moviment|partida|motiu)/.test(h))) score += 2;
    if (norm.some((h) => /(import|quantitat|cantidad|ingres|despes|gasto|haber|debe|eur|valor|total)/.test(h))) score += 2;
    if (norm.some((h) => /(categor|acte|acto|tipus|tipo|estat|estado|metode|metodo|pagament|compte|membre)/.test(h))) score += 1;
    if (score > bestScore) {
      bestScore = score;
      bestHeaderIdx = i;
    }
  }

  const headers = rows[bestHeaderIdx].map(normalizeHeaderKey);
  const used: number[] = [];
  const take = (patterns: RegExp[]) => {
    const idx = matchCol(headers, patterns, used);
    if (idx >= 0) used.push(idx);
    return idx;
  };

  const idIdx = take([/^(id|codi|codigo|ref|referencia|num|n)$/]);
  const dateIdx = take([/\b(data|fecha|date|dia)\b/]);
  const conceptIdx = take([/(concept|descrip|detall|moviment|partida|motiu|asunto)/]);
  const typeIdx = take([/\b(tipus|tipo|type|classe|clase|signe)\b/]);
  const incomeIdx = take([/\b(ingres|ingressos|ingreso|ingresos|entrada|entrades|haber|cobrament)\b/]);
  const expenseIdx = take([/\b(despesa|despeses|gasto|gastos|sortida|sortides|debe)\b/]);
  const amountIdx = take([/(import|quantitat|cantidad|valor|eur|amount|net|subtotal|total)/]);
  const categoryIdx = take([/(categor|rubrica|grup|grupo|seccio)/]);
  const actIdx = take([/\b(acte|acto|projecte|proyecto|festa|campanya)\b/]);
  const eventIdx = take([/(esdeveniment|evento|event|activitat|actividad)/]);
  const returnIdx = take([/(retorn|retorno|devoluci|pendentretorn|avancat|adelantad|reembors)/]);
  const statusIdx = take([/(estat|estado|status|situaci)/]);
  const methodIdx = take([/(metode|metodo|pagament|pago|compte|cuenta|forma|via|caixa|banc|efectiu)/]);
  const memberIdx = take([/(membre|miembro|persona|responsable|soci|socio|qui|quien|titular)/]);
  const notesIdx = take([/(note|nota|observaci|comentari|info)/]);

  const imported: Movement[] = [];
  const fallbackDate = new Date().toISOString().slice(0, 10);

  for (let r = bestHeaderIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every((c) => !String(c || '').trim())) continue;

    const rawConcept = conceptIdx >= 0 ? (row[conceptIdx] || '').trim() : '';
    if (/^(total|subtotal|saldo|balanc|balanç|resum|suma)\b/i.test(rawConcept)) continue;

    let type: MovementType = 'despesa';
    let amount = 0;

    if (incomeIdx >= 0 || expenseIdx >= 0) {
      const incVal = incomeIdx >= 0 ? Math.abs(parseSmartAmount(row[incomeIdx])) : 0;
      const expVal = expenseIdx >= 0 ? Math.abs(parseSmartAmount(row[expenseIdx])) : 0;
      if (incVal > 0 && expVal === 0) {
        type = 'ingres';
        amount = incVal;
      } else if (expVal > 0) {
        type = 'despesa';
        amount = expVal;
      } else if (amountIdx >= 0) {
        const signed = parseSmartAmount(row[amountIdx]);
        if (signed === 0) continue;
        type = signed >= 0 ? 'ingres' : 'despesa';
        amount = Math.abs(signed);
      } else {
        continue;
      }
    } else if (amountIdx >= 0) {
      const signed = parseSmartAmount(row[amountIdx]);
      if (signed === 0) continue;
      if (typeIdx >= 0 && row[typeIdx]) {
        const tNorm = normalizeHeaderKey(row[typeIdx]);
        if (tNorm.includes('ingr') || tNorm.includes('entr') || tNorm === '+' || tNorm === 'i') {
          type = 'ingres';
        } else if (tNorm.includes('desp') || tNorm.includes('gast') || tNorm.includes('sort') || tNorm === '-' || tNorm === 'd') {
          type = 'despesa';
        } else {
          type = signed >= 0 ? 'ingres' : 'despesa';
        }
      } else {
        type = signed >= 0 ? 'ingres' : 'despesa';
      }
      amount = Math.abs(signed);
    } else {
      // Fallback posicional si no hi ha capçaleres estàndard
      const numericCell = row.find((c) => /[0-9]/.test(c) && !parseSmartDate(c) && parseSmartAmount(c) !== 0);
      if (!numericCell) continue;
      const signed = parseSmartAmount(numericCell);
      type = signed >= 0 ? 'ingres' : 'despesa';
      amount = Math.abs(signed);
    }

    if (amount <= 0) continue;

    const parsedDate = dateIdx >= 0 ? parseSmartDate(row[dateIdx]) : '';
    const date = parsedDate || row.map(parseSmartDate).find(Boolean) || fallbackDate;
    const category = (categoryIdx >= 0 ? row[categoryIdx] : '').trim() || (type === 'ingres' ? 'Barres' : 'Altres');
    const act = (actIdx >= 0 ? row[actIdx] : '').trim() || 'Gestió i Estructura Colla';
    const esdeveniment = (eventIdx >= 0 ? row[eventIdx] : '').trim() || 'Sense esdeveniment específic';
    const paymentMethod = (methodIdx >= 0 ? row[methodIdx] : '').trim() || 'Transferència';
    const statusNorm = normalizeHeaderKey(statusIdx >= 0 ? row[statusIdx] : '');
    const status: MovementStatus = type === 'despesa' && statusNorm.includes('pend') ? 'pendent' : 'pagat';
    const returnNorm = normalizeHeaderKey(returnIdx >= 0 ? row[returnIdx] : '');
    const pendingReturn =
      type === 'despesa' &&
      (returnNorm === 'si' || returnNorm === 'true' || returnNorm === '1' || returnNorm.includes('pend') || returnNorm.includes('retorn'));
    const member = (memberIdx >= 0 ? row[memberIdx] : '').trim() || 'Tresoreria';
    const notes = (notesIdx >= 0 ? row[notesIdx] : '').trim();
    const concept = rawConcept || category || act || `Moviment ${imported.length + 1}`;
    const rawId = idIdx >= 0 ? (row[idIdx] || '').trim() : '';
    const id = rawId || `MOV-${String(imported.length + 1).padStart(3, '0')}`;

    imported.push({
      id,
      date,
      type,
      concept,
      amount: Math.round(amount * 100) / 100,
      category,
      act,
      esdeveniment,
      paymentMethod,
      status,
      pendingReturn,
      member,
      notes,
      receiptImage: ''
    });
  }

  return imported;
};

const compressReceiptImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event: ProgressEvent<FileReader>) => {
      const img = new window.Image();
      img.onload = () => {
        const MAX_SIZE = 1024;
        let width = img.width;
        let height = img.height;
        if (width > height && width > MAX_SIZE) {
          height = Math.round((height * MAX_SIZE) / width);
          width = MAX_SIZE;
        } else if (height >= width && height > MAX_SIZE) {
          width = Math.round((width * MAX_SIZE) / height);
          height = MAX_SIZE;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
        }
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.68);
        resolve(compressedBase64);
      };
      img.onerror = reject;
      img.src = (event.target?.result as string) || '';
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const getActiveFirebaseConfig = () => {
  if (MANUAL_FIREBASE_CONFIG && MANUAL_FIREBASE_CONFIG.apiKey && MANUAL_FIREBASE_CONFIG.projectId) {
    return MANUAL_FIREBASE_CONFIG;
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY_FB_CUSTOM);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    }
  } catch {
    // ignore
  }
  return null;
};

// ============================================================================
// COMPONENT PRINCIPAL
// ============================================================================
export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DARK);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [activeTab, setActiveTab] = useState<string>('portada');
  const [floatingNavHovered, setFloatingNavHovered] = useState<boolean>(false);

  const [yearsList, setYearsList] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_YEARS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return ['2026', '2025'];
  });
  const [selectedYear, setSelectedYear] = useState<string>('Tots');
  const [showYearModal, setShowYearModal] = useState<boolean>(false);
  const [newYearInput, setNewYearInput] = useState<string>('2027');

  // Estats reactius de cerca, filtres, desglòs KPI i inspecció des del Radar
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilters, setActiveFilters] = useState<MovementFilters>(DEFAULT_FILTERS);
  const [sortColumn, setSortColumn] = useState<SortColumn>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [activeKpiBreakdown, setActiveKpiBreakdown] = useState<KpiBreakdownKey | null>(null);
  const [selectedMovement, setSelectedMovement] = useState<Movement | null>(null);
  const [receiptLoadError, setReceiptLoadError] = useState<boolean>(false);

  const [movements, setMovements] = useState<Movement[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MOVEMENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_MOVEMENTS;
  });

  const [acts, setActs] = useState<ActProject[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_ACTS;
  });

  const [eventsList, setEventsList] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_EVENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_EVENTS;
  });

  const [categoriesIngres, setCategoriesIngres] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CATEGORIES_INGRES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return CATEGORIES_INGRES;
  });

  const [categoriesDespesa, setCategoriesDespesa] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CATEGORIES_DESPESA);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return CATEGORIES_DESPESA;
  });

  // Seguretat PIN
  const [cloudPin, setCloudPin] = useState<string>('');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY_PIN_UNLOCKED) === 'true';
    } catch {
      return false;
    }
  });
  const [showPinModal, setShowPinModal] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [newPinInput, setNewPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  // Firebase Núvol
  const [fbConfig, setFbConfig] = useState<any>(() => getActiveFirebaseConfig());
  const [fbStatus, setFbStatus] = useState<string>('offline');
  const [fbErrorMsg, setFbErrorMsg] = useState<string>('');
  const [showCloudModal, setShowCloudModal] = useState<boolean>(false);
  const [rawFbConfigText, setRawFbConfigText] = useState<string>('');
  const dbRef = useRef<any>(null);
  const seededRef = useRef<boolean>(false);

  // Modals generals
  const [showMovementModal, setShowMovementModal] = useState<boolean>(false);
  const [editingMovement, setEditingMovement] = useState<Movement | null>(null);
  const [showActModal, setShowActModal] = useState<boolean>(false);
  const [editingAct, setEditingAct] = useState<ActProject | null>(null);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [showOcrModal, setShowOcrModal] = useState<boolean>(false);
  const [previewReceipt, setPreviewReceipt] = useState<Partial<Movement> | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string>('');
  // Creació ràpida d'Acte, Esdeveniment o Categoria dins el formulari de Moviment
  const [inlineNewActOpen, setInlineNewActOpen] = useState<boolean>(false);
  const [inlineNewActName, setInlineNewActName] = useState<string>('');
  const [inlineNewEventOpen, setInlineNewEventOpen] = useState<boolean>(false);
  const [inlineNewEventName, setInlineNewEventName] = useState<string>('');
  const [inlineNewCategoryOpen, setInlineNewCategoryOpen] = useState<boolean>(false);
  const [inlineNewCategoryName, setInlineNewCategoryName] = useState<string>('');

  // Modal Spotlight (⌘K)
  const [showSpotlightModal, setShowSpotlightModal] = useState<boolean>(false);
  const [spotlightQuery, setSpotlightQuery] = useState<string>('');

  // Modal Arqueig / Tancament de Barra
  const [showBarCloseModal, setShowBarCloseModal] = useState<boolean>(false);
  const [barCloseForm, setBarCloseForm] = useState({
    act: 'Nit de les Bèsties III',
    date: new Date().toISOString().slice(0, 10),
    label: 'Tancament Barra',
    b50: '',
    b20: '',
    b10: '',
    b5: '',
    coinsTotal: '',
    tpvTotal: '',
    initialFloat: '200'
  });

  const [formMov, setFormMov] = useState<any>({
    date: new Date().toISOString().slice(0, 10),
    type: 'despesa',
    concept: '',
    amount: '',
    category: 'Pirotècnia',
    act: 'Nit de les Bèsties III',
    esdeveniment: 'Sense esdeveniment específic',
    paymentMethod: 'Transferència',
    status: 'pagat',
    pendingReturn: false,
    member: 'Tresoreria',
    notes: '',
    receiptImage: ''
  });

  const [formAct, setFormAct] = useState({
    name: '',
    date: new Date().toISOString().slice(0, 10),
    budget: '',
    status: 'Actiu',
    description: ''
  });

  const [ocrLoading, setOcrLoading] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3400);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DARK, JSON.stringify(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_YEARS, JSON.stringify(yearsList));
    } catch {
      // ignore
    }
  }, [yearsList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(eventsList));
    } catch {
      // ignore
    }
  }, [eventsList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CATEGORIES_INGRES, JSON.stringify(categoriesIngres));
    } catch {
      // ignore
    }
  }, [categoriesIngres]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CATEGORIES_DESPESA, JSON.stringify(categoriesDespesa));
    } catch {
      // ignore
    }
  }, [categoriesDespesa]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MOVEMENTS, JSON.stringify(movements));
    } catch {
      // ignore
    }
    const detectedYears = new Set<string>();
    const detectedEvents = new Set<string>();
    const detectedCatIngres = new Set<string>();
    const detectedCatDespesa = new Set<string>();
    movements.forEach((m) => {
      const yr = (m.date || '').slice(0, 4);
      if (/^\d{4}$/.test(yr)) detectedYears.add(yr);
      if (m.esdeveniment) detectedEvents.add(m.esdeveniment);
      if (m.category) {
        if (m.type === 'ingres') detectedCatIngres.add(m.category);
        else detectedCatDespesa.add(m.category);
      }
    });
    if (detectedYears.size > 0) {
      setYearsList((prev) => {
        const merged = Array.from(new Set([...prev, ...detectedYears])).sort((a, b) => b.localeCompare(a));
        return merged.length !== prev.length ? merged : prev;
      });
    }
    if (detectedEvents.size > 0) {
      setEventsList((prev) => {
        const merged = Array.from(new Set([...prev, ...detectedEvents]));
        return merged.length !== prev.length ? merged : prev;
      });
    }
    if (detectedCatIngres.size > 0) {
      setCategoriesIngres((prev) => {
        const merged = Array.from(new Set([...prev, ...detectedCatIngres]));
        return merged.length !== prev.length ? merged : prev;
      });
    }
    if (detectedCatDespesa.size > 0) {
      setCategoriesDespesa((prev) => {
        const merged = Array.from(new Set([...prev, ...detectedCatDespesa]));
        return merged.length !== prev.length ? merged : prev;
      });
    }
  }, [movements]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTS, JSON.stringify(acts));
    } catch {
      // ignore
    }
  }, [acts]);

  // Reinicia l'error de càrrega del tiquet quan canvia el moviment seleccionat
  useEffect(() => {
    setReceiptLoadError(false);
  }, [selectedMovement]);

  // Drecera de teclat ⌘K / Ctrl+K i Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightQuery('');
        setShowSpotlightModal((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowSpotlightModal(false);
        setSelectedMovement(null);
        setActiveKpiBreakdown(null);
        setPreviewReceipt(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Títol oficial i icona daurada del Drac a la pestanya del navegador
  useEffect(() => {
    document.title = 'El Tresor del Drac · Portal de Tresoreria';
    const dragonSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#182e12"/><path d="M36 8C26 12 20 20 22 30C16 28 13 22 15 16C10 22 10 33 17 40C22 45 20 52 15 56C25 56 35 51 39 42C44 44 50 42 53 37C47 38 43 35 43 30C48 28 52 23 52 17C47 20 42 20 39 17C41 13 40 10 36 8Z" fill="#FACC15"/><circle cx="33" cy="22" r="2.5" fill="#14200F"/></svg>`;
    const iconUrl = `data:image/svg+xml,${encodeURIComponent(dragonSvg)}`;
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = iconUrl;
  }, []);

  // ============================================================================
  // CONNEXIÓ I SINCRONITZACIÓ EN TEMPS REAL AMB FIREBASE FIRESTORE
  // ============================================================================
  const syncListsToCloud = async (
    nextEvents: string[],
    nextYears: string[],
    nextCatIngres: string[] = categoriesIngres,
    nextCatDespesa: string[] = categoriesDespesa
  ) => {
    if (!dbRef.current) return;
    try {
      await setDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'settings', 'lists'), {
        events: nextEvents,
        years: nextYears,
        categoriesIngres: nextCatIngres,
        categoriesDespesa: nextCatDespesa,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error sincronitzant llistes:', err);
    }
  };

  useEffect(() => {
    if (!fbConfig || !fbConfig.apiKey || !fbConfig.projectId) {
      setFbStatus('offline');
      return;
    }

    let unsubMovs: (() => void) | null = null;
    let unsubActs: (() => void) | null = null;
    let unsubSec: (() => void) | null = null;
    let unsubLists: (() => void) | null = null;

    const connectCloud = async () => {
      try {
        setFbStatus('connecting');
        setFbErrorMsg('');
        const app = getApps().length > 0 ? getApp() : initializeApp(fbConfig);
        const auth = getAuth(app);
        const db = getFirestore(app);
        dbRef.current = db;

        await signInAnonymously(auth);

        onAuthStateChanged(auth, (user) => {
          if (!user) return;

          const movCol = collection(db, 'artifacts', APP_ID, 'public', 'data', 'movements');
          unsubMovs = onSnapshot(
            movCol,
            async (snap) => {
              if (snap.empty && !seededRef.current) {
                seededRef.current = true;
                try {
                  const batch = writeBatch(db);
                  INITIAL_MOVEMENTS.forEach((m) => {
                    batch.set(doc(db, 'artifacts', APP_ID, 'public', 'data', 'movements', m.id), m);
                  });
                  INITIAL_ACTS.forEach((a) => {
                    batch.set(doc(db, 'artifacts', APP_ID, 'public', 'data', 'acts', a.id), a);
                  });
                  await batch.commit();
                } catch (err) {
                  console.error('Error sembrant dades inicials:', err);
                }
              } else if (!snap.empty) {
                const cloudMovs = snap.docs
                  .map((d) => d.data() as Movement)
                  .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
                setMovements(cloudMovs);
              }
              setFbStatus('synced');
            },
            (err) => {
              console.error('Firestore movs error:', err);
              setFbStatus('error');
              setFbErrorMsg(err.message || 'Error de permisos a Firestore');
            }
          );

          const actsCol = collection(db, 'artifacts', APP_ID, 'public', 'data', 'acts');
          unsubActs = onSnapshot(
            actsCol,
            (snap) => {
              if (!snap.empty) {
                const cloudActs = snap.docs
                  .map((d) => d.data() as ActProject)
                  .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
                setActs(cloudActs);
              }
            },
            (err) => console.error('Firestore acts error:', err)
          );

          const secDoc = doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'security');
          unsubSec = onSnapshot(
            secDoc,
            (snap) => {
              if (snap.exists()) {
                const data = snap.data();
                setCloudPin(data?.pin || '');
              }
            },
            (err) => console.error('Firestore security error:', err)
          );

          const listsDoc = doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'lists');
          unsubLists = onSnapshot(
            listsDoc,
            (snap) => {
              if (snap.exists()) {
                const data = snap.data();
                if (Array.isArray(data?.events) && data.events.length > 0) {
                  setEventsList((prev) => Array.from(new Set([...prev, ...data.events])));
                }
                if (Array.isArray(data?.years) && data.years.length > 0) {
                  setYearsList((prev) => Array.from(new Set([...prev, ...data.years])).sort((a, b) => b.localeCompare(a)));
                }
                if (Array.isArray(data?.categoriesIngres) && data.categoriesIngres.length > 0) {
                  setCategoriesIngres((prev) => Array.from(new Set([...prev, ...data.categoriesIngres])));
                }
                if (Array.isArray(data?.categoriesDespesa) && data.categoriesDespesa.length > 0) {
                  setCategoriesDespesa((prev) => Array.from(new Set([...prev, ...data.categoriesDespesa])));
                }
              }
            },
            (err) => console.error('Firestore lists error:', err)
          );
        });
      } catch (err: any) {
        console.error('Error inicialitzant Firebase:', err);
        setFbStatus('error');
        setFbErrorMsg(err?.message || 'Error connectant amb Firebase');
      }
    };

    connectCloud();

    return () => {
      if (unsubMovs) unsubMovs();
      if (unsubActs) unsubActs();
      if (unsubSec) unsubSec();
      if (unsubLists) unsubLists();
    };
  }, [fbConfig]);

  // ============================================================================
  // CONTROL D'EDICIÓ I SEGURETAT PIN
  // ============================================================================
  const canEdit = !cloudPin || isUnlocked;

  const requireEditPermission = (callback: () => void) => {
    if (!canEdit) {
      setPinError('Introdueix el PIN de 4 dígits per editar.');
      setPinInput('');
      setShowPinModal(true);
      return;
    }
    callback();
  };

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === cloudPin) {
      setIsUnlocked(true);
      try {
        sessionStorage.setItem(STORAGE_KEY_PIN_UNLOCKED, 'true');
      } catch {
        // ignore
      }
      setShowPinModal(false);
      setPinInput('');
      setPinError('');
      showToast('Sessió de Tresoreria desbloquejada');
    } else {
      setPinError('PIN incorrecte. Torna-ho a provar.');
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinError('El PIN ha de tenir exactament 4 dígits numèrics.');
      return;
    }
    setCloudPin(newPinInput);
    setIsUnlocked(true);
    try {
      sessionStorage.setItem(STORAGE_KEY_PIN_UNLOCKED, 'true');
    } catch {
      // ignore
    }
    if (dbRef.current) {
      try {
        await setDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'settings', 'security'), {
          pin: newPinInput,
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.error(err);
      }
    }
    setNewPinInput('');
    setPinError('');
    setShowPinModal(false);
    showToast('PIN de seguretat activat i sincronitzat');
  };

  const handleRemovePin = async () => {
    setCloudPin('');
    setIsUnlocked(false);
    if (dbRef.current) {
      try {
        await setDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'settings', 'security'), {
          pin: '',
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.error(err);
      }
    }
    setShowPinModal(false);
    showToast('Protecció per PIN desactivada');
  };

  // ============================================================================
  // OPERACIONS CRUD DE MOVIMENTS, ACTES, ESDEVENIMENTS I BARRA
  // ============================================================================
  const saveMovementToCloud = async (mov: Movement) => {
    if (!dbRef.current) return;
    try {
      await setDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'movements', mov.id), mov);
    } catch (err) {
      console.error('Error desant moviment al núvol:', err);
      showToast('Desat localment (error puntual de xarxa)');
    }
  };

  const deleteMovementFromCloud = async (id: string) => {
    if (!dbRef.current) return;
    try {
      await deleteDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'movements', id));
    } catch (err) {
      console.error('Error esborrant moviment al núvol:', err);
    }
  };

  const openNewMovementModal = (prefill: Record<string, any> = {}) => {
    requireEditPermission(() => {
      setEditingMovement(null);
      setInlineNewActOpen(false);
      setInlineNewActName('');
      setInlineNewEventOpen(false);
      setInlineNewEventName('');
      setInlineNewCategoryOpen(false);
      setInlineNewCategoryName('');
      setFormMov({
        date: prefill.date || new Date().toISOString().slice(0, 10),
        type: prefill.type || 'despesa',
        concept: prefill.concept || '',
        amount: prefill.amount || '',
        category: prefill.category || (prefill.type === 'ingres' ? 'Barres' : 'Pirotècnia'),
        act: prefill.act || acts[0]?.name || 'Nit de les Bèsties III',
        esdeveniment: prefill.esdeveniment || 'Sense esdeveniment específic',
        paymentMethod: prefill.paymentMethod || 'Transferència',
        status: prefill.status || 'pagat',
        pendingReturn: Boolean(prefill.pendingReturn),
        member: prefill.member || 'Tresoreria',
        notes: prefill.notes || '',
        receiptImage: prefill.receiptImage || ''
      });
      setShowMovementModal(true);
    });
  };

  const openEditMovementModal = (mov: Movement) => {
    requireEditPermission(() => {
      setEditingMovement(mov);
      setInlineNewActOpen(false);
      setInlineNewActName('');
      setInlineNewEventOpen(false);
      setInlineNewEventName('');
      setInlineNewCategoryOpen(false);
      setInlineNewCategoryName('');
      setFormMov({
        ...mov,
        esdeveniment: mov.esdeveniment || 'Sense esdeveniment específic',
        amount: String(mov.amount)
      });
      setShowMovementModal(true);
    });
  };

  const handleQuickCreateInlineAct = async () => {
    const cleanName = inlineNewActName.trim();
    if (!cleanName) return;
    const exists = acts.find((a) => a.name.toLowerCase() === cleanName.toLowerCase());
    if (exists) {
      setFormMov((prev: any) => ({ ...prev, act: exists.name }));
      setInlineNewActOpen(false);
      setInlineNewActName('');
      return;
    }
    const newActObj: ActProject = {
      id: `act-${Date.now()}`,
      name: cleanName,
      date: formMov.date || new Date().toISOString().slice(0, 10),
      budget: 0,
      status: 'Actiu',
      description: 'Creat des del formulari de moviments'
    };
    setActs((prev) => [newActObj, ...prev]);
    setFormMov((prev: any) => ({ ...prev, act: newActObj.name }));
    setInlineNewActOpen(false);
    setInlineNewActName('');
    showToast(`Acte "${newActObj.name}" afegit`);
    if (dbRef.current) {
      try {
        await setDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'acts', newActObj.id), newActObj);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleQuickCreateInlineEvent = async () => {
    const cleanName = inlineNewEventName.trim();
    if (!cleanName) return;
    let nextEvents = eventsList;
    if (!eventsList.some((ev) => ev.toLowerCase() === cleanName.toLowerCase())) {
      nextEvents = [...eventsList, cleanName];
      setEventsList(nextEvents);
    }
    setFormMov((prev: any) => ({ ...prev, esdeveniment: cleanName }));
    setInlineNewEventOpen(false);
    setInlineNewEventName('');
    showToast(`Esdeveniment "${cleanName}" afegit`);
    await syncListsToCloud(nextEvents, yearsList);
  };

  const handleQuickCreateInlineCategory = async () => {
    const cleanName = inlineNewCategoryName.trim();
    if (!cleanName) return;

    const isIngres = formMov.type === 'ingres';
    const currentList = isIngres ? categoriesIngres : categoriesDespesa;
    const existing = currentList.find((c) => c.toLowerCase() === cleanName.toLowerCase());

    if (existing) {
      setFormMov((prev: any) => ({ ...prev, category: existing }));
      setInlineNewCategoryOpen(false);
      setInlineNewCategoryName('');
      return;
    }

    let nextCatIngres = categoriesIngres;
    let nextCatDespesa = categoriesDespesa;

    if (isIngres) {
      nextCatIngres = [...categoriesIngres, cleanName];
      setCategoriesIngres(nextCatIngres);
    } else {
      nextCatDespesa = [...categoriesDespesa, cleanName];
      setCategoriesDespesa(nextCatDespesa);
    }

    setFormMov((prev: any) => ({ ...prev, category: cleanName }));
    setInlineNewCategoryOpen(false);
    setInlineNewCategoryName('');
    showToast(`Categoria "${cleanName}" afegida`);
    await syncListsToCloud(eventsList, yearsList, nextCatIngres, nextCatDespesa);
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(String(formMov.amount).replace(',', '.'));
    if (!formMov.concept.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      showToast('Revisa el concepte i l’import del moviment');
      return;
    }

    const movObj: Movement = {
      id: editingMovement ? editingMovement.id : `mov-${Date.now()}`,
      date: formMov.date,
      type: formMov.type,
      concept: formMov.concept.trim(),
      amount: Math.round(numericAmount * 100) / 100,
      category: formMov.category,
      act: formMov.act,
      esdeveniment: formMov.esdeveniment || 'Sense esdeveniment específic',
      paymentMethod: formMov.paymentMethod,
      status: formMov.type === 'ingres' ? 'pagat' : formMov.status,
      pendingReturn: formMov.type === 'despesa' ? Boolean(formMov.pendingReturn) : false,
      member: formMov.member.trim() || 'Tresoreria',
      notes: formMov.notes.trim(),
      receiptImage: formMov.receiptImage || ''
    };

    const movYear = (movObj.date || '').slice(0, 4);
    if (movYear && !yearsList.includes(movYear)) {
      setYearsList((prev) => [movYear, ...prev].sort((a, b) => b.localeCompare(a)));
    }

    if (editingMovement) {
      setMovements((prev) => prev.map((m) => (m.id === movObj.id ? movObj : m)));
      showToast('Moviment actualitzat correctament');
    } else {
      setMovements((prev) => [movObj, ...prev]);
      showToast('Nou moviment registrat');
    }

    setShowMovementModal(false);
    await saveMovementToCloud(movObj);
  };

  const handleDeleteMovement = (id: string) => {
    requireEditPermission(async () => {
      setMovements((prev) => prev.filter((m) => m.id !== id));
      showToast('Moviment eliminat');
      await deleteMovementFromCloud(id);
    });
  };

  const handleMarkReturned = (mov: Movement) => {
    requireEditPermission(async () => {
      const updated: Movement = { ...mov, pendingReturn: false };
      setMovements((prev) => prev.map((m) => (m.id === mov.id ? updated : m)));
      showToast(`Retorn a ${mov.member} marcat com liquidat`);
      await saveMovementToCloud(updated);
    });
  };

  const handleMarkPaid = (mov: Movement) => {
    requireEditPermission(async () => {
      const updated: Movement = { ...mov, status: 'pagat' };
      setMovements((prev) => prev.map((m) => (m.id === mov.id ? updated : m)));
      showToast(`Factura "${mov.concept}" marcada com pagada`);
      await saveMovementToCloud(updated);
    });
  };

  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressReceiptImage(file);
      setFormMov((prev: any) => ({ ...prev, receiptImage: compressed }));
      showToast('Tiquet optimitzat (~120 KB) i adjuntat');
    } catch {
      showToast('No s’ha pogut processar la imatge');
    }
  };

  const handleOcrFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    try {
      const compressed = await compressReceiptImage(file);
      setTimeout(() => {
        setOcrLoading(false);
        const fileNameClean = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setShowOcrModal(false);
        openNewMovementModal({
          type: 'despesa',
          concept: fileNameClean ? `Tiquet: ${fileNameClean}` : 'Tiquet escanejat',
          receiptImage: compressed,
          notes: 'Justificant capturat amb Escàner OCR i comprimit automàticament'
        });
      }, 450);
    } catch {
      setOcrLoading(false);
      showToast('Error llegint la imatge del tiquet');
    }
  };

  // Crear o editar Acte
  const openNewActModal = () => {
    requireEditPermission(() => {
      setEditingAct(null);
      setFormAct({
        name: '',
        date: new Date().toISOString().slice(0, 10),
        budget: '',
        status: 'Actiu',
        description: ''
      });
      setShowActModal(true);
    });
  };

  const openEditActModal = (act: ActProject) => {
    requireEditPermission(() => {
      setEditingAct(act);
      setFormAct({
        name: act.name,
        date: act.date,
        budget: String(act.budget || 0),
        status: act.status || 'Actiu',
        description: act.description || ''
      });
      setShowActModal(true);
    });
  };

  const handleSaveAct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAct.name.trim()) return;

    const actObj: ActProject = {
      id: editingAct ? editingAct.id : `act-${Date.now()}`,
      name: formAct.name.trim(),
      date: formAct.date,
      budget: Math.round((parseFloat(String(formAct.budget).replace(',', '.')) || 0) * 100) / 100,
      status: formAct.status,
      description: formAct.description.trim()
    };

    if (editingAct) {
      const oldName = editingAct.name;
      setActs((prev) => prev.map((a) => (a.id === actObj.id ? actObj : a)));
      if (oldName !== actObj.name) {
        setMovements((prev) =>
          prev.map((m) => (m.act === oldName ? { ...m, act: actObj.name } : m))
        );
      }
      showToast(`Acte "${actObj.name}" actualitzat`);
    } else {
      setActs((prev) => [actObj, ...prev]);
      showToast(`Acte "${actObj.name}" creat`);
    }

    setShowActModal(false);
    if (dbRef.current) {
      try {
        await setDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'acts', actObj.id), actObj);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAddYear = async (e: React.FormEvent) => {
    e.preventDefault();
    const yr = newYearInput.trim();
    if (!/^\d{4}$/.test(yr)) {
      showToast('Introdueix un any vàlid de 4 xifres (ex. 2027)');
      return;
    }
    let nextYears = yearsList;
    if (!yearsList.includes(yr)) {
      nextYears = [yr, ...yearsList].sort((a, b) => b.localeCompare(a));
      setYearsList(nextYears);
    }
    setSelectedYear(yr);
    setShowYearModal(false);
    showToast(`Exercici ${yr} afegit i seleccionat`);
    await syncListsToCloud(eventsList, nextYears);
  };

  // ============================================================================
  // CÀLCULS ARQUEIG DE BARRA (SEPARA EFECTIU VS DATÀFON TPV)
  // ============================================================================
  const barCloseCalc = useMemo(() => {
    const billsSum =
      (parseInt(barCloseForm.b50, 10) || 0) * 50 +
      (parseInt(barCloseForm.b20, 10) || 0) * 20 +
      (parseInt(barCloseForm.b10, 10) || 0) * 10 +
      (parseInt(barCloseForm.b5, 10) || 0) * 5;
    const coins = parseFloat(String(barCloseForm.coinsTotal).replace(',', '.')) || 0;
    const cashCounted = Math.round((billsSum + coins) * 100) / 100;
    const tpv = Math.round((parseFloat(String(barCloseForm.tpvTotal).replace(',', '.')) || 0) * 100) / 100;
    const initialFloat = Math.round((parseFloat(String(barCloseForm.initialFloat).replace(',', '.')) || 0) * 100) / 100;
    const netCash = Math.round((cashCounted - initialFloat) * 100) / 100;
    const grossTotal = Math.round((cashCounted + tpv) * 100) / 100;
    const netProfit = Math.round((grossTotal - initialFloat) * 100) / 100;
    return { billsSum, coins, cashCounted, netCash, tpv, initialFloat, grossTotal, netProfit };
  }, [barCloseForm]);

  const handleConfirmBarClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (barCloseCalc.netProfit <= 0) {
      showToast('El resultat net ha de ser superior a 0 €');
      return;
    }

    const baseConcept = `${barCloseForm.label.trim() || 'Tancament Barra'} - ${barCloseForm.act}`;
    const newEntries: Movement[] = [];
    const nowTs = Date.now();

    if (barCloseCalc.netCash > 0 && barCloseCalc.tpv > 0) {
      newEntries.push({
        id: `mov-${nowTs}-cash`,
        date: barCloseForm.date,
        type: 'ingres',
        concept: `${baseConcept} (Efectiu)`,
        amount: barCloseCalc.netCash,
        category: 'Barres',
        act: barCloseForm.act,
        esdeveniment: 'Barra Nocturna',
        paymentMethod: 'Caixa Efectiu',
        status: 'pagat',
        pendingReturn: false,
        member: 'Comissió Barra',
        notes: `Arqueig efectiu: ${formatEUR(barCloseCalc.cashCounted)} - Fons inicial ${formatEUR(barCloseCalc.initialFloat)}`,
        receiptImage: ''
      });
      newEntries.push({
        id: `mov-${nowTs + 1}-tpv`,
        date: barCloseForm.date,
        type: 'ingres',
        concept: `${baseConcept} (Datàfon / TPV)`,
        amount: barCloseCalc.tpv,
        category: 'Barres',
        act: barCloseForm.act,
        esdeveniment: 'Barra Nocturna',
        paymentMethod: 'Datàfon / TPV',
        status: 'pagat',
        pendingReturn: false,
        member: 'Comissió Barra',
        notes: 'Cobraments amb targeta / datàfon TPV',
        receiptImage: ''
      });
    } else if (barCloseCalc.netCash > 0) {
      newEntries.push({
        id: `mov-${nowTs}`,
        date: barCloseForm.date,
        type: 'ingres',
        concept: baseConcept,
        amount: barCloseCalc.netCash,
        category: 'Barres',
        act: barCloseForm.act,
        esdeveniment: 'Barra Nocturna',
        paymentMethod: 'Caixa Efectiu',
        status: 'pagat',
        pendingReturn: false,
        member: 'Comissió Barra',
        notes: `Arqueig efectiu: ${formatEUR(barCloseCalc.cashCounted)} - Fons inicial ${formatEUR(barCloseCalc.initialFloat)}`,
        receiptImage: ''
      });
    } else {
      newEntries.push({
        id: `mov-${nowTs}`,
        date: barCloseForm.date,
        type: 'ingres',
        concept: `${baseConcept} (Datàfon / TPV)`,
        amount: barCloseCalc.netProfit,
        category: 'Barres',
        act: barCloseForm.act,
        esdeveniment: 'Barra Nocturna',
        paymentMethod: 'Datàfon / TPV',
        status: 'pagat',
        pendingReturn: false,
        member: 'Comissió Barra',
        notes: `Arqueig: Efectiu ${formatEUR(barCloseCalc.cashCounted)} + TPV ${formatEUR(barCloseCalc.tpv)} - Fons inicial ${formatEUR(barCloseCalc.initialFloat)}`,
        receiptImage: ''
      });
    }

    setMovements((prev) => [...newEntries, ...prev]);
    setShowBarCloseModal(false);
    showToast(
      newEntries.length > 1
        ? `Registrats 2 apunts (Efectiu + TPV) per ${formatEUR(barCloseCalc.netProfit)}!`
        : `Ingrés net de barra (${formatEUR(barCloseCalc.netProfit)}) registrat!`
    );
    for (const entry of newEntries) {
      await saveMovementToCloud(entry);
    }
  };

  // ============================================================================
  // CÀLCULS COMPTABLES, FILTRATGE REACTIU I DESGLÒS KPI (USEMEMO)
  // ============================================================================
  const yearFilteredMovements = useMemo<Movement[]>(() => {
    const sorted = [...movements].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (selectedYear === 'Tots') return sorted;
    return sorted.filter((m) => (m.date || '').startsWith(selectedYear));
  }, [movements, selectedYear]);

  const stats = useMemo(() => {
    let ingressos = 0;
    let despeses = 0;
    let efectiuNet = 0;
    let bancReal = 0;
    let retornsPendentsTotal = 0;
    let facturesPendentsTotal = 0;
    const retornsList: Movement[] = [];
    const facturesList: Movement[] = [];

    yearFilteredMovements.forEach((m) => {
      const amt = Number(m.amount) || 0;
      const isCash = m.paymentMethod === 'Caixa Efectiu';
      if (m.type === 'ingres') {
        ingressos += amt;
        if (isCash) {
          efectiuNet += amt;
        } else {
          bancReal += amt;
        }
      } else {
        despeses += amt;
        if (m.pendingReturn) {
          retornsPendentsTotal += amt;
          retornsList.push(m);
        }
        if (m.status === 'pendent') {
          facturesPendentsTotal += amt;
          facturesList.push(m);
        }
        if (m.status !== 'pendent' && !m.pendingReturn) {
          if (isCash) {
            efectiuNet -= amt;
          } else {
            bancReal -= amt;
          }
        }
      }
    });

    const saldo = Math.round((ingressos - despeses) * 100) / 100;
    const cashRounded = Math.round(efectiuNet * 100) / 100;
    const bankRounded = Math.round(bancReal * 100) / 100;

    return {
      ingressos: Math.round(ingressos * 100) / 100,
      despeses: Math.round(despeses * 100) / 100,
      saldo,
      efectiu: cashRounded,
      banc: bankRounded,
      retornsPendentsTotal: Math.round(retornsPendentsTotal * 100) / 100,
      facturesPendentsTotal: Math.round(facturesPendentsTotal * 100) / 100,
      retornsList,
      facturesList,
      count: yearFilteredMovements.length
    };
  }, [yearFilteredMovements]);

  const sanitizedSearch = useMemo(() => sanitizeSearchQuery(searchQuery), [searchQuery]);

  const filteredMovementsList = useMemo<Movement[]>(() => {
    return yearFilteredMovements.filter((m) => {
      if (activeFilters.type !== 'tots' && m.type !== activeFilters.type) return false;
      if (activeFilters.category !== 'totes' && m.category !== activeFilters.category) return false;
      if (activeFilters.act !== 'tots' && m.act !== activeFilters.act) return false;
      if (
        activeFilters.event !== 'tots' &&
        (m.esdeveniment || 'Sense esdeveniment específic') !== activeFilters.event
      ) {
        return false;
      }
      if (activeFilters.status === 'pagat' && (m.status !== 'pagat' || m.pendingReturn)) return false;
      if (activeFilters.status === 'pendent' && m.status !== 'pendent') return false;
      if (activeFilters.status === 'retorn' && !m.pendingReturn) return false;
      if (activeFilters.payment === 'banc') {
        if (m.paymentMethod === 'Caixa Efectiu') return false;
        if (m.type === 'despesa' && (m.status === 'pendent' || m.pendingReturn)) return false;
      } else if (activeFilters.payment !== 'tots' && m.paymentMethod !== activeFilters.payment) {
        return false;
      }

      if (sanitizedSearch) {
        const match =
          (m.concept || '').toLowerCase().includes(sanitizedSearch) ||
          (m.act || '').toLowerCase().includes(sanitizedSearch) ||
          (m.esdeveniment || '').toLowerCase().includes(sanitizedSearch) ||
          (m.category || '').toLowerCase().includes(sanitizedSearch) ||
          (m.member || '').toLowerCase().includes(sanitizedSearch) ||
          (m.paymentMethod || '').toLowerCase().includes(sanitizedSearch) ||
          (m.notes || '').toLowerCase().includes(sanitizedSearch);
        if (!match) return false;
      }
      return true;
    });
  }, [yearFilteredMovements, activeFilters, sanitizedSearch]);

  const handleSortColumn = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(col);
      setSortDirection(col === 'date' || col === 'amount' ? 'desc' : 'asc');
    }
  };

  const sortedMovementsList = useMemo<Movement[]>(() => {
    const getStatusLabel = (m: Movement) =>
      m.pendingReturn ? 'Retornar' : m.status === 'pendent' ? 'Pendent pagar' : 'Liquidat';

    const list = [...filteredMovementsList];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortColumn === 'date') {
        cmp = (a.date || '').localeCompare(b.date || '');
      } else if (sortColumn === 'concept') {
        cmp = (a.concept || '').localeCompare(b.concept || '', 'ca', { sensitivity: 'base' });
      } else if (sortColumn === 'act') {
        cmp = (a.act || '').localeCompare(b.act || '', 'ca', { sensitivity: 'base' });
      } else if (sortColumn === 'status') {
        cmp = getStatusLabel(a).localeCompare(getStatusLabel(b), 'ca', { sensitivity: 'base' });
      } else if (sortColumn === 'amount') {
        const signedA = a.type === 'ingres' ? Number(a.amount) || 0 : -(Number(a.amount) || 0);
        const signedB = b.type === 'ingres' ? Number(b.amount) || 0 : -(Number(b.amount) || 0);
        cmp = signedA - signedB;
      }

      if (cmp !== 0) {
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      return (b.date || '').localeCompare(a.date || '');
    });
    return list;
  }, [filteredMovementsList, sortColumn, sortDirection]);

  const hasActiveMovFilters = useMemo<boolean>(() => {
    return (
      Boolean(sanitizedSearch) ||
      activeFilters.type !== 'tots' ||
      activeFilters.category !== 'totes' ||
      activeFilters.act !== 'tots' ||
      activeFilters.event !== 'tots' ||
      activeFilters.status !== 'tots' ||
      activeFilters.payment !== 'tots'
    );
  }, [sanitizedSearch, activeFilters]);

  const filteredMovementsSummary = useMemo<FilteredSummary>(() => {
    let ingressos = 0;
    let despeses = 0;
    filteredMovementsList.forEach((m) => {
      const amt = Number(m.amount) || 0;
      if (m.type === 'ingres') ingressos += amt;
      else despeses += amt;
    });
    const net = Math.round((ingressos - despeses) * 100) / 100;
    return {
      ingressos: Math.round(ingressos * 100) / 100,
      despeses: Math.round(despeses * 100) / 100,
      net,
      count: filteredMovementsList.length
    };
  }, [filteredMovementsList]);

  const activeKpiData = useMemo<KpiBreakdownData | null>(() => {
    if (!activeKpiBreakdown) return null;

    if (activeKpiBreakdown === 'saldo') {
      const liquidExpenses = yearFilteredMovements.filter(
        (m) => m.type === 'despesa' && m.status === 'pagat' && !m.pendingReturn
      );
      const liquidExpensesTotal =
        Math.round(liquidExpenses.reduce((acc, m) => acc + (Number(m.amount) || 0), 0) * 100) / 100;

      return {
        key: 'saldo',
        title: 'Desglòs · Saldo Net Caixa',
        subtitle: `Composició comptable completa de l'exercici ${selectedYear}`,
        total: stats.saldo,
        tone: stats.saldo >= 0 ? 'gold' : 'negative',
        partidas: [
          {
            label: 'Ingressos Totals verificats',
            amount: stats.ingressos,
            count: yearFilteredMovements.filter((m) => m.type === 'ingres').length,
            tone: 'positive'
          },
          {
            label: 'Despeses liquidades (Efectiu + Banc)',
            amount: -liquidExpensesTotal,
            count: liquidExpenses.length,
            tone: 'negative'
          },
          {
            label: 'Factures pendents de pagament',
            amount: -stats.facturesPendentsTotal,
            count: stats.facturesList.length,
            tone: 'negative'
          },
          {
            label: 'Avançaments pendents retornar a membres',
            amount: -stats.retornsPendentsTotal,
            count: stats.retornsList.length,
            tone: 'negative'
          }
        ],
        movements: yearFilteredMovements,
        filterPreset: {}
      };
    }

    if (activeKpiBreakdown === 'ingressos') {
      const list = yearFilteredMovements.filter((m) => m.type === 'ingres');
      const byCat = new Map<string, { amount: number; count: number }>();
      list.forEach((m) => {
        const key = m.category || 'Altres';
        const prev = byCat.get(key) || { amount: 0, count: 0 };
        byCat.set(key, {
          amount: Math.round((prev.amount + (Number(m.amount) || 0)) * 100) / 100,
          count: prev.count + 1
        });
      });
      const partidas: KpiPartida[] = Array.from(byCat.entries())
        .sort((a, b) => b[1].amount - a[1].amount)
        .map(([label, val]) => ({ label, amount: val.amount, count: val.count, tone: 'positive' }));

      return {
        key: 'ingressos',
        title: 'Desglòs · Ingressos Totals',
        subtitle: `${list.length} apunts d'entrada registrats (${selectedYear})`,
        total: stats.ingressos,
        tone: 'positive',
        partidas,
        movements: list,
        filterPreset: { type: 'ingres' }
      };
    }

    if (activeKpiBreakdown === 'despeses') {
      const list = yearFilteredMovements.filter((m) => m.type === 'despesa');
      const byCat = new Map<string, { amount: number; count: number }>();
      list.forEach((m) => {
        const key = m.category || 'Altres';
        const prev = byCat.get(key) || { amount: 0, count: 0 };
        byCat.set(key, {
          amount: Math.round((prev.amount + (Number(m.amount) || 0)) * 100) / 100,
          count: prev.count + 1
        });
      });
      const partidas: KpiPartida[] = Array.from(byCat.entries())
        .sort((a, b) => b[1].amount - a[1].amount)
        .map(([label, val]) => ({ label, amount: -val.amount, count: val.count, tone: 'negative' }));

      return {
        key: 'despeses',
        title: 'Desglòs · Despeses Totals',
        subtitle: `${list.length} apunts de sortida — inclou ${formatNegEUR(stats.facturesPendentsTotal)} pendents`,
        total: -stats.despeses,
        tone: 'negative',
        partidas,
        movements: list,
        filterPreset: { type: 'despesa' }
      };
    }

    // Compte Bancari Real Avui
    const bankList = yearFilteredMovements.filter(
      (m) => m.paymentMethod !== 'Caixa Efectiu' && !(m.type === 'despesa' && (m.status === 'pendent' || m.pendingReturn))
    );
    const byMethod = new Map<string, { amount: number; count: number }>();
    bankList.forEach((m) => {
      const key = m.paymentMethod || 'Transferència';
      const signed = m.type === 'ingres' ? Number(m.amount) || 0 : -(Number(m.amount) || 0);
      const prev = byMethod.get(key) || { amount: 0, count: 0 };
      byMethod.set(key, {
        amount: Math.round((prev.amount + signed) * 100) / 100,
        count: prev.count + 1
      });
    });
    const partidas: KpiPartida[] = Array.from(byMethod.entries())
      .sort((a, b) => Math.abs(b[1].amount) - Math.abs(a[1].amount))
      .map(([label, val]) => ({
        label,
        amount: val.amount,
        count: val.count,
        tone: val.amount >= 0 ? 'positive' : 'negative'
      }));

    return {
      key: 'banc',
      title: 'Desglòs · Compte Bancari Real Avui',
      subtitle: `Operacions bancàries liquidades avui (exclou ${formatNegEUR(stats.facturesPendentsTotal + stats.retornsPendentsTotal)} pendents)`,
      total: stats.banc,
      tone: stats.banc >= 0 ? 'sky' : 'negative',
      partidas,
      movements: bankList,
      filterPreset: { payment: 'banc' }
    };
  }, [activeKpiBreakdown, yearFilteredMovements, stats, selectedYear]);

  const updateFilter = <K extends keyof MovementFilters>(key: K, value: MovementFilters[K]) => {
    setActiveFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setActiveFilters(DEFAULT_FILTERS);
  };

  const openMovementsBreakdown = (
    preset: Partial<MovementFilters> & { query?: string } = {}
  ) => {
    setSearchQuery(preset.query || '');
    setActiveFilters({
      type: preset.type || 'tots',
      category: preset.category || 'totes',
      act: preset.act || 'tots',
      event: preset.event || 'tots',
      status: preset.status || 'tots',
      payment: preset.payment || 'tots'
    });
    setActiveKpiBreakdown(null);
    setActiveTab('moviments');
  };

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    yearFilteredMovements
      .filter((m) => m.type === 'despesa')
      .forEach((m) => {
        map[m.category] = (map[m.category] || 0) + (Number(m.amount) || 0);
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
      .sort((a, b) => b.value - a.value);
  }, [yearFilteredMovements]);

  const monthlySeries = useMemo(() => {
    const months = ['Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'];
    const data = months.map((label, idx) => ({
      name: label,
      monthIndex: idx + 1,
      Ingressos: 0,
      Despeses: 0
    }));
    yearFilteredMovements.forEach((m) => {
      const mStr = (m.date || '').split('-')[1];
      const idx = parseInt(mStr, 10) - 1;
      if (idx >= 0 && idx < 12) {
        if (m.type === 'ingres') data[idx].Ingressos += Number(m.amount) || 0;
        else data[idx].Despeses += Number(m.amount) || 0;
      }
    });
    return data.map((d) => ({
      ...d,
      Ingressos: Math.round(d.Ingressos * 100) / 100,
      Despeses: Math.round(d.Despeses * 100) / 100
    }));
  }, [yearFilteredMovements]);

  const actsWithTotals = useMemo(() => {
    return acts.map((act) => {
      const actMovs = yearFilteredMovements.filter((m) => m.act === act.name);
      const ingressos = actMovs.filter((m) => m.type === 'ingres').reduce((s, m) => s + (Number(m.amount) || 0), 0);
      const despeses = actMovs.filter((m) => m.type === 'despesa').reduce((s, m) => s + (Number(m.amount) || 0), 0);
      const budget = Number(act.budget) || 0;
      const budgetPercent = budget > 0 ? Math.round((despeses / budget) * 100) : 0;
      return {
        ...act,
        budget,
        budgetPercent,
        ingressos: Math.round(ingressos * 100) / 100,
        despeses: Math.round(despeses * 100) / 100,
        balanc: Math.round((ingressos - despeses) * 100) / 100,
        movements: actMovs
      };
    });
  }, [acts, yearFilteredMovements]);

  const spotlightResults = useMemo(() => {
    const q = spotlightQuery.trim().toLowerCase();
    const quickActions = [
      { id: 'qa-new', label: 'Registrar nou moviment (+ Ingrés / - Despesa)', badge: 'Acció', action: () => openNewMovementModal() },
      { id: 'qa-bar', label: 'Arqueig i Tancament de Barra (Calculadora)', badge: 'Eina', action: () => requireEditPermission(() => setShowBarCloseModal(true)) },
      { id: 'qa-ocr', label: 'Escàner OCR de tiquets amb compressió', badge: 'Eina', action: () => requireEditPermission(() => setShowOcrModal(true)) },
      { id: 'qa-pend', label: 'Liquidar retorns i factures pendents', badge: 'Vista', action: () => setActiveTab('pendents') },
      { id: 'qa-pdf', label: 'Generar Acta Econòmica en PDF', badge: 'Informe', action: () => { setActiveTab('informes'); setTimeout(() => window.print(), 250); } }
    ];

    if (!q) {
      return {
        actions: quickActions,
        acts: actsWithTotals.slice(0, 3),
        movs: movements.slice(0, 4)
      };
    }

    return {
      actions: quickActions.filter((a) => a.label.toLowerCase().includes(q)),
      acts: actsWithTotals.filter((a) => a.name.toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q)).slice(0, 4),
      movs: movements
        .filter(
          (m) =>
            (m.concept || '').toLowerCase().includes(q) ||
            (m.act || '').toLowerCase().includes(q) ||
            (m.esdeveniment || '').toLowerCase().includes(q) ||
            (m.member || '').toLowerCase().includes(q) ||
            (m.category || '').toLowerCase().includes(q)
        )
        .slice(0, 6)
    };
  }, [spotlightQuery, actsWithTotals, movements]);

  // ============================================================================
  // WHATSAPP, EXPORTACIÓ JSON / CSV I CONFIGURACIÓ NÚVOL
  // ============================================================================
  const openWhatsAppWithText = (text: string) => {
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  const buildRadarSummaryText = () => {
    const lines = [
      `🐉 *EL TRESOR DEL DRAC — RESUM TRESORERIA (${selectedYear})*`,
      `💰 Saldo net disponible: *${formatEUR(stats.saldo)}*`,
      `   • Efectiu en mà: ${formatEUR(stats.efectiu)} | Compte Bancari: ${formatEUR(stats.banc)}`,
      `📈 Ingressos: ${formatPosEUR(stats.ingressos)} | 📉 Despeses: ${formatNegEUR(stats.despeses)}`,
      ``,
      `⚡ *RADAR D'ATENCIÓ IMMEDIATA:*`,
      `• Retorns pendents a membres: *${formatNegEUR(stats.retornsPendentsTotal)}*`,
      ...stats.retornsList.map((r) => `   - ${r.concept} (${r.member}): ${formatNegEUR(r.amount)}`),
      `• Factures pendents de pagar: *${formatNegEUR(stats.facturesPendentsTotal)}*`,
      ...stats.facturesList.map((f) => `   - ${f.concept} (${f.act}): ${formatNegEUR(f.amount)}`)
    ];
    return lines.join('\n');
  };

  const handleCopyText = (text: string, id = 'radar') => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    showToast('Resum copiat al porta-retalls');
    setTimeout(() => setCopiedId(''), 2000);
  };

  const handleExportJSON = () => {
    const payload = {
      app: 'El Tresor del Drac',
      exportedAt: new Date().toISOString(),
      movements,
      acts,
      events: eventsList,
      categoriesIngres,
      categoriesDespesa
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tresor-del-drac-copia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Còpia integral (.json) descarregada');
  };

  /** Puja moviments i actes a Firestore en lots segurs de màxim 400 operacions */
  const replaceCloudDataInBatches = async (newMovs: Movement[], newActs?: ActProject[]) => {
    if (!dbRef.current) return;
    const movCol = collection(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'movements');
    const existingSnap = await getDocs(movCol);
    const ops: Array<{ kind: 'delete' | 'set'; ref: any; data?: any }> = [];
    existingSnap.docs.forEach((d) => ops.push({ kind: 'delete', ref: d.ref }));
    newMovs.forEach((m) => {
      ops.push({
        kind: 'set',
        ref: doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'movements', m.id),
        data: m
      });
    });
    if (newActs && newActs.length > 0) {
      newActs.forEach((a) => {
        ops.push({
          kind: 'set',
          ref: doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'acts', a.id),
          data: a
        });
      });
    }
    const CHUNK_SIZE = 400;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(dbRef.current);
      ops.slice(i, i + CHUNK_SIZE).forEach((op) => {
        if (op.kind === 'delete') batch.delete(op.ref);
        else batch.set(op.ref, op.data);
      });
      await batch.commit();
    }
  };

  /** Processa tant fitxers Excel (.xlsx) com .csv i actualitza local + Firebase */
  const processSpreadsheetFile = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const lowerName = file.name.toLowerCase();
      let imported: Movement[] = [];

      if (lowerName.endsWith('.xlsx') || (buffer.byteLength >= 2 && new Uint8Array(buffer)[0] === 0x50 && new Uint8Array(buffer)[1] === 0x4b)) {
        const sheets = await extractSheetsFromXlsx(buffer);
        for (const sheetRows of sheets) {
          const candidate = mapRowsToMovements(sheetRows);
          if (candidate.length > imported.length) {
            imported = candidate;
          }
        }
      } else {
        const csvRows = extractRowsFromCsv(buffer);
        imported = mapRowsToMovements(csvRows);
      }

      if (imported.length === 0) {
        showToast('No s’han trobat files amb Concepte i Import vàlids al fitxer');
        return;
      }

      // Garanteix IDs únics per evitar col·lisions a Firestore
      const seenIds = new Set<string>();
      const uniqueMovs = imported.map((m, idx) => {
        let finalId = m.id;
        if (!finalId || seenIds.has(finalId)) {
          finalId = `MOV-${String(idx + 1).padStart(3, '0')}`;
          while (seenIds.has(finalId)) finalId = `MOV-${idx + 1}-${Date.now()}`;
        }
        seenIds.add(finalId);
        return { ...m, id: finalId };
      });

      // Afegeix actes nous detectats a l'Excel si no existien
      const existingActNames = new Set(acts.map((a) => a.name.toLowerCase()));
      const newActsToAdd: ActProject[] = [];
      uniqueMovs.forEach((m) => {
        if (m.act && !existingActNames.has(m.act.toLowerCase())) {
          existingActNames.add(m.act.toLowerCase());
          newActsToAdd.push({
            id: `act-${Date.now()}-${newActsToAdd.length}`,
            name: m.act,
            date: m.date,
            budget: 0,
            status: 'Actiu',
            description: 'Acte importat des d’Excel / CSV'
          });
        }
      });

      const mergedActs = newActsToAdd.length > 0 ? [...newActsToAdd, ...acts] : acts;
      setMovements(uniqueMovs);
      if (newActsToAdd.length > 0) setActs(mergedActs);
      try {
        localStorage.setItem(STORAGE_KEY_MOVEMENTS, JSON.stringify(uniqueMovs));
        if (newActsToAdd.length > 0) localStorage.setItem(STORAGE_KEY_ACTS, JSON.stringify(mergedActs));
      } catch {
        // ignore
      }

      if (dbRef.current) {
        try {
          await replaceCloudDataInBatches(uniqueMovs, newActsToAdd);
          showToast(`Importats i sincronitzats ${uniqueMovs.length} moviments!`);
        } catch (cloudErr) {
          console.error('Error sincronitzant importació al núvol:', cloudErr);
          showToast(`Importats ${uniqueMovs.length} moviments en local (error de xarxa a Firebase)`);
        }
      } else {
        showToast(`Importats ${uniqueMovs.length} moviments correctament!`);
      }
    } catch (err: any) {
      console.error('Error important full de càlcul:', err);
      showToast(err?.message || 'No s’ha pogut llegir el fitxer Excel/CSV');
    }
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    requireEditPermission(() => {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
        void processSpreadsheetFile(file);
        return;
      }
      const reader = new FileReader();
      reader.onload = async (ev: ProgressEvent<FileReader>) => {
        try {
          const parsed = JSON.parse(String(ev.target?.result || '{}'));
          if (Array.isArray(parsed.movements)) {
            setMovements(parsed.movements);
            if (Array.isArray(parsed.acts)) setActs(parsed.acts);
            if (Array.isArray(parsed.events)) setEventsList(parsed.events);
            if (Array.isArray(parsed.categoriesIngres) && parsed.categoriesIngres.length > 0) {
              setCategoriesIngres(parsed.categoriesIngres);
            }
            if (Array.isArray(parsed.categoriesDespesa) && parsed.categoriesDespesa.length > 0) {
              setCategoriesDespesa(parsed.categoriesDespesa);
            }
            if (dbRef.current) {
              await replaceCloudDataInBatches(parsed.movements, Array.isArray(parsed.acts) ? parsed.acts : []);
            }
            showToast(`Restaurats ${parsed.movements.length} moviments correctament`);
          } else {
            showToast('El fitxer JSON no té el format vàlid');
          }
        } catch {
          showToast('Error llegint el fitxer .json (si és un Excel/CSV, usa «Importar Excel»)');
        }
      };
      reader.readAsText(file);
    });
  };

  /** Substitueix tots els moviments locals i de Firebase pels 83 oficials de l'Excel */
  const handleSyncOfficialExcelToCloud = () => {
    requireEditPermission(async () => {
      setMovements(INITIAL_MOVEMENTS);
      setActs(INITIAL_ACTS);
      setEventsList(INITIAL_EVENTS);
      try {
        localStorage.setItem(STORAGE_KEY_MOVEMENTS, JSON.stringify(INITIAL_MOVEMENTS));
        localStorage.setItem(STORAGE_KEY_ACTS, JSON.stringify(INITIAL_ACTS));
        localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(INITIAL_EVENTS));
      } catch {
        // ignore
      }
      if (dbRef.current) {
        try {
          await replaceCloudDataInBatches(INITIAL_MOVEMENTS, INITIAL_ACTS);
          showToast('83 moviments oficials sincronitzats al Núvol!');
        } catch (err) {
          console.error('Error sincronitzant Excel oficial:', err);
          showToast('Actualitzat en local (revisa permisos de Firebase)');
        }
      } else {
        showToast('83 moviments oficials carregats correctament!');
      }
    });
  };

  /** Importa un fitxer Excel (.xlsx) o .csv i sincronitza al núvol */
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    requireEditPermission(() => {
      void processSpreadsheetFile(file);
    });
  };

  const handleExportCSV = () => {
    const headers = ['Data', 'Tipus', 'Concepte', 'Import', 'Categoria', 'Acte', 'Esdeveniment', 'MetodePagament', 'Estat', 'PendentRetorn', 'Membre', 'Notes'];
    const rows = sortedMovementsList.map((m) =>
      [
        m.date,
        m.type,
        `"${(m.concept || '').replace(/"/g, '""')}"`,
        String(m.amount).replace('.', ','),
        `"${m.category || ''}"`,
        `"${(m.act || '').replace(/"/g, '""')}"`,
        `"${(m.esdeveniment || '').replace(/"/g, '""')}"`,
        `"${m.paymentMethod || ''}"`,
        m.status,
        m.pendingReturn ? 'SI' : 'NO',
        `"${(m.member || '').replace(/"/g, '""')}"`,
        `"${(m.notes || '').replace(/"/g, '""')}"`
      ].join(';')
    );
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tresor-del-drac-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Full de càlcul (.csv) exportat');
  };

  const handleSaveCustomFirebase = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const extractKey = (key: string) => {
        const regex = new RegExp(`${key}\\s*:\\s*["']([^"']+)["']`);
        const match = rawFbConfigText.match(regex);
        return match ? match[1] : '';
      };
      const parsed = {
        apiKey: extractKey('apiKey'),
        authDomain: extractKey('authDomain'),
        projectId: extractKey('projectId'),
        storageBucket: extractKey('storageBucket'),
        messagingSenderId: extractKey('messagingSenderId'),
        appId: extractKey('appId')
      };
      if (!parsed.apiKey || !parsed.projectId) {
        showToast('Enganxa el bloc firebaseConfig complet (amb apiKey i projectId)');
        return;
      }
      localStorage.setItem(STORAGE_KEY_FB_CUSTOM, JSON.stringify(parsed));
      setFbConfig(parsed);
      setShowCloudModal(false);
      showToast('Connectant amb Firebase en temps real...');
    } catch {
      showToast('No s’ha pogut llegir la configuració');
    }
  };

  // ============================================================================
  // ESTILS DE TEMA FUTURISTA (CRISTALL OBSIDIANA + BORDES IL·LUMINATS)
  // ============================================================================
  const theme = darkMode
    ? {
        bg: 'bg-[#060c05] text-white',
        card: 'bg-[#0d190a]/75 backdrop-blur-xl border-white/[0.09] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_18px_40px_-15px_rgba(0,0,0,0.75)]',
        cardHover: 'hover:border-yellow-400/45 hover:bg-[#11210d]/85 hover:shadow-[inset_0_1px_0_0_rgba(250,204,21,0.22),0_20px_45px_-12px_rgba(250,204,21,0.12)] hover:-translate-y-0.5',
        subCard: 'bg-white/[0.03] backdrop-blur-md border-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
        input: 'bg-[#091207]/90 border-white/[0.12] text-white placeholder-white/40 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20',
        muted: 'text-white/60',
        header: 'bg-[#070f06]/80 border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.55)]',
        pill: 'bg-white/[0.05] border-white/[0.11] text-white/90 backdrop-blur-md',
        divider: 'border-white/10',
        accentText: 'text-yellow-400',
        incomeText: 'text-green-400',
        expenseText: 'text-red-400'
      }
    : {
        bg: 'bg-[#f2f6f0] text-[#14200f]',
        card: 'bg-white/90 backdrop-blur-xl border-[#d4e2cf] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_12px_30px_-10px_rgba(20,32,15,0.08)]',
        cardHover: 'hover:border-amber-500/50 hover:bg-white hover:-translate-y-0.5',
        subCard: 'bg-[#f7faf5]/90 border-[#dfeadd]',
        input: 'bg-white border-[#c8d7c2] text-[#14200f] placeholder-[#14200f]/40 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15',
        muted: 'text-[#14200f]/65',
        header: 'bg-white/85 border-[#dce6d7] shadow-sm',
        pill: 'bg-[#ebf2e8] border-[#cfe0c9] text-[#14200f]',
        divider: 'border-[#dce6d7]',
        accentText: 'text-amber-700',
        incomeText: 'text-green-600',
        expenseText: 'text-red-600'
      };

  const pendingTotalCount = stats.retornsList.length + stats.facturesList.length;

  const sparklineSeries = useMemo(() => {
    const active = monthlySeries.filter((m) => m.Ingressos > 0 || m.Despeses > 0);
    return active.length >= 2 ? active : monthlySeries;
  }, [monthlySeries]);

  const liquidityRatio = useMemo(() => {
    const cashPos = Math.max(0, stats.efectiu);
    const bankPos = Math.max(0, stats.banc);
    const total = cashPos + bankPos;
    if (total <= 0) return { cashPct: 50, bankPct: 50 };
    const cashPct = Math.round((cashPos / total) * 100);
    return { cashPct, bankPct: 100 - cashPct };
  }, [stats.efectiu, stats.banc]);

  const navItems = [
    { id: 'portada', label: 'Portada', icon: Compass },
    { id: 'control', label: 'Centre de control', icon: LayoutDashboard },
    { id: 'moviments', label: 'Moviments', icon: Receipt, badge: stats.count },
    { id: 'actes', label: 'Actes i Barres', icon: FolderKanban, badge: acts.length },
    { id: 'pendents', label: 'Pendents i Retorns', icon: Zap, badge: pendingTotalCount > 0 ? pendingTotalCount : null },
    { id: 'informes', label: 'Informes i Acta PDF', icon: FileText }
  ];

  const allCategories = useMemo(
    () => Array.from(new Set([...categoriesIngres, ...categoriesDespesa])),
    [categoriesIngres, categoriesDespesa]
  );

  const isExpandedMenu = floatingNavHovered;

  return (
    <div className={`min-h-screen w-full relative overflow-x-hidden transition-colors duration-300 ${theme.bg} pb-24 md:pb-10`}>
      {/* LLUM AMBIENTAL FUTURISTA DE FONS (BRASA DAURADA I MARAGDA) */}
      {darkMode && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 no-print" aria-hidden="true">
          <div className="absolute -top-32 left-1/4 w-[540px] h-[540px] rounded-full bg-emerald-500/[0.06] blur-[130px]" />
          <div className="absolute top-1/3 -right-24 w-[480px] h-[480px] rounded-full bg-yellow-400/[0.05] blur-[130px]" />
          <div className="absolute -bottom-32 left-10 w-[420px] h-[420px] rounded-full bg-teal-500/[0.04] blur-[120px]" />
        </div>
      )}

      {/* TIPOGRAFIES OUTFIT + PLUS JAKARTA SANS, MICRO-ANIMACIONS I IMPRESSIÓ PDF */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

        html, body, #root {
          width: 100% !important;
          max-width: 100% !important;
          min-height: 100vh !important;
          margin: 0 !important;
          padding: 0 !important;
          display: block !important;
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        h1, h2 {
          color: inherit;
        }
        h1, h2, h3, h4, .font-display {
          font-family: 'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif;
        }
        .num-tabular {
          font-variant-numeric: tabular-nums;
        }
        @keyframes viewEnter {
          from { opacity: 0; transform: translateY(8px) scale(0.995); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-view-enter {
          animation: viewEnter 0.26s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @media print {
          .no-print { display: none !important; }
          body, #root {
            background: #ffffff !important;
            color: #111827 !important;
            box-shadow: none !important;
          }
          main { padding-left: 0 !important; }
        }
      `}</style>

      {/* NOTIFICACIÓ FLOTANT (TOAST) */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-300 text-[#14200f] font-extrabold text-sm shadow-[0_12px_32px_rgba(250,204,21,0.35)] border border-yellow-200 animate-view-enter no-print">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* BARRA SUPERIOR DE CRISTALL ESMERILAT (HEADER)                        */}
      {/* ==================================================================== */}
      <header className={`sticky top-0 z-40 w-full border-b backdrop-blur-2xl no-print transition-colors duration-300 ${theme.header}`}>
        <div className="w-full px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          {/* Esquerra: Emblema del Drac i Títol Oficial */}
          <button
            type="button"
            onClick={() => setActiveTab('portada')}
            className="flex items-center gap-3 text-left group cursor-pointer shrink-0"
          >
            <DracEmblem size="md" />
            <div>
              <div className="font-display font-black text-base sm:text-lg leading-tight tracking-tight group-hover:text-yellow-400 transition-colors">
                El Tresor del <span className="text-yellow-400">Drac</span>
              </div>
              <div className={`text-[11px] font-semibold hidden sm:block ${theme.muted}`}>
                Portal de Tresoreria
              </div>
            </div>
          </button>

          {/* Centre: Buscador Ràpid Spotlight (⌘K) */}
          <button
            type="button"
            onClick={() => {
              setSpotlightQuery('');
              setShowSpotlightModal(true);
            }}
            className={`hidden lg:flex items-center justify-between gap-4 w-72 xl:w-96 px-3.5 py-2 rounded-xl border text-xs transition cursor-pointer ${theme.pill} hover:border-yellow-400/50`}
          >
            <span className={`flex items-center gap-2 truncate ${theme.muted}`}>
              <Search className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
              <span>Cercar moviments, actes o eina...</span>
            </span>
            <kbd className={`px-1.5 py-0.5 rounded-md border text-[10px] font-extrabold shrink-0 ${darkMode ? 'bg-white/10 border-white/15 text-yellow-300' : 'bg-white border-[#cfe0c9] text-amber-800'}`}>
              ⌘K
            </kbd>
          </button>

          {/* Dreta: Exercici (+), Núvol Firebase, PIN, OCR, Nou Moviment i Tema */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            {/* Botó Lupa Spotlight en Mòbil / Tauleta */}
            <button
              type="button"
              onClick={() => {
                setSpotlightQuery('');
                setShowSpotlightModal(true);
              }}
              className={`lg:hidden p-2 rounded-xl border transition cursor-pointer ${theme.pill} hover:border-yellow-400/50`}
              title="Cerca ràpida (⌘K)"
            >
              <Search className="w-4 h-4 text-yellow-400" />
            </button>

            {/* Selector d'Exercici Anual + Botó (+) */}
            <div className={`inline-flex items-center rounded-xl border overflow-hidden ${theme.pill}`}>
              <div className="flex items-center gap-1.5 pl-2.5 pr-1 py-1.5 text-xs font-extrabold">
                <Calendar className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  aria-label="Seleccionar exercici"
                  className="bg-transparent font-extrabold outline-none cursor-pointer pr-1"
                >
                  <option value="Tots" className={darkMode ? 'bg-[#0d190a] text-white' : 'bg-white text-[#14200f]'}>Tots</option>
                  {yearsList.map((yr) => (
                    <option key={yr} value={yr} className={darkMode ? 'bg-[#0d190a] text-white' : 'bg-white text-[#14200f]'}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => requireEditPermission(() => setShowYearModal(true))}
                className={`px-2 py-1.5 border-l hover:bg-yellow-400/20 text-yellow-400 transition cursor-pointer ${theme.divider}`}
                title="Afegir nou exercici anual"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Estat Núvol Firebase */}
            <button
              type="button"
              onClick={() => setShowCloudModal(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                fbStatus === 'synced'
                  ? darkMode
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-emerald-500/15 border-emerald-600/35 text-emerald-800'
                  : fbStatus === 'connecting'
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  : fbStatus === 'error'
                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-400'
                  : `${theme.pill} hover:border-yellow-400/50`
              }`}
              title="Estat de sincronització amb Firebase"
            >
              {fbStatus === 'synced' ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="hidden sm:inline">Sincronitzat</span>
                </>
              ) : fbStatus === 'connecting' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span className="hidden sm:inline">Connectant...</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">Núvol</span>
                </>
              )}
            </button>

            {/* Botó Seguretat PIN */}
            <button
              type="button"
              onClick={() => {
                setPinError('');
                setPinInput('');
                setNewPinInput('');
                setShowPinModal(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                cloudPin && !canEdit
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-400'
                  : `${theme.pill} hover:border-yellow-400/50`
              }`}
              title={cloudPin ? (canEdit ? 'Sessió desbloquejada (Gestionar PIN)' : 'Bloquejat amb PIN (Desbloquejar)') : 'Configurar PIN de seguretat'}
            >
              {cloudPin && !canEdit ? (
                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <Unlock className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
              )}
              <span className="hidden md:inline">PIN</span>
            </button>

            {/* Botó Escàner OCR de Tiquets */}
            <button
              type="button"
              onClick={() => requireEditPermission(() => setShowOcrModal(true))}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${theme.pill} hover:border-yellow-400/50`}
              title="Escanejar foto de tiquet"
            >
              <ScanLine className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
              <span className="hidden xl:inline">Escàner OCR</span>
            </button>

            {/* Botó Principal + Nou Moviment */}
            <button
              type="button"
              onClick={() => openNewMovementModal()}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-300 hover:from-yellow-300 hover:to-yellow-200 text-[#14200f] font-extrabold text-xs shadow-[0_6px_20px_rgba(250,204,21,0.28)] border border-yellow-200/80 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Nou moviment</span>
            </button>

            {/* Selector Mode Fosc / Clar */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-xl border transition cursor-pointer ${theme.pill} hover:border-yellow-400/50`}
              title={darkMode ? 'Canviar a mode clar' : 'Canviar a mode fosc'}
            >
              {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-[#14200f]" />}
            </button>
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* COS PRINCIPAL AMB MENÚ FLOTANT DESPLEGABLE A TOTES LES PÀGINES       */}
      {/* ==================================================================== */}
      <div className="w-full px-4 sm:px-6 pt-5 flex gap-6 relative z-10 md:pl-24">
        {/* MENÚ FLOTANT ESPECULAR DESPLEGABLE AL PASSAR EL CURSOR */}
        <aside
          onMouseEnter={() => setFloatingNavHovered(true)}
          onMouseLeave={() => setFloatingNavHovered(false)}
          className={`hidden md:flex flex-col shrink-0 fixed left-4 top-24 z-40 transition-all duration-300 ease-out no-print ${
            isExpandedMenu ? 'w-64' : 'w-[66px]'
          }`}
        >
          <div
            className={`rounded-3xl border p-3 space-y-2 transition-all duration-300 backdrop-blur-2xl ${
              darkMode
                ? 'bg-[#0b1709]/88 border-yellow-400/25 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_25px_55px_-12px_rgba(0,0,0,0.85)]'
                : 'bg-white/95 border-amber-500/35 shadow-2xl shadow-black/15'
            }`}
          >
            <div className="flex items-center justify-between px-2 py-1 min-h-[28px]">
              {isExpandedMenu ? (
                <span className={`text-[10px] font-extrabold uppercase tracking-[0.18em] whitespace-nowrap ${theme.muted}`}>
                  Navegació Flotant
                </span>
              ) : (
                <div className="w-full flex justify-center">
                  <span className="w-2 h-2 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)]" />
                </div>
              )}
            </div>

            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setFloatingNavHovered(false);
                    }}
                    title={!isExpandedMenu ? item.label : undefined}
                    className={`w-full flex items-center ${
                      isExpandedMenu ? 'justify-between px-3' : 'justify-center px-0'
                    } gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer relative ${
                      active
                        ? 'bg-gradient-to-r from-yellow-400 to-amber-300 text-[#14200f] shadow-[0_6px_18px_rgba(250,204,21,0.3)] border border-yellow-200/70'
                        : darkMode
                        ? `${theme.muted} hover:bg-white/[0.06] hover:text-yellow-300`
                        : `${theme.muted} hover:bg-[#14200f]/[0.06] hover:text-[#14200f]`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      {isExpandedMenu && <span className="truncate whitespace-nowrap">{item.label}</span>}
                    </div>
                    {isExpandedMenu && item.badge !== undefined && item.badge !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold num-tabular shrink-0 ${
                          active
                            ? 'bg-[#14200f]/15 text-[#14200f]'
                            : darkMode
                            ? 'bg-white/10 text-white/80'
                            : 'bg-[#14200f]/10 text-[#14200f]/80'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {!isExpandedMenu && item.id === 'pendents' && pendingTotalCount > 0 && (
                      <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                    )}
                  </button>
                );
              })}
            </div>

            {isExpandedMenu && (
              <div className={`pt-3 border-t ${theme.divider} space-y-2 animate-view-enter`}>
                <button
                  type="button"
                  onClick={() => requireEditPermission(() => setShowBarCloseModal(true))}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                    darkMode
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-300'
                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-600/30 text-emerald-800'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5 shrink-0" />
                  <span>Arqueig Tancament Barra</span>
                </button>

                <div className={`p-3 rounded-2xl border ${theme.subCard}`}>
                  <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                    <span className={theme.muted}>Rol d’Accés</span>
                    <span className={canEdit ? 'text-emerald-400' : 'text-amber-400'}>
                      {canEdit ? 'Tresoreria' : 'Consulta'}
                    </span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${theme.muted}`}>
                    {canEdit
                      ? 'Edició activa. Tots els canvis es guarden i se sincronitzen.'
                      : 'Mode lectura. Introdueix el PIN per registrar moviments.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowInstallModal(true)}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition cursor-pointer whitespace-nowrap ${theme.pill} hover:border-yellow-400/50`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  <span>Instal·lar App Mòbil</span>
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* ÀREA PRINCIPAL DE CONTINGUT */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* ================================================================ */}
          {/* VISTA 1: PORTADA FUTURISTA (BENTO GRID + SPARKLINES + LIQUIDITAT) */}
          {/* ================================================================ */}
          {activeTab === 'portada' && (
            <div key="portada" className="space-y-6 animate-view-enter">
              {/* HERO BENTO COCKPIT */}
              <section className="rounded-3xl border border-white/[0.12] bg-gradient-to-br from-[#162b11]/95 via-[#0f1f0c]/95 to-[#091207]/95 backdrop-blur-2xl p-6 sm:p-8 lg:p-10 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),0_28px_60px_-15px_rgba(0,0,0,0.8)] relative overflow-hidden">
                <div className="absolute -right-20 -top-24 w-96 h-96 rounded-full bg-yellow-400/[0.12] blur-3xl pointer-events-none" />
                <div className="absolute -left-16 -bottom-24 w-80 h-80 rounded-full bg-emerald-400/[0.08] blur-3xl pointer-events-none" />

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-center relative z-10">
                  {/* Columna Esquerra */}
                  <div className="xl:col-span-7 space-y-5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 text-[11px] font-extrabold tracking-wide uppercase shadow-[0_0_20px_rgba(250,204,21,0.12)]">
                        <Flame className="w-3.5 h-3.5" />
                        TRESORERIA OFICIAL · EXERCICI {selectedYear}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {stats.count} moviments verificats
                      </span>
                    </div>

                    <div className="flex items-start sm:items-center gap-4">
                      <DracEmblem size="lg" />
                      <div>
                        <h1
                          style={{ color: '#ffffff' }}
                          className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white"
                        >
                          El Tresor del{' '}
                          <span className="bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-400 bg-clip-text text-transparent">
                            Drac
                          </span>
                        </h1>
                        <p className="text-sm sm:text-base text-white/75 mt-1.5 max-w-xl leading-relaxed">
                          Gestió econòmica integral de la colla: control d’actes, barres, pirotècnia, subvencions i justificants en temps real.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab('control')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-300 hover:from-yellow-300 hover:to-yellow-200 text-[#14200f] font-extrabold text-sm shadow-[0_10px_28px_rgba(250,204,21,0.28)] border border-yellow-200/80 transition cursor-pointer"
                      >
                        <Compass className="w-4 h-4" />
                        <span>Entrar al Centre de control</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => requireEditPermission(() => setShowBarCloseModal(true))}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 font-bold text-sm backdrop-blur-md transition cursor-pointer"
                      >
                        <Calculator className="w-4 h-4" />
                        <span>Tancament de Barra</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowInstallModal(true)}
                        className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white font-bold text-sm backdrop-blur-md transition cursor-pointer"
                      >
                        <Smartphone className="w-4 h-4 text-yellow-400" />
                        <span>App Mòbil</span>
                      </button>
                    </div>
                  </div>

                  {/* Columna Dreta: Panell Bento de Telemetria Financera */}
                  <div className="xl:col-span-5">
                    <div className="rounded-3xl border border-white/[0.14] bg-[#0a1508]/80 backdrop-blur-2xl p-5 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),0_20px_40px_rgba(0,0,0,0.5)] space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-yellow-300/90">
                          CAIXA DEL TRESOR ({selectedYear.toUpperCase()})
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
                          En directe
                        </span>
                      </div>

                      <div>
                        <div className="text-xs text-white/60 font-medium">Saldo net disponible</div>
                        <div className="font-display text-3xl sm:text-4xl font-black bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-400 bg-clip-text text-transparent num-tabular mt-0.5">
                          {formatEUR(stats.saldo)}
                        </div>
                        <button
                          type="button"
                          onClick={() => openMovementsBreakdown({})}
                          className="inline-flex items-center gap-1 text-xs font-bold text-white/75 hover:text-yellow-300 mt-1.5 transition cursor-pointer"
                        >
                          <span>Inspeccionar desglossament complet</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Barra Visual de Proporció Efectiu vs Compte Bancari */}
                      <div className="pt-2.5 border-t border-white/10 space-y-2.5">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2.5 flex items-center gap-2.5">
                            <Banknote className="w-4 h-4 text-yellow-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                                Efectiu ({liquidityRatio.cashPct}%)
                              </div>
                              <div className="font-display font-extrabold text-xs sm:text-sm text-white num-tabular truncate">
                                {formatEUR(stats.efectiu)}
                              </div>
                            </div>
                          </div>
                          <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2.5 flex items-center gap-2.5">
                            <Landmark className="w-4 h-4 text-sky-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                                Banc ({liquidityRatio.bankPct}%)
                              </div>
                              <div className="font-display font-extrabold text-xs sm:text-sm text-sky-300 num-tabular truncate">
                                {formatEUR(stats.banc)}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden flex gap-0.5">
                          <div
                            className="h-full bg-gradient-to-r from-yellow-400 to-amber-300 rounded-l-full transition-all duration-500"
                            style={{ width: `${liquidityRatio.cashPct}%` }}
                          />
                          <div
                            className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 rounded-r-full transition-all duration-500"
                            style={{ width: `${liquidityRatio.bankPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Targetes Ingressos i Despeses amb Gràfics Sparkline en Viu */}
                      <div className="grid grid-cols-2 gap-3">
                        <div
                          onClick={() => openMovementsBreakdown({ type: 'ingres' })}
                          className="rounded-2xl border border-green-400/35 hover:border-green-300 bg-gradient-to-b from-green-500/15 to-green-500/[0.04] p-3.5 relative overflow-hidden cursor-pointer transition"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-green-300/90">Ingressos</span>
                            <TrendingUp className="w-3.5 h-3.5 text-green-400" />
                          </div>
                          <div className="font-display text-base sm:text-lg font-black text-green-400 num-tabular mt-0.5">
                            {formatPosEUR(stats.ingressos)}
                          </div>
                          <div className="h-9 w-full mt-1.5 -mx-1">
                            <SparklineChart
                              data={sparklineSeries}
                              dataKey="Ingressos"
                              color="#34d399"
                              gradientId="sparkInGrad"
                            />
                          </div>
                        </div>

                        <div
                          onClick={() => openMovementsBreakdown({ type: 'despesa' })}
                          className="rounded-2xl border border-red-400/35 hover:border-red-300 bg-gradient-to-b from-red-500/15 to-red-500/[0.04] p-3.5 relative overflow-hidden cursor-pointer transition"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-red-300/90">Despeses</span>
                            <TrendingDown className="w-3.5 h-3.5 text-red-400" />
                          </div>
                          <div className="font-display text-base sm:text-lg font-black text-red-400 num-tabular mt-0.5">
                            {formatNegEUR(stats.despeses)}
                          </div>
                          <div className="h-9 w-full mt-1.5 -mx-1">
                            <SparklineChart
                              data={sparklineSeries}
                              dataKey="Despeses"
                              color="#fb7185"
                              gradientId="sparkOutGrad"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* RADAR D'ATENCIÓ IMMEDIATA (CLIC EN TARGETA O BOTÓ 'VEURE') */}
              <section className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${theme.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(251,191,36,0.15)]">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <h2
                        style={{ color: darkMode ? '#ffffff' : '#14200f' }}
                        className="font-display font-black text-base sm:text-lg"
                      >
                        Radar d’atenció immediata
                      </h2>
                      <p className={`text-xs ${theme.muted}`}>
                        Prem qualsevol targeta o «Veure» per inspeccionar el moviment i el tiquet ({selectedYear})
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1.5 rounded-full border text-xs font-extrabold num-tabular ${
                        darkMode
                          ? 'bg-red-500/15 border-red-500/35 text-red-400'
                          : 'bg-red-500/15 border-red-500/35 text-red-600'
                      }`}
                    >
                      Retorns: {formatNegEUR(stats.retornsPendentsTotal)}
                    </span>
                    <span
                      className={`px-3 py-1.5 rounded-full border text-xs font-extrabold num-tabular ${
                        darkMode
                          ? 'bg-red-500/15 border-red-500/35 text-red-400'
                          : 'bg-red-500/15 border-red-500/35 text-red-600'
                      }`}
                    >
                      Per pagar: {formatNegEUR(stats.facturesPendentsTotal)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openWhatsAppWithText(buildRadarSummaryText())}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#091107] text-xs font-extrabold shadow-[0_4px_14px_rgba(16,185,129,0.3)] transition cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Enviar WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText(buildRadarSummaryText(), 'radar')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition cursor-pointer ${theme.pill}`}
                    >
                      {copiedId === 'radar' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Copiar</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {stats.retornsList.map((item) => (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedMovement(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedMovement(item);
                        }
                      }}
                      className="rounded-2xl border border-amber-400/35 hover:border-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 bg-gradient-to-r from-amber-500/12 via-amber-500/[0.04] to-transparent backdrop-blur-md p-4 flex items-center justify-between gap-4 transition cursor-pointer hover:-translate-y-0.5"
                    >
                      <div className="min-w-0">
                        <div className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider ${darkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                          <RefreshCw className="w-3 h-3" />
                          <span>PENDENT RETORNAR A {item.member?.toUpperCase()}</span>
                        </div>
                        <div className="font-display font-bold text-base truncate mt-0.5">{item.concept}</div>
                        <div className={`text-xs mt-0.5 truncate ${theme.muted}`}>
                          {formatDateShort(item.date)} · {item.act}
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1.5">
                        <div className={`font-display font-black text-lg num-tabular ${theme.expenseText}`}>
                          {formatNegEUR(item.amount)}
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMovement(item);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Veure</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkReturned(item);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs shadow-md transition cursor-pointer"
                          >
                            Marcar retornat
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {stats.facturesList.map((item) => (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedMovement(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedMovement(item);
                        }
                      }}
                      className="rounded-2xl border border-rose-400/35 hover:border-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 bg-gradient-to-r from-rose-500/12 via-rose-500/[0.04] to-transparent backdrop-blur-md p-4 flex items-center justify-between gap-4 transition cursor-pointer hover:-translate-y-0.5"
                    >
                      <div className="min-w-0">
                        <div className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider ${darkMode ? 'text-rose-300' : 'text-rose-700'}`}>
                          <AlertTriangle className="w-3 h-3" />
                          <span>FACTURA / DESPESA PENDENT DE PAGAR</span>
                        </div>
                        <div className="font-display font-bold text-base truncate mt-0.5">{item.concept}</div>
                        <div className={`text-xs mt-0.5 truncate ${theme.muted}`}>
                          {formatDateShort(item.date)} · {item.act}
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1.5">
                        <div className={`font-display font-black text-lg num-tabular ${theme.expenseText}`}>
                          {formatNegEUR(item.amount)}
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMovement(item);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-rose-400`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Veure</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkPaid(item);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#091107] font-extrabold text-xs shadow-md transition cursor-pointer"
                          >
                            Marcar pagat
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {stats.retornsList.length === 0 && stats.facturesList.length === 0 && (
                    <div className="md:col-span-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
                      <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                      <div className="font-display font-bold text-base text-emerald-300">
                        Tot al dia! Cap retorn ni factura pendent.
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* ACTES DESTACATS A LA PORTADA */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-extrabold text-base">Actes i Projectes Recents</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('actes')}
                    className={`text-xs font-bold hover:underline cursor-pointer ${theme.accentText}`}
                  >
                    Veure tots els actes ({acts.length}) →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {actsWithTotals.slice(0, 3).map((act) => (
                    <div
                      key={act.id}
                      onClick={() => openMovementsBreakdown({ act: act.name })}
                      className={`rounded-2xl border p-5 transition duration-200 cursor-pointer ${theme.card} ${theme.cardHover}`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${darkMode ? 'bg-yellow-400/15 border border-yellow-400/25 text-yellow-300' : 'bg-amber-500/15 text-amber-800'}`}>
                          {formatDateShort(act.date)}
                        </span>
                        <span className={`font-display font-black text-sm num-tabular ${act.balanc >= 0 ? theme.incomeText : theme.expenseText}`}>
                          {act.balanc > 0 ? '+' : ''}{formatEUR(act.balanc)}
                        </span>
                      </div>
                      <h4 className="font-display font-extrabold text-base truncate">{act.name}</h4>
                      <p className={`text-xs mt-1 line-clamp-2 ${theme.muted}`}>{act.description}</p>
                      <div className={`grid grid-cols-2 gap-2 mt-4 pt-3 border-t text-xs ${theme.divider}`}>
                        <div>
                          <span className={theme.muted}>Ingressos: </span>
                          <span className={`font-bold num-tabular ${theme.incomeText}`}>{formatPosEUR(act.ingressos)}</span>
                        </div>
                        <div className="text-right">
                          <span className={theme.muted}>Despeses: </span>
                          <span className={`font-bold num-tabular ${theme.expenseText}`}>{formatNegEUR(act.despeses)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================================================================ */}
          {/* VISTA 2: CENTRE DE CONTROL ECONÒMIC (4 CAIXES KPI CLICABLES)     */}
          {/* ================================================================ */}
          {activeTab === 'control' && (
            <div key="control" className="space-y-6 animate-view-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-black">Centre de Control Econòmic</h1>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Prem qualsevol caixa KPI per obrir el desglòs detallat en 1 clic ({selectedYear})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => requireEditPermission(() => setShowBarCloseModal(true))}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                  >
                    <Calculator className="w-4 h-4 text-yellow-400" />
                    <span>Arqueig Barra</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openWhatsAppWithText(buildRadarSummaryText())}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs shadow-[0_6px_20px_rgba(16,185,129,0.28)] transition cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Compartir balanç WhatsApp</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveKpiBreakdown('saldo')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveKpiBreakdown('saldo');
                    }
                  }}
                  className={`rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${theme.card} ${theme.cardHover}`}
                >
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-yellow-400/10 blur-xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${theme.muted}`}>Saldo Net Caixa</span>
                    <Wallet className="w-4 h-4 text-yellow-400" />
                  </div>
                  <div className={`font-display text-2xl font-black num-tabular mt-2 ${stats.saldo < 0 ? theme.expenseText : theme.accentText}`}>
                    {formatEUR(stats.saldo)}
                  </div>
                  <div className={`text-[11px] mt-1 num-tabular ${theme.muted}`}>
                    Efectiu: {formatEUR(stats.efectiu)} · Banc: {formatEUR(stats.banc)}
                  </div>
                  <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-2.5 ${theme.accentText}`}>
                    <span>Veure desglòs</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveKpiBreakdown('ingressos')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveKpiBreakdown('ingressos');
                    }
                  }}
                  className={`rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-400 ${theme.card} ${theme.cardHover}`}
                >
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-green-400/10 blur-xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${theme.muted}`}>Ingressos Totals</span>
                    <TrendingUp className={`w-4 h-4 ${theme.incomeText}`} />
                  </div>
                  <div className={`font-display text-2xl font-black num-tabular mt-2 ${theme.incomeText}`}>
                    {formatPosEUR(stats.ingressos)}
                  </div>
                  <div className={`text-[11px] mt-1 ${theme.muted}`}>Barres, actuacions i subvencions</div>
                  <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-2.5 ${theme.incomeText}`}>
                    <span>Veure desglòs</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveKpiBreakdown('despeses')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveKpiBreakdown('despeses');
                    }
                  }}
                  className={`rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 ${theme.card} ${theme.cardHover}`}
                >
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-red-400/10 blur-xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${theme.muted}`}>Despeses Totals</span>
                    <TrendingDown className={`w-4 h-4 ${theme.expenseText}`} />
                  </div>
                  <div className={`font-display text-2xl font-black num-tabular mt-2 ${theme.expenseText}`}>
                    {formatNegEUR(stats.despeses)}
                  </div>
                  <div className={`text-[11px] mt-1 ${theme.muted}`}>
                    Inclou <span className={`font-bold ${theme.expenseText}`}>{formatNegEUR(stats.facturesPendentsTotal)}</span> pendents
                  </div>
                  <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-2.5 ${theme.expenseText}`}>
                    <span>Veure desglòs</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveKpiBreakdown('banc')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveKpiBreakdown('banc');
                    }
                  }}
                  className={`rounded-2xl border p-5 relative overflow-hidden transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${theme.card} ${theme.cardHover}`}
                >
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-sky-400/10 blur-xl pointer-events-none" />
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${theme.muted}`}>Compte Bancari Real Avui</span>
                    <ShieldCheck className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className={`font-display text-2xl font-black num-tabular mt-2 ${stats.banc < 0 ? theme.expenseText : 'text-sky-400'}`}>
                    {formatEUR(stats.banc)}
                  </div>
                  <div className={`text-[11px] mt-1 ${theme.muted}`}>
                    Abans de liquidar <span className={`font-bold ${theme.expenseText}`}>{formatNegEUR(stats.facturesPendentsTotal + stats.retornsPendentsTotal)}</span> pendents
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-400 mt-2.5">
                    <span>Veure desglòs</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* GRÀFIC DE BARRES AMB DEGRADATS LLUMINOSOS */}
                <div className={`lg:col-span-7 rounded-2xl border p-5 ${theme.card}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-extrabold text-base">Evolució Mensual: Ingressos vs Despeses</h3>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${theme.pill}`}>
                      Telemetria {selectedYear}
                    </span>
                  </div>
                  <MonthlyBarChart data={monthlySeries} darkMode={darkMode} />
                </div>

                {/* GRÀFIC DONUT CENTRAL AMB TOTAL AL MIG I DESGLOSSAMENT */}
                <div className={`lg:col-span-5 rounded-2xl border p-5 flex flex-col justify-between ${theme.card}`}>
                  <h3 className="font-display font-extrabold text-base mb-2">Distribució de Despeses per Categoria</h3>
                  <CategoryDonutChart
                    data={categoryBreakdown}
                    totalDespeses={stats.despeses}
                    darkMode={darkMode}
                    mutedClass={theme.muted}
                    dividerClass={theme.divider}
                    expenseTextClass={theme.expenseText}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* VISTA 3: LLIBRE DE MOVIMENTS                                     */}
          {/* ================================================================ */}
          {activeTab === 'moviments' && (
            <div key="moviments" className="space-y-5 animate-view-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-black">Llibre de Moviments</h1>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Mostrant {filteredMovementsList.length} de {yearFilteredMovements.length} registres ({selectedYear})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                    title="Importar fitxer Excel (.xlsx) o .csv"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400 rotate-180" />
                    <span>Importar Excel / CSV</span>
                    <input
                      type="file"
                      accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      onChange={handleImportCSV}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill}`}
                  >
                    <Download className="w-3.5 h-3.5 text-yellow-400" />
                    <span>Exportar Excel/CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewMovementModal()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nou apunt</span>
                  </button>
                </div>
              </div>

              {/* Barra de filtres i cerca */}
              <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2.5 text-xs ${theme.card}`}>
                <div className="lg:col-span-2 relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-yellow-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cercar concepte, furgo, acte..."
                    aria-label="Cercar moviments"
                    className={`w-full pl-9 pr-8 py-2 rounded-xl border outline-none ${theme.input}`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Esborrar cerca"
                      className="absolute right-2.5 text-gray-400 hover:text-yellow-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={activeFilters.type}
                  onChange={(e) => updateFilter('type', e.target.value as MovementFilters['type'])}
                  className={`px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                >
                  <option value="tots">Tipus: Tots</option>
                  <option value="ingres">+ Ingressos</option>
                  <option value="despesa">- Despeses</option>
                </select>

                <select
                  value={activeFilters.category}
                  onChange={(e) => updateFilter('category', e.target.value)}
                  className={`px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                >
                  <option value="totes">Categoria: Totes</option>
                  {allCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <select
                  value={activeFilters.act}
                  onChange={(e) => updateFilter('act', e.target.value)}
                  className={`px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                >
                  <option value="tots">Acte: Tots</option>
                  {acts.map((a) => (
                    <option key={a.id} value={a.name}>{a.name}</option>
                  ))}
                </select>

                <select
                  value={activeFilters.event}
                  onChange={(e) => updateFilter('event', e.target.value)}
                  className={`px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                >
                  <option value="tots">Esdeveniment: Tots</option>
                  {eventsList.map((ev) => (
                    <option key={ev} value={ev}>{ev}</option>
                  ))}
                </select>

                <select
                  value={activeFilters.payment}
                  onChange={(e) => updateFilter('payment', e.target.value)}
                  className={`px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                >
                  <option value="tots">Compte / Mètode: Tots</option>
                  <option value="banc">Compte Bancari Real</option>
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5">
                  <select
                    value={activeFilters.status}
                    onChange={(e) => updateFilter('status', e.target.value as MovementFilters['status'])}
                    className={`flex-1 px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                  >
                    <option value="tots">Estat: Tots</option>
                    <option value="pagat">Liquidats</option>
                    <option value="pendent">Pendents pagar</option>
                    <option value="retorn">Retorns membres</option>
                  </select>
                  {hasActiveMovFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                      title="Netejar filtres"
                    >
                      <Filter className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* MARCADOR DINÀMIC: BALANÇ NET O TOTAL / BALANÇ FILTRAT */}
              <div
                className={`rounded-2xl border px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                  hasActiveMovFilters
                    ? filteredMovementsSummary.net >= 0
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : 'border-rose-400/40 bg-rose-500/10'
                    : theme.card
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      hasActiveMovFilters
                        ? filteredMovementsSummary.net >= 0
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-rose-500/20 text-rose-400'
                        : 'bg-yellow-400/15 text-yellow-400'
                    }`}
                  >
                    <Calculator className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold flex flex-wrap items-center gap-2">
                      <span>
                        {hasActiveMovFilters
                          ? `Total / Balanç filtrat (${filteredMovementsSummary.count} ${
                              filteredMovementsSummary.count === 1 ? 'apunt' : 'apunts'
                            })`
                          : `Balanç Net (${selectedYear} · ${filteredMovementsSummary.count} apunts)`}
                      </span>
                      {hasActiveMovFilters && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/25 hover:bg-black/40 border border-white/15 text-[10px] font-bold transition cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Netejar filtres</span>
                        </button>
                      )}
                    </div>
                    <div className={`text-[11px] flex flex-wrap items-center gap-x-3 gap-y-0.5 num-tabular mt-0.5 ${theme.muted}`}>
                      <span className={`font-bold ${theme.incomeText}`}>
                        Ingressos: {formatPosEUR(filteredMovementsSummary.ingressos)}
                      </span>
                      <span className={`font-bold ${theme.expenseText}`}>
                        Despeses: {formatNegEUR(filteredMovementsSummary.despeses)}
                      </span>
                      {activeFilters.payment === 'banc' && (
                        <span className="text-sky-400 font-bold">· Operacions liquidades al banc</span>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className={`font-display font-black text-xl sm:text-2xl num-tabular ${
                    filteredMovementsSummary.net > 0
                      ? theme.incomeText
                      : filteredMovementsSummary.net < 0
                      ? theme.expenseText
                      : theme.muted
                  }`}
                >
                  {filteredMovementsSummary.net > 0 ? '+' : ''}
                  {formatEUR(filteredMovementsSummary.net)}
                </div>
              </div>

              {/* Taula de Moviments (Escriptori) + Targetes apilades (Mòbil) */}
              <div className={`rounded-2xl border overflow-hidden ${theme.card}`}>
                {/* Barra d'ordenació ràpida per a Mòbil */}
                <div className={`md:hidden px-4 py-2.5 border-b flex items-center justify-between gap-2 text-xs ${theme.divider}`}>
                  <span className={`font-bold ${theme.muted}`}>Ordenar per:</span>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={sortColumn}
                      onChange={(e) => setSortColumn(e.target.value as SortColumn)}
                      aria-label="Ordenar moviments per columna"
                      className={`px-2.5 py-1.5 rounded-lg border font-bold outline-none ${theme.input}`}
                    >
                      <option value="date">Data</option>
                      <option value="concept">Concepte</option>
                      <option value="act">Acte</option>
                      <option value="status">Estat</option>
                      <option value="amount">Import</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${theme.pill}`}
                      title="Canviar ordre ascendent/descendent"
                    >
                      {sortDirection === 'asc' ? (
                        <>
                          <ArrowUp className="w-3.5 h-3.5 text-yellow-400" />
                          <span>Asc</span>
                        </>
                      ) : (
                        <>
                          <ArrowDown className="w-3.5 h-3.5 text-yellow-400" />
                          <span>Desc</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Vista Targetes per a Mòbil */}
                <div className={`md:hidden divide-y ${darkMode ? 'divide-white/10' : 'divide-[#dce6d7]'}`}>
                  {sortedMovementsList.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMovement(m)}
                      className="p-4 space-y-2.5 text-xs cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className={`text-[11px] font-semibold num-tabular ${theme.muted}`}>
                            {formatDateShort(m.date)} · {m.act}
                          </div>
                          <div className="font-bold text-sm mt-0.5 leading-snug">{m.concept}</div>
                        </div>
                        <div
                          className={`font-display font-black text-base num-tabular shrink-0 ${
                            m.type === 'ingres' ? theme.incomeText : theme.expenseText
                          }`}
                        >
                          {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${theme.pill}`}>
                            {m.category}
                          </span>
                          {m.esdeveniment && m.esdeveniment !== 'Sense esdeveniment específic' && (
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${darkMode ? 'bg-yellow-400/15 text-yellow-400' : 'bg-amber-500/15 text-amber-800'}`}>
                              {m.esdeveniment}
                            </span>
                          )}
                          <span className={`text-[11px] ${theme.muted}`}>{m.paymentMethod}</span>
                          {m.pendingReturn ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                              Retornar a {m.member}
                            </span>
                          ) : m.status === 'pendent' ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 text-[10px] font-bold">
                              Pendent pagar
                            </span>
                          ) : null}
                        </div>

                        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {isValidReceiptSrc(m.receiptImage) && (
                            <button
                              type="button"
                              onClick={() => setPreviewReceipt(m)}
                              className="p-2 rounded-lg bg-sky-500/15 text-sky-400 cursor-pointer"
                              title="Veure foto del tiquet"
                            >
                              <Image className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditMovementModal(m)}
                            className={`p-2 rounded-lg border cursor-pointer ${theme.pill}`}
                            title="Editar moviment"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMovement(m.id)}
                            className="p-2 rounded-lg bg-rose-500/15 text-rose-400 cursor-pointer"
                            title="Eliminar moviment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Vista Taula per a Escriptori */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-[11px] uppercase tracking-wider font-extrabold ${darkMode ? 'border-[#22381c] bg-[#0e190b] text-white/60' : 'border-[#dce6d7] bg-[#f8faf7] text-[#14200f]/60'}`}>
                        {(
                          [
                            { key: 'date' as SortColumn, label: 'Data', align: 'left' },
                            { key: 'concept' as SortColumn, label: 'Concepte i Notes', align: 'left' },
                            { key: 'act' as SortColumn, label: 'Acte / Esdeveniment', align: 'left' },
                            { key: 'status' as SortColumn, label: 'Estat', align: 'left' },
                            { key: 'amount' as SortColumn, label: 'Import', align: 'right' }
                          ] as const
                        ).map((col) => {
                          const isActive = sortColumn === col.key;
                          return (
                            <th
                              key={col.key}
                              aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                              className={`py-3.5 px-4 ${col.align === 'right' ? 'text-right' : ''}`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSortColumn(col.key)}
                                className={`group inline-flex items-center gap-1.5 uppercase tracking-wider font-extrabold transition cursor-pointer ${
                                  col.align === 'right' ? 'ml-auto flex-row-reverse' : ''
                                } ${isActive ? theme.accentText : 'hover:text-yellow-400'}`}
                              >
                                <span>{col.label}</span>
                                {isActive ? (
                                  sortDirection === 'asc' ? (
                                    <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                                  )
                                ) : (
                                  <ArrowUpDown className="w-3.5 h-3.5 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity" />
                                )}
                              </button>
                            </th>
                          );
                        })}
                        <th className="py-3.5 px-4 text-right">Accions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y text-xs ${darkMode ? 'divide-white/5' : 'divide-[#e6efe3]'}`}>
                      {sortedMovementsList.map((m) => (
                        <tr
                          key={m.id}
                          onClick={() => setSelectedMovement(m)}
                          className={`cursor-pointer ${darkMode ? 'hover:bg-white/[0.03]' : 'hover:bg-black/[0.02]'}`}
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap font-medium num-tabular">
                            {formatDateShort(m.date)}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-sm">{m.concept}</div>
                            <div className={`text-[11px] ${theme.muted}`}>
                              {m.paymentMethod} · {m.member}
                              {m.notes ? ` — ${m.notes}` : ''}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold">{m.act}</div>
                            <div className="flex flex-wrap items-center gap-1 mt-1">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${theme.pill}`}>
                                {m.category}
                              </span>
                              {m.esdeveniment && m.esdeveniment !== 'Sense esdeveniment específic' && (
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${darkMode ? 'bg-yellow-400/15 text-yellow-400' : 'bg-amber-500/15 text-amber-800'}`}>
                                  {m.esdeveniment}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {m.pendingReturn ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-400 text-[11px] font-bold">
                                <RefreshCw className="w-3 h-3" />
                                Retornar a {m.member}
                              </span>
                            ) : m.status === 'pendent' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-400 text-[11px] font-bold">
                                <Clock className="w-3 h-3" />
                                Pendent pagar
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-[11px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                Liquidat
                              </span>
                            )}
                          </td>
                          <td className={`py-3.5 px-4 text-right whitespace-nowrap font-display font-black text-sm num-tabular ${m.type === 'ingres' ? theme.incomeText : theme.expenseText}`}>
                            {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5">
                              {isValidReceiptSrc(m.receiptImage) && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewReceipt(m)}
                                  className="p-1.5 rounded-lg bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 transition cursor-pointer"
                                  title="Veure foto del tiquet"
                                >
                                  <Image className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditMovementModal(m)}
                                className={`p-1.5 rounded-lg border transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                                title="Editar moviment"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMovement(m.id)}
                                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition cursor-pointer"
                                title="Eliminar moviment"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredMovementsList.length === 0 && (
                  <div className="p-8 text-center space-y-2">
                    <div className="font-display font-bold text-sm">
                      Cap moviment coincideix amb la cerca o els filtres aplicats
                    </div>
                    <div className={`text-xs num-tabular ${theme.muted}`}>
                      Ingressos: 0,00 € · Despeses: 0,00 € · Total filtrat: 0,00 €
                    </div>
                    {hasActiveMovFilters && (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="mt-1 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs cursor-pointer transition"
                      >
                        Netejar filtres i mostrar tots els moviments
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* VISTA 4: ACTES I BARRES (AMB BARRA DE PRESSUPOST I EDICIÓ)       */}
          {/* ================================================================ */}
          {activeTab === 'actes' && (
            <div key="actes" className="space-y-5 animate-view-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-black">Gestió d’Actes i Barres</h1>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Control de pressupost, tancament de barres i balanç de cada projecte
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => requireEditPermission(() => setShowBarCloseModal(true))}
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${theme.pill} hover:border-emerald-400`}
                  >
                    <Calculator className="w-4 h-4 text-emerald-400" />
                    <span>Arqueig Barra</span>
                  </button>
                  <button
                    type="button"
                    onClick={openNewActModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nou acte</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {actsWithTotals.map((act) => {
                  const waText = [
                    `🔥 *BALANÇ D'ACTE: ${act.name.toUpperCase()}*`,
                    `📅 Data: ${formatDateShort(act.date)} (${act.status})`,
                    `📈 Ingressos: *${formatPosEUR(act.ingressos)}*`,
                    `📉 Despeses: *${formatNegEUR(act.despeses)}*${act.budget > 0 ? ` (Pressupost: ${formatEUR(act.budget)})` : ''}`,
                    `💰 Resultat net: *${act.balanc >= 0 ? '+' : ''}${formatEUR(act.balanc)}* (${act.movements.length} moviments)`
                  ].join('\n');

                  const progressColor =
                    act.budgetPercent > 100
                      ? 'bg-rose-500'
                      : act.budgetPercent >= 75
                      ? 'bg-amber-400'
                      : 'bg-emerald-400';

                  return (
                    <div key={act.id} className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition duration-200 ${theme.card} ${theme.cardHover}`}>
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${darkMode ? 'bg-yellow-400/15 text-yellow-400' : 'bg-amber-500/15 text-amber-800'}`}>
                              {formatDateShort(act.date)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                act.status === 'Actiu'
                                  ? darkMode
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : 'bg-emerald-500/15 text-emerald-700'
                                  : darkMode
                                  ? 'bg-white/10 text-white/60'
                                  : 'bg-[#14200f]/10 text-[#14200f]/65'
                              }`}
                            >
                              {act.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`font-display font-black text-base num-tabular ${act.balanc >= 0 ? theme.incomeText : theme.expenseText}`}>
                              {act.balanc > 0 ? '+' : ''}{formatEUR(act.balanc)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditActModal(act)}
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                              title="Editar acte i pressupost"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <h3 className="font-display font-black text-lg">{act.name}</h3>
                        <p className={`text-xs mt-1 ${theme.muted}`}>{act.description}</p>

                        {act.budget > 0 && (
                          <div className="mt-3 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className={theme.muted}>
                                Execució pressupost despesa: <span className={theme.expenseText}>{formatNegEUR(act.despeses)}</span> / {formatEUR(act.budget)}
                              </span>
                              <span className={`num-tabular ${act.budgetPercent > 100 ? theme.expenseText : theme.accentText}`}>
                                {act.budgetPercent}%
                              </span>
                            </div>
                            <div className={`w-full h-2 rounded-full overflow-hidden ${darkMode ? 'bg-black/30' : 'bg-[#14200f]/10'}`}>
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
                                style={{ width: `${Math.min(act.budgetPercent, 100)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        <div className={`grid grid-cols-3 gap-2 pt-3 border-t text-xs ${theme.divider}`}>
                          <div className={`p-2.5 rounded-xl border ${theme.subCard}`}>
                            <div className={theme.muted}>Ingressos</div>
                            <div className={`font-bold num-tabular mt-0.5 ${theme.incomeText}`}>{formatPosEUR(act.ingressos)}</div>
                          </div>
                          <div className={`p-2.5 rounded-xl border ${theme.subCard}`}>
                            <div className={theme.muted}>Despeses</div>
                            <div className={`font-bold num-tabular mt-0.5 ${theme.expenseText}`}>{formatNegEUR(act.despeses)}</div>
                          </div>
                          <div className={`p-2.5 rounded-xl border ${theme.subCard}`}>
                            <div className={theme.muted}>Moviments</div>
                            <div className="font-bold num-tabular mt-0.5">{act.movements.length}</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openMovementsBreakdown({ act: act.name })}
                            className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                          >
                            Veure moviments
                          </button>
                          <button
                            type="button"
                            onClick={() => openNewMovementModal({ act: act.name })}
                            className={`py-2 px-3 rounded-xl text-xs font-extrabold transition cursor-pointer ${darkMode ? 'bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-400' : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-800'}`}
                          >
                            + Apunt
                          </button>
                          <button
                            type="button"
                            onClick={() => openWhatsAppWithText(waText)}
                            className="py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] text-xs font-extrabold inline-flex items-center gap-1 transition cursor-pointer"
                            title="Enviar balanç de l'acte per WhatsApp"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* VISTA 5: PENDENTS I RETORNS                                      */}
          {/* ================================================================ */}
          {activeTab === 'pendents' && (
            <div key="pendents" className="space-y-6 animate-view-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-black">Liquidació de Pendents i Retorns</h1>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Control de despeses avançades per membres de la colla i factures pendents de transferència
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openWhatsAppWithText(buildRadarSummaryText())}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs transition cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Enviar llista de pendents per WhatsApp</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={`rounded-2xl border p-5 space-y-4 ${theme.card}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HandCoins className="w-5 h-5 text-amber-400" />
                      <h3 className="font-display font-extrabold text-base">Retorns pendents a membres</h3>
                    </div>
                    <span className={`font-display font-black num-tabular ${theme.expenseText}`}>
                      {formatNegEUR(stats.retornsPendentsTotal)}
                    </span>
                  </div>
                  {stats.retornsList.length === 0 ? (
                    <p className={`text-xs ${theme.muted}`}>Cap import pendent de retornar a membres.</p>
                  ) : (
                    <div className="space-y-3">
                      {stats.retornsList.map((item) => (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedMovement(item)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedMovement(item);
                            }
                          }}
                          className={`p-4 rounded-xl border flex items-center justify-between gap-3 cursor-pointer ${theme.subCard} hover:border-amber-400/50`}
                        >
                          <div>
                            <div className="text-[10px] font-extrabold uppercase text-amber-400">Retornar a {item.member}</div>
                            <div className="font-bold text-sm">{item.concept}</div>
                            <div className={`text-xs ${theme.muted}`}>{formatDateShort(item.date)} · {item.act}</div>
                          </div>
                          <div className="text-right space-y-1.5" onClick={(e) => e.stopPropagation()}>
                            <div className={`font-display font-black text-base num-tabular ${theme.expenseText}`}>{formatNegEUR(item.amount)}</div>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedMovement(item);
                                }}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${theme.pill}`}
                              >
                                Veure
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkReturned(item);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-yellow-400 text-[#14200f] font-extrabold text-xs cursor-pointer"
                              >
                                Marcar retornat
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`rounded-2xl border p-5 space-y-4 ${theme.card}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-rose-400" />
                      <h3 className="font-display font-extrabold text-base">Factures pendents de pagar</h3>
                    </div>
                    <span className={`font-display font-black num-tabular ${theme.expenseText}`}>
                      {formatNegEUR(stats.facturesPendentsTotal)}
                    </span>
                  </div>
                  {stats.facturesList.length === 0 ? (
                    <p className={`text-xs ${theme.muted}`}>Totes les factures de proveïdors estan pagades.</p>
                  ) : (
                    <div className="space-y-3">
                      {stats.facturesList.map((item) => (
                        <div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedMovement(item)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedMovement(item);
                            }
                          }}
                          className={`p-4 rounded-xl border flex items-center justify-between gap-3 cursor-pointer ${theme.subCard} hover:border-rose-400/50`}
                        >
                          <div>
                            <div className="text-[10px] font-extrabold uppercase text-rose-400">{item.category}</div>
                            <div className="font-bold text-sm">{item.concept}</div>
                            <div className={`text-xs ${theme.muted}`}>{formatDateShort(item.date)} · {item.act}</div>
                          </div>
                          <div className="text-right space-y-1.5" onClick={(e) => e.stopPropagation()}>
                            <div className={`font-display font-black text-base num-tabular ${theme.expenseText}`}>{formatNegEUR(item.amount)}</div>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedMovement(item);
                                }}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${theme.pill}`}
                              >
                                Veure
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkPaid(item);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-emerald-400 text-[#091107] font-extrabold text-xs cursor-pointer"
                              >
                                Marcar pagat
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* VISTA 6: INFORMES, CÒPIES DE SEGURETAT I ACTA PDF                */}
          {/* ================================================================ */}
          {activeTab === 'informes' && (
            <div key="informes" className="space-y-6 animate-view-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-black">Informes, Còpies i Acta de Tresoreria</h1>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Genera l’acta oficial per a l’Assemblea, exporta còpies de seguretat i gestiona el núvol
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openWhatsAppWithText(buildRadarSummaryText())}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs transition cursor-pointer no-print"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Enviar resum per WhatsApp</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 no-print">
                <div className={`rounded-2xl border p-5 space-y-3 ${theme.card}`}>
                  <div className="w-10 h-10 rounded-xl bg-yellow-400/15 text-yellow-400 flex items-center justify-center">
                    <Printer className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-extrabold text-base">Acta Econòmica PDF</h3>
                  <p className={`text-xs leading-relaxed ${theme.muted}`}>
                    Imprimeix o desa en PDF l’estat de comptes oficial amb el balanç per actes i pendents per presentar a la Junta.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full py-2.5 px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs transition cursor-pointer"
                  >
                    Imprimir / Desar Acta PDF
                  </button>
                </div>

                <div className={`rounded-2xl border p-5 space-y-3 ${theme.card}`}>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                    <Download className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-extrabold text-base">Còpia Integral (.json)</h3>
                  <p className={`text-xs leading-relaxed ${theme.muted}`}>
                    Descarrega una còpia de seguretat completa de tots els moviments i tiquets o restaura una còpia prèvia.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleExportJSON}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs transition cursor-pointer"
                    >
                      Exportar .json
                    </button>
                    <label className={`flex-1 py-2.5 px-3 rounded-xl border text-center font-bold text-xs cursor-pointer transition ${theme.pill}`}>
                      Restaurar .json
                      <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
                    </label>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <label className={`flex-1 py-2 px-3 rounded-xl border text-center font-bold text-xs cursor-pointer transition ${theme.pill} hover:border-yellow-400`}>
                      Importar Excel (.xlsx / .csv)
                      <input
                        type="file"
                        accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        onChange={handleImportCSV}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleSyncOfficialExcelToCloud}
                      className="flex-1 py-2 px-3 rounded-xl bg-yellow-400/20 hover:bg-yellow-400/30 border border-yellow-400/40 text-yellow-300 font-extrabold text-xs transition cursor-pointer"
                    >
                      Carregar 83 oficials
                    </button>
                  </div>
                </div>

                <div className={`rounded-2xl border p-5 space-y-3 ${theme.card}`}>
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
                    <Cloud className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-extrabold text-base">Sincronització al Núvol</h3>
                  <p className={`text-xs leading-relaxed ${theme.muted}`}>
                    Estat actual:{' '}
                    <strong className={fbStatus === 'synced' ? 'text-emerald-400' : 'text-amber-400'}>
                      {fbStatus === 'synced' ? 'Connectat i sincronitzat en temps real' : 'Mode local (configura Firebase)'}
                    </strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCloudModal(true)}
                    className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                  >
                    Configurar / Revisar Núvol
                  </button>
                </div>
              </div>

              {/* Vista prèvia imprimible de l'Acta */}
              <div className={`rounded-2xl border p-6 space-y-5 ${theme.card}`}>
                <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${theme.divider}`}>
                  <div>
                    <h2 className="font-display font-black text-xl">Resum Comptable Oficial — El Tresor del Drac</h2>
                    <p className={`text-xs ${theme.muted}`}>
                      Exercici: {selectedYear} · Emès el {new Date().toLocaleDateString('ca-ES')}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={`text-xs ${theme.muted}`}>Saldo Net en Caixa ({formatEUR(stats.efectiu)} efectiu · {formatEUR(stats.banc)} banc)</div>
                    <div className={`font-display font-black text-2xl num-tabular ${theme.accentText}`}>
                      {formatEUR(stats.saldo)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                    <div className={theme.muted}>Total Ingressos</div>
                    <div className={`font-black text-base num-tabular mt-0.5 ${theme.incomeText}`}>{formatPosEUR(stats.ingressos)}</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                    <div className={theme.muted}>Total Despeses</div>
                    <div className={`font-black text-base num-tabular mt-0.5 ${theme.expenseText}`}>{formatNegEUR(stats.despeses)}</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                    <div className={theme.muted}>Retorns Pendents</div>
                    <div className={`font-black text-base num-tabular mt-0.5 ${theme.expenseText}`}>{formatNegEUR(stats.retornsPendentsTotal)}</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                    <div className={theme.muted}>Factures Per Pagar</div>
                    <div className={`font-black text-base num-tabular mt-0.5 ${theme.expenseText}`}>{formatNegEUR(stats.facturesPendentsTotal)}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-display font-bold text-sm">Desglossament per Actes i Partides</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className={`border-b opacity-70 ${theme.divider}`}>
                          <th className="py-2 pr-4">Acte / Partida</th>
                          <th className="py-2 px-3 text-right">Ingressos</th>
                          <th className="py-2 px-3 text-right">Despeses</th>
                          <th className="py-2 pl-3 text-right">Balanç Net</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${darkMode ? 'divide-white/5' : 'divide-[#e6efe3]'}`}>
                        {actsWithTotals.map((a) => (
                          <tr key={a.id}>
                            <td className="py-2 pr-4 font-semibold">{a.name}</td>
                            <td className={`py-2 px-3 text-right font-bold num-tabular ${theme.incomeText}`}>{formatPosEUR(a.ingressos)}</td>
                            <td className={`py-2 px-3 text-right font-bold num-tabular ${theme.expenseText}`}>{formatNegEUR(a.despeses)}</td>
                            <td className={`py-2 pl-3 text-right font-bold num-tabular ${a.balanc >= 0 ? theme.incomeText : theme.expenseText}`}>
                              {a.balanc > 0 ? '+' : ''}{formatEUR(a.balanc)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================================================================== */}
      {/* BARRA DE NAVEGACIÓ INFERIOR PER A MÒBIL                             */}
      {/* ==================================================================== */}
      <nav className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-md no-print ${theme.header}`}>
        <div className="grid grid-cols-6 items-center py-2 px-1">
          <button
            type="button"
            onClick={() => setActiveTab('portada')}
            className={`flex flex-col items-center gap-1 py-1 text-[10px] font-bold ${activeTab === 'portada' ? 'text-yellow-400' : theme.muted}`}
          >
            <Compass className="w-4 h-4" />
            <span>Portada</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('control')}
            className={`flex flex-col items-center gap-1 py-1 text-[10px] font-bold ${activeTab === 'control' ? 'text-yellow-400' : theme.muted}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Control</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('moviments')}
            className={`flex flex-col items-center gap-1 py-1 text-[10px] font-bold ${activeTab === 'moviments' ? 'text-yellow-400' : theme.muted}`}
          >
            <Receipt className="w-4 h-4" />
            <span>Apunts</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('actes')}
            className={`flex flex-col items-center gap-1 py-1 text-[10px] font-bold ${activeTab === 'actes' ? 'text-yellow-400' : theme.muted}`}
          >
            <FolderKanban className="w-4 h-4" />
            <span>Actes</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pendents')}
            className={`flex flex-col items-center gap-1 py-1 text-[10px] font-bold ${activeTab === 'pendents' ? 'text-yellow-400' : theme.muted}`}
          >
            <Zap className="w-4 h-4" />
            <span>Pendents</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('informes')}
            className={`flex flex-col items-center gap-1 py-1 text-[10px] font-bold ${activeTab === 'informes' ? 'text-yellow-400' : theme.muted}`}
          >
            <FileText className="w-4 h-4" />
            <span>Acta PDF</span>
          </button>
        </div>
      </nav>

      {/* ==================================================================== */}
      {/* MODAL: DESGLÒS KPI DEL CENTRE DE CONTROL ECONÒMIC (1 CLIC)           */}
      {/* ==================================================================== */}
      {activeKpiData && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActiveKpiBreakdown(null)}
        >
          <div
            className={`max-w-2xl w-full rounded-3xl border p-6 space-y-5 shadow-2xl my-auto animate-view-enter ${theme.card}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className={`text-[10px] font-extrabold uppercase tracking-widest ${theme.muted}`}>
                  Centre de Control Econòmic · Traçabilitat
                </span>
                <h3 className="font-display font-black text-xl mt-0.5">{activeKpiData.title}</h3>
                <p className={`text-xs mt-0.5 ${theme.muted}`}>{activeKpiData.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveKpiBreakdown(null)}
                aria-label="Tancar desglòs"
                className={`p-1.5 rounded-xl border cursor-pointer ${theme.pill}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-4 rounded-2xl border flex items-center justify-between ${theme.subCard}`}>
              <div>
                <div className={`text-xs font-bold ${theme.muted}`}>Import total verificat</div>
                <div className={`text-[11px] mt-0.5 ${theme.muted}`}>
                  {activeKpiData.movements.length} moviments inclosos en aquesta mètrica
                </div>
              </div>
              <div
                className={`font-display font-black text-2xl sm:text-3xl num-tabular ${
                  activeKpiData.tone === 'positive'
                    ? theme.incomeText
                    : activeKpiData.tone === 'negative'
                    ? theme.expenseText
                    : activeKpiData.tone === 'sky'
                    ? 'text-sky-400'
                    : theme.accentText
                }`}
              >
                {activeKpiData.key === 'ingressos'
                  ? formatPosEUR(activeKpiData.total)
                  : activeKpiData.key === 'despeses'
                  ? formatNegEUR(activeKpiData.total)
                  : formatEUR(activeKpiData.total)}
              </div>
            </div>

            <div className="space-y-2">
              <div className={`text-[11px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                Desglòs per partides
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeKpiData.partidas.map((p) => (
                  <div
                    key={p.label}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${theme.subCard}`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{p.label}</div>
                      <div className={`text-[10px] ${theme.muted}`}>{p.count} apunts</div>
                    </div>
                    <span
                      className={`font-display font-black num-tabular shrink-0 ${
                        p.tone === 'positive'
                          ? theme.incomeText
                          : p.tone === 'negative'
                          ? theme.expenseText
                          : theme.accentText
                      }`}
                    >
                      {p.tone === 'positive'
                        ? formatPosEUR(p.amount)
                        : p.tone === 'negative'
                        ? formatNegEUR(p.amount)
                        : formatEUR(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                  Moviments que integren la mètrica
                </span>
                <span className={`text-[10px] ${theme.muted}`}>Prem un apunt per veure la fitxa</span>
              </div>
              <div className={`max-h-60 overflow-y-auto rounded-2xl border divide-y divide-white/10 text-xs ${theme.subCard}`}>
                {activeKpiData.movements.length === 0 ? (
                  <div className={`p-6 text-center ${theme.muted}`}>
                    Cap moviment registrat en aquesta mètrica (0,00 €)
                  </div>
                ) : (
                  activeKpiData.movements.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setActiveKpiBreakdown(null);
                        setSelectedMovement(m);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{m.concept}</div>
                        <div className={`text-[10px] truncate ${theme.muted}`}>
                          {formatDateShort(m.date)} · {m.act} · {m.paymentMethod}
                        </div>
                      </div>
                      <span
                        className={`font-display font-black num-tabular shrink-0 ${
                          m.type === 'ingres' ? theme.incomeText : theme.expenseText
                        }`}
                      >
                        {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveKpiBreakdown(null)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${theme.pill}`}
              >
                Tancar
              </button>
              <button
                type="button"
                onClick={() => openMovementsBreakdown(activeKpiData.filterPreset)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] text-xs font-extrabold cursor-pointer transition"
              >
                <span>Obrir al Llibre de Moviments</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: DETALL COMPLET DEL MOVIMENT (DES DEL RADAR O PENDENTS)        */}
      {/* ==================================================================== */}
      {selectedMovement && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedMovement(null)}
        >
          <div
            className={`max-w-lg w-full rounded-3xl border p-6 space-y-4 shadow-2xl my-auto animate-view-enter ${theme.card}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  {selectedMovement.pendingReturn ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-400 text-[10px] font-extrabold uppercase">
                      Pendent retornar a {selectedMovement.member}
                    </span>
                  ) : selectedMovement.status === 'pendent' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-400 text-[10px] font-extrabold uppercase">
                      Factura / Despesa pendent de pagar
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 text-[10px] font-extrabold uppercase">
                      Liquidat
                    </span>
                  )}
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${theme.pill}`}>
                    {selectedMovement.category}
                  </span>
                </div>
                <h3 className="font-display font-black text-lg leading-snug">
                  {selectedMovement.concept}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMovement(null)}
                aria-label="Tancar detall"
                className={`p-1.5 rounded-xl border cursor-pointer ${theme.pill}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-4 rounded-2xl border flex items-center justify-between ${theme.subCard}`}>
              <div>
                <div className={`text-[11px] font-bold ${theme.muted}`}>Import del moviment</div>
                <div className={`text-xs mt-0.5 ${theme.muted}`}>
                  Data: <strong className={darkMode ? 'text-white' : 'text-[#14200f]'}>{formatDateShort(selectedMovement.date)}</strong>
                </div>
              </div>
              <div
                className={`font-display font-black text-2xl num-tabular ${
                  selectedMovement.type === 'ingres' ? theme.incomeText : theme.expenseText
                }`}
              >
                {selectedMovement.type === 'ingres'
                  ? formatPosEUR(selectedMovement.amount)
                  : formatNegEUR(selectedMovement.amount)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                <div className={theme.muted}>Acte associat</div>
                <div className="font-bold mt-0.5">{selectedMovement.act}</div>
              </div>
              <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                <div className={theme.muted}>Esdeveniment</div>
                <div className="font-bold mt-0.5">{selectedMovement.esdeveniment || 'Sense esdeveniment específic'}</div>
              </div>
              <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                <div className={theme.muted}>Mètode de pagament</div>
                <div className="font-bold mt-0.5">{selectedMovement.paymentMethod}</div>
              </div>
              <div className={`p-3 rounded-xl border ${theme.subCard}`}>
                <div className={theme.muted}>Membre / Responsable</div>
                <div className="font-bold mt-0.5">{selectedMovement.member || 'Tresoreria'}</div>
              </div>
            </div>

            {selectedMovement.notes && (
              <div className={`p-3 rounded-xl border text-xs ${theme.subCard}`}>
                <div className={`font-bold mb-0.5 ${theme.muted}`}>Notes i observacions</div>
                <div>{selectedMovement.notes}</div>
              </div>
            )}

            {/* Visor de tiquet amb validació i fallback visual sense bloquejar dades */}
            <div className="space-y-1.5">
              <div className={`text-[11px] font-bold ${theme.muted}`}>Justificant / Tiquet adjunt</div>
              {isValidReceiptSrc(selectedMovement.receiptImage) && !receiptLoadError ? (
                <img
                  src={selectedMovement.receiptImage}
                  alt={`Tiquet de ${selectedMovement.concept}`}
                  onClick={() => setPreviewReceipt(selectedMovement)}
                  onError={() => setReceiptLoadError(true)}
                  className="w-full max-h-52 object-contain rounded-2xl bg-black/80 border border-yellow-400/30 cursor-pointer"
                />
              ) : (
                <div className={`p-4 rounded-2xl border border-dashed flex items-center gap-3 text-xs ${theme.subCard}`}>
                  <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                    <Image className={`w-4 h-4 ${theme.muted}`} />
                  </div>
                  <div>
                    <div className="font-bold">Sense tiquet adjunt</div>
                    <div className={`text-[11px] ${theme.muted}`}>
                      {receiptLoadError
                        ? 'No s’ha pogut carregar el fitxer del tiquet, però les dades comptables estan verificades.'
                        : 'Pots adjuntar una foto del tiquet editant aquest moviment.'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const movToFind = selectedMovement;
                  setSelectedMovement(null);
                  openMovementsBreakdown({ query: movToFind.concept });
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${theme.pill} hover:border-yellow-400`}
              >
                Veure al Llibre de Moviments
              </button>
              <button
                type="button"
                onClick={() => {
                  const movToEdit = selectedMovement;
                  setSelectedMovement(null);
                  openEditMovementModal(movToEdit);
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${theme.pill} hover:border-yellow-400`}
              >
                Editar
              </button>
              {selectedMovement.pendingReturn && (
                <button
                  type="button"
                  onClick={() => {
                    const movToReturn = selectedMovement;
                    setSelectedMovement(null);
                    handleMarkReturned(movToReturn);
                  }}
                  className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] text-xs font-extrabold cursor-pointer"
                >
                  Marcar retornat
                </button>
              )}
              {selectedMovement.status === 'pendent' && (
                <button
                  type="button"
                  onClick={() => {
                    const movToPay = selectedMovement;
                    setSelectedMovement(null);
                    handleMarkPaid(movToPay);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#091107] text-xs font-extrabold cursor-pointer"
                >
                  Marcar pagat
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL SPOTLIGHT FLOTANT (⌘K)                                         */}
      {/* ==================================================================== */}
      {showSpotlightModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24"
          onClick={() => setShowSpotlightModal(false)}
        >
          <div
            className={`w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden animate-view-enter ${theme.card}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center gap-3 px-4 py-3.5 border-b ${theme.divider}`}>
              <Command className="w-4 h-4 text-yellow-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={spotlightQuery}
                onChange={(e) => setSpotlightQuery(e.target.value)}
                placeholder="Escriu per cercar moviments, actes o llançar accions..."
                className="w-full bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setShowSpotlightModal(false)}
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold ${theme.pill}`}
              >
                ESC
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4 text-xs">
              {spotlightResults.actions.length > 0 && (
                <div className="space-y-1">
                  <div className={`px-2 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                    Accions Ràpides
                  </div>
                  {spotlightResults.actions.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        setShowSpotlightModal(false);
                        act.action();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-yellow-400/15 hover:text-yellow-400 font-bold text-left transition cursor-pointer"
                    >
                      <span>{act.label}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] border ${theme.pill}`}>{act.badge}</span>
                    </button>
                  ))}
                </div>
              )}

              {spotlightResults.acts.length > 0 && (
                <div className="space-y-1">
                  <div className={`px-2 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                    Actes i Projectes
                  </div>
                  {spotlightResults.acts.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setShowSpotlightModal(false);
                        openMovementsBreakdown({ act: a.name });
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/5 text-left transition cursor-pointer"
                    >
                      <div>
                        <div className="font-bold">{a.name}</div>
                        <div className={`text-[11px] ${theme.muted}`}>{formatDateShort(a.date)} · {a.movements.length} apunts</div>
                      </div>
                      <span className={`font-display font-black num-tabular ${a.balanc >= 0 ? theme.incomeText : theme.expenseText}`}>
                        {a.balanc > 0 ? '+' : ''}{formatEUR(a.balanc)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {spotlightResults.movs.length > 0 && (
                <div className="space-y-1">
                  <div className={`px-2 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                    Moviments Comptables
                  </div>
                  {spotlightResults.movs.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setShowSpotlightModal(false);
                        setSelectedMovement(m);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/5 text-left transition cursor-pointer"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="font-bold truncate">{m.concept}</div>
                        <div className={`text-[11px] truncate ${theme.muted}`}>{formatDateShort(m.date)} · {m.act}</div>
                      </div>
                      <span className={`font-display font-black num-tabular shrink-0 ${m.type === 'ingres' ? theme.incomeText : theme.expenseText}`}>
                        {m.type === 'ingres' ? formatPosEUR(m.amount) : formatNegEUR(m.amount)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ARQUEIG I TANCAMENT RÀPID DE BARRA                            */}
      {/* ==================================================================== */}
      {showBarCloseModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-lg rounded-3xl border p-6 shadow-2xl space-y-4 my-8 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-yellow-400" />
                <h3 className="font-display font-black text-lg">Arqueig i Tancament de Barra</h3>
              </div>
              <button type="button" onClick={() => setShowBarCloseModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBarClose} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Acte de la barra</label>
                  <select
                    value={barCloseForm.act}
                    onChange={(e) => setBarCloseForm({ ...barCloseForm, act: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                  >
                    {acts.map((a) => (
                      <option key={a.id} value={a.name}>{a.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Data tancament</label>
                  <input
                    type="date"
                    value={barCloseForm.date}
                    onChange={(e) => setBarCloseForm({ ...barCloseForm, date: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Torn / Concepte</label>
                <input
                  type="text"
                  value={barCloseForm.label}
                  onChange={(e) => setBarCloseForm({ ...barCloseForm, label: e.target.value })}
                  placeholder="Ex: Recaptació Barra Nit"
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                />
              </div>

              <div className={`p-3.5 rounded-2xl border space-y-2.5 ${theme.subCard}`}>
                <div className={`font-extrabold ${theme.accentText}`}>1. Recompte de Bitllets i Monedes (Efectiu)</div>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className={`block text-[10px] font-bold mb-1 ${theme.muted}`}>Bitllets 50 €</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={barCloseForm.b50}
                      onChange={(e) => setBarCloseForm({ ...barCloseForm, b50: e.target.value })}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-center font-bold outline-none ${theme.input}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold mb-1 ${theme.muted}`}>Bitllets 20 €</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={barCloseForm.b20}
                      onChange={(e) => setBarCloseForm({ ...barCloseForm, b20: e.target.value })}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-center font-bold outline-none ${theme.input}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold mb-1 ${theme.muted}`}>Bitllets 10 €</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={barCloseForm.b10}
                      onChange={(e) => setBarCloseForm({ ...barCloseForm, b10: e.target.value })}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-center font-bold outline-none ${theme.input}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold mb-1 ${theme.muted}`}>Bitllets 5 €</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={barCloseForm.b5}
                      onChange={(e) => setBarCloseForm({ ...barCloseForm, b5: e.target.value })}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-center font-bold outline-none ${theme.input}`}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-bold mb-1">Total Monedes (€)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={barCloseForm.coinsTotal}
                      onChange={(e) => setBarCloseForm({ ...barCloseForm, coinsTotal: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Total Datàfon / TPV (€)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={barCloseForm.tpvTotal}
                      onChange={(e) => setBarCloseForm({ ...barCloseForm, tpvTotal: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="font-bold">Fons de caixa inicial a descomptar (canvi):</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={barCloseForm.initialFloat}
                  onChange={(e) => setBarCloseForm({ ...barCloseForm, initialFloat: e.target.value })}
                  className={`w-32 px-3 py-2 rounded-xl border text-right font-bold outline-none ${theme.input}`}
                />
              </div>

              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span>Efectiu net (comptat {formatEUR(barCloseCalc.cashCounted)} - fons {formatEUR(barCloseCalc.initialFloat)}):</span>
                  <strong className={`num-tabular ${barCloseCalc.netCash >= 0 ? theme.incomeText : theme.expenseText}`}>
                    {barCloseCalc.netCash >= 0 ? formatPosEUR(barCloseCalc.netCash) : formatNegEUR(barCloseCalc.netCash)}
                  </strong>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Cobraments Datàfon / TPV (directe a Compte Bancari):</span>
                  <strong className={`num-tabular ${theme.incomeText}`}>{formatPosEUR(barCloseCalc.tpv)}</strong>
                </div>
                <div className={`flex justify-between text-sm font-black pt-1.5 border-t border-emerald-500/20 ${barCloseCalc.netProfit >= 0 ? theme.incomeText : theme.expenseText}`}>
                  <span>INGRÉS NET TOTAL BARRA:</span>
                  <span className="font-display text-lg num-tabular">
                    {barCloseCalc.netProfit >= 0 ? formatPosEUR(barCloseCalc.netProfit) : formatNegEUR(barCloseCalc.netProfit)}
                  </span>
                </div>
                {barCloseCalc.netCash > 0 && barCloseCalc.tpv > 0 && (
                  <div className="text-[11px] text-emerald-300/80 pt-1">
                    Es registraran 2 apunts separats (Efectiu i Datàfon/TPV) perquè el marcador de caixa quadri al cèntim.
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    openWhatsAppWithText(
                      `🍻 *TANCAMENT BARRA: ${barCloseForm.act.toUpperCase()}*\n📅 Data: ${formatDateShort(barCloseForm.date)}\n💵 Efectiu comptat: ${formatEUR(barCloseCalc.cashCounted)}\n💳 Datàfon / TPV: ${formatEUR(barCloseCalc.tpv)}\n🔄 Fons inicial descomptat: -${formatEUR(barCloseCalc.initialFloat)}\n💰 *INGRÉS NET BARRA: ${formatEUR(barCloseCalc.netProfit)}*`
                    )
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold cursor-pointer"
                >
                  Registrar ingrés net
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: NOU EXERCICI ANUAL (+)                                        */}
      {/* ==================================================================== */}
      {showYearModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-xs rounded-3xl border p-6 shadow-2xl space-y-4 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-base">Nou Exercici Anual</h3>
              <button type="button" onClick={() => setShowYearModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddYear} className="space-y-3 text-xs">
              <label className="block font-bold">Any de l’exercici (ex. 2027):</label>
              <input
                type="text"
                maxLength={4}
                inputMode="numeric"
                value={newYearInput}
                onChange={(e) => setNewYearInput(e.target.value.replace(/\D/g, ''))}
                className={`w-full px-3 py-2.5 rounded-xl border font-bold text-center text-base outline-none ${theme.input}`}
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
                Afegir exercici
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: NOU / EDITAR MOVIMENT (AMB ACTE + ESDEVENIMENT + MINIATURA)   */}
      {/* ==================================================================== */}
      {showMovementModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-lg rounded-3xl border p-6 shadow-2xl space-y-4 my-8 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-lg">
                {editingMovement ? 'Editar Moviment' : 'Nou Moviment de Tresoreria'}
              </h3>
              <button type="button" onClick={() => setShowMovementModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMovement} className="space-y-3.5 text-xs">
              {!editingMovement && (
                <div className="space-y-1.5">
                  <div className={`text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                    Plantilles ràpides (1 clic):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          setFormMov((prev: any) => ({
                            ...prev,
                            type: tpl.type,
                            category: tpl.category,
                            concept: tpl.concept,
                            paymentMethod: tpl.paymentMethod,
                            pendingReturn: false
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className={`grid grid-cols-2 gap-2 p-1 rounded-xl ${darkMode ? 'bg-black/20' : 'bg-[#ebf2e8]'}`}>
                <button
                  type="button"
                  onClick={() => {
                    setInlineNewCategoryOpen(false);
                    setFormMov({ ...formMov, type: 'ingres', category: categoriesIngres[0] || 'Barres', pendingReturn: false });
                  }}
                  className={`py-2 rounded-lg font-extrabold transition cursor-pointer ${
                    formMov.type === 'ingres' ? 'bg-emerald-500 text-[#091107]' : theme.muted
                  }`}
                >
                  + Ingrés
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInlineNewCategoryOpen(false);
                    setFormMov({ ...formMov, type: 'despesa', category: categoriesDespesa[0] || 'Pirotècnia' });
                  }}
                  className={`py-2 rounded-lg font-extrabold transition cursor-pointer ${
                    formMov.type === 'despesa' ? 'bg-rose-500 text-white' : theme.muted
                  }`}
                >
                  - Despesa
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Data</label>
                  <input
                    type="date"
                    required
                    value={formMov.date}
                    onChange={(e) => setFormMov({ ...formMov, date: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Import (€)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="0,00"
                    value={formMov.amount}
                    onChange={(e) => setFormMov({ ...formMov, amount: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Concepte</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Pirotècnia Correfoc, Barra Nit..."
                  value={formMov.concept}
                  onChange={(e) => setFormMov({ ...formMov, concept: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">Acte associat</label>
                    <button
                      type="button"
                      onClick={() => setInlineNewActOpen((v) => !v)}
                      className={`text-[11px] font-extrabold hover:underline cursor-pointer ${theme.accentText}`}
                    >
                      {inlineNewActOpen ? 'Cancel·lar' : '+ Nou acte'}
                    </button>
                  </div>
                  {inlineNewActOpen ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Nom del nou acte..."
                        value={inlineNewActName}
                        onChange={(e) => setInlineNewActName(e.target.value)}
                        className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                      />
                      <button
                        type="button"
                        onClick={handleQuickCreateInlineAct}
                        className="px-2.5 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold cursor-pointer shrink-0"
                      >
                        Afegir
                      </button>
                    </div>
                  ) : (
                    <select
                      value={formMov.act}
                      onChange={(e) => setFormMov({ ...formMov, act: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                    >
                      {acts.map((a) => (
                        <option key={a.id} value={a.name}>{a.name}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5 text-yellow-400" />
                      <span>Esdeveniment</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setInlineNewEventOpen((v) => !v)}
                      className={`text-[11px] font-extrabold hover:underline cursor-pointer ${theme.accentText}`}
                    >
                      {inlineNewEventOpen ? 'Cancel·lar' : '+ Nou esdev.'}
                    </button>
                  </div>
                  {inlineNewEventOpen ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Ex: Cercavila Diürna..."
                        value={inlineNewEventName}
                        onChange={(e) => setInlineNewEventName(e.target.value)}
                        className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                      />
                      <button
                        type="button"
                        onClick={handleQuickCreateInlineEvent}
                        className="px-2.5 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold cursor-pointer shrink-0"
                      >
                        Afegir
                      </button>
                    </div>
                  ) : (
                    <select
                      value={formMov.esdeveniment}
                      onChange={(e) => setFormMov({ ...formMov, esdeveniment: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                    >
                      {eventsList.map((ev) => (
                        <option key={ev} value={ev}>{ev}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={inlineNewCategoryOpen ? 'sm:col-span-3' : ''}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">Categoria</label>
                    <button
                      type="button"
                      onClick={() => setInlineNewCategoryOpen((v) => !v)}
                      className={`text-[11px] font-extrabold hover:underline cursor-pointer ${theme.accentText}`}
                    >
                      {inlineNewCategoryOpen ? 'Cancel·lar' : '+ Nova cat.'}
                    </button>
                  </div>
                  {inlineNewCategoryOpen ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder={`Nova categoria de ${formMov.type === 'ingres' ? 'ingrés' : 'despesa'}...`}
                        value={inlineNewCategoryName}
                        onChange={(e) => setInlineNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickCreateInlineCategory();
                          }
                        }}
                        className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                      />
                      <button
                        type="button"
                        onClick={handleQuickCreateInlineCategory}
                        className="px-3 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold cursor-pointer shrink-0"
                      >
                        Afegir
                      </button>
                    </div>
                  ) : (
                    <select
                      value={formMov.category}
                      onChange={(e) => setFormMov({ ...formMov, category: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                    >
                      {(formMov.type === 'ingres' ? categoriesIngres : categoriesDespesa).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block font-bold mb-1">Mètode de pagament</label>
                  <select
                    value={formMov.paymentMethod}
                    onChange={(e) => setFormMov({ ...formMov, paymentMethod: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Membre / Resp.</label>
                  <input
                    type="text"
                    value={formMov.member}
                    onChange={(e) => setFormMov({ ...formMov, member: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                  />
                </div>
              </div>

              {formMov.type === 'despesa' && (
                <div className={`p-3 rounded-xl border space-y-2 ${theme.subCard}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Estat de la factura / pagament:</span>
                    <select
                      value={formMov.status}
                      onChange={(e) => setFormMov({ ...formMov, status: e.target.value })}
                      className={`px-2.5 py-1 rounded-lg border font-bold outline-none ${theme.input}`}
                    >
                      <option value="pagat">Pagat / Liquidat</option>
                      <option value="pendent">Pendent de pagar</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={formMov.pendingReturn}
                      onChange={(e) => setFormMov({ ...formMov, pendingReturn: e.target.checked })}
                      className="rounded accent-yellow-400"
                    />
                    <span className="font-semibold text-amber-400">
                      Avançat de butxaca (Pendent retornar al membre)
                    </span>
                  </label>
                </div>
              )}

              {/* Adjuntar i Previsualitzar Foto del Tiquet */}
              <div className={`p-3 rounded-xl border space-y-2.5 ${theme.subCard}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-yellow-400 shrink-0" />
                    <span>{formMov.receiptImage ? 'Tiquet adjuntat i comprimit ✓' : 'Adjuntar foto del tiquet (compressió auto)'}</span>
                  </div>
                  <label className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${darkMode ? 'bg-yellow-400/20 text-yellow-400 hover:bg-yellow-400/30' : 'bg-amber-500/15 text-amber-800 hover:bg-amber-500/25'}`}>
                    {formMov.receiptImage ? 'Canviar foto' : 'Pujar foto'}
                    <input type="file" accept="image/*" onChange={handleReceiptFileChange} className="hidden" />
                  </label>
                </div>
                {formMov.receiptImage && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <img
                      src={formMov.receiptImage}
                      alt="Miniatura tiquet"
                      onClick={() => setPreviewReceipt({ concept: formMov.concept || 'Tiquet adjunt', receiptImage: formMov.receiptImage })}
                      className="h-16 w-24 object-cover rounded-lg border border-yellow-400/40 cursor-pointer"
                      title="Prem per ampliar el tiquet"
                    />
                    <button
                      type="button"
                      onClick={() => setFormMov((prev: any) => ({ ...prev, receiptImage: '' }))}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 font-bold cursor-pointer"
                    >
                      Treure foto
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold mb-1">Notes addicionals</label>
                <input
                  type="text"
                  placeholder="Núm. factura, observacions..."
                  value={formMov.notes}
                  onChange={(e) => setFormMov({ ...formMov, notes: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMovementModal(false)}
                  className={`px-4 py-2.5 rounded-xl border font-bold cursor-pointer ${theme.pill}`}
                >
                  Cancel·lar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold cursor-pointer"
                >
                  Desar moviment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: CREAR / EDITAR ACTE                                           */}
      {/* ==================================================================== */}
      {showActModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl space-y-4 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-lg">
                {editingAct ? 'Editar Acte o Projecte' : 'Crear Nou Acte o Projecte'}
              </h3>
              <button type="button" onClick={() => setShowActModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAct} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Nom de l’acte</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Correfoc de Primavera 2027"
                  value={formAct.name}
                  onChange={(e) => setFormAct({ ...formAct, name: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">Data</label>
                  <input
                    type="date"
                    value={formAct.date}
                    onChange={(e) => setFormAct({ ...formAct, date: e.target.value })}
                    className={`w-full px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Pressupost (€)</label>
                  <input
                    type="number"
                    placeholder="1500"
                    value={formAct.budget}
                    onChange={(e) => setFormAct({ ...formAct, budget: e.target.value })}
                    className={`w-full px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Estat</label>
                  <select
                    value={formAct.status}
                    onChange={(e) => setFormAct({ ...formAct, status: e.target.value })}
                    className={`w-full px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
                  >
                    <option value="Actiu">Actiu</option>
                    <option value="Tancat">Tancat</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Descripció</label>
                <input
                  type="text"
                  placeholder="Breu resum de l'acte..."
                  value={formAct.description}
                  onChange={(e) => setFormAct({ ...formAct, description: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowActModal(false)} className={`px-4 py-2 rounded-xl border font-bold ${theme.pill}`}>
                  Cancel·lar
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
                  {editingAct ? 'Guardar canvis' : 'Crear acte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: SEGURETAT PIN DE TRESORERIA                                   */}
      {/* ==================================================================== */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-3xl border p-6 shadow-2xl space-y-4 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-yellow-400" />
                <h3 className="font-display font-black text-base">Seguretat Tresoreria (PIN)</h3>
              </div>
              <button type="button" onClick={() => setShowPinModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            {pinError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-400 text-xs font-bold">
                {pinError}
              </div>
            )}

            {cloudPin && !isUnlocked ? (
              <form onSubmit={handleVerifyPin} className="space-y-3 text-xs">
                <p className={theme.muted}>
                  L’edició està protegida. Introdueix el PIN de 4 dígits de la Junta per desbloquejar els canvis:
                </p>
                <input
                  type="password"
                  maxLength={4}
                  inputMode="numeric"
                  autoFocus
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className={`w-full text-center tracking-[0.6em] text-xl font-black py-3 rounded-xl border outline-none ${theme.input}`}
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
                  Desbloquejar Tresoreria
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveNewPin} className="space-y-3 text-xs">
                <p className={theme.muted}>
                  Defineix un PIN de 4 dígits sincronitzat al núvol. Mentre estigui actiu, qui obri l’enllaç públic només podrà consultar dades sense modificar-les.
                </p>
                <input
                  type="text"
                  maxLength={4}
                  inputMode="numeric"
                  placeholder="Nou PIN (4 dígits)"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                  className={`w-full text-center tracking-[0.4em] text-lg font-black py-2.5 rounded-xl border outline-none ${theme.input}`}
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
                  {cloudPin ? 'Actualitzar PIN' : 'Activar PIN de 4 dígits'}
                </button>
                {cloudPin && (
                  <button
                    type="button"
                    onClick={handleRemovePin}
                    className="w-full py-2 rounded-xl bg-rose-500/15 text-rose-400 font-bold"
                  >
                    Desactivar protecció PIN
                  </button>
                )}
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: CONFIGURACIÓ NÚVOL FIREBASE                                   */}
      {/* ==================================================================== */}
      {showCloudModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-3xl border p-6 shadow-2xl space-y-4 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-5 h-5 text-emerald-400" />
                <h3 className="font-display font-black text-base">Sincronització al Núvol (Firebase)</h3>
              </div>
              <button type="button" onClick={() => setShowCloudModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-3.5 rounded-2xl border text-xs space-y-1 ${theme.subCard}`}>
              <div className="font-bold">
                Estat actual:{' '}
                <span className={fbStatus === 'synced' ? 'text-emerald-400' : 'text-amber-400'}>
                  {fbStatus === 'synced'
                    ? `Connectat al projecte "${fbConfig?.projectId}"`
                    : 'Pendent de connectar'}
                </span>
              </div>
              {fbErrorMsg && <div className="text-rose-400 font-semibold">{fbErrorMsg}</div>}
              <p className={theme.muted}>
                Tots els dispositius (ordinador i mòbils de la Junta) comparteixen automàticament els moviments, tiquets comprimits i PIN.
              </p>
            </div>

            <form onSubmit={handleSaveCustomFirebase} className="space-y-3 text-xs">
              <label className="block font-bold">
                Enganxa aquí el bloc <code className={theme.accentText}>firebaseConfig</code> del teu projecte Firebase:
              </label>
              <textarea
                rows={5}
                value={rawFbConfigText}
                onChange={(e) => setRawFbConfigText(e.target.value)}
                placeholder={`apiKey: "AIzaSy...",\nauthDomain: "el-tresor-del-drac.firebaseapp.com",\nprojectId: "el-tresor-del-drac",\nstorageBucket: "...",\nmessagingSenderId: "...",\nappId: "..."`}
                className={`w-full p-3 rounded-xl border font-mono text-[11px] outline-none ${theme.input}`}
              />
              <div className="flex flex-wrap justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSyncOfficialExcelToCloud}
                  className="px-4 py-2 rounded-xl bg-yellow-400/20 hover:bg-yellow-400/30 border border-yellow-400/40 text-yellow-300 font-extrabold cursor-pointer"
                >
                  Carregar 83 moviments oficials al Núvol
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowCloudModal(false)} className={`px-4 py-2 rounded-xl border font-bold ${theme.pill}`}>
                    Tancar
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-[#091107] font-extrabold">
                    Connectar Núvol
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ESCÀNER OCR TIQUETS                                           */}
      {/* ==================================================================== */}
      {showOcrModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl space-y-4 text-center ${theme.card}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-base">Escàner Ràpid de Tiquets</h3>
              <button type="button" onClick={() => setShowOcrModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className={`p-6 rounded-2xl border-2 border-dashed border-yellow-400/40 space-y-3 ${theme.subCard}`}>
              <Camera className="w-10 h-10 text-yellow-400 mx-auto" />
              <div className="font-bold text-sm">Fes una foto o selecciona un tiquet</div>
              <p className={`text-xs ${theme.muted}`}>
                Comprimim automàticament la imatge (~120 KB) perquè se sincronitzi a l’instant entre el mòbil i l’ordinador.
              </p>
              <label className="inline-block px-5 py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs cursor-pointer">
                {ocrLoading ? 'Optimitzant imatge...' : 'Seleccionar o fer foto'}
                <input type="file" accept="image/*" capture="environment" onChange={handleOcrFileUpload} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: INSTAL·LAR APP MÒBIL (PWA)                                   */}
      {/* ==================================================================== */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl space-y-4 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-base">Instal·lar El Tresor del Drac al Mòbil</h3>
              <button type="button" onClick={() => setShowInstallModal(false)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs leading-relaxed">
              <div className={`p-3.5 rounded-2xl border ${theme.subCard}`}>
                <div className={`font-extrabold mb-1 ${theme.accentText}`}>📱 iPhone (Safari):</div>
                <p>Prem la icona de <strong>Compartir</strong> (quadrat amb fletxa cap amunt a baix) i selecciona <strong>«Afegir a la pantalla d’inici»</strong>.</p>
              </div>
              <div className={`p-3.5 rounded-2xl border ${theme.subCard}`}>
                <div className="font-extrabold text-emerald-400 mb-1">🤖 Android (Chrome):</div>
                <p>Prem el menú <strong>⋮</strong> de dalt a la dreta i toca <strong>«Instal·lar aplicació»</strong> o <strong>«Afegir a la pantalla d’inici»</strong>.</p>
              </div>
            </div>
            <button type="button" onClick={() => setShowInstallModal(false)} className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs">
              Entesos!
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: PREVISUALITZACIÓ FOTO TIQUET                                  */}
      {/* ==================================================================== */}
      {previewReceipt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewReceipt(null)}>
          <div className={`max-w-lg w-full rounded-3xl border p-4 space-y-3 ${theme.card}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm truncate">{previewReceipt.concept}</div>
              <button type="button" onClick={() => setPreviewReceipt(null)} className={`p-1.5 rounded-xl border ${theme.pill}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {isValidReceiptSrc(previewReceipt.receiptImage) ? (
              <img src={previewReceipt.receiptImage} alt="Tiquet" className="w-full max-h-[70vh] object-contain rounded-2xl bg-black" />
            ) : (
              <div className={`p-6 rounded-2xl border border-dashed text-center text-xs ${theme.subCard}`}>
                <div className="font-bold">Sense tiquet adjunt</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
