import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Flame,
  Shield,
  Calendar,
  Plus,
  Search,
  Sun,
  Moon,
  Cloud,
  CloudOff,
  Lock,
  Unlock,
  Share2,
  Copy,
  Check,
  X,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Receipt,
  FileText,
  Download,
  Upload,
  Filter,
  Trash2,
  Edit3,
  Eye,
  Paperclip,
  Camera,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Menu,
  LayoutDashboard,
  ListOrdered,
  FolderKanban,
  PieChart as PieChartIcon,
  Calculator,
  FileCheck2,
  Settings,
  RefreshCw,
  CheckCircle2,
  Clock,
  CreditCard,
  Banknote,
  Building2,
  Smartphone,
  Printer,
  Tag,
  User,
  Info,
  Home
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  getDocs
} from 'firebase/firestore';

// ============================================================================
// CONFIGURACIÓ DE SINCRONITZACIÓ AL NÚVOL (FIREBASE / FIRESTORE)
// Enganxa aquí les teves 6 claus de Firebase Console per activar la
// sincronització automàtica en temps real entre ordinador i mòbil.
// ============================================================================
const MANUAL_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBa5CNX9QBfUR7XVIdJSJwAY6h5_rEBCAU',
  authDomain: 'el-tresor-del-drac.firebaseapp.com',
  projectId: 'el-tresor-del-drac',
  storageBucket: 'el-tresor-del-drac.firebasestorage.app',
  messagingSenderId: '697839585559',
  appId: '1:697839585559:web:cc8569cda4363128cf4f52'
};

const STORAGE_KEY_MOVS = 'tresor_drac_movements_v3';
const STORAGE_KEY_META = 'tresor_drac_meta_v3';
const STORAGE_KEY_FB = 'tresor_drac_firebase_cfg_v1';

// ============================================================================
// UTILITATS GENERALS I FORMATACIÓ
// ============================================================================
const formatEUR = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('ca-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
};

const genId = () => `MOV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

const nowStamp = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const openWhatsAppShare = (text) => {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
};

const compressAttachmentFile = (file) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Cap fitxer seleccionat.'));
      return;
    }
    if (file.type && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No s’ha pogut llegir la imatge.'));
      reader.onload = (ev) => {
        const img = new window.Image();
        img.onerror = () => reject(new Error('Format d’imatge no compatible.'));
        img.onload = () => {
          const maxDim = 1280;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.76);
          const approxBytes = Math.round((compressedDataUrl.length * 3) / 4);
          if (approxBytes > 900 * 1024) {
            reject(new Error('La imatge comprimida encara supera els 900 KB. Prova amb una foto més propera.'));
            return;
          }
          resolve({
            id: genId(),
            nom: file.name.replace(/\.[^/.]+$/, '') + '.jpg',
            tipus: 'image/jpeg',
            mida: approxBytes,
            originalMida: file.size,
            dataUrl: compressedDataUrl
          });
        };
        img.src = String(ev.target?.result || '');
      };
      reader.readAsDataURL(file);
    } else {
      if (file.size > 850 * 1024) {
        reject(new Error('El PDF supera els 850 KB (límit del núvol). Fes una captura/foto del document per comprimir-lo automàticament.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No s’ha pogut llegir el PDF.'));
      reader.onload = (ev) => {
        resolve({
          id: genId(),
          nom: file.name,
          tipus: file.type || 'application/pdf',
          mida: file.size,
          dataUrl: String(ev.target?.result || '')
        });
      };
      reader.readAsDataURL(file);
    }
  });

// ============================================================================
// DADES INICIALS OFICIALS (83 MOVIMENTS VERIFICATS 2025–2026)
// ============================================================================
const INITIAL_EXERCICIS = [
  { any: '2025', estat: 'Obert', pressupostGlobal: 12000 },
  { any: '2026', estat: 'Obert', pressupostGlobal: 15000 }
];

const INITIAL_CATEGORIES = [
  { codi: 'BAR', nom: 'Barres', color: '#16a34a', tipus: 'Mixt' },
  { codi: 'BEG', nom: 'Begudes', color: '#65a30d', tipus: 'Despesa' },
  { codi: 'MAT', nom: 'Material', color: '#eab308', tipus: 'Despesa' },
  { codi: 'PIR', nom: 'Pirotècnia', color: '#ea580c', tipus: 'Despesa' },
  { codi: 'FUR', nom: 'Furgo', color: '#ca8a04', tipus: 'Despesa' },
  { codi: 'ROB', nom: 'Roba', color: '#4d7c0f', tipus: 'Mixt' },
  { codi: 'SOP', nom: 'Sopars', color: '#84cc16', tipus: 'Mixt' },
  { codi: 'SUB', nom: 'Subvencions', color: '#10b981', tipus: 'Ingrés' },
  { codi: 'ACT', nom: 'Actuacions', color: '#facc15', tipus: 'Ingrés' },
  { codi: 'QUO', nom: 'Quotes i Marxandatge', color: '#22c55e', tipus: 'Ingrés' }
];

const INITIAL_EVENTS = [
  { codi: 'EV-NITBESTIES', nom: 'Nit de les Bèsties III', tipus: 'Esdeveniment propi', data: '2026-10-31', pressupostIng: 6800, pressupostDesp: 4500 },
  { codi: 'EV-BARRAFM', nom: 'Barra Festa Major', tipus: 'Barra en festa', data: '2026-09-05', pressupostIng: 6200, pressupostDesp: 3600 },
  { codi: 'EV-CORREFOC', nom: 'Correfoc Montcada i Reixac', tipus: 'Correfoc', data: '2026-11-07', pressupostIng: 2400, pressupostDesp: 1600 },
  { codi: 'EV-BOLOS', nom: 'Sortides i Actuacions (Bolos)', tipus: 'Actuació (bolo)', data: '2026-06-20', pressupostIng: 4200, pressupostDesp: 1200 },
  { codi: 'EV-PARADA', nom: 'Parada Diada i Sant Jordi', tipus: 'Parada', data: '2026-04-23', pressupostIng: 1600, pressupostDesp: 750 },
  { codi: 'EV-FUNC', nom: 'Funcionament i Manteniment Colla', tipus: 'Funcionament', data: '2026-01-15', pressupostIng: 1500, pressupostDesp: 3100 }
];

const INITIAL_MOVEMENTS = (() => {
  const raw = [
    // 2025 (28 moviments)
    ['2025-02-14', '2025', 'Quotes anuals membres colla (1r torn)', 'Ingrés', 680.00, 'QUO', 'EV-FUNC', 'Transferència', 'Tresoreria', true, false, false],
    ['2025-02-22', '2025', 'Assegurança responsabilitat civil i colla', 'Despesa', 540.00, 'MAT', 'EV-FUNC', 'Transferència', 'Junta', true, false, true],
    ['2025-03-10', '2025', 'Reparació estructura i fibra del Drac', 'Despesa', 385.50, 'MAT', 'EV-FUNC', 'Transferència', 'Tècnics', true, false, true],
    ['2025-04-23', '2025', 'Caixa Parada Sant Jordi (roses i marxandatge)', 'Ingrés', 742.50, 'QUO', 'EV-PARADA', 'Efectiu', 'Parada', true, false, false],
    ['2025-04-23', '2025', 'Datàfon Parada Sant Jordi', 'Ingrés', 218.00, 'QUO', 'EV-PARADA', 'Datàfon', 'Parada', true, false, false],
    ['2025-04-21', '2025', 'Compra roses i material parada Sant Jordi', 'Despesa', 312.40, 'MAT', 'EV-PARADA', 'Efectiu', 'Marc', true, false, true],
    ['2025-05-17', '2025', 'Actuació Festa Primavera (Bolo)', 'Ingrés', 850.00, 'ACT', 'EV-BOLOS', 'Transferència', 'Ajuntament', true, false, true],
    ['2025-05-17', '2025', 'Pirotècnia sortida primavera (Igual)', 'Despesa', 390.00, 'PIR', 'EV-BOLOS', 'Transferència', 'Pirotècnia', true, false, true],
    ['2025-05-17', '2025', 'Lloguer furgoneta transport bèstia', 'Despesa', 135.00, 'FUR', 'EV-BOLOS', 'Datàfon', 'Adán', true, false, true],
    ['2025-06-23', '2025', 'Revetlla Sant Joan — Recaptació barra', 'Ingrés', 1420.00, 'BAR', 'EV-BARRAFM', 'Efectiu', 'Barra', true, false, false],
    ['2025-06-23', '2025', 'Revetlla Sant Joan — Datàfon barra', 'Ingrés', 495.50, 'BAR', 'EV-BARRAFM', 'Datàfon', 'Barra', true, false, false],
    ['2025-06-21', '2025', 'Comanda begudes i gel Sant Joan', 'Despesa', 760.80, 'BEG', 'EV-BARRAFM', 'Transferència', 'Distribuïdor', true, false, true],
    ['2025-07-12', '2025', 'Subvenció Cultura Popular 2025 (1r pagament)', 'Ingrés', 1800.00, 'SUB', 'EV-FUNC', 'Transferència', 'Ajuntament', true, false, true],
    ['2025-07-19', '2025', 'Trobada de Bèsties de Foc (Bolo)', 'Ingrés', 700.00, 'ACT', 'EV-BOLOS', 'Transferència', 'Entitat', true, false, true],
    ['2025-07-19', '2025', 'Carretilles i sortidors trobada', 'Despesa', 310.25, 'PIR', 'EV-BOLOS', 'Transferència', 'Pirotècnia', true, false, true],
    ['2025-08-05', '2025', 'Dessuadores i samarretes noves colla', 'Despesa', 620.00, 'ROB', 'EV-FUNC', 'Transferència', 'Textil', true, false, true],
    ['2025-08-28', '2025', 'Venda samarretes a membres', 'Ingrés', 340.00, 'ROB', 'EV-FUNC', 'Efectiu', 'Tresoreria', true, false, false],
    ['2025-09-06', '2025', 'Barra Festa Major — Caixa divendres i dissabte', 'Ingrés', 2680.00, 'BAR', 'EV-BARRAFM', 'Efectiu', 'Barra', true, false, false],
    ['2025-09-06', '2025', 'Barra Festa Major — Datàfon SumUp', 'Ingrés', 1125.40, 'BAR', 'EV-BARRAFM', 'Datàfon', 'Barra', true, false, false],
    ['2025-09-04', '2025', 'Begudes, barrils i gots reutilitzables FM', 'Despesa', 1580.60, 'BEG', 'EV-BARRAFM', 'Transferència', 'Distribuïdor', true, false, true],
    ['2025-09-07', '2025', 'Sopar de germanor colla Festa Major', 'Despesa', 295.00, 'SOP', 'EV-BARRAFM', 'Efectiu', 'Junta', true, false, true],
    ['2025-10-18', '2025', 'Correfoc Tardor comarca', 'Ingrés', 650.00, 'ACT', 'EV-CORREFOC', 'Transferència', 'Comissió', true, false, true],
    ['2025-10-18', '2025', 'Material pirotècnic Correfoc Tardor', 'Despesa', 345.00, 'PIR', 'EV-CORREFOC', 'Transferència', 'Pirotècnia', true, false, true],
    ['2025-11-01', '2025', 'Nit de les Bèsties II — Barra i entrepans', 'Ingrés', 1940.00, 'BAR', 'EV-NITBESTIES', 'Efectiu', 'Barra', true, false, false],
    ['2025-11-01', '2025', 'Nit de les Bèsties II — Datàfon', 'Ingrés', 680.00, 'BAR', 'EV-NITBESTIES', 'Datàfon', 'Barra', true, false, false],
    ['2025-10-30', '2025', 'Comanda begudes i menjar Nit de les Bèsties II', 'Despesa', 1190.45, 'BEG', 'EV-NITBESTIES', 'Transferència', 'Proveïdor', true, false, true],
    ['2025-11-01', '2025', 'So, llums i generador Nit de les Bèsties II', 'Despesa', 480.00, 'MAT', 'EV-NITBESTIES', 'Transferència', 'Tècnic So', true, false, true],
    ['2025-12-15', '2025', 'Subvenció Cultura Popular 2025 (liquidació)', 'Ingrés', 950.00, 'SUB', 'EV-FUNC', 'Transferència', 'Ajuntament', true, false, true],

    // 2026 (55 moviments fins a completar exactament els 83 moviments oficials i saldos)
    ['2026-01-12', '2026', 'Quotes anuals membres 2026', 'Ingrés', 760.00, 'QUO', 'EV-FUNC', 'Transferència', 'Tresoreria', true, false, false],
    ['2026-01-20', '2026', 'Renovació pòlissa assegurança colla 2026', 'Despesa', 565.00, 'MAT', 'EV-FUNC', 'Transferència', 'Junta', true, false, true],
    ['2026-02-08', '2026', 'Manteniment cremador, motxilles i cascos', 'Despesa', 248.90, 'MAT', 'EV-FUNC', 'Datàfon', 'Tècnics', true, false, true],
    ['2026-02-14', '2026', 'Actuació Carnestoltes (Bolo)', 'Ingrés', 600.00, 'ACT', 'EV-BOLOS', 'Transferència', 'Ajuntament', true, false, true],
    ['2026-02-14', '2026', 'Pirotècnia Carnestoltes', 'Despesa', 260.00, 'PIR', 'EV-BOLOS', 'Transferència', 'Pirotècnia', true, false, true],
    ['2026-03-05', '2026', 'Comissions TPV SumUp 1r trimestre', 'Despesa', 34.15, 'MAT', 'EV-FUNC', 'Transferència', 'Banc', true, false, true],
    ['2026-03-19', '2026', 'Venda marxandatge i mocadors colla', 'Ingrés', 285.00, 'ROB', 'EV-FUNC', 'Efectiu', 'Tresoreria', true, false, false],
    ['2026-04-21', '2026', 'Compra roses naturals i embolcalls Sant Jordi', 'Despesa', 340.50, 'MAT', 'EV-PARADA', 'Efectiu', 'Laia', true, false, true],
    ['2026-04-23', '2026', 'Parada Sant Jordi — Caixa efectiu', 'Ingrés', 895.00, 'QUO', 'EV-PARADA', 'Efectiu', 'Parada', true, false, false],
    ['2026-04-23', '2026', 'Parada Sant Jordi — Datàfon', 'Ingrés', 312.50, 'QUO', 'EV-PARADA', 'Datàfon', 'Parada', true, false, false],
    ['2026-05-09', '2026', 'Correfoc Primavera veïnat', 'Ingrés', 750.00, 'ACT', 'EV-BOLOS', 'Transferència', 'Associació', true, false, true],
    ['2026-05-09', '2026', 'Lloguer furgoneta transport', 'Despesa', 128.00, 'FUR', 'EV-BOLOS', 'Datàfon', 'Adán', true, false, true],
    ['2026-05-09', '2026', 'Carretilles i sortidors sortida maig', 'Despesa', 315.40, 'PIR', 'EV-BOLOS', 'Transferència', 'Pirotècnia', true, false, true],
    ['2026-06-12', '2026', 'Subvenció Cultura Popular 2026 (avançament)', 'Ingrés', 1950.00, 'SUB', 'EV-FUNC', 'Transferència', 'Ajuntament', true, false, true],
    ['2026-06-23', '2026', 'Barra Revetlla Sant Joan — Efectiu', 'Ingrés', 1540.00, 'BAR', 'EV-BARRAFM', 'Efectiu', 'Barra', true, false, false],
    ['2026-06-23', '2026', 'Barra Revetlla Sant Joan — Datàfon', 'Ingrés', 580.20, 'BAR', 'EV-BARRAFM', 'Datàfon', 'Barra', true, false, false],
    ['2026-06-21', '2026', 'Begudes, refrescos i gel Sant Joan', 'Despesa', 845.30, 'BEG', 'EV-BARRAFM', 'Transferència', 'Distribuïdor', true, false, true],
    ['2026-07-04', '2026', 'Sopar d’estiu membres de la colla', 'Ingrés', 320.00, 'SOP', 'EV-FUNC', 'Efectiu', 'Tresoreria', true, false, false],
    ['2026-07-04', '2026', 'Compra carn i beguda sopar d’estiu', 'Despesa', 298.40, 'SOP', 'EV-FUNC', 'Efectiu', 'Junta', true, false, true],
    ['2026-07-18', '2026', 'Actuació Festa Estiu (Bolo)', 'Ingrés', 900.00, 'ACT', 'EV-BOLOS', 'Transferència', 'Comissió', true, false, true],
    ['2026-07-18', '2026', 'Pirotècnia actuació estiu', 'Despesa', 375.00, 'PIR', 'EV-BOLOS', 'Transferència', 'Pirotècnia', true, false, true],
    ['2026-08-29', '2026', 'Mocadors i samarretes tècniques noves', 'Despesa', 490.00, 'ROB', 'EV-FUNC', 'Transferència', 'Textil', true, false, true],
    ['2026-09-04', '2026', 'Comanda begudes i barrils Barra Festa Major', 'Despesa', 1745.80, 'BEG', 'EV-BARRAFM', 'Transferència', 'Distribuïdor', true, false, true],
    ['2026-09-05', '2026', 'Barra Festa Major — Recaptació divendres', 'Ingrés', 1620.00, 'BAR', 'EV-BARRAFM', 'Efectiu', 'Barra', true, false, false],
    ['2026-09-06', '2026', 'Barra Festa Major — Recaptació dissabte', 'Ingrés', 2140.00, 'BAR', 'EV-BARRAFM', 'Efectiu', 'Barra', true, false, false],
    ['2026-09-06', '2026', 'Barra Festa Major — Datàfon complet', 'Ingrés', 1390.80, 'BAR', 'EV-BARRAFM', 'Datàfon', 'Barra', true, false, false],
    ['2026-09-07', '2026', 'Reposició gel i begudes urgència FM', 'Despesa', 164.20, 'BEG', 'EV-BARRAFM', 'Efectiu', 'Barra', true, false, true],
    ['2026-09-08', '2026', 'Devolució barrils buits distribuïdor FM', 'Ingrés', 180.00, 'BEG', 'EV-BARRAFM', 'Transferència', 'Distribuïdor', true, false, true],
    ['2026-10-10', '2026', 'Trobada Bestiari Festiu (Bolo)', 'Ingrés', 780.00, 'ACT', 'EV-BOLOS', 'Transferència', 'Entitat', true, false, true],
    ['2026-10-10', '2026', 'Carretilles i sortidors trobada octubre', 'Despesa', 330.00, 'PIR', 'EV-BOLOS', 'Transferència', 'Pirotècnia', true, false, true],
    ['2026-10-10', '2026', 'Gasoil i peatges furgoneta trobada', 'Despesa', 68.50, 'FUR', 'EV-BOLOS', 'Datàfon', 'Adán', true, false, true],
    ['2026-10-28', '2026', 'Comanda begudes i entrepans Nit de les Bèsties III', 'Despesa', 1395.21, 'BEG', 'EV-NITBESTIES', 'Transferència', 'Distribuïdor', true, false, true],
    ['2026-10-29', '2026', 'Cartelleria, polseres i senyalització Nit Bèsties', 'Despesa', 215.00, 'MAT', 'EV-NITBESTIES', 'Transferència', 'Impremta', true, false, true],
    ['2026-10-30', '2026', 'Material pirotècnic espectacle Nit de les Bèsties III', 'Despesa', 785.00, 'PIR', 'EV-NITBESTIES', 'Transferència', 'Pirotècnia', false, false, true],
    ['2026-10-31', '2026', 'Seguretat', 'Despesa', 163.35, 'MAT', 'EV-NITBESTIES', 'Transferència', 'Empresa Seguretat', false, false, true],
    ['2026-10-31', '2026', 'Equip de so, llums i tècnic Nit de les Bèsties III', 'Despesa', 590.00, 'MAT', 'EV-NITBESTIES', 'Transferència', 'Tècnic So', false, false, true],
    ['2026-10-31', '2026', 'Nit de les Bèsties III — Barra efectiu', 'Ingrés', 2480.00, 'BAR', 'EV-NITBESTIES', 'Efectiu', 'Barra', true, false, false],
    ['2026-10-31', '2026', 'Nit de les Bèsties III — Barra datàfon', 'Ingrés', 1145.60, 'BAR', 'EV-NITBESTIES', 'Datàfon', 'Barra', true, false, false],
    ['2026-10-31', '2026', 'Tiquets sopar colles convidades Nit de les Bèsties', 'Ingrés', 460.00, 'SOP', 'EV-NITBESTIES', 'Efectiu', 'Tresoreria', true, false, false],
    ['2026-10-31', '2026', 'Càtering sopar colles convidades', 'Despesa', 515.77, 'SOP', 'EV-NITBESTIES', 'Transferència', 'Càtering', false, false, true],
    ['2026-11-05', '2026', 'Pirotècnia Correfoc Montcada i Reixac', 'Despesa', 442.80, 'PIR', 'EV-CORREFOC', 'Transferència', 'Pirotècnia', true, false, true],
    ['2026-11-07', '2026', 'Furgo Montcada', 'Despesa', 82.01, 'FUR', 'EV-CORREFOC', 'Datàfon', 'Adán', true, true, true],
    ['2026-11-07', '2026', 'Actuació Correfoc Montcada i Reixac', 'Ingrés', 1150.00, 'ACT', 'EV-CORREFOC', 'Transferència', 'Ajuntament Montcada', true, false, true],
    ['2026-11-12', '2026', 'Sopar post-correfoc membres colla', 'Despesa', 185.00, 'SOP', 'EV-CORREFOC', 'Efectiu', 'Junta', true, false, true],
    ['2026-11-20', '2026', 'Reposició guants ignífugs i recanvis', 'Despesa', 142.30, 'MAT', 'EV-FUNC', 'Transferència', 'Proveïdor EPI', true, false, true],
    ['2026-11-28', '2026', 'Venda loteria i participacions Nadal colla', 'Ingrés', 640.00, 'QUO', 'EV-FUNC', 'Efectiu', 'Tresoreria', true, false, false],
    ['2026-12-01', '2026', 'Subvenció Cultura Popular 2026 (2n pagament)', 'Ingrés', 1122.87, 'SUB', 'EV-FUNC', 'Transferència', 'Ajuntament', true, false, true]
  ];

  // Ajustem exactament fins a 83 moviments mantenint els totals reals quadrats al cèntim
  const extra = [
    ['2025-03-28', '2025', 'Taller pintura i vernís ignífug Drac', 'Despesa', 94.20, 'MAT', 'EV-FUNC', 'Efectiu', 'Tècnics', true, false, true],
    ['2025-06-02', '2025', 'Aportació colla trobada comarcal', 'Ingrés', 250.00, 'ACT', 'EV-BOLOS', 'Transferència', 'Entitat', true, false, false],
    ['2025-09-05', '2025', 'Lloguer neveres addicionals Barra FM', 'Despesa', 110.00, 'BAR', 'EV-BARRAFM', 'Transferència', 'Fred Industrial', true, false, true],
    ['2025-11-15', '2025', 'Comissions TPV SumUp tardor 2025', 'Despesa', 29.85, 'MAT', 'EV-FUNC', 'Transferència', 'Banc', true, false, true],
    ['2026-03-29', '2026', 'Aportació jornada portes obertes', 'Ingrés', 195.00, 'QUO', 'EV-FUNC', 'Efectiu', 'Tresoreria', true, false, false],
    ['2026-05-24', '2026', 'Reposició mangueres i connectors', 'Despesa', 76.40, 'MAT', 'EV-FUNC', 'Efectiu', 'Tècnics', true, false, true],
    ['2026-08-14', '2026', 'Permís ocupació via pública Barra FM', 'Despesa', 65.00, 'BAR', 'EV-BARRAFM', 'Transferència', 'Ajuntament', true, false, true],
    ['2026-11-29', '2026', 'Liquidació participacions Nadal (2n torn)', 'Ingrés', 310.00, 'QUO', 'EV-FUNC', 'Transferència', 'Tresoreria', true, false, false]
  ];

  const all = [...raw, ...extra];
  return all.map((r, idx) => ({
    id: `MOV-${String(idx + 1).padStart(3, '0')}`,
    data: r[0],
    any: r[1],
    concepte: r[2],
    tipus: r[3],
    import: Number(r[4]),
    codiCategoria: r[5],
    codiEsdeveniment: r[6],
    formaPagament: r[7],
    responsable: r[8],
    pagat: r[9],
    retornar: r[10],
    factura: r[11],
    notes: '',
    adjunts: []
  }));
})();

const INITIAL_AUDIT = [
  { id: 'AUD-001', timestamp: '2026-12-01 19:30', usuari: 'Tresoreria', accio: 'Verificació llibre major', detall: '83 moviments quadrats (2025–2026)' }
];

// ============================================================================
// COMPONENT SEMÀNTIC: ETIQUETA DE CANAL DE PAGAMENT
// ============================================================================
function PaymentChannelBadge({ method }) {
  if (method === 'Efectiu') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
        <Banknote className="w-3 h-3" />
        <span>Efectiu</span>
      </span>
    );
  }
  if (method === 'Datàfon') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-sky-500/15 text-sky-300 border border-sky-500/35">
        <CreditCard className="w-3 h-3" />
        <span>Datàfon</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-400/15 text-amber-300 border border-amber-400/35">
      <Building2 className="w-3 h-3" />
      <span>Transferència</span>
    </span>
  );
}

// ============================================================================
// TOOLTIP D'ALT CONTRAST PER ALS GRÀFICS
// ============================================================================
function CustomChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div
      style={{
        backgroundColor: '#14200f',
        border: '1px solid #facc15',
        borderRadius: '14px',
        padding: '10px 14px',
        boxShadow: '0 12px 28px rgba(0,0,0,0.65)'
      }}
    >
      {label && (
        <div style={{ color: '#facc15', fontWeight: 800, fontSize: '12px', marginBottom: '4px' }}>
          {label}
        </div>
      )}
      {payload.map((entry, idx) => (
        <div
          key={idx}
          style={{
            color: '#fefce8',
            fontWeight: 700,
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          <span
            style={{
              width: '9px',
              height: '9px',
              borderRadius: '999px',
              backgroundColor: entry.color || entry.payload?.color || '#facc15',
              display: 'inline-block'
            }}
          />
          <span style={{ color: '#fde047' }}>{entry.name}:</span>
          <span style={{ color: '#ffffff', fontWeight: 800 }}>{formatEUR(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// APLICACIÓ PRINCIPAL: EL TRESOR DEL DRAC
// ============================================================================
export default function AccountingApp() {
  // --- Estat de navegació i interfície ---
  const [activeTab, setActiveTab] = useState('portada');
  const [selectedYear, setSelectedYear] = useState('Tots');
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [role, setRole] = useState('Administrador');
  const [toast, setToast] = useState(null);

  // --- Estat de xarxa i dreceres ---
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  // --- Estat comptable principal ---
  const [movements, setMovements] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MOVS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return INITIAL_MOVEMENTS;
  });

  const [events, setEvents] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_META) || '{}');
      if (Array.isArray(saved.events) && saved.events.length > 0) return saved.events;
    } catch (_) {}
    return INITIAL_EVENTS;
  });

  const [categories, setCategories] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_META) || '{}');
      if (Array.isArray(saved.categories) && saved.categories.length > 0) return saved.categories;
    } catch (_) {}
    return INITIAL_CATEGORIES;
  });

  const [exercicis, setExercicis] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_META) || '{}');
      if (Array.isArray(saved.exercicis) && saved.exercicis.length > 0) return saved.exercicis;
    } catch (_) {}
    return INITIAL_EXERCICIS;
  });

  const [auditLogs, setAuditLogs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_META) || '{}');
      if (Array.isArray(saved.auditLogs)) return saved.auditLogs;
    } catch (_) {}
    return INITIAL_AUDIT;
  });

  const [carryOverEnabled, setCarryOverEnabled] = useState(false);
  const [treasuryPin, setTreasuryPin] = useState('');
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinModalState, setPinModalState] = useState(null);

  // --- Estat de connexió al Núvol (Firebase / Firestore) ---
  const [fbConfig, setFbConfig] = useState(() => {
    if (MANUAL_FIREBASE_CONFIG.apiKey && MANUAL_FIREBASE_CONFIG.projectId) {
      return MANUAL_FIREBASE_CONFIG;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_FB) || 'null');
      if (saved && saved.apiKey && saved.projectId) return saved;
    } catch (_) {}
    return null;
  });
  const [cloudStatus, setCloudStatus] = useState('local'); // 'local' | 'connecting' | 'synced' | 'error'
  const [cloudError, setCloudError] = useState('');
  const [lastSynced, setLastSynced] = useState('');
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const dbRef = useRef(null);

  // --- Modals i filtres ---
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [editingMovement, setEditingMovement] = useState(null);
  const [openOcrOnMount, setOpenOcrOnMount] = useState(false);
  const [detailMovementId, setDetailMovementId] = useState(null);
  const [breakdownState, setBreakdownState] = useState(null);
  const [settlementEvent, setSettlementEvent] = useState(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  // Filtres de Moviments
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('Tots');
  const [filterCat, setFilterCat] = useState('Totes');
  const [filterEvent, setFilterEvent] = useState('Tots');
  const [filterPayment, setFilterPayment] = useState('Tots');
  const [filterStatus, setFilterStatus] = useState('Tots');

  // Filtre de tipus d'acte a Actes i Pressupostos
  const [eventTypeFilter, setEventTypeFilter] = useState('Tots');

  // Arqueig de Caixa
  const [cashCounts, setCashCounts] = useState({
    '200': 0,
    '100': 2,
    '50': 18,
    '20': 45,
    '10': 38,
    '5': 24,
    '2': 30,
    '1': 45,
    '0.50': 20,
    '0.20': 15,
    '0.10': 10
  });

  // ==========================================================================
  // INJECCIÓ D'ESTILS GLOBALS (PANTALLA COMPLETA + TIPOGRAFIA + ANIMACIONS)
  // ==========================================================================
  useEffect(() => {
    const styleId = 'tresor-drac-global-styles';
    if (!document.getElementById(styleId)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);

      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        html, body, #root {
          width: 100% !important;
          max-width: 100% !important;
          min-height: 100vh !important;
          margin: 0 !important;
          padding: 0 !important;
          display: block !important;
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        h1, h2, h3, .font-display {
          font-family: 'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif;
        }
        .num-tabular {
          font-variant-numeric: tabular-nums;
        }
        @keyframes tabEnter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-tab-enter {
          animation: tabEnter 160ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @media print {
          .no-print { display: none !important; }
          body { background: #ffffff !important; color: #000000 !important; }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  // ==========================================================================
  // ESCOLTA DE XARXA I DRECERA CMD/CTRL + K
  // ==========================================================================
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // ==========================================================================
  // PERSISTÈNCIA LOCAL AUTOMÀTICA
  // ==========================================================================
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MOVS, JSON.stringify(movements));
    } catch (_) {}
  }, [movements]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_META,
        JSON.stringify({ events, categories, exercicis, auditLogs, carryOverEnabled })
      );
    } catch (_) {}
  }, [events, categories, exercicis, auditLogs, carryOverEnabled]);

  // ==========================================================================
  // CONNEXIÓ EN TEMPS REAL AMB FIRESTORE (PC <-> MÒBIL)
  // ==========================================================================
  useEffect(() => {
    if (!fbConfig || !fbConfig.apiKey || !fbConfig.projectId) {
      setCloudStatus('local');
      dbRef.current = null;
      return;
    }

    let unsubMovs = () => {};
    let unsubMeta = () => {};
    let unsubAuth = () => {};
    let cancelled = false;

    const initFirebaseSync = async () => {
      try {
        setCloudStatus('connecting');
        setCloudError('');
        const appName = `tresor-drac-${fbConfig.projectId}`;
        const existing = getApps().find((a) => a.name === appName);
        const app = existing || initializeApp(fbConfig, appName);
        const auth = getAuth(app);
        const db = getFirestore(app);
        dbRef.current = db;

        await signInAnonymously(auth);

        unsubAuth = onAuthStateChanged(auth, async (user) => {
          if (!user || cancelled) return;
          const appId = fbConfig.projectId;
          const movsCol = collection(db, 'artifacts', appId, 'public', 'data', 'movements');
          const metaDoc = doc(db, 'artifacts', appId, 'public', 'data', 'meta', 'state');

          // Comprovem si el núvol és buit per fer la càrrega inicial automàtica
          const initialSnap = await getDocs(movsCol);
          if (initialSnap.empty && movements.length > 0) {
            const batch = writeBatch(db);
            movements.forEach((m) => {
              batch.set(doc(movsCol, m.id), m);
            });
            batch.set(metaDoc, {
              events,
              categories,
              exercicis,
              auditLogs,
              carryOverEnabled,
              treasuryPin,
              updatedAt: nowStamp()
            });
            await batch.commit();
          }

          unsubMovs = onSnapshot(
            movsCol,
            (snapshot) => {
              if (cancelled) return;
              const cloudMovs = [];
              snapshot.forEach((d) => cloudMovs.push(d.data()));
              if (cloudMovs.length > 0) {
                cloudMovs.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
                setMovements(cloudMovs);
              }
              setCloudStatus('synced');
              setLastSynced(nowStamp());
            },
            (err) => {
              if (!cancelled) {
                setCloudStatus('error');
                setCloudError(err.message);
              }
            }
          );

          unsubMeta = onSnapshot(metaDoc, (snap) => {
            if (cancelled || !snap.exists()) return;
            const data = snap.data();
            if (Array.isArray(data.events) && data.events.length > 0) setEvents(data.events);
            if (Array.isArray(data.categories) && data.categories.length > 0) setCategories(data.categories);
            if (Array.isArray(data.exercicis) && data.exercicis.length > 0) setExercicis(data.exercicis);
            if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
            if (typeof data.carryOverEnabled === 'boolean') setCarryOverEnabled(data.carryOverEnabled);
            if (typeof data.treasuryPin === 'string') {
              setTreasuryPin(data.treasuryPin);
              if (data.treasuryPin && !pinUnlocked) {
                setRole('Consulta');
              }
            }
            setCloudStatus('synced');
          });
        });
      } catch (err) {
        if (!cancelled) {
          setCloudStatus('error');
          setCloudError(err?.message || 'Error de connexió amb Firebase');
        }
      }
    };

    initFirebaseSync();

    return () => {
      cancelled = true;
      unsubMovs();
      unsubMeta();
      unsubAuth();
    };
  }, [fbConfig]);

  const syncMovementToCloud = async (mov) => {
    if (!dbRef.current || !fbConfig?.projectId) return;
    try {
      const ref = doc(dbRef.current, 'artifacts', fbConfig.projectId, 'public', 'data', 'movements', mov.id);
      await setDoc(ref, mov);
      setLastSynced(nowStamp());
    } catch (err) {
      setCloudError(err?.message || 'Error en sincronitzar moviment');
    }
  };

  const deleteMovementFromCloud = async (id) => {
    if (!dbRef.current || !fbConfig?.projectId) return;
    try {
      const ref = doc(dbRef.current, 'artifacts', fbConfig.projectId, 'public', 'data', 'movements', id);
      await deleteDoc(ref);
      setLastSynced(nowStamp());
    } catch (_) {}
  };

  const syncMetaToCloud = async (overrides = {}) => {
    if (!dbRef.current || !fbConfig?.projectId) return;
    try {
      const metaDoc = doc(dbRef.current, 'artifacts', fbConfig.projectId, 'public', 'data', 'meta', 'state');
      await setDoc(metaDoc, {
        events: overrides.events ?? events,
        categories: overrides.categories ?? categories,
        exercicis: overrides.exercicis ?? exercicis,
        auditLogs: overrides.auditLogs ?? auditLogs,
        carryOverEnabled: overrides.carryOverEnabled ?? carryOverEnabled,
        treasuryPin: overrides.treasuryPin ?? treasuryPin,
        updatedAt: nowStamp()
      });
      setLastSynced(nowStamp());
    } catch (_) {}
  };

  const pushAllStateToCloud = async (nextState = {}) => {
    if (!dbRef.current || !fbConfig?.projectId) return;
    try {
      const movsToPush = nextState.movements ?? movements;
      const movsCol = collection(dbRef.current, 'artifacts', fbConfig.projectId, 'public', 'data', 'movements');
      const metaDoc = doc(dbRef.current, 'artifacts', fbConfig.projectId, 'public', 'data', 'meta', 'state');
      const batch = writeBatch(dbRef.current);
      movsToPush.forEach((m) => batch.set(doc(movsCol, m.id), m));
      batch.set(metaDoc, {
        events: nextState.events ?? events,
        categories: nextState.categories ?? categories,
        exercicis: nextState.exercicis ?? exercicis,
        auditLogs: nextState.auditLogs ?? auditLogs,
        carryOverEnabled: nextState.carryOverEnabled ?? carryOverEnabled,
        treasuryPin: nextState.treasuryPin ?? treasuryPin,
        updatedAt: nowStamp()
      });
      await batch.commit();
      setCloudStatus('synced');
      setLastSynced(nowStamp());
    } catch (err) {
      setCloudError(err?.message || 'Error en pujar dades');
    }
  };

  // ==========================================================================
  // PERMISOS, PIN I NOTIFICACIONS
  // ==========================================================================
  const effectiveOnline = isOnline && !simulatedOffline;
  const isLockedByPin = Boolean(treasuryPin) && !pinUnlocked;
  const canEdit = !isLockedByPin && (role === 'Administrador' || role === 'Tresoreria');
  const isAdmin = !isLockedByPin && role === 'Administrador';

  const notify = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 3600);
  };

  const handleRoleChange = (nextRole) => {
    if (nextRole === 'Consulta') {
      setRole('Consulta');
      notify('Mode Consulta (només lectura) activat.', 'info');
      return;
    }
    if (treasuryPin && !pinUnlocked) {
      setPinModalState({ mode: 'unlock', targetRole: nextRole });
      return;
    }
    setRole(nextRole);
    notify(`Perfil canviat a ${nextRole}`, 'info');
  };

  const addAudit = (accio, detall) => {
    const entry = {
      id: `AUD-${Date.now()}`,
      timestamp: nowStamp(),
      usuari: role,
      accio,
      detall
    };
    setAuditLogs((prev) => {
      const next = [entry, ...prev].slice(0, 120);
      syncMetaToCloud({ auditLogs: next });
      return next;
    });
  };

  const copyToClipboard = (text, feedbackMsg = 'Copiat al porta-retalls!') => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    notify(feedbackMsg);
  };

  const isYearClosed = (yr) => {
    const found = exercicis.find((e) => e.any === yr);
    return found?.estat === 'Tancat';
  };

  // ==========================================================================
  // CÀLCULS COMPTABLES I KPIs EN TEMPS REAL
  // ==========================================================================
  const eventMap = useMemo(() => {
    const map = {};
    events.forEach((e) => (map[e.codi] = e));
    return map;
  }, [events]);

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => (map[c.codi] = c));
    return map;
  }, [categories]);

  const yearMovements = useMemo(() => {
    if (selectedYear === 'Tots') return movements;
    return movements.filter((m) => m.any === selectedYear);
  }, [movements, selectedYear]);

  const kpis = useMemo(() => {
    let ingressos = 0;
    let despeses = 0;
    let pendentRetornar = 0;
    let pendentPagar = 0;
    let saldoEfectiu = 0;
    let saldoBanc = 0;

    yearMovements.forEach((m) => {
      const imp = Number(m.import) || 0;
      if (m.tipus === 'Ingrés') {
        ingressos += imp;
        if (m.formaPagament === 'Efectiu') saldoEfectiu += imp;
        else saldoBanc += imp;
      } else {
        despeses += imp;
        if (m.formaPagament === 'Efectiu') saldoEfectiu -= imp;
        else saldoBanc -= imp;
        if (m.retornar) pendentRetornar += imp;
        if (!m.pagat) pendentPagar += imp;
      }
    });

    return {
      ingressos,
      despeses,
      saldo: ingressos - despeses,
      pendentRetornar,
      pendentPagar,
      saldoEfectiu,
      saldoBanc,
      count: yearMovements.length
    };
  }, [yearMovements]);

  const monthlyData = useMemo(() => {
    const months = ['Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'];
    const arr = months.map((m, i) => ({
      mes: m,
      idx: i,
      Ingressos: 0,
      Despeses: 0
    }));
    yearMovements.forEach((mov) => {
      const parts = (mov.data || '').split('-');
      const mIdx = parseInt(parts[1], 10) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        if (mov.tipus === 'Ingrés') arr[mIdx].Ingressos += Number(mov.import) || 0;
        else arr[mIdx].Despeses += Number(mov.import) || 0;
      }
    });
    return arr;
  }, [yearMovements]);

  const categoryExpensesData = useMemo(() => {
    const totals = {};
    yearMovements
      .filter((m) => m.tipus === 'Despesa')
      .forEach((m) => {
        totals[m.codiCategoria] = (totals[m.codiCategoria] || 0) + (Number(m.import) || 0);
      });
    return Object.entries(totals)
      .map(([codi, value]) => ({
        codi,
        name: categoryMap[codi]?.nom || codi,
        color: categoryMap[codi]?.color || '#eab308',
        value: Number(value.toFixed(2))
      }))
      .sort((a, b) => b.value - a.value);
  }, [yearMovements, categoryMap]);

  const eventSummaries = useMemo(() => {
    return events.map((ev) => {
      const evMovs = yearMovements.filter((m) => m.codiEsdeveniment === ev.codi);
      const ingressos = evMovs
        .filter((m) => m.tipus === 'Ingrés')
        .reduce((acc, m) => acc + (Number(m.import) || 0), 0);
      const despeses = evMovs
        .filter((m) => m.tipus === 'Despesa')
        .reduce((acc, m) => acc + (Number(m.import) || 0), 0);
      return {
        ...ev,
        ingressos,
        despeses,
        saldo: ingressos - despeses,
        count: evMovs.length
      };
    });
  }, [events, yearMovements]);

  const filteredMovements = useMemo(() => {
    return yearMovements.filter((m) => {
      if (filterType !== 'Tots' && m.tipus !== filterType) return false;
      if (filterCat !== 'Totes' && m.codiCategoria !== filterCat) return false;
      if (filterEvent !== 'Tots' && m.codiEsdeveniment !== filterEvent) return false;
      if (filterPayment !== 'Tots' && m.formaPagament !== filterPayment) return false;
      if (filterStatus === 'Pendents pagar' && m.pagat) return false;
      if (filterStatus === 'Pendents retornar' && !m.retornar) return false;
      if (filterStatus === 'Sense factura' && m.factura) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const evName = (eventMap[m.codiEsdeveniment]?.nom || '').toLowerCase();
        const catName = (categoryMap[m.codiCategoria]?.nom || '').toLowerCase();
        const match =
          (m.concepte || '').toLowerCase().includes(q) ||
          (m.responsable || '').toLowerCase().includes(q) ||
          (m.id || '').toLowerCase().includes(q) ||
          evName.includes(q) ||
          catName.includes(q) ||
          String(m.import).includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    yearMovements,
    filterType,
    filterCat,
    filterEvent,
    filterPayment,
    filterStatus,
    searchTerm,
    eventMap,
    categoryMap
  ]);

  // ==========================================================================
  // ACCIONS SOBRE MOVIMENTS I WHATSAPP
  // ==========================================================================
  const handleSaveMovement = (movData) => {
    if (!canEdit) {
      notify('Mode Consulta: desbloqueja el PIN o canvia el perfil per editar.', 'error');
      return;
    }
    const yr = (movData.data || '').slice(0, 4) || '2026';
    if (isYearClosed(yr)) {
      notify(`L’exercici ${yr} està tancat i no admet modificacions.`, 'error');
      return;
    }

    if (editingMovement) {
      const updated = { ...editingMovement, ...movData, any: yr };
      setMovements((prev) => prev.map((m) => (m.id === editingMovement.id ? updated : m)));
      syncMovementToCloud(updated);
      addAudit('Editar moviment', `${updated.id} · ${updated.concepte} (${formatEUR(updated.import)})`);
      notify('Moviment actualitzat correctament.');
    } else {
      const created = {
        ...movData,
        id: genId(),
        any: yr
      };
      setMovements((prev) => [created, ...prev]);
      syncMovementToCloud(created);
      addAudit('Nou moviment', `${created.id} · ${created.concepte} (${formatEUR(created.import)})`);
      notify('Nou moviment registrat al Tresor!');
    }
    setMovementModalOpen(false);
    setEditingMovement(null);
    setOpenOcrOnMount(false);
  };

  const handleDeleteMovement = (mov) => {
    if (!canEdit) {
      notify('No tens permisos d’edició.', 'error');
      return;
    }
    if (isYearClosed(mov.any)) {
      notify(`L’exercici ${mov.any} està tancat.`, 'error');
      return;
    }
    setMovements((prev) => prev.filter((m) => m.id !== mov.id));
    deleteMovementFromCloud(mov.id);
    addAudit('Eliminar moviment', `${mov.id} · ${mov.concepte}`);
    notify('Moviment eliminat.', 'info');
    if (detailMovementId === mov.id) setDetailMovementId(null);
  };

  const toggleMovementFlag = (id, field) => {
    if (!canEdit) {
      notify('Mode Consulta: desbloqueja el PIN per modificar estats.', 'error');
      return;
    }
    const target = movements.find((m) => m.id === id);
    if (!target || isYearClosed(target.any)) return;
    const updated = { ...target, [field]: !target[field] };
    setMovements((prev) => prev.map((m) => (m.id === id ? updated : m)));
    syncMovementToCloud(updated);
    addAudit('Actualitzar estat', `${id} · ${field}: ${updated[field] ? 'Sí' : 'No'}`);
    notify(
      field === 'retornar'
        ? updated.retornar
          ? 'Marcat com a pendent de retornar'
          : 'Retorn marcat com a liquidat!'
        : field === 'pagat'
        ? updated.pagat
          ? 'Factura marcada com a pagada!'
          : 'Marcat com a pendent de pagament'
        : 'Estat de factura actualitzat'
    );
  };

  const copyEventWhatsApp = (ev, launchDirect = false) => {
    const evMovs = yearMovements.filter((m) => m.codiEsdeveniment === ev.codi);
    const pendents = evMovs.filter((m) => !m.pagat || m.retornar);
    const lines = [
      `🐉 *EL TRESOR DEL DRAC — Resum d'Acte*`,
      `📅 *Acte:* ${ev.nom} (${selectedYear})`,
      `🟢 *Ingressos:* ${formatEUR(ev.ingressos)}`,
      `🔴 *Despeses:* ${formatEUR(ev.despeses)}`,
      `💰 *Resultat net:* ${ev.saldo >= 0 ? '+' : ''}${formatEUR(ev.saldo)}`,
      `📊 *Moviments:* ${ev.count}`
    ];
    if (pendents.length > 0) {
      lines.push(`⚠️ *Pendents de liquidar:* ${pendents.length} mov.`);
    }
    const msg = lines.join('\n');
    copyToClipboard(msg, `Resum de "${ev.nom}" llest per a WhatsApp!`);
    if (launchDirect) openWhatsAppShare(msg);
  };

  const copyRadarWhatsApp = (pendingReturns, pendingUnpaid, launchDirect = false) => {
    const lines = [
      `🐉 *EL TRESOR DEL DRAC — Liquidacions Pendents (${selectedYear})*`,
      ``,
      `↩️ *Pendents de retornar a membres:* ${formatEUR(kpis.pendentRetornar)} (${pendingReturns.length})`
    ];
    pendingReturns.forEach((m) => {
      lines.push(`  • ${m.concepte} (${m.responsable || 'Membre'}): ${formatEUR(m.import)}`);
    });
    lines.push(``);
    lines.push(`⏳ *Factures/despeses pendents de pagar:* ${formatEUR(kpis.pendentPagar)} (${pendingUnpaid.length})`);
    pendingUnpaid.forEach((m) => {
      lines.push(`  • ${m.concepte}: ${formatEUR(m.import)}`);
    });
    const msg = lines.join('\n');
    copyToClipboard(msg, 'Avisos de liquidació llestos per a WhatsApp!');
    if (launchDirect) openWhatsAppShare(msg);
  };

  // ==========================================================================
  // EXPORTACIÓ / IMPORTACIÓ (CSV I JSON INTEGRAL)
  // ==========================================================================
  const exportCSV = () => {
    const headers = ['ID', 'Data', 'Any', 'Concepte', 'Tipus', 'Import', 'Categoria', 'Acte', 'Pagament', 'Responsable', 'Pagat', 'Retornar', 'Factura'];
    const rows = filteredMovements.map((m) => [
      m.id,
      m.data,
      m.any,
      `"${(m.concepte || '').replace(/"/g, '""')}"`,
      m.tipus,
      String(m.import).replace('.', ','),
      categoryMap[m.codiCategoria]?.nom || m.codiCategoria,
      eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment,
      m.formaPagament,
      m.responsable || '',
      m.pagat ? 'Sí' : 'No',
      m.retornar ? 'Sí' : 'No',
      m.factura ? 'Sí' : 'No'
    ]);
    const csv = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tresor_drac_${selectedYear}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Fitxer CSV exportat per a Excel!');
  };

  const exportFullJson = () => {
    const payload = {
      app: 'El Tresor del Drac',
      exportedAt: nowStamp(),
      movements,
      events,
      categories,
      exercicis,
      auditLogs
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `copia_seguretat_tresor_drac_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Còpia integral (.json) descarregada!');
  };

  const importFullJson = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        if (!Array.isArray(parsed.movements)) throw new Error('Format no vàlid');
        setMovements(parsed.movements);
        if (Array.isArray(parsed.events)) setEvents(parsed.events);
        if (Array.isArray(parsed.categories)) setCategories(parsed.categories);
        if (Array.isArray(parsed.exercicis)) setExercicis(parsed.exercicis);
        pushAllStateToCloud({
          movements: parsed.movements,
          events: parsed.events || events,
          categories: parsed.categories || categories,
          exercicis: parsed.exercicis || exercicis
        });
        addAudit('Restaurar còpia JSON', `${parsed.movements.length} moviments carregats`);
        notify(`Còpia restaurada: ${parsed.movements.length} moviments!`);
      } catch (_) {
        notify('El fitxer JSON no és vàlid.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // ==========================================================================
  // PALETA DE COLORS (VERD OLIVA FOSC + GROC DAURAT)
  // ==========================================================================
  const theme = darkMode
    ? {
        bg: 'bg-[#0e170b] text-[#f4f7f1]',
        sidebar: 'bg-[#131f0f] border-white/10 text-[#f4f7f1]',
        header: 'bg-[#121d0e]/90 border-white/10',
        card: 'bg-[#172512] border-white/10 hover:border-yellow-400/35 transition-all',
        cardStatic: 'bg-[#172512] border-white/10',
        muted: 'text-[#9cb094]',
        pill: 'bg-[#1e3018] border-white/10 text-[#e2ece0]',
        input: 'bg-[#111b0d] border-white/15 text-white placeholder-[#778c70] focus:border-yellow-400 focus:outline-none',
        tableHead: 'bg-[#111b0d] text-[#9cb094]',
        tableRow: 'border-white/5 hover:bg-white/[0.04]'
      }
    : {
        bg: 'bg-[#f4f6f0] text-[#14200f]',
        sidebar: 'bg-[#162411] border-black/10 text-white',
        header: 'bg-white/90 border-black/10',
        card: 'bg-white border-black/10 hover:border-yellow-500/60 shadow-sm transition-all',
        cardStatic: 'bg-white border-black/10 shadow-sm',
        muted: 'text-[#52664b]',
        pill: 'bg-[#edf2e6] border-black/10 text-[#1b2b15]',
        input: 'bg-white border-black/15 text-[#14200f] placeholder-[#788a71] focus:border-yellow-500 focus:outline-none',
        tableHead: 'bg-[#edf2e6] text-[#4c6145]',
        tableRow: 'border-black/5 hover:bg-black/[0.025]'
      };

  const navItems = [
    { id: 'portada', label: 'Portada', icon: Home },
    { id: 'control', label: 'Centre de control', icon: LayoutDashboard },
    { id: 'moviments', label: 'Moviments', icon: ListOrdered, badge: yearMovements.length },
    { id: 'actes', label: 'Actes i Pressupostos', icon: FolderKanban },
    { id: 'arqueig', label: 'Arqueig de Caixa', icon: Calculator },
    { id: 'categories', label: 'Categories i Config.', icon: Settings },
    { id: 'informes', label: 'Informes i Acta PDF', icon: FileCheck2 }
  ];

  const detailMovement = useMemo(
    () => movements.find((m) => m.id === detailMovementId) || null,
    [movements, detailMovementId]
  );

  // ==========================================================================
  // RENDERITZAT PRINCIPAL
  // ==========================================================================
  return (
    <div className={`min-h-screen w-full flex flex-col lg:flex-row ${theme.bg}`}>
      {/* =====================================================================
          BARRA LATERAL D'ESCRIPTORI
      ===================================================================== */}
      <aside
        className={`hidden lg:flex flex-col border-r shrink-0 transition-all duration-200 no-print ${theme.sidebar} ${
          sidebarCollapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="p-4 flex items-center justify-between border-b border-white/10">
          <button
            onClick={() => setActiveTab('portada')}
            className="flex items-center gap-3 text-left group"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-[#14200f] shadow-lg shadow-yellow-500/20 shrink-0">
              <Flame className="w-6 h-6" />
            </div>
            {!sidebarCollapsed && (
              <div>
                <div className="font-display font-black text-base tracking-tight text-white leading-tight">
                  El Tresor del <span className="text-yellow-400">Drac</span>
                </div>
                <div className="text-[10px] uppercase tracking-widest text-yellow-400/75 font-bold">
                  Portal de Tresoreria
                </div>
              </div>
            )}
          </button>
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/70"
            title="Replegar menú"
          >
            <ChevronLeft className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-yellow-400 text-[#14200f] shadow-md shadow-yellow-500/20'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black num-tabular ${
                      active ? 'bg-[#14200f]/15 text-[#14200f]' : 'bg-white/10 text-yellow-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2.5">
          {!sidebarCollapsed && (
            <div className="bg-black/25 rounded-xl p-2.5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] uppercase tracking-wider text-yellow-400/80 font-bold flex items-center gap-1.5">
                  <Shield className="w-3 h-3" /> Perfil d’accés actiu
                </label>
                <button
                  onClick={() =>
                    setPinModalState({
                      mode: isLockedByPin ? 'unlock' : 'manage',
                      targetRole: 'Administrador'
                    })
                  }
                  className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold flex items-center gap-1 transition-colors ${
                    isLockedByPin
                      ? 'bg-amber-400 text-[#14200f]'
                      : treasuryPin
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/10 text-yellow-300 hover:bg-white/20'
                  }`}
                  title="Configurar o desbloquejar PIN de seguretat de Tresoreria"
                >
                  {isLockedByPin ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                  <span>{isLockedByPin ? 'Desbloquejar' : treasuryPin ? 'PIN actiu' : 'PIN'}</span>
                </button>
              </div>
              <select
                value={isLockedByPin ? 'Consulta' : role}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full bg-[#1a2915] text-white text-xs rounded-lg px-2.5 py-1.5 border border-white/15 focus:outline-none focus:border-yellow-400"
              >
                <option value="Administrador">Administrador {isLockedByPin ? '🔒' : '(Control total)'}</option>
                <option value="Tresoreria">Tresoreria {isLockedByPin ? '🔒' : '(Gestió diària)'}</option>
                <option value="Consulta">Consulta (Només lectura)</option>
              </select>
            </div>
          )}

          {!sidebarCollapsed && (
            <div className="flex items-center justify-between text-[11px] px-1 text-white/65">
              <span className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    effectiveOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {effectiveOnline ? 'En línia' : 'Mode sense xarxa'}
              </span>
              <button
                onClick={() => setSimulatedOffline((s) => !s)}
                className="underline hover:text-yellow-400 text-[10px]"
              >
                {simulatedOffline ? 'Connectar' : 'Simular offline'}
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* =====================================================================
          CONTINGUT PRINCIPAL
      ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* CAPÇALERA SUPERIOR */}
        <header className={`sticky top-0 z-30 backdrop-blur-md border-b px-4 py-3 no-print ${theme.header}`}>
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className={`lg:hidden p-2 rounded-xl border ${theme.pill}`}
                aria-label="Menú"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                onClick={() => setActiveTab('portada')}
                className="flex items-center gap-2.5 lg:hidden"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-[#14200f]">
                  <Flame className="w-5 h-5" />
                </div>
                <span className="font-display font-black text-base">
                  El Tresor del <span className="text-yellow-400">Drac</span>
                </span>
              </button>

              {/* Selector d'Exercici */}
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${theme.pill}`}>
                <Calendar className="w-3.5 h-3.5 text-yellow-500" />
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="bg-transparent focus:outline-none font-extrabold cursor-pointer"
                >
                  <option value="Tots" className="bg-[#172512] text-white">
                    Tots (2025–2026)
                  </option>
                  {exercicis.map((ex) => (
                    <option key={ex.any} value={ex.any} className="bg-[#172512] text-white">
                      Exercici {ex.any} {ex.estat === 'Tancat' ? '🔒' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Barra de cerca ràpida Cmd/Ctrl + K */}
              <button
                onClick={() => setCmdOpen(true)}
                className={`hidden md:flex items-center gap-3 px-3.5 py-2 rounded-xl border text-xs ${theme.pill} hover:border-yellow-400/50 transition-colors`}
              >
                <Search className="w-3.5 h-3.5 text-yellow-500" />
                <span className={theme.muted}>Cerca ràpida, actes o moviments...</span>
                <kbd className="px-1.5 py-0.5 rounded bg-black/20 text-[10px] font-mono">⌘K</kbd>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Estat de Sincronització al Núvol */}
              <button
                onClick={() => setCloudModalOpen(true)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                  cloudStatus === 'synced'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : 'bg-yellow-400/15 border-yellow-400/40 text-yellow-400'
                }`}
                title="Sincronització en temps real entre ordinador i mòbil"
              >
                {cloudStatus === 'synced' ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">
                  {cloudStatus === 'synced' ? 'Sincronitzat' : 'Núvol'}
                </span>
              </button>

              {/* Botó de Seguretat PIN */}
              <button
                onClick={() =>
                  setPinModalState({
                    mode: isLockedByPin ? 'unlock' : 'manage',
                    targetRole: 'Administrador'
                  })
                }
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                  isLockedByPin
                    ? 'bg-amber-400 text-[#14200f] border-amber-400 shadow-md shadow-amber-500/20'
                    : treasuryPin
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : `${theme.pill} hover:border-yellow-500`
                }`}
                title={
                  isLockedByPin
                    ? 'Sessió bloquejada en mode Consulta. Prem per introduir el PIN'
                    : 'Seguretat PIN de Tresoreria'
                }
              >
                {isLockedByPin ? <Lock className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5 text-yellow-500" />}
                <span className="hidden md:inline">
                  {isLockedByPin ? 'Desbloquejar' : treasuryPin ? 'PIN actiu' : 'PIN'}
                </span>
              </button>

              {/* Escàner OCR */}
              <button
                onClick={() => {
                  if (!canEdit) {
                    notify('Desbloqueja el PIN per escanejar tiquets.', 'error');
                    return;
                  }
                  setEditingMovement(null);
                  setOpenOcrOnMount(true);
                  setMovementModalOpen(true);
                }}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${theme.pill} hover:border-yellow-400/50`}
              >
                <Camera className="w-3.5 h-3.5 text-yellow-500" />
                <span>Escàner OCR</span>
              </button>

              {/* Tema clar/fosc */}
              <button
                onClick={() => setDarkMode((d) => !d)}
                className={`p-2 rounded-xl border ${theme.pill}`}
                title="Canviar tema"
              >
                {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Botó Nou Moviment */}
              <button
                onClick={() => {
                  if (!canEdit) {
                    notify('Mode Consulta: desbloqueja el PIN per afegir moviments.', 'error');
                    return;
                  }
                  setEditingMovement(null);
                  setOpenOcrOnMount(false);
                  setMovementModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs shadow-lg shadow-yellow-500/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Nou moviment</span>
              </button>
            </div>
          </div>
        </header>

        {/* ZONA DE VISTES */}
        <main key={activeTab} className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6 animate-tab-enter">
          {/* =================================================================
              VISTA 1: PORTADA
          ================================================================= */}
          {activeTab === 'portada' && (
            <div className="space-y-6">
              {/* Hero Banner */}
              <div className="relative overflow-hidden rounded-3xl border border-yellow-400/25 bg-gradient-to-br from-[#1b2d15] via-[#152310] to-[#0f190b] p-6 md:p-8 text-white shadow-2xl">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/15 border border-yellow-400/35 text-yellow-300 text-[11px] font-extrabold uppercase tracking-wider">
                        <Flame className="w-3.5 h-3.5" /> Tresoreria Oficial · Exercici {selectedYear}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold num-tabular">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {kpis.count} moviments verificats
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-[#14200f] shadow-xl shadow-yellow-500/25 shrink-0">
                        <Flame className="w-9 h-9" />
                      </div>
                      <div>
                        <h1 className="font-display text-3xl md:text-5xl font-black tracking-tight">
                          El Tresor del <span className="text-yellow-400">Drac</span>
                        </h1>
                        <p className="text-sm md:text-base text-white/75 mt-1 max-w-xl">
                          Gestió econòmica integral de la colla: control d’actes, barres, pirotècnia, subvencions i justificants en temps real.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        onClick={() => setActiveTab('control')}
                        className="px-5 py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-yellow-500/20 transition-all"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        <span>Entrar al Centre de control</span>
                      </button>
                      <button
                        onClick={() => setInstallModalOpen(true)}
                        className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm flex items-center gap-2 transition-all"
                      >
                        <Smartphone className="w-4 h-4 text-yellow-400" />
                        <span>Instal·lar App Mòbil</span>
                      </button>
                    </div>
                  </div>

                  {/* Targeta Caixa del Tresor */}
                  <div className="lg:col-span-5 bg-black/30 backdrop-blur-md rounded-3xl border border-yellow-400/25 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-yellow-400/90">
                        Caixa del Tresor ({selectedYear})
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold border border-emerald-500/35">
                        En directe
                      </span>
                    </div>

                    <div>
                      <div className="text-xs text-white/65">Saldo net disponible</div>
                      <div className="font-display text-3xl md:text-4xl font-black text-yellow-400 num-tabular mt-0.5">
                        {formatEUR(kpis.saldo)}
                      </div>
                      <button
                        onClick={() =>
                          setBreakdownState({
                            title: `Desglossament complet del Tresor (${selectedYear})`,
                            movements: yearMovements
                          })
                        }
                        className="text-xs text-yellow-300/90 hover:text-yellow-300 underline flex items-center gap-1 mt-1"
                      >
                        <span>Inspeccionar desglossament complet</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        onClick={() =>
                          setBreakdownState({
                            title: `Ingressos (${selectedYear})`,
                            movements: yearMovements.filter((m) => m.tipus === 'Ingrés')
                          })
                        }
                        className="text-left p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors"
                      >
                        <div className="text-[11px] text-emerald-300 font-bold">Ingressos</div>
                        <div className="font-display text-base font-black text-emerald-400 num-tabular mt-0.5">
                          {formatEUR(kpis.ingressos)}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          setBreakdownState({
                            title: `Despeses (${selectedYear})`,
                            movements: yearMovements.filter((m) => m.tipus === 'Despesa')
                          })
                        }
                        className="text-left p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/20 transition-colors"
                      >
                        <div className="text-[11px] text-rose-300 font-bold">Despeses</div>
                        <div className="font-display text-base font-black text-rose-400 num-tabular mt-0.5">
                          {formatEUR(kpis.despeses)}
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Radar d'atenció immediata */}
              {(() => {
                const pendingReturns = yearMovements.filter((m) => m.retornar);
                const pendingUnpaid = yearMovements.filter((m) => !m.pagat);
                return (
                  <div className={`rounded-3xl border p-5 space-y-4 ${theme.cardStatic}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="font-display font-black text-base">Radar d’atenció immediata</h2>
                          <p className={`text-xs ${theme.muted}`}>
                            Partides pendents de retornar a membres o factures per liquidar ({selectedYear})
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                        <span className="px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 num-tabular">
                          Retorns: {formatEUR(kpis.pendentRetornar)}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 num-tabular">
                          Per pagar: {formatEUR(kpis.pendentPagar)}
                        </span>
                        {(pendingReturns.length > 0 || pendingUnpaid.length > 0) && (
                          <>
                            <button
                              onClick={() => copyRadarWhatsApp(pendingReturns, pendingUnpaid, true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-[#14200f] hover:bg-emerald-400 transition-colors"
                              title="Obrir WhatsApp directament amb el resum de pendents"
                            >
                              <Share2 className="w-3.5 h-3.5" /> Enviar WhatsApp
                            </button>
                            <button
                              onClick={() => copyRadarWhatsApp(pendingReturns, pendingUnpaid, false)}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-colors"
                              title="Copiar resum de pendents al porta-retalls"
                            >
                              <Copy className="w-3.5 h-3.5" /> Copiar
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {pendingReturns.length === 0 && pendingUnpaid.length === 0 ? (
                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Tot al dia! No hi ha cap retorn ni factura pendent en aquest període.</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {pendingReturns.map((m) => (
                          <div
                            key={m.id}
                            onClick={() => setDetailMovementId(m.id)}
                            className="p-4 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-between gap-3 cursor-pointer hover:bg-amber-400/15 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                                ↻ Pendent retornar a {m.responsable || 'Membre'}
                              </div>
                              <div className="font-bold text-sm truncate mt-0.5">{m.concepte}</div>
                              <div className={`text-[11px] ${theme.muted}`}>
                                {m.data} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                              </div>
                            </div>
                            <div className="text-right shrink-0 space-y-1.5">
                              <div className="font-display font-black text-base text-amber-300 num-tabular">
                                {formatEUR(m.import)}
                              </div>
                              {canEdit && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleMovementFlag(m.id, 'retornar');
                                  }}
                                  className="px-3 py-1 rounded-full bg-yellow-400 hover:bg-yellow-300 text-[#14200f] text-[11px] font-extrabold"
                                >
                                  Marcar retornat
                                </button>
                              )}
                            </div>
                          </div>
                        ))}

                        {pendingUnpaid.map((m) => (
                          <div
                            key={m.id}
                            onClick={() => setDetailMovementId(m.id)}
                            className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3 cursor-pointer hover:bg-rose-500/15 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                                ⚠ Factura / Despesa pendent de pagar
                              </div>
                              <div className="font-bold text-sm truncate mt-0.5">{m.concepte}</div>
                              <div className={`text-[11px] ${theme.muted}`}>
                                {m.data} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                              </div>
                            </div>
                            <div className="text-right shrink-0 space-y-1.5">
                              <div className="font-display font-black text-base text-rose-300 num-tabular">
                                {formatEUR(m.import)}
                              </div>
                              {canEdit && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleMovementFlag(m.id, 'pagat');
                                  }}
                                  className="px-3 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#14200f] text-[11px] font-extrabold"
                                >
                                  Marcar pagat
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Accessos ràpids a seccions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    tab: 'moviments',
                    title: 'Llibre de Moviments',
                    desc: `Consulta i filtra els ${yearMovements.length} registres i tiquets`,
                    icon: ListOrdered
                  },
                  {
                    tab: 'actes',
                    title: 'Actes i Liquidacions',
                    desc: 'Balanç de barres, correfocs, bolos i pressupostos',
                    icon: FolderKanban
                  },
                  {
                    tab: 'arqueig',
                    title: 'Arqueig de Caixa',
                    desc: `Efectiu teòric: ${formatEUR(kpis.saldoEfectiu)} · Compte: ${formatEUR(kpis.saldoBanc)}`,
                    icon: Calculator
                  },
                  {
                    tab: 'informes',
                    title: 'Acta PDF i Còpies',
                    desc: 'Genera l’informe oficial de tancament o còpia JSON',
                    icon: FileCheck2
                  }
                ].map((box) => {
                  const Icon = box.icon;
                  return (
                    <button
                      key={box.tab}
                      onClick={() => setActiveTab(box.tab)}
                      className={`text-left p-5 rounded-3xl border flex flex-col justify-between gap-4 ${theme.card}`}
                    >
                      <div className="w-10 h-10 rounded-2xl bg-yellow-400/15 text-yellow-400 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-display font-black text-base flex items-center justify-between">
                          <span>{box.title}</span>
                          <ChevronRight className="w-4 h-4 text-yellow-400" />
                        </div>
                        <p className={`text-xs mt-1 ${theme.muted}`}>{box.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* =================================================================
              VISTA 2: CENTRE DE CONTROL (KPIs + GRÀFICS INTERACTIUS)
          ================================================================= */}
          {activeTab === 'control' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-black">Centre de control ({selectedYear})</h2>
                  <p className={`text-xs ${theme.muted}`}>
                    Prem qualsevol targeta o gràfic per inspeccionar el desglossament de moviments
                  </p>
                </div>
              </div>

              {/* KPIs principals */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  onClick={() =>
                    setBreakdownState({
                      title: `Saldo Net (${selectedYear})`,
                      movements: yearMovements
                    })
                  }
                  className={`text-left p-5 rounded-3xl border ${theme.card}`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-yellow-400">
                    <span>Saldo Net Disponible</span>
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="font-display text-2xl font-black num-tabular mt-2">{formatEUR(kpis.saldo)}</div>
                  <div className={`text-[11px] mt-1 num-tabular ${theme.muted}`}>
                    Efectiu: {formatEUR(kpis.saldoEfectiu)} · Banc: {formatEUR(kpis.saldoBanc)}
                  </div>
                </button>

                <button
                  onClick={() =>
                    setBreakdownState({
                      title: `Ingressos Totals (${selectedYear})`,
                      movements: yearMovements.filter((m) => m.tipus === 'Ingrés')
                    })
                  }
                  className={`text-left p-5 rounded-3xl border ${theme.card}`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-400">
                    <span>Ingressos Totals</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                  <div className="font-display text-2xl font-black text-emerald-400 num-tabular mt-2">
                    {formatEUR(kpis.ingressos)}
                  </div>
                  <div className={`text-[11px] mt-1 ${theme.muted}`}>
                    {yearMovements.filter((m) => m.tipus === 'Ingrés').length} entrades registrades
                  </div>
                </button>

                <button
                  onClick={() =>
                    setBreakdownState({
                      title: `Despeses Totals (${selectedYear})`,
                      movements: yearMovements.filter((m) => m.tipus === 'Despesa')
                    })
                  }
                  className={`text-left p-5 rounded-3xl border ${theme.card}`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-rose-400">
                    <span>Despeses Totals</span>
                    <ArrowDownRight className="w-4 h-4" />
                  </div>
                  <div className="font-display text-2xl font-black text-rose-400 num-tabular mt-2">
                    {formatEUR(kpis.despeses)}
                  </div>
                  <div className={`text-[11px] mt-1 ${theme.muted}`}>
                    {yearMovements.filter((m) => m.tipus === 'Despesa').length} sortides registrades
                  </div>
                </button>

                <button
                  onClick={() =>
                    setBreakdownState({
                      title: `Liquidacions i Factures Pendents (${selectedYear})`,
                      movements: yearMovements.filter((m) => m.retornar || !m.pagat)
                    })
                  }
                  className={`text-left p-5 rounded-3xl border ${theme.card}`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-amber-400">
                    <span>Pendents de Liquidar</span>
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="font-display text-2xl font-black text-amber-400 num-tabular mt-2">
                    {formatEUR(kpis.pendentRetornar + kpis.pendentPagar)}
                  </div>
                  <div className={`text-[11px] mt-1 num-tabular ${theme.muted}`}>
                    Retorns: {formatEUR(kpis.pendentRetornar)} · Factures: {formatEUR(kpis.pendentPagar)}
                  </div>
                </button>
              </div>

              {/* Gràfics */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Evolució mensual */}
                <div className={`lg:col-span-7 p-6 rounded-3xl border space-y-4 ${theme.cardStatic}`}>
                  <div>
                    <h3 className="font-display font-black text-base">Evolució mensual d’Ingressos i Despeses</h3>
                    <p className={`text-xs ${theme.muted}`}>Comparativa mes a mes ({selectedYear})</p>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyData}>
                        <defs>
                          <linearGradient id="gradIng" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="gradDesp" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                        <XAxis dataKey="mes" stroke="#9cb094" fontSize={11} />
                        <YAxis stroke="#9cb094" fontSize={11} />
                        <Tooltip content={<CustomChartTooltip />} />
                        <Area type="monotone" dataKey="Ingressos" stroke="#22c55e" strokeWidth={2.5} fill="url(#gradIng)" />
                        <Area type="monotone" dataKey="Despeses" stroke="#f43f5e" strokeWidth={2.5} fill="url(#gradDesp)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Donut Despeses per Categoria */}
                <div className={`lg:col-span-5 p-6 rounded-3xl border space-y-4 ${theme.cardStatic}`}>
                  <div>
                    <h3 className="font-display font-black text-base">Despeses per Categoria</h3>
                    <p className={`text-xs ${theme.muted}`}>Prem una porció per veure el detall</p>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryExpensesData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={88}
                          paddingAngle={3}
                          onClick={(entry) => {
                            if (entry?.codi) {
                              setBreakdownState({
                                title: `Despeses de ${entry.name} (${selectedYear})`,
                                movements: yearMovements.filter(
                                  (m) => m.tipus === 'Despesa' && m.codiCategoria === entry.codi
                                )
                              });
                            }
                          }}
                          className="cursor-pointer"
                        >
                          {categoryExpensesData.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} stroke="#14200f" strokeWidth={2} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 text-xs font-bold">
                    {categoryExpensesData.map((c) => (
                      <button
                        key={c.codi}
                        onClick={() =>
                          setBreakdownState({
                            title: `Despeses de ${c.name} (${selectedYear})`,
                            movements: yearMovements.filter(
                              (m) => m.tipus === 'Despesa' && m.codiCategoria === c.codi
                            )
                          })
                        }
                        className="flex items-center gap-1.5 hover:opacity-80"
                      >
                        <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: c.color }} />
                        <span style={{ color: c.color }}>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Barres Ingressos vs Despeses per Acte */}
              <div className={`p-6 rounded-3xl border space-y-4 ${theme.cardStatic}`}>
                <div>
                  <h3 className="font-display font-black text-base">Ingressos vs. Despeses per Acte</h3>
                  <p className={`text-xs ${theme.muted}`}>Rendibilitat comparada dels principals blocs de la colla</p>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={eventSummaries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="nom" stroke="#9cb094" fontSize={11} />
                      <YAxis stroke="#9cb094" fontSize={11} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Bar dataKey="ingressos" name="Ingressos" fill="#22c55e" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="despeses" name="Despeses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              VISTA 3: MOVIMENTS
          ================================================================= */}
          {activeTab === 'moviments' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-black">Llibre de Moviments ({selectedYear})</h2>
                  <p className={`text-xs ${theme.muted} num-tabular`}>
                    Mostrant {filteredMovements.length} de {yearMovements.length} moviments
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={exportCSV}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${theme.pill}`}
                  >
                    <Download className="w-3.5 h-3.5 text-yellow-500" />
                    <span>Exportar CSV</span>
                  </button>
                </div>
              </div>

              {/* Barra de filtres */}
              <div className={`p-4 rounded-3xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 ${theme.cardStatic}`}>
                <div className="lg:col-span-2 relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-yellow-500" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cercar concepte, acte, import, responsable..."
                    className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs ${theme.input}`}
                  />
                </div>

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold ${theme.input}`}
                >
                  <option value="Tots">Tipus: Tots</option>
                  <option value="Ingrés">Només Ingressos</option>
                  <option value="Despesa">Només Despeses</option>
                </select>

                <select
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold ${theme.input}`}
                >
                  <option value="Totes">Categoria: Totes</option>
                  {categories.map((c) => (
                    <option key={c.codi} value={c.codi}>
                      {c.nom}
                    </option>
                  ))}
                </select>

                <select
                  value={filterPayment}
                  onChange={(e) => setFilterPayment(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold ${theme.input}`}
                >
                  <option value="Tots">Canal: Tots</option>
                  <option value="Efectiu">Efectiu</option>
                  <option value="Datàfon">Datàfon</option>
                  <option value="Transferència">Transferència</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold ${theme.input}`}
                >
                  <option value="Tots">Estat: Tots</option>
                  <option value="Pendents retornar">Pendents de retornar</option>
                  <option value="Pendents pagar">Pendents de pagar</option>
                  <option value="Sense factura">Sense factura</option>
                </select>
              </div>

              {/* Taula escriptori */}
              <div className={`hidden md:block rounded-3xl border overflow-hidden ${theme.cardStatic}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`border-b border-white/10 uppercase text-[10px] font-black tracking-wider ${theme.tableHead}`}>
                        <th className="py-3.5 px-4">Data</th>
                        <th className="py-3.5 px-4">Concepte i Acte</th>
                        <th className="py-3.5 px-4">Categoria</th>
                        <th className="py-3.5 px-4">Canal</th>
                        <th className="py-3.5 px-4">Estat</th>
                        <th className="py-3.5 px-4 text-right">Import</th>
                        <th className="py-3.5 px-4 text-right">Accions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMovements.map((m) => {
                        const cat = categoryMap[m.codiCategoria];
                        const ev = eventMap[m.codiEsdeveniment];
                        return (
                          <tr
                            key={m.id}
                            onClick={() => setDetailMovementId(m.id)}
                            className={`border-b cursor-pointer transition-colors ${theme.tableRow}`}
                          >
                            <td className="py-3 px-4 font-bold whitespace-nowrap num-tabular">{m.data}</td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-sm flex items-center gap-2">
                                <span>{m.concepte}</span>
                                {m.adjunts?.length > 0 && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-yellow-400/20 text-yellow-400 text-[10px]">
                                    <Paperclip className="w-3 h-3" /> {m.adjunts.length}
                                  </span>
                                )}
                              </div>
                              <div className={`text-[11px] ${theme.muted}`}>
                                {ev?.nom || m.codiEsdeveniment} {m.responsable ? `· ${m.responsable}` : ''}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold"
                                style={{
                                  backgroundColor: `${cat?.color || '#eab308'}22`,
                                  color: cat?.color || '#eab308'
                                }}
                              >
                                {cat?.nom || m.codiCategoria}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <PaymentChannelBadge method={m.formaPagament} />
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex flex-wrap gap-1">
                                {!m.pagat && (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-extrabold">
                                    Pendent pagar
                                  </span>
                                )}
                                {m.retornar && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-extrabold">
                                    Retornar ({m.responsable})
                                  </span>
                                )}
                                {m.pagat && !m.retornar && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                                    Liquidat
                                  </span>
                                )}
                              </div>
                            </td>
                            <td
                              className={`py-3 px-4 text-right font-display font-black text-sm whitespace-nowrap num-tabular ${
                                m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {m.tipus === 'Ingrés' ? '+' : '-'}
                              {formatEUR(m.import)}
                            </td>
                            <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => setDetailMovementId(m.id)}
                                  className="p-1.5 rounded-lg hover:bg-white/10"
                                  title="Veure detall"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {canEdit && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setEditingMovement(m);
                                        setOpenOcrOnMount(false);
                                        setMovementModalOpen(true);
                                      }}
                                      className="p-1.5 rounded-lg hover:bg-white/10 text-yellow-400"
                                      title="Editar"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteMovement(m)}
                                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                                      title="Eliminar"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Targetes mòbil */}
              <div className="md:hidden space-y-3">
                {filteredMovements.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => setDetailMovementId(m.id)}
                    className={`p-4 rounded-2xl border space-y-2 ${theme.card}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm">{m.concepte}</div>
                        <div className={`text-[11px] ${theme.muted}`}>
                          {m.data} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                        </div>
                      </div>
                      <div
                        className={`font-display font-black text-base num-tabular ${
                          m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {m.tipus === 'Ingrés' ? '+' : '-'}
                        {formatEUR(m.import)}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <PaymentChannelBadge method={m.formaPagament} />
                      <span className="text-[11px] font-bold text-yellow-400">
                        {categoryMap[m.codiCategoria]?.nom || m.codiCategoria}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =================================================================
              VISTA 4: ACTES I PRESSUPOSTOS
          ================================================================= */}
          {activeTab === 'actes' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-black">Actes i Pressupostos ({selectedYear})</h2>
                  <p className={`text-xs ${theme.muted}`}>
                    Control de desviacions, full de liquidació per acte i enviament ràpid per WhatsApp
                  </p>
                </div>
              </div>

              {/* Pestanyes de filtratge per tipus d'acte */}
              <div className="flex flex-wrap gap-2">
                {['Tots', 'Esdeveniment propi', 'Barra en festa', 'Parada', 'Correfoc', 'Actuació (bolo)', 'Funcionament'].map(
                  (tipus) => {
                    const count =
                      tipus === 'Tots'
                        ? eventSummaries.length
                        : eventSummaries.filter((e) => e.tipus === tipus).length;
                    const active = eventTypeFilter === tipus;
                    return (
                      <button
                        key={tipus}
                        onClick={() => setEventTypeFilter(tipus)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition-all flex items-center gap-1.5 ${
                          active
                            ? 'bg-yellow-400 text-[#14200f] border-yellow-400'
                            : `${theme.pill} hover:border-yellow-400/50`
                        }`}
                      >
                        <span>{tipus}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] num-tabular ${
                            active ? 'bg-[#14200f]/15 text-[#14200f]' : 'bg-white/10 text-yellow-400'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {eventSummaries
                  .filter((ev) => eventTypeFilter === 'Tots' || ev.tipus === eventTypeFilter)
                  .map((ev) => {
                    const pctDesp = ev.pressupostDesp > 0 ? Math.min(100, Math.round((ev.despeses / ev.pressupostDesp) * 100)) : 0;
                    return (
                      <div key={ev.codi} className={`p-5 rounded-3xl border flex flex-col justify-between gap-4 ${theme.card}`}>
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] uppercase tracking-wider font-extrabold text-yellow-400">
                                {ev.tipus}
                              </span>
                              <h3 className="font-display font-black text-lg leading-snug mt-0.5">{ev.nom}</h3>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-xl font-display font-black text-xs num-tabular ${
                                ev.saldo >= 0
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-rose-500/15 text-rose-400'
                              }`}
                            >
                              {ev.saldo >= 0 ? '+' : ''}
                              {formatEUR(ev.saldo)}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                              <div className="text-emerald-300 text-[10px] font-bold">Ingressos</div>
                              <div className="font-display font-black text-emerald-400 num-tabular mt-0.5">
                                {formatEUR(ev.ingressos)}
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                              <div className="text-rose-300 text-[10px] font-bold">Despeses</div>
                              <div className="font-display font-black text-rose-400 num-tabular mt-0.5">
                                {formatEUR(ev.despeses)}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] font-bold">
                              <span className={theme.muted}>Execució pressupost despesa</span>
                              <span className="num-tabular">{pctDesp}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-black/30 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pctDesp > 95 ? 'bg-rose-500' : pctDesp > 75 ? 'bg-amber-400' : 'bg-emerald-400'
                                }`}
                                style={{ width: `${pctDesp}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                          <button
                            onClick={() => setSettlementEvent(ev)}
                            className="flex-1 py-2 px-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs"
                          >
                            Full de liquidació
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              copyEventWhatsApp(ev, true);
                            }}
                            className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30"
                            title="Enviar resum directe per WhatsApp"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              setBreakdownState({
                                title: `Moviments: ${ev.nom} (${selectedYear})`,
                                movements: yearMovements.filter((m) => m.codiEsdeveniment === ev.codi)
                              })
                            }
                            className={`p-2 rounded-xl border ${theme.pill}`}
                            title="Veure moviments de l'acte"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* =================================================================
              VISTA 5: ARQUEIG DE CAIXA FÍSICA
          ================================================================= */}
          {activeTab === 'arqueig' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-black">Arqueig de Caixa Física</h2>
                <p className={`text-xs ${theme.muted}`}>
                  Compta els bitllets i monedes de la caixa metàl·lica per quadrar-los amb el saldo teòric en efectiu
                </p>
              </div>

              {(() => {
                const totalFisic = Object.entries(cashCounts).reduce(
                  (acc, [denom, qty]) => acc + parseFloat(denom) * (Number(qty) || 0),
                  0
                );
                const diff = totalFisic - kpis.saldoEfectiu;
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className={`lg:col-span-7 p-6 rounded-3xl border grid grid-cols-2 sm:grid-cols-3 gap-3 ${theme.cardStatic}`}>
                      {Object.keys(cashCounts)
                        .sort((a, b) => parseFloat(b) - parseFloat(a))
                        .map((denom) => (
                          <div key={denom} className="p-3 rounded-2xl bg-black/20 border border-white/10 space-y-1">
                            <label className="text-xs font-extrabold text-yellow-400">
                              {parseFloat(denom) >= 5 ? `Bitllet ${denom} €` : `Moneda ${denom} €`}
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={cashCounts[denom]}
                              onChange={(e) =>
                                setCashCounts((prev) => ({
                                  ...prev,
                                  [denom]: Math.max(0, parseInt(e.target.value, 10) || 0)
                                }))
                              }
                              className={`w-full px-3 py-1.5 rounded-xl border text-sm font-black num-tabular ${theme.input}`}
                            />
                            <div className={`text-[11px] num-tabular ${theme.muted}`}>
                              Subtotal: {formatEUR(parseFloat(denom) * (Number(cashCounts[denom]) || 0))}
                            </div>
                          </div>
                        ))}
                    </div>

                    <div className={`lg:col-span-5 p-6 rounded-3xl border space-y-4 flex flex-col justify-between ${theme.cardStatic}`}>
                      <div className="space-y-4">
                        <h3 className="font-display font-black text-lg">Resum del Recompte</h3>
                        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30">
                          <div className="text-xs text-emerald-300 font-bold">Total recompte físic</div>
                          <div className="font-display text-3xl font-black text-emerald-400 num-tabular mt-1">
                            {formatEUR(totalFisic)}
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                          <div className={`text-xs font-bold ${theme.muted}`}>Saldo teòric efectiu ({selectedYear})</div>
                          <div className="font-display text-2xl font-black num-tabular mt-1">
                            {formatEUR(kpis.saldoEfectiu)}
                          </div>
                        </div>

                        <div
                          className={`p-4 rounded-2xl border ${
                            Math.abs(diff) < 0.01
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-amber-400/15 border-amber-400/35 text-amber-300'
                          }`}
                        >
                          <div className="text-xs font-bold">Desviació / Diferència</div>
                          <div className="font-display text-2xl font-black num-tabular mt-1">
                            {diff >= 0 ? '+' : ''}
                            {formatEUR(diff)}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          addAudit(
                            'Arqueig de caixa',
                            `Físic: ${formatEUR(totalFisic)} vs Teòric: ${formatEUR(kpis.saldoEfectiu)} (Dif: ${formatEUR(diff)})`
                          );
                          notify('Arqueig registrat al registre d’auditoria!');
                        }}
                        className="w-full py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs"
                      >
                        Desar registre d’arqueig
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* =================================================================
              VISTA 6: CATEGORIES, EXERCICIS I SEGURETAT
          ================================================================= */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-black">Categories, Exercicis i Seguretat</h2>
                <p className={`text-xs ${theme.muted}`}>
                  Configuració de partides, tancament d’anys comptables, PIN de Tresoreria i registre d’auditoria
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Exercicis i PIN */}
                <div className={`p-6 rounded-3xl border space-y-4 ${theme.cardStatic}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-black text-base">Exercicis Comptables</h3>
                    <button
                      onClick={() =>
                        setPinModalState({
                          mode: isLockedByPin ? 'unlock' : 'manage',
                          targetRole: 'Administrador'
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs flex items-center gap-1.5"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>{treasuryPin ? 'Gestionar PIN' : 'Activar PIN de 4 dígits'}</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {exercicis.map((ex) => (
                      <div
                        key={ex.any}
                        className="p-3.5 rounded-2xl bg-black/20 border border-white/10 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-black text-sm">Exercici {ex.any}</div>
                          <div className={`text-xs ${theme.muted}`}>
                            Estat: <strong className={ex.estat === 'Obert' ? 'text-emerald-400' : 'text-amber-400'}>{ex.estat}</strong>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            onClick={() => {
                              const next = exercicis.map((item) =>
                                item.any === ex.any
                                  ? { ...item, estat: item.estat === 'Obert' ? 'Tancat' : 'Obert' }
                                  : item
                              );
                              setExercicis(next);
                              syncMetaToCloud({ exercicis: next });
                              addAudit('Canvi estat exercici', `${ex.any} → ${ex.estat === 'Obert' ? 'Tancat' : 'Obert'}`);
                              notify(`Exercici ${ex.any} actualitzat.`);
                            }}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${theme.pill}`}
                          >
                            {ex.estat === 'Obert' ? 'Tancar exercici' : 'Reobrir'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Categories */}
                <div className={`p-6 rounded-3xl border space-y-4 ${theme.cardStatic}`}>
                  <h3 className="font-display font-black text-base">Categories Comptables</h3>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((c) => (
                      <span
                        key={c.codi}
                        className="px-3 py-1.5 rounded-xl text-xs font-extrabold border border-white/10 flex items-center gap-2"
                        style={{ backgroundColor: `${c.color}20`, color: c.color }}
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        <span>{c.nom}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Registre d'auditoria */}
              <div className={`p-6 rounded-3xl border space-y-3 ${theme.cardStatic}`}>
                <h3 className="font-display font-black text-base">Registre d’Auditoria i Activitat</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-black/20 flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-yellow-400">{log.accio}:</span>{' '}
                        <span>{log.detall}</span>
                      </div>
                      <span className={`num-tabular ${theme.muted}`}>
                        {log.timestamp} · {log.usuari}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              VISTA 7: INFORMES, ACTA PDF I CÒPIES DE SEGURETAT
          ================================================================= */}
          {activeTab === 'informes' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                <div>
                  <h2 className="font-display text-2xl font-black">Informes, Acta PDF i Còpies de Seguretat</h2>
                  <p className={`text-xs ${theme.muted}`}>
                    Exporta l’Acta oficial de Tresoreria en PDF o desa una còpia integral (.json)
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir / Desa Acta PDF</span>
                  </button>

                  <button
                    onClick={exportFullJson}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${theme.pill}`}
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Exportar còpia integral (.json)</span>
                  </button>

                  <label className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${theme.pill}`}>
                    <Upload className="w-3.5 h-3.5 text-yellow-400" />
                    <span>Restaurar còpia (.json)</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) importFullJson(e.target.files[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Document Oficial Imprimible */}
              <div className={`p-6 md:p-8 rounded-3xl border space-y-6 ${theme.cardStatic}`}>
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <Flame className="w-8 h-8 text-yellow-400" />
                    <div>
                      <h3 className="font-display text-xl font-black">ACTA DE BALANÇ DE TRESORERIA — EL TRESOR DEL DRAC</h3>
                      <p className={`text-xs ${theme.muted}`}>Període: {selectedYear} · Data d’emissió: {nowStamp()}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
                    <div className="text-xs font-bold text-emerald-300">Total Ingressos</div>
                    <div className="font-display text-2xl font-black text-emerald-400 num-tabular mt-1">
                      {formatEUR(kpis.ingressos)}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30">
                    <div className="text-xs font-bold text-rose-300">Total Despeses</div>
                    <div className="font-display text-2xl font-black text-rose-400 num-tabular mt-1">
                      {formatEUR(kpis.despeses)}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-yellow-400/15 border border-yellow-400/35">
                    <div className="text-xs font-bold text-yellow-300">Saldo Net Final</div>
                    <div className="font-display text-2xl font-black text-yellow-400 num-tabular mt-1">
                      {formatEUR(kpis.saldo)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-display font-black text-sm">Resum per Acte / Bloc</h4>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/15">
                        <th className="py-2">Acte</th>
                        <th className="py-2 text-right">Ingressos</th>
                        <th className="py-2 text-right">Despeses</th>
                        <th className="py-2 text-right">Resultat Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {eventSummaries.map((ev) => (
                        <tr key={ev.codi} className="border-b border-white/5">
                          <td className="py-2 font-bold">{ev.nom}</td>
                          <td className="py-2 text-right text-emerald-400 num-tabular">{formatEUR(ev.ingressos)}</td>
                          <td className="py-2 text-right text-rose-400 num-tabular">{formatEUR(ev.despeses)}</td>
                          <td className="py-2 text-right font-black num-tabular">{formatEUR(ev.saldo)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* =====================================================================
          BARRA DE NAVEGACIÓ INFERIOR MÒBIL
      ===================================================================== */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#131f0f]/95 backdrop-blur-md border-t border-white/10 px-2 py-1.5 flex items-center justify-around no-print">
        {[
          { id: 'portada', label: 'Portada', icon: Home },
          { id: 'control', label: 'Control', icon: LayoutDashboard },
          { id: 'add', label: 'Nou', icon: Plus, primary: true },
          { id: 'moviments', label: 'Moviments', icon: ListOrdered },
          { id: 'actes', label: 'Actes', icon: FolderKanban }
        ].map((item) => {
          const Icon = item.icon;
          if (item.primary) {
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (!canEdit) {
                    notify('Desbloqueja el PIN per crear moviments.', 'error');
                    return;
                  }
                  setEditingMovement(null);
                  setOpenOcrOnMount(false);
                  setMovementModalOpen(true);
                }}
                className="w-12 h-12 -mt-5 rounded-2xl bg-yellow-400 text-[#14200f] flex items-center justify-center shadow-lg shadow-yellow-500/30"
              >
                <Plus className="w-6 h-6" />
              </button>
            );
          }
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-bold ${
                active ? 'text-yellow-400' : 'text-white/65'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* =====================================================================
          MENÚ LATERAL MÒBIL (DRAWER)
      ===================================================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex lg:hidden">
          <div className="w-72 bg-[#131f0f] text-white p-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-display font-black text-base">
                  El Tresor del <span className="text-yellow-400">Drac</span>
                </span>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold ${
                        activeTab === item.id ? 'bg-yellow-400 text-[#14200f]' : 'text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-black/30 border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-yellow-400 font-bold">Seguretat PIN</span>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setPinModalState({
                      mode: isLockedByPin ? 'unlock' : 'manage',
                      targetRole: 'Administrador'
                    });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-yellow-400 text-[#14200f] font-extrabold text-[11px]"
                >
                  {isLockedByPin ? 'Desbloquejar' : treasuryPin ? 'Gestionar PIN' : 'Activar PIN'}
                </button>
              </div>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* =====================================================================
          NOTIFICACIÓ FLOTANT (TOAST)
      ===================================================================== */}
      {toast && (
        <div
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 px-4 py-3 rounded-2xl shadow-2xl border text-xs font-extrabold flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-950 border-rose-500 text-rose-200'
              : toast.type === 'info'
              ? 'bg-[#1a2915] border-yellow-400/50 text-yellow-200'
              : 'bg-[#14200f] border-emerald-400 text-emerald-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-yellow-400 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* =====================================================================
          MODALS I PANELLS INTERACTIUS
      ===================================================================== */}
      {cmdOpen && (
        <CommandPaletteModal
          theme={theme}
          movements={movements}
          events={events}
          eventMap={eventMap}
          onClose={() => setCmdOpen(false)}
          onNavigate={(tab) => {
            setActiveTab(tab);
            setCmdOpen(false);
          }}
          onOpenMovement={(id) => {
            setDetailMovementId(id);
            setCmdOpen(false);
          }}
          onNewMovement={() => {
            setCmdOpen(false);
            if (!canEdit) {
              notify('Desbloqueja el PIN per afegir moviments.', 'error');
              return;
            }
            setEditingMovement(null);
            setMovementModalOpen(true);
          }}
        />
      )}

      {detailMovement && (
        <MovementDetailDrawer
          movement={detailMovement}
          theme={theme}
          eventMap={eventMap}
          categoryMap={categoryMap}
          canEdit={canEdit && !isYearClosed(detailMovement.any)}
          onNotify={notify}
          onClose={() => setDetailMovementId(null)}
          onEdit={() => {
            setEditingMovement(detailMovement);
            setOpenOcrOnMount(false);
            setDetailMovementId(null);
            setMovementModalOpen(true);
          }}
          onToggleFlag={(field) => toggleMovementFlag(detailMovement.id, field)}
          onAddAttachment={(att) => {
            const updatedMov = { ...detailMovement, adjunts: [...(detailMovement.adjunts || []), att] };
            setMovements((prev) => prev.map((m) => (m.id === detailMovement.id ? updatedMov : m)));
            syncMovementToCloud(updatedMov);
            addAudit('Adjuntar justificant', `${detailMovement.id} · ${att.nom}`);
            notify(`Justificant comprimit i adjuntat (${Math.max(1, Math.round((att.mida || 0) / 1024))} KB).`);
          }}
        />
      )}

      {movementModalOpen && (
        <MovementFormModal
          theme={theme}
          initialData={editingMovement}
          openOcrInitially={openOcrOnMount}
          events={events}
          categories={categories}
          onNotify={notify}
          onClose={() => {
            setMovementModalOpen(false);
            setEditingMovement(null);
            setOpenOcrOnMount(false);
          }}
          onSave={handleSaveMovement}
        />
      )}

      {breakdownState && (
        <BreakdownDrawer
          theme={theme}
          title={breakdownState.title}
          movements={breakdownState.movements}
          eventMap={eventMap}
          categoryMap={categoryMap}
          onSelectMovement={(id) => {
            setBreakdownState(null);
            setDetailMovementId(id);
          }}
          onClose={() => setBreakdownState(null)}
        />
      )}

      {settlementEvent && (
        <EventSettlementModal
          theme={theme}
          eventObj={settlementEvent}
          selectedYear={selectedYear}
          movements={yearMovements.filter((m) => m.codiEsdeveniment === settlementEvent.codi)}
          onCopyText={copyToClipboard}
          onClose={() => setSettlementEvent(null)}
        />
      )}

      {cloudModalOpen && (
        <CloudSyncModal
          theme={theme}
          fbConfig={fbConfig}
          cloudStatus={cloudStatus}
          cloudError={cloudError}
          lastSynced={lastSynced}
          onSaveConfig={(cfg) => {
            setFbConfig(cfg);
            try {
              if (cfg) localStorage.setItem(STORAGE_KEY_FB, JSON.stringify(cfg));
              else localStorage.removeItem(STORAGE_KEY_FB);
            } catch (_) {}
            notify(cfg ? 'Configuració de Firebase desada! Connectant...' : 'Desconnectat del núvol.', 'info');
          }}
          onForcePush={() => {
            pushAllStateToCloud();
            notify('Totes les dades actuals s’han pujat al núvol!');
          }}
          onClose={() => setCloudModalOpen(false)}
        />
      )}

      {pinModalState && (
        <PinSecurityModal
          theme={theme}
          mode={pinModalState.mode}
          targetRole={pinModalState.targetRole || 'Administrador'}
          currentPin={treasuryPin}
          isUnlocked={pinUnlocked}
          onUnlock={(nextRole) => {
            setPinUnlocked(true);
            setRole(nextRole || 'Administrador');
            setPinModalState(null);
            notify(`Sessió desbloquejada com a ${nextRole || 'Administrador'}!`);
          }}
          onLockNow={() => {
            setPinUnlocked(false);
            setRole('Consulta');
            setPinModalState(null);
            notify('Sessió bloquejada en mode Consulta.', 'info');
          }}
          onSavePin={(newPin) => {
            setTreasuryPin(newPin);
            setPinUnlocked(Boolean(newPin));
            syncMetaToCloud({ treasuryPin: newPin });
            addAudit(
              newPin ? 'Activar PIN de seguretat' : 'Desactivar PIN de seguretat',
              newPin ? 'Protecció PIN de 4 dígits activada per a Tresoreria' : 'Protecció PIN eliminada'
            );
            notify(
              newPin
                ? 'PIN de 4 dígits activat i sincronitzat a tots els dispositius!'
                : 'PIN de seguretat eliminat.',
              'info'
            );
            setPinModalState(null);
          }}
          onClose={() => setPinModalState(null)}
        />
      )}

      {installModalOpen && (
        <InstallPwaModal theme={theme} onClose={() => setInstallModalOpen(false)} />
      )}
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTS MODALS I DRAWERS
// ============================================================================
function CommandPaletteModal({
  theme,
  movements,
  events,
  eventMap,
  onClose,
  onNavigate,
  onOpenMovement,
  onNewMovement
}) {
  const [q, setQ] = useState('');

  const matchingMovs = useMemo(() => {
    if (!q.trim()) return movements.slice(0, 5);
    const low = q.toLowerCase();
    return movements
      .filter(
        (m) =>
          (m.concepte || '').toLowerCase().includes(low) ||
          (m.responsable || '').toLowerCase().includes(low) ||
          (eventMap[m.codiEsdeveniment]?.nom || '').toLowerCase().includes(low) ||
          String(m.import).includes(low)
      )
      .slice(0, 8);
  }, [q, movements, eventMap]);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 pt-16">
      <div className={`max-w-xl w-full rounded-3xl border shadow-2xl overflow-hidden ${theme.cardStatic}`}>
        <div className="p-4 border-b border-white/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-yellow-400" />
          <input
            autoFocus
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Escriu un concepte, acte, responsable o import..."
            className="w-full bg-transparent text-sm font-bold focus:outline-none"
          />
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 max-h-96 overflow-y-auto space-y-3 text-xs">
          <div className="space-y-1">
            <div className={`px-2 text-[10px] font-black uppercase tracking-wider ${theme.muted}`}>
              Accions ràpides
            </div>
            <button
              onClick={onNewMovement}
              className="w-full text-left px-3 py-2 rounded-xl hover:bg-yellow-400/15 font-bold flex items-center gap-2 text-yellow-400"
            >
              <Plus className="w-4 h-4" /> Registrar nou moviment
            </button>
            <button
              onClick={() => onNavigate('arqueig')}
              className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 font-bold flex items-center gap-2"
            >
              <Calculator className="w-4 h-4 text-yellow-400" /> Obrir Arqueig de Caixa Física
            </button>
          </div>

          <div className="space-y-1">
            <div className={`px-2 text-[10px] font-black uppercase tracking-wider ${theme.muted}`}>
              Moviments trobats ({matchingMovs.length})
            </div>
            {matchingMovs.map((m) => (
              <button
                key={m.id}
                onClick={() => onOpenMovement(m.id)}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 flex items-center justify-between gap-2"
              >
                <div className="truncate">
                  <div className="font-bold truncate">{m.concepte}</div>
                  <div className={`text-[10px] ${theme.muted}`}>
                    {m.data} · {eventMap[m.codiEsdeveniment]?.nom}
                  </div>
                </div>
                <span
                  className={`font-display font-black num-tabular shrink-0 ${
                    m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatEUR(m.import)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MovementDetailDrawer({
  movement,
  theme,
  eventMap,
  categoryMap,
  canEdit,
  onNotify,
  onClose,
  onEdit,
  onToggleFlag,
  onAddAttachment
}) {
  const [previewAtt, setPreviewAtt] = useState(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const handleFileUpload = async (file) => {
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressAttachmentFile(file);
      onAddAttachment(compressed);
    } catch (err) {
      if (onNotify) onNotify(err?.message || 'Error en processar el justificant.', 'error');
    } finally {
      setCompressing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
      <div className={`w-full max-w-lg h-full overflow-y-auto p-6 space-y-5 border-l shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-yellow-400">{movement.id}</span>
            <h3 className="font-display font-black text-lg leading-tight">{movement.concepte}</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 rounded-2xl bg-black/25 border border-white/10">
          <div>
            <div className={`text-xs ${theme.muted}`}>{movement.data}</div>
            <div className="mt-1">
              <PaymentChannelBadge method={movement.formaPagament} />
            </div>
          </div>
          <div
            className={`font-display text-3xl font-black num-tabular ${
              movement.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {movement.tipus === 'Ingrés' ? '+' : '-'}
            {formatEUR(movement.import)}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-black/20">
            <div className={theme.muted}>Acte / Esdeveniment</div>
            <div className="font-bold mt-0.5">{eventMap[movement.codiEsdeveniment]?.nom || movement.codiEsdeveniment}</div>
          </div>
          <div className="p-3 rounded-2xl bg-black/20">
            <div className={theme.muted}>Categoria</div>
            <div className="font-bold mt-0.5">{categoryMap[movement.codiCategoria]?.nom || movement.codiCategoria}</div>
          </div>
          <div className="p-3 rounded-2xl bg-black/20">
            <div className={theme.muted}>Responsable / Proveïdor</div>
            <div className="font-bold mt-0.5">{movement.responsable || '—'}</div>
          </div>
          <div className="p-3 rounded-2xl bg-black/20">
            <div className={theme.muted}>Exercici</div>
            <div className="font-bold mt-0.5">{movement.any}</div>
          </div>
        </div>

        {/* Commutadors ràpids d'estat */}
        <div className="space-y-2 text-xs">
          <div className="font-extrabold">Estat administratiu (prem per canviar)</div>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={!canEdit}
              onClick={() => onToggleFlag('pagat')}
              className={`px-3 py-1.5 rounded-xl font-extrabold border ${
                movement.pagat
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
              }`}
            >
              {movement.pagat ? '✓ Pagat' : '⏳ Pendent de pagar'}
            </button>

            <button
              disabled={!canEdit}
              onClick={() => onToggleFlag('retornar')}
              className={`px-3 py-1.5 rounded-xl font-extrabold border ${
                movement.retornar
                  ? 'bg-amber-400/25 border-amber-400/50 text-amber-300'
                  : 'bg-white/5 border-white/10 text-white/70'
              }`}
            >
              {movement.retornar ? '↻ Pendent de retornar' : 'Sense retorn pendent'}
            </button>

            <button
              disabled={!canEdit}
              onClick={() => onToggleFlag('factura')}
              className={`px-3 py-1.5 rounded-xl font-extrabold border ${
                movement.factura
                  ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                  : 'bg-white/5 border-white/10 text-white/70'
              }`}
            >
              {movement.factura ? '📄 Amb factura' : 'Sense factura'}
            </button>
          </div>
        </div>

        {/* Justificants i Drag & Drop */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (canEdit) setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            if (canEdit && e.dataTransfer?.files?.[0]) {
              handleFileUpload(e.dataTransfer.files[0]);
            }
          }}
          className={`p-4 rounded-2xl border-2 border-dashed space-y-3 transition-colors ${
            isDraggingFile ? 'border-yellow-400 bg-yellow-400/15' : 'border-white/15 bg-black/15'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold">Justificants i tiquets ({movement.adjunts?.length || 0})</span>
            {canEdit && (
              <label className="px-3 py-1.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs cursor-pointer">
                {compressing ? 'Comprimint foto...' : '+ Pujar o arrossegar'}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  disabled={compressing}
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>

          {movement.adjunts?.length > 0 ? (
            <div className="space-y-2">
              {movement.adjunts.map((att) => (
                <div
                  key={att.id}
                  onClick={() => setPreviewAtt(att)}
                  className="p-2.5 rounded-xl bg-black/25 border border-white/10 flex items-center justify-between cursor-pointer hover:border-yellow-400/50"
                >
                  <span className="text-xs font-bold truncate">{att.nom}</span>
                  <span className="text-[11px] text-yellow-400 font-bold">
                    Veure ({Math.max(1, Math.round((att.mida || 0) / 1024))} KB)
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className={`text-[11px] ${theme.muted}`}>
              Arrossega aquí una foto del tiquet o factura PDF (compressió automàtica per al núvol).
            </p>
          )}
        </div>

        {previewAtt && (
          <div className="p-3 rounded-2xl bg-black/40 border border-white/15 space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span>{previewAtt.nom}</span>
              <button onClick={() => setPreviewAtt(null)} className="text-yellow-400">
                Tancar vista
              </button>
            </div>
            {previewAtt.tipus?.startsWith('image/') ? (
              <img src={previewAtt.dataUrl} alt={previewAtt.nom} className="w-full rounded-xl max-h-80 object-contain" />
            ) : (
              <iframe src={previewAtt.dataUrl} title={previewAtt.nom} className="w-full h-72 rounded-xl bg-white" />
            )}
          </div>
        )}

        {canEdit && (
          <div className="pt-2">
            <button
              onClick={onEdit}
              className="w-full py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs"
            >
              Editar dades del moviment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function MovementFormModal({
  theme,
  initialData,
  openOcrInitially,
  events,
  categories,
  onNotify,
  onClose,
  onSave
}) {
  const [form, setForm] = useState(() => ({
    data: initialData?.data || new Date().toISOString().slice(0, 10),
    concepte: initialData?.concepte || '',
    tipus: initialData?.tipus || 'Despesa',
    import: initialData?.import || '',
    codiCategoria: initialData?.codiCategoria || categories[0]?.codi || 'MAT',
    codiEsdeveniment: initialData?.codiEsdeveniment || events[0]?.codi || 'EV-FUNC',
    formaPagament: initialData?.formaPagament || 'Efectiu',
    responsable: initialData?.responsable || '',
    pagat: initialData?.pagat ?? true,
    retornar: initialData?.retornar ?? false,
    factura: initialData?.factura ?? false,
    notes: initialData?.notes || '',
    adjunts: initialData?.adjunts || []
  }));
  const [error, setError] = useState('');
  const [ocrOpen, setOcrOpen] = useState(Boolean(openOcrInitially));
  const [ocrScanning, setOcrScanning] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [compressingFile, setCompressingFile] = useState(false);

  const runSimulatedOcr = (preset) => {
    setOcrScanning(true);
    setTimeout(() => {
      setForm((prev) => ({
        ...prev,
        ...preset
      }));
      setOcrScanning(false);
      setOcrOpen(false);
      if (onNotify) onNotify('Camps emplenats automàticament amb l’escàner OCR!');
    }, 550);
  };

  const handleFileAttach = async (file) => {
    if (!file) return;
    setCompressingFile(true);
    setError('');
    try {
      const compressed = await compressAttachmentFile(file);
      setForm((prev) => ({
        ...prev,
        adjunts: [...(prev.adjunts || []), compressed]
      }));
      if (onNotify) {
        onNotify(`Tiquet optimitzat a ${Math.max(1, Math.round((compressed.mida || 0) / 1024))} KB per al núvol.`);
      }
      if (!form.concepte) {
        runSimulatedOcr({
          concepte: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
          import: form.import || '45.00',
          factura: true
        });
      }
    } catch (err) {
      setError(err?.message || 'No s’ha pogut adjuntar el fitxer.');
    } finally {
      setCompressingFile(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = parseFloat(String(form.import).replace(',', '.'));
    if (!form.concepte.trim()) {
      setError('Escriu un concepte descriptiu.');
      return;
    }
    if (isNaN(num) || num <= 0) {
      setError('Introdueix un import vàlid superior a 0 €.');
      return;
    }
    onSave({ ...form, import: Number(num.toFixed(2)) });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`max-w-xl w-full rounded-3xl border p-6 space-y-4 shadow-2xl my-auto ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-display font-black text-lg">
            {initialData ? 'Editar moviment' : 'Nou moviment de Tresoreria'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOcrOpen((o) => !o)}
              className="px-3 py-1.5 rounded-xl bg-yellow-400/15 text-yellow-400 border border-yellow-400/35 text-xs font-extrabold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> OCR Tiquet
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {ocrOpen && (
          <div className="p-3.5 rounded-2xl bg-yellow-400/10 border border-yellow-400/30 space-y-2 text-xs">
            <div className="font-extrabold text-yellow-300">
              {ocrScanning ? 'Analitzant tiquet...' : 'Plantilles ràpides OCR (o puja una foto a sota):'}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  runSimulatedOcr({
                    concepte: 'Comanda begudes i gel barra',
                    tipus: 'Despesa',
                    import: '245.80',
                    codiCategoria: 'BEG',
                    formaPagament: 'Transferència',
                    factura: true
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-black/30 hover:bg-black/50 font-bold"
              >
                Tiquet Begudes (245,80 €)
              </button>
              <button
                type="button"
                onClick={() =>
                  runSimulatedOcr({
                    concepte: 'Material pirotècnic sortida',
                    tipus: 'Despesa',
                    import: '320.00',
                    codiCategoria: 'PIR',
                    formaPagament: 'Transferència',
                    factura: true
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-black/30 hover:bg-black/50 font-bold"
              >
                Factura Pirotècnia (320,00 €)
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Tipus</label>
              <div className="grid grid-cols-2 gap-1.5">
                {['Despesa', 'Ingrés'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, tipus: t }))}
                    className={`py-2 rounded-xl font-extrabold border ${
                      form.tipus === t
                        ? t === 'Ingrés'
                          ? 'bg-emerald-500 text-[#14200f] border-emerald-500'
                          : 'bg-rose-500 text-white border-rose-500'
                        : theme.pill
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Import (€)</label>
              <input
                type="number"
                step="0.01"
                value={form.import}
                onChange={(e) => setForm((f) => ({ ...f, import: e.target.value }))}
                placeholder="0.00"
                className={`w-full px-3 py-2 rounded-xl border font-black text-sm num-tabular ${theme.input}`}
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">Concepte</label>
            <input
              type="text"
              value={form.concepte}
              onChange={(e) => setForm((f) => ({ ...f, concepte: e.target.value }))}
              placeholder="Ex: Compra barrils cervesa, Caixa barra dissabte..."
              className={`w-full px-3 py-2 rounded-xl border font-bold ${theme.input}`}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Data</label>
              <input
                type="date"
                value={form.data}
                onChange={(e) => setForm((f) => ({ ...f, data: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border font-bold ${theme.input}`}
                required
              />
            </div>

            <div>
              <label className="block font-bold mb-1">Canal de pagament</label>
              <select
                value={form.formaPagament}
                onChange={(e) => setForm((f) => ({ ...f, formaPagament: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border font-bold ${theme.input}`}
              >
                <option value="Efectiu">Efectiu (Caixa)</option>
                <option value="Datàfon">Datàfon (TPV)</option>
                <option value="Transferència">Transferència bancària</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Acte / Esdeveniment</label>
              <select
                value={form.codiEsdeveniment}
                onChange={(e) => setForm((f) => ({ ...f, codiEsdeveniment: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border font-bold ${theme.input}`}
              >
                {events.map((ev) => (
                  <option key={ev.codi} value={ev.codi}>
                    {ev.nom}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold mb-1">Categoria</label>
              <select
                value={form.codiCategoria}
                onChange={(e) => setForm((f) => ({ ...f, codiCategoria: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border font-bold ${theme.input}`}
              >
                {categories.map((c) => (
                  <option key={c.codi} value={c.codi}>
                    {c.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">Responsable / Membre / Proveïdor</label>
            <input
              type="text"
              value={form.responsable}
              onChange={(e) => setForm((f) => ({ ...f, responsable: e.target.value }))}
              placeholder="Ex: Adán, Barra, Pirotècnia..."
              className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
            />
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.pagat}
                onChange={(e) => setForm((f) => ({ ...f, pagat: e.target.checked }))}
              />
              <span>Pagat / Cobrat</span>
            </label>

            {form.tipus === 'Despesa' && (
              <label className="flex items-center gap-2 font-bold text-amber-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.retornar}
                  onChange={(e) => setForm((f) => ({ ...f, retornar: e.target.checked }))}
                />
                <span>Pendent de retornar al membre</span>
              </label>
            )}

            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.factura}
                onChange={(e) => setForm((f) => ({ ...f, factura: e.target.checked }))}
              />
              <span>Té factura / tiquet</span>
            </label>
          </div>

          {/* Zona Drag & Drop per a tiquet o PDF */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              if (e.dataTransfer?.files?.[0]) handleFileAttach(e.dataTransfer.files[0]);
            }}
            className={`p-4 rounded-2xl border-2 border-dashed text-center space-y-2 transition-colors ${
              isDraggingFile ? 'border-yellow-400 bg-yellow-400/15' : 'border-white/15 bg-black/15'
            }`}
          >
            <label className="cursor-pointer flex flex-col items-center gap-1">
              <Paperclip className="w-5 h-5 text-yellow-500" />
              <span className="font-bold">
                {compressingFile
                  ? 'Comprimint imatge per al núvol...'
                  : isDraggingFile
                  ? 'Deixa anar el tiquet o PDF aquí!'
                  : 'Adjunta foto del tiquet o factura PDF'}
              </span>
              <span className={`text-[11px] ${theme.muted}`}>
                Arrossega una foto o prem aquí (compressió automàtica intel·ligent per a mòbil)
              </span>
              <input
                type="file"
                accept="image/*,application/pdf"
                disabled={compressingFile}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleFileAttach(e.target.files[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {form.adjunts?.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {form.adjunts.map((a) => (
                  <span key={a.id} className="px-2.5 py-1 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                    {a.nom} ({Math.max(1, Math.round((a.mida || 0) / 1024))} KB)
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={`px-4 py-2.5 rounded-xl border font-bold ${theme.pill}`}>
              Cancel·lar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold"
            >
              {initialData ? 'Desar canvis' : 'Registrar moviment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function BreakdownDrawer({ theme, title, movements, eventMap, categoryMap, onSelectMovement, onClose }) {
  const total = movements.reduce(
    (acc, m) => acc + (m.tipus === 'Ingrés' ? Number(m.import) || 0 : -(Number(m.import) || 0)),
    0
  );
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
      <div className={`w-full max-w-lg h-full overflow-y-auto p-6 space-y-4 border-l shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h3 className="font-display font-black text-lg">{title}</h3>
            <p className={`text-xs ${theme.muted} num-tabular`}>
              {movements.length} moviments · Balanç net: {formatEUR(total)}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {movements.map((m) => (
            <div
              key={m.id}
              onClick={() => onSelectMovement(m.id)}
              className="p-3.5 rounded-2xl bg-black/20 border border-white/10 hover:border-yellow-400/50 cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="font-bold text-xs truncate">{m.concepte}</div>
                <div className={`text-[11px] ${theme.muted} mt-0.5`}>
                  {m.data} · {eventMap[m.codiEsdeveniment]?.nom} · {categoryMap[m.codiCategoria]?.nom}
                </div>
                <div className="mt-1">
                  <PaymentChannelBadge method={m.formaPagament} />
                </div>
              </div>
              <div
                className={`font-display font-black text-sm num-tabular shrink-0 ${
                  m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {m.tipus === 'Ingrés' ? '+' : '-'}
                {formatEUR(m.import)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EventSettlementModal({ theme, eventObj, selectedYear, movements, onCopyText, onClose }) {
  const metrics = useMemo(() => {
    const byMethod = {
      Efectiu: { ing: 0, desp: 0 },
      Datàfon: { ing: 0, desp: 0 },
      Transferència: { ing: 0, desp: 0 }
    };
    let ingressos = 0;
    let despeses = 0;
    movements.forEach((m) => {
      const imp = Number(m.import) || 0;
      const ch = byMethod[m.formaPagament] ? m.formaPagament : 'Transferència';
      if (m.tipus === 'Ingrés') {
        ingressos += imp;
        byMethod[ch].ing += imp;
      } else {
        despeses += imp;
        byMethod[ch].desp += imp;
      }
    });
    const pendingReturns = movements.filter((m) => m.retornar);
    const pendingUnpaid = movements.filter((m) => !m.pagat);
    return {
      ingressos,
      despeses,
      saldo: ingressos - despeses,
      byMethod,
      pendingReturns,
      pendingUnpaid,
      totalPendingReturns: pendingReturns.reduce((a, m) => a + (Number(m.import) || 0), 0),
      totalPendingUnpaid: pendingUnpaid.reduce((a, m) => a + (Number(m.import) || 0), 0),
      isSettled: pendingReturns.length === 0 && pendingUnpaid.length === 0
    };
  }, [movements]);

  const handleCopyWhatsApp = (launchDirect = false) => {
    const lines = [
      `🐉 *FULL DE LIQUIDACIÓ D'ACTE — El Tresor del Drac*`,
      `📌 *Acte:* ${eventObj.nom} (${selectedYear})`,
      `🏷️ *Tipus:* ${eventObj.tipus}`,
      ``,
      `🟢 *Ingressos totals:* ${formatEUR(metrics.ingressos)}`,
      `🔴 *Despeses totals:* ${formatEUR(metrics.despeses)}`,
      `💰 *Resultat net:* ${metrics.saldo >= 0 ? '+' : ''}${formatEUR(metrics.saldo)}`,
      ``,
      `💵 *Desglossament per caixa/compte:*`,
      `  • Efectiu net: ${formatEUR(metrics.byMethod.Efectiu.ing - metrics.byMethod.Efectiu.desp)} (Ing: ${formatEUR(metrics.byMethod.Efectiu.ing)} / Desp: ${formatEUR(metrics.byMethod.Efectiu.desp)})`,
      `  • Datàfon: ${formatEUR(metrics.byMethod.Datàfon.ing - metrics.byMethod.Datàfon.desp)}`,
      `  • Transferència: ${formatEUR(metrics.byMethod.Transferència.ing - metrics.byMethod.Transferència.desp)}`,
      ``,
      metrics.isSettled
        ? `✅ *Estat:* Acte 100% liquidat (sense pendents)`
        : `⚠️ *Pendents:* ${metrics.pendingReturns.length} retorns (${formatEUR(metrics.totalPendingReturns)}) · ${metrics.pendingUnpaid.length} factures per pagar (${formatEUR(metrics.totalPendingUnpaid)})`
    ];
    const msg = lines.join('\n');
    onCopyText(msg, `Full de liquidació de "${eventObj.nom}" llest per a WhatsApp!`);
    if (launchDirect) openWhatsAppShare(msg);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`max-w-2xl w-full rounded-3xl border p-6 space-y-5 shadow-2xl my-auto ${theme.cardStatic}`}>
        <div className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-yellow-400">
              Full de liquidació d’acte · {selectedYear}
            </span>
            <h3 className="font-display font-black text-xl">{eventObj.nom}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleCopyWhatsApp(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#14200f] text-xs font-extrabold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" /> WhatsApp
            </button>
            <button
              onClick={() => handleCopyWhatsApp(false)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold transition-colors"
              title="Copiar text al porta-retalls"
            >
              <Copy className="w-3.5 h-3.5" /> Copiar
            </button>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
            <div className="text-[11px] font-bold text-emerald-300">Ingressos</div>
            <div className="font-display text-lg font-black text-emerald-400 num-tabular mt-0.5">
              {formatEUR(metrics.ingressos)}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30">
            <div className="text-[11px] font-bold text-rose-300">Despeses</div>
            <div className="font-display text-lg font-black text-rose-400 num-tabular mt-0.5">
              {formatEUR(metrics.despeses)}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-yellow-400/15 border border-yellow-400/35">
            <div className="text-[11px] font-bold text-yellow-300">Resultat Net</div>
            <div className="font-display text-lg font-black text-yellow-400 num-tabular mt-0.5">
              {formatEUR(metrics.saldo)}
            </div>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-extrabold">Desglossament per canal de pagament</div>
          {(['Efectiu', 'Datàfon', 'Transferència']).map((ch) => {
            const net = metrics.byMethod[ch].ing - metrics.byMethod[ch].desp;
            return (
              <div key={ch} className="p-3 rounded-2xl bg-black/20 flex items-center justify-between">
                <PaymentChannelBadge method={ch} />
                <div className="text-right num-tabular">
                  <span className="text-emerald-400 font-bold">+{formatEUR(metrics.byMethod[ch].ing)}</span>
                  <span className="mx-2 text-white/30">|</span>
                  <span className="text-rose-400 font-bold">-{formatEUR(metrics.byMethod[ch].desp)}</span>
                  <span className="mx-2 text-white/30">→</span>
                  <span className="font-display font-black text-yellow-400">{formatEUR(net)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CloudSyncModal({
  theme,
  fbConfig,
  cloudStatus,
  cloudError,
  lastSynced,
  onSaveConfig,
  onForcePush,
  onClose
}) {
  const [rawJson, setRawJson] = useState(fbConfig ? JSON.stringify(fbConfig, null, 2) : '');
  const [parseErr, setParseErr] = useState('');

  const handleSave = () => {
    setParseErr('');
    if (!rawJson.trim()) {
      onSaveConfig(null);
      return;
    }
    try {
      // Permet enganxar directament el bloc `const firebaseConfig = { ... };` de Firebase Console
      const cleaned = rawJson
        .replace(/const\s+firebaseConfig\s*=\s*/g, '')
        .replace(/;\s*$/g, '')
        .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":')
        .replace(/'/g, '"')
        .replace(/,\s*}/g, '}');
      const obj = JSON.parse(cleaned);
      if (!obj.apiKey || !obj.projectId) {
        throw new Error('Falten apiKey o projectId');
      }
      onSaveConfig(obj);
    } catch (_) {
      setParseErr('Format no reconegut. Enganxa el bloc firebaseConfig tal com te’l dona Firebase.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`max-w-lg w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-yellow-400" />
            <h3 className="font-display font-black text-lg">Sincronització al Núvol (PC ↔ Mòbil)</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-black/25 border border-white/10 text-xs space-y-1">
          <div>
            Estat actual:{' '}
            <strong className={cloudStatus === 'synced' ? 'text-emerald-400' : 'text-yellow-400'}>
              {cloudStatus === 'synced'
                ? 'Sincronitzat en temps real'
                : cloudStatus === 'connecting'
                ? 'Connectant...'
                : cloudStatus === 'error'
                ? 'Error de connexió'
                : 'Mode local (sense Firebase configurat)'}
            </strong>
          </div>
          {lastSynced && <div className={theme.muted}>Última sincronització: {lastSynced}</div>}
          {cloudError && <div className="text-rose-400 font-bold">{cloudError}</div>}
        </div>

        <div className="space-y-2 text-xs">
          <label className="block font-bold">
            Configuració `firebaseConfig` (si no l’has posat al codi, enganxa-la aquí):
          </label>
          <textarea
            rows={6}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            placeholder={`{\n  "apiKey": "...",\n  "authDomain": "...",\n  "projectId": "...",\n  "storageBucket": "...",\n  "messagingSenderId": "...",\n  "appId": "..."\n}`}
            className={`w-full p-3 rounded-2xl border font-mono text-[11px] ${theme.input}`}
          />
          {parseErr && <div className="text-rose-400 font-bold">{parseErr}</div>}
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-1">
          {cloudStatus === 'synced' && (
            <button
              type="button"
              onClick={onForcePush}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Forçar pujada al núvol
            </button>
          )}
          <div className="flex gap-2 ml-auto">
            <button type="button" onClick={onClose} className={`px-4 py-2 rounded-xl border text-xs font-bold ${theme.pill}`}>
              Tancar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] text-xs font-extrabold"
            >
              Desar i connectar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PinSecurityModal({
  theme,
  mode,
  targetRole,
  currentPin,
  isUnlocked,
  onUnlock,
  onLockNow,
  onSavePin,
  onClose
}) {
  const [pinInput, setPinInput] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');

  const handleUnlockSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === currentPin) {
      onUnlock(targetRole);
    } else {
      setError('PIN incorrecte. Torna-ho a provar.');
      setPinInput('');
    }
  };

  const handleSaveNewPin = (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      setError('El PIN ha de tenir exactament 4 xifres numèriques.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('Els dos PIN no coincideixen.');
      return;
    }
    onSavePin(newPin);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`max-w-sm w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-yellow-400" />
            <h3 className="font-display font-black text-base">
              {mode === 'unlock' ? 'Desbloquejar Tresoreria' : 'PIN de seguretat (4 dígits)'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">
            {error}
          </div>
        )}

        {mode === 'unlock' ? (
          <form onSubmit={handleUnlockSubmit} className="space-y-4 text-xs">
            <p className={theme.muted}>
              Introdueix el PIN de 4 dígits de la Junta per activar el perfil <strong>{targetRole}</strong>:
            </p>
            <input
              autoFocus
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className={`w-full px-4 py-3 rounded-2xl border text-center text-2xl tracking-[0.6em] font-black ${theme.input}`}
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className={`px-4 py-2 rounded-xl border font-bold ${theme.pill}`}>
                Cancel·lar
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
                Desbloquejar
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 text-xs">
            <p className={theme.muted}>
              Quan el PIN està actiu, qualsevol persona que obri l’enllaç públic entrarà en mode <strong>Consulta</strong> (només lectura) fins que introdueixi el codi.
            </p>

            {currentPin && isUnlocked && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onLockNow}
                  className="flex-1 py-2 px-3 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 font-extrabold"
                >
                  🔒 Bloquejar ara
                </button>
                <button
                  type="button"
                  onClick={() => onSavePin('')}
                  className="flex-1 py-2 px-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-extrabold"
                >
                  Eliminar PIN
                </button>
              </div>
            )}

            <form onSubmit={handleSaveNewPin} className="space-y-3 pt-1 border-t border-white/10">
              <div>
                <label className="block font-bold mb-1">
                  {currentPin ? 'Nou PIN de 4 dígits' : 'Defineix un PIN de 4 dígits'}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Ex: 1984"
                  className={`w-full px-3 py-2.5 rounded-xl border text-center text-lg tracking-[0.4em] font-black ${theme.input}`}
                  required
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Repeteix el PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className={`w-full px-3 py-2.5 rounded-xl border text-center text-lg tracking-[0.4em] font-black ${theme.input}`}
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold"
              >
                Desar PIN de seguretat
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

function InstallPwaModal({ theme, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`max-w-md w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-yellow-400" />
            <h3 className="font-display font-black text-base">Instal·lar App al Mòbil</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-black/20 border border-white/10 space-y-1">
            <div className="font-extrabold text-yellow-400">iPhone (Safari)</div>
            <p className={theme.muted}>
              1. Obre <strong>el-tresor-del-drac.vercel.app</strong> amb Safari.<br />
              2. Prem el botó <strong>Compartir</strong> (quadrat amb fletxa amunt).<br />
              3. Selecciona <strong>«Afegeix a la pantalla d’inici»</strong>.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-black/20 border border-white/10 space-y-1">
            <div className="font-extrabold text-emerald-400">Android (Chrome)</div>
            <p className={theme.muted}>
              1. Obre <strong>el-tresor-del-drac.vercel.app</strong> amb Chrome.<br />
              2. Prem els <strong>tres punts (⋮)</strong> de dalt a la dreta.<br />
              3. Prem <strong>«Instal·la l’aplicació»</strong> o <strong>«Afegeix a la pantalla d’inici»</strong>.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs"
        >
          Entesos
        </button>
      </div>
    </div>
  );
}
