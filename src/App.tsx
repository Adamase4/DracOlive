import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  Receipt,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  FileText,
  Image,
  Trash2,
  Edit3,
  Eye,
  X,
  Check,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Calendar,
  Tag,
  FolderKanban,
  History,
  Shield,
  Cloud,
  CloudOff,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  Paperclip,
  Printer,
  FileSpreadsheet,
  Database,
  Flame,
  Sparkles,
  Sun,
  Moon,
  Command,
  PanelLeftClose,
  PanelLeftOpen,
  CreditCard,
  Banknote,
  Building2,
  UserCheck,
  ArrowUpRight,
  ArrowDownRight,
  Home,
  Compass,
  Zap,
  ScanLine,
  Camera,
  Smartphone,
  Wifi,
  WifiOff,
  FileCheck2,
  Lock,
  Unlock,
  Target,
  Award,
  Coins,
  Repeat,
  LayoutGrid,
  List,
  CheckSquare,
  Square,
  BarChart3,
  BookOpen,
  Users,
  User,
  Euro,
  Save,
  Copy,
  Share2,
  FileJson
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, deleteDoc, onSnapshot, collection, writeBatch } from 'firebase/firestore';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

// ============================================================================
// CONFIGURACIÓ DEL NÚVOL (FIRESTORE) PER A SINCRONITZACIÓ MULTIDISPOSITIU
// ============================================================================
// Si publiques a Vercel/GitHub, enganxa aquí dins les teves claus de Firebase
// perquè l'ordinador i tots els mòbils de la Junta se sincronitzin sols:
const MANUAL_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBa5CNX9QBfUR7XVIdJSJwAY6h5_rEBCAU',
  authDomain: 'el-tresor-del-drac.firebaseapp.com',
  projectId: 'el-tresor-del-drac',
  storageBucket: 'el-tresor-del-drac.firebasestorage.app',
  messagingSenderId: '697839585559',
  appId: '1:697839585559:web:cc8569cda4363128cf4f52'
};

const resolveFirebaseConfig = (runtimeConfig = null) => {
  if (runtimeConfig && runtimeConfig.apiKey && runtimeConfig.projectId) {
    return runtimeConfig;
  }
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    try {
      const parsed = typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config;
      if (parsed && parsed.apiKey) return parsed;
    } catch (e) {}
  }
  if (MANUAL_FIREBASE_CONFIG.apiKey && MANUAL_FIREBASE_CONFIG.projectId) {
    return MANUAL_FIREBASE_CONFIG;
  }
  try {
    const envRaw = import.meta?.env?.VITE_FIREBASE_CONFIG;
    if (envRaw) {
      const parsedEnv = JSON.parse(envRaw);
      if (parsedEnv && parsedEnv.apiKey) return parsedEnv;
    }
    if (import.meta?.env?.VITE_FIREBASE_API_KEY && import.meta?.env?.VITE_FIREBASE_PROJECT_ID) {
      return {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
        appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
      };
    }
  } catch (e) {}
  return null;
};

// ============================================================================
// DADES REALS DE L'EXCEL: "El Tresor del Drac – dades.xlsx" (83 MOVIMENTS)
// ============================================================================

const INITIAL_EXERCICIS = [
  { any: 2026, estat: 'obert' },
  { any: 2025, estat: 'obert' }
];

const INITIAL_ESDEVENIMENTS = [
  { codi: 'NIT_BESTIES_3', nom: 'Nit de les Bèsties III', tipus: 'Esdeveniment propi', actiu: true, pressupostIngressos: 8000, pressupostDespeses: 6500 },
  { codi: 'FESTA_MAJOR', nom: 'Festa Major + Tardeo', tipus: 'Barra en festa', actiu: true, pressupostIngressos: 10500, pressupostDespeses: 4000 },
  { codi: 'MIQUELETS', nom: 'Miquelets', tipus: 'Barra en festa', actiu: true, pressupostIngressos: 2200, pressupostDespeses: 1600 },
  { codi: 'SANT_JORDI', nom: 'Sant Jordi', tipus: 'Parada', actiu: true, pressupostIngressos: 1200, pressupostDespeses: 350 },
  { codi: 'CROM', nom: 'Festival CROM', tipus: 'Barra en festa', actiu: true, pressupostIngressos: 500, pressupostDespeses: 450 },
  { codi: 'VOLLEY', nom: 'Torneig Volley', tipus: 'Barra en festa', actiu: true, pressupostIngressos: 200, pressupostDespeses: 120 },
  { codi: 'CORREFOC_STCUGAT', nom: 'Correfoc St Cugat', tipus: 'Correfoc', actiu: true, pressupostIngressos: 0, pressupostDespeses: 150 },
  { codi: 'CORREFOC_MONTCADA_I_', nom: 'Correfoc Montcada i Reixac', tipus: 'Correfoc', actiu: true, pressupostIngressos: 0, pressupostDespeses: 120 },
  { codi: 'GRADUACIO_GRAN', nom: 'Graduació Granollers', tipus: 'Actuació (bolo)', actiu: true, pressupostIngressos: 300, pressupostDespeses: 0 },
  { codi: 'BODA', nom: 'Boda Raúl Agudo', tipus: 'Actuació (bolo)', actiu: true, pressupostIngressos: 100, pressupostDespeses: 0 },
  { codi: 'BOLOS', nom: 'Bolos i actuacions', tipus: 'Actuació (bolo)', actiu: true, pressupostIngressos: 500, pressupostDespeses: 100 },
  { codi: 'FUNCIONAMENT', nom: 'Funcionament (sense esdeveniment)', tipus: 'Funcionament', actiu: true, pressupostIngressos: 0, pressupostDespeses: 1800 }
];

const INITIAL_CATEGORIES = [
  { codi: 'BEGUDES', nom: 'Begudes', compteDespeses: '600', compteIngressos: '608', activa: true, color: '#6b8e23' },
  { codi: 'MATERIAL', nom: 'Material', compteDespeses: '602', compteIngressos: '', activa: true, color: '#eab308' },
  { codi: 'ROBA', nom: 'Roba', compteDespeses: '602', compteIngressos: '', activa: true, color: '#4d7c0f' },
  { codi: 'PIROTECNIA', nom: 'Pirotècnia', compteDespeses: '602', compteIngressos: '', activa: true, color: '#ea580c' },
  { codi: 'FURGO', nom: 'Furgo', compteDespeses: '621', compteIngressos: '', activa: true, color: '#ca8a04' },
  { codi: 'SOPARS', nom: 'Sopars', compteDespeses: '629', compteIngressos: '', activa: true, color: '#84cc16' },
  { codi: 'BARRES', nom: 'Barres', compteDespeses: '621', compteIngressos: '700', activa: true, color: '#16a34a' },
  { codi: 'BOLOS', nom: 'Bolos', compteDespeses: '', compteIngressos: '705', activa: true, color: '#f59e0b' },
  { codi: 'PATROCINADORS', nom: 'Patrocinadors', compteDespeses: '', compteIngressos: '723', activa: true, color: '#3f6212' },
  { codi: 'SUBVENCIONS', nom: 'Subvencions', compteDespeses: '', compteIngressos: '740', activa: true, color: '#d97706' }
];

// [id, data, any, tipus('I'|'D'), concepte, import, codi_esdeveniment, codi_categoria, forma_pagament, responsable, pagat, retornar, factura]
const RAW_MOVEMENTS = [
  ["429a2866", "2025-07-27", 2025, "I", "Bolo Can Villalba", 181.0, "BOLOS", "BOLOS", "Efectiu", "", 1, 0, 0],
  ["bf8c0f52", "2025-07-27", 2025, "D", "Sopar Bolo Can Villalba", 51.5, "BOLOS", "SOPARS", "Efectiu", "Adán", 1, 0, 0],
  ["45505d66", "2025-09-06", 2025, "D", "Fundes 1a + 3a", 60.0, "FUNCIONAMENT", "MATERIAL", "Efectiu", "Adán", 1, 0, 0],
  ["a849921c", "2025-09-18", 2025, "D", "6 baquetes", 36.01, "FUNCIONAMENT", "MATERIAL", "Transferència", "Adán", 1, 0, 0],
  ["e5d3d965", "2025-10-08", 2025, "D", "Beguda Punt Taronja Miquelets", 684.1, "MIQUELETS", "BEGUDES", "Transferència", "Adán", 1, 0, 0],
  ["8a7c7b0a", "2025-10-09", 2025, "D", "Comanda Ardeco's 1", 181.39, "FUNCIONAMENT", "ROBA", "Transferència", "UEC", 1, 0, 0],
  ["0ca8b6ff", "2025-10-17", 2025, "I", "Servei Miquelets", 300.0, "MIQUELETS", "BARRES", "Efectiu", "", 1, 0, 0],
  ["200d6ad2", "2025-10-17", 2025, "D", "Material Eva", 19.05, "FUNCIONAMENT", "MATERIAL", "Efectiu", "Eva", 1, 0, 0],
  ["66e9c92e", "2025-10-17", 2025, "I", "Datàfon Miquelets", 1047.0, "MIQUELETS", "BARRES", "Datàfon", "", 1, 0, 0],
  ["a388c514", "2025-10-17", 2025, "I", "Efectiu Barra Miquelets", 492.0, "MIQUELETS", "BARRES", "Efectiu", "", 1, 0, 0],
  ["e6c76828", "2025-10-18", 2025, "D", "Lloguer Barres", 20.0, "MIQUELETS", "BARRES", "Efectiu", "", 1, 0, 0],
  ["f7ce8603", "2025-10-18", 2025, "D", "Furgo Miquelets + Benzina", 109.1, "MIQUELETS", "FURGO", "Transferència", "", 1, 0, 0],
  ["82dbf755", "2025-10-30", 2025, "D", "Beguda Ximo Miquelets", 732.71, "MIQUELETS", "BEGUDES", "Transferència", "", 1, 0, 0],
  ["abea54e4", "2025-11-01", 2025, "I", "Boda Raúl Agudo", 70.0, "BODA", "BOLOS", "Efectiu", "", 1, 0, 0],
  ["5e3fe996", "2025-11-03", 2025, "D", "Bateria Drac", 49.95, "FUNCIONAMENT", "MATERIAL", "Efectiu", "Adán", 1, 0, 0],
  ["7c1ac890", "2025-11-05", 2025, "I", "\"Pagament\" Begudes UEC", 157.54, "MIQUELETS", "BEGUDES", "Transferència", "", 1, 0, 0],
  ["9b852d38", "2025-11-05", 2025, "I", "Retorn Begudes Punt Taronja", 154.64, "MIQUELETS", "BEGUDES", "Datàfon", "", 1, 0, 0],
  ["c1ea75ca", "2025-11-07", 2025, "D", "Varilles Maces + Varnís", 30.5, "FUNCIONAMENT", "MATERIAL", "Datàfon", "Adán", 1, 0, 0],
  ["66dcd3e3", "2025-11-08", 2025, "D", "Comanda Ardeco's 2", 82.38, "FUNCIONAMENT", "ROBA", "Transferència", "UEC", 1, 0, 0],
  ["d12acd9a", "2025-12-15", 2025, "D", "Rentadora Casaques", 8.0, "FUNCIONAMENT", "ROBA", "Efectiu", "", 1, 0, 0],
  ["b2bf6ab3", "2026-01-05", 2026, "D", "Material Corones Cavalcada", 13.0, "FUNCIONAMENT", "MATERIAL", "Efectiu", "Maruxi", 1, 0, 0],
  ["59f91c3f", "2026-01-19", 2026, "D", "Roses", 306.09, "SANT_JORDI", "MATERIAL", "Transferència", "Cris (UEC)", 1, 0, 0],
  ["fc1414b4", "2026-01-24", 2026, "D", "Furgo Parets + Benzina", 98.48, "FUNCIONAMENT", "FURGO", "Transferència", "Adán", 1, 0, 0],
  ["ee94f4b6", "2026-02-07", 2026, "I", "Taller Batucada Casal", 60.0, "BOLOS", "BOLOS", "Efectiu", "Adán", 1, 0, 0],
  ["6358ba39", "2026-02-14", 2026, "D", "Comanda Ardeco's 3", 36.19, "FUNCIONAMENT", "ROBA", "Transferència", "UEC", 1, 0, 0],
  ["a0491e8a", "2026-03-16", 2026, "D", "Comanda Punt Taronja CROM", 338.21, "CROM", "BEGUDES", "Transferència", "UEC", 1, 0, 0],
  ["dddf235d", "2026-03-20", 2026, "D", "Comanda Gros Mercat CROM", 99.97, "CROM", "BEGUDES", "Efectiu", "Adán", 1, 0, 0],
  ["c7f0880c", "2026-03-21", 2026, "I", "Datàfon CROM", 194.8, "CROM", "BARRES", "Datàfon", "", 1, 0, 0],
  ["07c3565e", "2026-03-22", 2026, "I", "Retorn Begudes Voluntaris CROM", 30.0, "CROM", "BARRES", "Efectiu", "", 1, 0, 0],
  ["311bd790", "2026-03-22", 2026, "I", "Datàfon CROM", 59.7, "CROM", "BARRES", "Datàfon", "", 1, 0, 0],
  ["5f4e6c3f", "2026-03-22", 2026, "I", "Efectiu CROM", 171.0, "CROM", "BARRES", "Efectiu", "", 1, 0, 0],
  ["c268bfa5", "2026-04-04", 2026, "D", "Gros Mercat Torneig Volley", 101.0, "VOLLEY", "BEGUDES", "Transferència", "Adán", 1, 0, 0],
  ["c34bc5ab", "2026-04-05", 2026, "I", "Datàfon Torneig Volley", 76.5, "VOLLEY", "BARRES", "Datàfon", "", 1, 0, 0],
  ["d8a31ab8", "2026-04-05", 2026, "I", "Efectiu Torneig Volley", 39.0, "VOLLEY", "BARRES", "Efectiu", "", 1, 0, 0],
  ["0bddb4b9", "2026-04-09", 2026, "I", "Graduació Granollers 2", 150.0, "GRADUACIO_GRAN", "BOLOS", "Transferència", "", 1, 0, 0],
  ["6e00d458", "2026-04-09", 2026, "I", "Graduació Granollers", 150.0, "GRADUACIO_GRAN", "BOLOS", "Transferència", "", 1, 0, 0],
  ["c10b47b1", "2026-04-09", 2026, "D", "Furgo St Just Desvern", 113.2, "FUNCIONAMENT", "FURGO", "Transferència", "Edgar", 1, 0, 0],
  ["27fbb552", "2026-04-14", 2026, "D", "Material Roses", 7.5, "SANT_JORDI", "MATERIAL", "Efectiu", "", 1, 0, 0],
  ["03fe50d3", "2026-04-15", 2026, "D", "Furgo St Cugat", 120.95, "FUNCIONAMENT", "FURGO", "Transferència", "", 1, 0, 0],
  ["aead57a5", "2026-04-15", 2026, "D", "Material Reparació Drac", 6.95, "FUNCIONAMENT", "MATERIAL", "Efectiu", "", 1, 0, 0],
  ["b60fabb7", "2026-04-15", 2026, "D", "Material Drac", 28.6, "FUNCIONAMENT", "MATERIAL", "Efectiu", "", 1, 0, 0],
  ["2d485f09", "2026-04-21", 2026, "D", "Piro St Cugat", 100.0, "CORREFOC_STCUGAT", "PIROTECNIA", "Transferència", "UEC", 1, 0, 0],
  ["5d922c99", "2026-04-23", 2026, "I", "Benefici St Jordi", 496.44, "SANT_JORDI", "BARRES", "Efectiu", "", 1, 0, 0],
  ["ecb47754", "2026-04-23", 2026, "I", "Datàfon Benefici St Jordi", 584.5, "SANT_JORDI", "BARRES", "Datàfon", "", 1, 0, 0],
  ["aa94e351", "2026-05-25", 2026, "D", "Comanda Ardeo's 4", 48.4, "FUNCIONAMENT", "ROBA", "Transferència", "UEC", 1, 0, 0],
  ["01e4416b", "2026-06-02", 2026, "D", "Gots", 559.63, "FUNCIONAMENT", "MATERIAL", "Transferència", "UEC", 1, 0, 0],
  ["0c3be8da", "2026-06-06", 2026, "D", "Sopar St Oliva", 136.9, "FUNCIONAMENT", "SOPARS", "Transferència", "UEC", 1, 0, 0],
  ["1c0c1cda", "2026-06-27", 2026, "D", "Donació Creixen Povill", 400.0, "FESTA_MAJOR", "BEGUDES", "Efectiu", "UEC", 1, 0, 0],
  ["2df550e1", "2026-06-27", 2026, "I", "Datàfon 1 Festa Major + Tardeo", 893.5, "FESTA_MAJOR", "BARRES", "Datàfon", "", 1, 0, 0],
  ["316c26dd", "2026-06-27", 2026, "I", "Datàfon 2 Festa Major + Tardeo", 3785.45, "FESTA_MAJOR", "BARRES", "Datàfon", "", 1, 0, 0],
  ["6164d5c8", "2026-06-27", 2026, "I", "Datàfon 3 Festa Major + Tardeo", 2918.0, "FESTA_MAJOR", "BARRES", "Datàfon", "", 1, 0, 0],
  ["d40cfb5a", "2026-06-27", 2026, "D", "La Teva Barra", 3300.51, "FESTA_MAJOR", "BEGUDES", "Transferència", "UEC", 1, 0, 0],
  ["da447991", "2026-06-27", 2026, "I", "Efectiu Festa Major + Tardeo", 2867.3, "FESTA_MAJOR", "BARRES", "Efectiu", "", 1, 0, 0],
  ["10663f5b", "2026-07-11", 2026, "D", "Furgo Correfoc Banyeres", 141.24, "FUNCIONAMENT", "FURGO", "Transferència", "UEC", 1, 0, 0],
  ["4e8c442f", "2026-07-24", 2026, "I", "Bolo Oasis", 200.0, "BOLOS", "BOLOS", "Efectiu", "", 1, 0, 0],
  ["8353be77", "2026-09-02", 2026, "D", "Furgo Vendrell", 125.02, "FUNCIONAMENT", "FURGO", "Datàfon", "Michael", 1, 0, 1],
  ["f972ca90", "2026-09-14", 2026, "I", "Subvenció Ajuntament", 3500.0, "NIT_BESTIES_3", "SUBVENCIONS", "Datàfon", "UEC", 1, 0, 0],
  ["0adfb69e", "2026-09-25", 2026, "D", "Reparació Drac", 3.48, "FUNCIONAMENT", "MATERIAL", "Efectiu", "Paula", 1, 0, 0],
  ["25c90170", "2026-09-29", 2026, "D", "Piro Nit de les Bèsties", 1932.95, "NIT_BESTIES_3", "PIROTECNIA", "Datàfon", "UEC", 1, 0, 1],
  ["fb8d8ea1", "2026-10-03", 2026, "D", "Comanda Ardeco's Xavi + Martin", 19.97, "FUNCIONAMENT", "ROBA", "Datàfon", "UEC", 1, 0, 1],
  ["5f3d97e8", "2026-10-14", 2026, "D", "Beguda Punt Taronja Nit de les Bèsties III", 441.39, "NIT_BESTIES_3", "BEGUDES", "Efectiu", "UEC", 1, 0, 0],
  ["556a17b6", "2026-10-15", 2026, "I", "Monsalmó", 50.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "Cholin / Cris", 1, 0, 0],
  ["72d4e984", "2026-10-15", 2026, "D", "TOIS TOIS", 378.73, "NIT_BESTIES_3", "MATERIAL", "Datàfon", "UEC", 1, 0, 1],
  ["7d088275", "2026-10-15", 2026, "I", "Gestion de Seguros Olesa SL", 50.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "Cholin / Cris", 1, 0, 0],
  ["1b217d87", "2026-10-31", 2026, "I", "VERMUTERIA", 50.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "UEC", 1, 0, 0],
  ["208b112b", "2026-10-31", 2026, "I", "Ardeco's", 70.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "UEC", 1, 0, 0],
  ["26626450", "2026-10-31", 2026, "I", "Tallers Albureca", 100.0, "NIT_BESTIES_3", "PATROCINADORS", "Datàfon", "UEC", 1, 0, 0],
  ["39d30cef", "2026-10-31", 2026, "I", "Ingrés Datàfon", 1800.0, "NIT_BESTIES_3", "BARRES", "Datàfon", "UEC", 1, 0, 0],
  ["446698c6", "2026-10-31", 2026, "I", "Paper d'Estrassa", 100.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "UEC", 1, 0, 0],
  ["44c694b7", "2026-10-31", 2026, "I", "CMO", 200.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "UEC", 1, 0, 0],
  ["4aaa79aa", "2026-10-31", 2026, "I", "0% GLUTEN", 50.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "UEC", 1, 0, 0],
  ["538bde4b", "2026-10-31", 2026, "I", "TGO", 100.0, "NIT_BESTIES_3", "PATROCINADORS", "Datàfon", "UEC", 1, 0, 0],
  ["59554e2d", "2026-10-31", 2026, "D", "Seguretat", 163.35, "NIT_BESTIES_3", "MATERIAL", "Datàfon", "UEC", 0, 0, 0],
  ["622b73cf", "2026-10-31", 2026, "I", "Fusteria", 50.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "UEC", 1, 0, 0],
  ["6d30af9b", "2026-10-31", 2026, "D", "Ambulància Nit de les Bèsties 3", 209.47, "NIT_BESTIES_3", "MATERIAL", "Datàfon", "UEC", 0, 0, 1],
  ["8086094e", "2026-10-31", 2026, "D", "So i llums", 1681.3, "NIT_BESTIES_3", "MATERIAL", "Datàfon", "UEC", 0, 0, 1],
  ["9fc3bcdf", "2026-10-31", 2026, "I", "GABINET DENTAL", 50.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "UEC", 1, 0, 0],
  ["a5a91f98", "2026-10-31", 2026, "I", "DELKA", 50.0, "NIT_BESTIES_3", "PATROCINADORS", "Efectiu", "", 1, 0, 0],
  ["c8ceb6be", "2026-10-31", 2026, "D", "Seguretat", 163.35, "NIT_BESTIES_3", "MATERIAL", "Datàfon", "UEC", 1, 0, 0],
  ["d7f9222c", "2026-10-31", 2026, "I", "Ingrés Efectiu", 1400.0, "NIT_BESTIES_3", "BARRES", "Efectiu", "UEC", 1, 0, 0],
  ["d814be5b", "2026-10-31", 2026, "D", "Dinar popular", 1300.0, "NIT_BESTIES_3", "BEGUDES", "Efectiu", "UEC", 1, 0, 0],
  ["fa432005", "2026-10-31", 2026, "D", "Enterprise Adán", 206.24, "NIT_BESTIES_3", "FURGO", "Datàfon", "Adán", 1, 0, 1],
  ["5e336c60", "2026-11-07", 2026, "D", "Furgo Montcada", 82.01, "CORREFOC_MONTCADA_I_", "FURGO", "Datàfon", "Adán", 1, 1, 0]
];

const buildInitialMovements = () =>
  RAW_MOVEMENTS.map(([id, data, any, t, concepte, imp, codiEsd, codiCat, fp, resp, pag, ret, fac]) => ({
    id,
    data,
    any,
    tipus: t === 'I' ? 'Ingrés' : 'Despesa',
    concepte,
    import: imp,
    codiEsdeveniment: codiEsd,
    codiCategoria: codiCat,
    formaPagament: fp,
    responsable: resp,
    pagat: Boolean(pag),
    retornar: Boolean(ret),
    factura: Boolean(fac),
    notes: '',
    adjunts: []
  }));

const INITIAL_AUDIT = [
  { id: 'aud-1', dataHora: '2026-11-11 08:00', qui: 'Junta', rol: 'Administrador', accio: 'Importar full', detall: 'Drac_Finance.xlsx · 82 moviments del 27/07/2025 al 31/10/2026' },
  { id: 'aud-2', dataHora: '2026-11-11 13:00', qui: 'Jo', rol: 'Tresoreria', accio: 'Còpia de seguretat', detall: 'Còpia completa descarregada' },
  { id: 'aud-3', dataHora: '2026-11-11 13:26', qui: 'Jo', rol: 'Tresoreria', accio: 'Crear acte', detall: 'CORREFOC_MONTCADA_I_ · Correfoc Montcada i Reixac' },
  { id: 'aud-4', dataHora: '2026-11-11 13:27', qui: 'Jo', rol: 'Tresoreria', accio: 'Crear moviment', detall: '5e336c60 · Furgo Montcada · 82,01 € (validat)' },
  { id: 'aud-5', dataHora: '2026-11-11 14:55', qui: 'Jo', rol: 'Tresoreria', accio: 'Marcar retornat', detall: '0adfb69e · Reparació Drac · 3,48 € retornat a Paula' },
  { id: 'aud-6', dataHora: '2026-11-12 12:29', qui: 'Jo', rol: 'Tresoreria', accio: 'Restaurar còpia', detall: '83 moviments restaurats i verificats' }
];

const QUICK_TEMPLATES = [
  { label: 'Furgo + Benzina', tipus: 'Despesa', concepte: 'Lloguer Furgo + Benzina', codiCategoria: 'FURGO', formaPagament: 'Transferència', factura: true },
  { label: 'Comanda Begudes', tipus: 'Despesa', concepte: 'Comanda Begudes Barra', codiCategoria: 'BEGUDES', formaPagament: 'Transferència', factura: true },
  { label: 'Pirotècnia', tipus: 'Despesa', concepte: 'Material Pirotècnia Correfoc', codiCategoria: 'PIROTECNIA', formaPagament: 'Datàfon', factura: true },
  { label: 'Sopar Colla', tipus: 'Despesa', concepte: 'Sopar germanor colla', codiCategoria: 'SOPARS', formaPagament: 'Efectiu', factura: false },
  { label: 'Ingrés Barra', tipus: 'Ingrés', concepte: 'Recaptació Efectiu Barra', codiCategoria: 'BARRES', formaPagament: 'Efectiu', factura: false }
];

const OCR_SAMPLES = [
  {
    nom: 'Tiquet_Benzina_Repsol.jpg',
    concepte: 'Benzina Furgo Actuació (Repsol)',
    import: '48.65',
    data: new Date().toISOString().slice(0, 10),
    tipus: 'Despesa',
    codiCategoria: 'FURGO',
    formaPagament: 'Datàfon',
    factura: true
  },
  {
    nom: 'Factura_Pirotecnia_Igual.pdf',
    concepte: 'Carretilles i sortidors pirotècnia',
    import: '425.90',
    data: new Date().toISOString().slice(0, 10),
    tipus: 'Despesa',
    codiCategoria: 'PIROTECNIA',
    formaPagament: 'Transferència',
    factura: true
  },
  {
    nom: 'Tiquet_Consum_GrosMercat.jpg',
    concepte: 'Gel, gots i refrescos barra',
    import: '112.40',
    data: new Date().toISOString().slice(0, 10),
    tipus: 'Despesa',
    codiCategoria: 'BEGUDES',
    formaPagament: 'Efectiu',
    factura: false
  }
];

const DENOMINATIONS = [
  { label: 'Bitllet 200 €', value: 200, type: 'bill' },
  { label: 'Bitllet 100 €', value: 100, type: 'bill' },
  { label: 'Bitllet 50 €', value: 50, type: 'bill' },
  { label: 'Bitllet 20 €', value: 20, type: 'bill' },
  { label: 'Bitllet 10 €', value: 10, type: 'bill' },
  { label: 'Bitllet 5 €', value: 5, type: 'bill' },
  { label: 'Moneda 2 €', value: 2, type: 'coin' },
  { label: 'Moneda 1 €', value: 1, type: 'coin' },
  { label: 'Moneda 0,50 €', value: 0.5, type: 'coin' },
  { label: 'Moneda 0,20 €', value: 0.2, type: 'coin' },
  { label: 'Moneda 0,10 €', value: 0.1, type: 'coin' },
  { label: 'Moneda 0,05 €', value: 0.05, type: 'coin' }
];

// ============================================================================
// UTILITATS DE FORMAT I VALIDACIÓ
// ============================================================================

const formatEUR = (amount) =>
  new Intl.NumberFormat('ca-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(amount || 0));

const formatDateCA = (isoDate) => {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const genId = () => Math.random().toString(36).substring(2, 10);

const nowStamp = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function PaymentChannelBadge({ method }) {
  if (method === 'Efectiu') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
        <Banknote className="w-3 h-3 shrink-0" />
        <span>Efectiu</span>
      </span>
    );
  }
  if (method === 'Datàfon') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-500/35">
        <CreditCard className="w-3 h-3 shrink-0" />
        <span>Datàfon</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-yellow-400/15 text-yellow-400 border border-yellow-400/35">
      <Building2 className="w-3 h-3 shrink-0" />
      <span>{method || 'Transferència'}</span>
    </span>
  );
}

// ============================================================================
// EMBLEMA DEL DRAC (SVG VECTORIAL) + SPARKLINE MINI-GRÀFIC
// ============================================================================

function DragonEmblem({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className="shrink-0">
      <defs>
        <linearGradient id="dracGold" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
        <linearGradient id="dracOlive" x1="0" y1="64" x2="64" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#12210d" />
          <stop offset="100%" stopColor="#4d7c0f" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="18" fill="url(#dracOlive)" stroke="url(#dracGold)" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="22" stroke="#fde047" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 3" />
      <path
        d="M21 44C17 39 17 30 22 25C25 22 29 21 31 17C32 14 30 12 28 11C33 11 38 14 39 19C40 22 38 25 41 27C44 29 48 27 49 24C50 29 47 35 42 37C38 39 34 38 32 41C30 44 33 48 37 49C30 51 24 48 21 44Z"
        fill="url(#dracGold)"
      />
      <circle cx="34" cy="18" r="1.8" fill="#1a2e12" />
      <path d="M44 16L50 12L47 19" stroke="#fde047" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M46 21L53 19L48 24" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MiniSparkline({ data, color = '#eab308' }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 96;
  const height = 28;
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible opacity-90">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

// ============================================================================
// COMPONENT PRINCIPAL: EL TRESOR DEL DRAC
// ============================================================================

export default function App() {
  // --- Estat principal sincronitzat en temps real amb Firestore ---
  const [movements, setMovements] = useState(() => buildInitialMovements());
  const [events, setEvents] = useState(() => INITIAL_ESDEVENIMENTS);
  const [categories, setCategories] = useState(() => INITIAL_CATEGORIES);
  const [exercicis, setExercicis] = useState(() => INITIAL_EXERCICIS);
  const [auditLogs, setAuditLogs] = useState(() => INITIAL_AUDIT);
  const [carryOverEnabled, setCarryOverEnabled] = useState(false);

  // --- Estat de connexió al Núvol (Firebase / Firestore) ---
  const [runtimeFirebaseCfg, setRuntimeFirebaseCfg] = useState(null);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('unconfigured'); // 'unconfigured' | 'connecting' | 'synced' | 'error'
  const [cloudErrorMsg, setCloudErrorMsg] = useState('');
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const isApplyingRemoteRef = useRef(false);
  const initialSeedDoneRef = useRef(false);

  const activeFirebaseConfig = useMemo(
    () => resolveFirebaseConfig(runtimeFirebaseCfg),
    [runtimeFirebaseCfg]
  );

  const cloudAppId = useMemo(() => {
    if (typeof __app_id !== 'undefined' && __app_id) return String(__app_id);
    if (activeFirebaseConfig?.projectId) return `drac_${activeFirebaseConfig.projectId}`;
    return 'el-tresor-del-drac';
  }, [activeFirebaseConfig]);

  const firebaseServices = useMemo(() => {
    if (!activeFirebaseConfig) return null;
    try {
      const appName = `tresor-drac-${activeFirebaseConfig.projectId || 'default'}`;
      const existing = getApps().find((a) => a.name === appName);
      const app = existing || initializeApp(activeFirebaseConfig, appName);
      return {
        db: getFirestore(app),
        auth: getAuth(app)
      };
    } catch (err) {
      return null;
    }
  }, [activeFirebaseConfig]);

  // --- Navegació, Tema, Rol i Xarxa ---
  const [activeTab, setActiveTab] = useState('portada');
  const [selectedYear, setSelectedYear] = useState('Tots');
  const [featuredEventCode, setFeaturedEventCode] = useState('NIT_BESTIES_3');
  const [role, setRole] = useState('Administrador');
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [lastSynced, setLastSynced] = useState(nowStamp());
  const [toast, setToast] = useState(null);

  // --- Filtres i vista de Moviments ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTipus, setFilterTipus] = useState('Tots');
  const [filterEsdeveniment, setFilterEsdeveniment] = useState('Tots');
  const [filterCategoria, setFilterCategoria] = useState('Tots');
  const [filterFormaPagament, setFilterFormaPagament] = useState('Tots');
  const [filterResponsable, setFilterResponsable] = useState('Tots');
  const [filterPagat, setFilterPagat] = useState('Tots');
  const [filterRetornar, setFilterRetornar] = useState('Tots');
  const [filterFactura, setFilterFactura] = useState('Tots');
  const [filterAdjunt, setFilterAdjunt] = useState('Tots');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortField, setSortField] = useState('data');
  const [sortDir, setSortDir] = useState('desc');
  const [movViewMode, setMovViewMode] = useState('table');
  const [selectedIds, setSelectedIds] = useState([]);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // --- Modals i Panells Lliscants ---
  const [breakdownConfig, setBreakdownConfig] = useState(null);
  const [detailMovementId, setDetailMovementId] = useState(null);
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [editingMovement, setEditingMovement] = useState(null);
  const [openOcrOnMount, setOpenOcrOnMount] = useState(false);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [cashCountOpen, setCashCountOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [settlementEventCode, setSettlementEventCode] = useState(null);
  const [newYearModalOpen, setNewYearModalOpen] = useState(false);
  const [newYearInput, setNewYearInput] = useState('2027');
  const [pwaModalOpen, setPwaModalOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState('');
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [auditFilter, setAuditFilter] = useState('Tots');
  const [eventTypeFilter, setEventTypeFilter] = useState('Tots');

  // --- Acta Oficial de Tancament ---
  const [actaYear, setActaYear] = useState(2026);
  const [actaPresident, setActaPresident] = useState('Presidència de la Colla');
  const [actaTresorer, setActaTresorer] = useState('Tresoreria del Drac');

  const effectiveOnline = isOnline && !simulatedOffline;
  const canEdit = role === 'Administrador' || role === 'Tresoreria';
  const isAdmin = role === 'Administrador';

  const notify = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  const copyToClipboard = async (text, successMsg = 'Resum copiat per enganxar a WhatsApp!') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        notify(successMsg);
        return;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      notify(successMsg);
    } catch (e) {
      notify('No s’ha pogut copiar automàticament al porta-retalls.', 'error');
    }
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  // 1. Autenticació Firebase obligatòria abans de qualsevol consulta Firestore
  useEffect(() => {
    if (!firebaseServices?.auth) {
      setCloudStatus('unconfigured');
      setFirebaseUser(null);
      return;
    }
    let cancelled = false;
    setCloudStatus('connecting');
    setCloudErrorMsg('');

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(firebaseServices.auth, __initial_auth_token);
        } else {
          await signInAnonymously(firebaseServices.auth);
        }
      } catch (err) {
        if (!cancelled) {
          setCloudStatus('error');
          setCloudErrorMsg(err?.message || 'Error d’autenticació amb Firebase.');
        }
      }
    };

    initAuth();
    const unsub = onAuthStateChanged(firebaseServices.auth, (user) => {
      if (!cancelled) {
        setFirebaseUser(user || null);
      }
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [firebaseServices]);

  // 2. Subscripció en temps real (onSnapshot) a Moviments i Configuració de la Junta
  useEffect(() => {
    const db = firebaseServices?.db;
    if (!db || !firebaseUser) return;

    const movsCol = collection(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_movements');
    const metaDoc = doc(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_meta', 'config');

    const unsubMovs = onSnapshot(
      movsCol,
      async (snapshot) => {
        if (snapshot.empty && !initialSeedDoneRef.current) {
          initialSeedDoneRef.current = true;
          try {
            const batch = writeBatch(db);
            movements.forEach((m) => {
              const ref = doc(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_movements', String(m.id));
              batch.set(ref, m);
            });
            batch.set(metaDoc, {
              events,
              categories,
              exercicis,
              auditLogs,
              carryOverEnabled,
              updatedAt: nowStamp()
            });
            await batch.commit();
            setCloudStatus('synced');
            setLastSynced(nowStamp());
          } catch (err) {
            setCloudStatus('error');
            setCloudErrorMsg(err?.message || 'Error en inicialitzar les dades al núvol.');
          }
          return;
        }

        initialSeedDoneRef.current = true;
        const remoteMovs = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && data.id) remoteMovs.push(data);
        });
        isApplyingRemoteRef.current = true;
        setMovements(remoteMovs);
        setCloudStatus('synced');
        setLastSynced(nowStamp());
        setTimeout(() => {
          isApplyingRemoteRef.current = false;
        }, 50);
      },
      (error) => {
        setCloudStatus('error');
        setCloudErrorMsg(error?.message || 'Error de lectura en temps real de moviments.');
      }
    );

    const unsubMeta = onSnapshot(
      metaDoc,
      (docSnap) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data();
        isApplyingRemoteRef.current = true;
        if (Array.isArray(data.events) && data.events.length > 0) setEvents(data.events);
        if (Array.isArray(data.categories) && data.categories.length > 0) setCategories(data.categories);
        if (Array.isArray(data.exercicis) && data.exercicis.length > 0) setExercicis(data.exercicis);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
        if (typeof data.carryOverEnabled === 'boolean') setCarryOverEnabled(data.carryOverEnabled);
        setCloudStatus('synced');
        setLastSynced(nowStamp());
        setTimeout(() => {
          isApplyingRemoteRef.current = false;
        }, 50);
      },
      (error) => {
        setCloudStatus('error');
        setCloudErrorMsg(error?.message || 'Error de lectura de configuració al núvol.');
      }
    );

    return () => {
      unsubMovs();
      unsubMeta();
    };
  }, [firebaseServices, firebaseUser, cloudAppId]);

  // --- Funcions d'escriptura al Núvol (guardades per firebaseUser) ---
  const syncMovementToCloud = async (mov) => {
    const db = firebaseServices?.db;
    if (!db || !firebaseUser || !mov) return;
    try {
      const ref = doc(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_movements', String(mov.id));
      await setDoc(ref, mov);
      setLastSynced(nowStamp());
    } catch (err) {
      notify('Error en sincronitzar el moviment al núvol.', 'error');
    }
  };

  const deleteMovementFromCloud = async (movId) => {
    const db = firebaseServices?.db;
    if (!db || !firebaseUser || !movId) return;
    try {
      const ref = doc(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_movements', String(movId));
      await deleteDoc(ref);
      setLastSynced(nowStamp());
    } catch (err) {
      notify('Error en eliminar el moviment del núvol.', 'error');
    }
  };

  const syncMetaToCloud = async (overrides = {}) => {
    const db = firebaseServices?.db;
    if (!db || !firebaseUser) return;
    try {
      const metaDoc = doc(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_meta', 'config');
      await setDoc(metaDoc, {
        events: overrides.events ?? events,
        categories: overrides.categories ?? categories,
        exercicis: overrides.exercicis ?? exercicis,
        auditLogs: overrides.auditLogs ?? auditLogs,
        carryOverEnabled: overrides.carryOverEnabled ?? carryOverEnabled,
        updatedAt: nowStamp()
      });
      setLastSynced(nowStamp());
    } catch (err) {
      notify('Error en sincronitzar la configuració al núvol.', 'error');
    }
  };

  const pushAllStateToCloud = async (nextState = {}) => {
    const db = firebaseServices?.db;
    if (!db || !firebaseUser) return;
    try {
      const targetMovs = nextState.movements ?? movements;
      const batch = writeBatch(db);
      targetMovs.forEach((m) => {
        const ref = doc(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_movements', String(m.id));
        batch.set(ref, m);
      });
      const metaDoc = doc(db, 'artifacts', cloudAppId, 'public', 'data', 'tresor_meta', 'config');
      batch.set(metaDoc, {
        events: nextState.events ?? events,
        categories: nextState.categories ?? categories,
        exercicis: nextState.exercicis ?? exercicis,
        auditLogs: nextState.auditLogs ?? auditLogs,
        carryOverEnabled: nextState.carryOverEnabled ?? carryOverEnabled,
        updatedAt: nowStamp()
      });
      await batch.commit();
      setLastSynced(nowStamp());
    } catch (err) {
      notify('Error en pujar la còpia completa al núvol.', 'error');
    }
  };

  // Escoltar estat real de xarxa + drecera Cmd/Ctrl + K
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
        setBreakdownConfig(null);
        setDetailMovementId(null);
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Registrar manifest PWA dinàmic + Tipografies Display (Outfit & Plus Jakarta Sans)
  useEffect(() => {
    const fontId = 'drac-google-fonts';
    if (!document.getElementById(fontId)) {
      const fontLink = document.createElement('link');
      fontLink.id = fontId;
      fontLink.rel = 'stylesheet';
      fontLink.href =
        'https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(fontLink);
    }

    const manifest = {
      name: 'El Tresor del Drac · Gestió Comptable',
      short_name: 'Tresor Drac',
      start_url: '.',
      display: 'standalone',
      background_color: '#111a0e',
      theme_color: '#eab308',
      description: 'Tresoreria i gestió econòmica integral de la colla.'
    };
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    let link = document.querySelector('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.href = url;
    return () => URL.revokeObjectURL(url);
  }, []);

  const addAudit = (accio, detall) => {
    const newEntry = {
      id: genId(),
      dataHora: nowStamp(),
      qui: role === 'Administrador' ? 'Junta' : 'Tresoreria',
      rol: role,
      accio,
      detall
    };
    setAuditLogs((prev) => {
      const nextLogs = [newEntry, ...prev];
      syncMetaToCloud({ auditLogs: nextLogs });
      return nextLogs;
    });
  };

  // --- Mapes ràpids ---
  const eventMap = useMemo(() => {
    const m = {};
    events.forEach((ev) => (m[ev.codi] = ev));
    return m;
  }, [events]);

  const categoryMap = useMemo(() => {
    const m = {};
    categories.forEach((c) => (m[c.codi] = c));
    return m;
  }, [categories]);

  const closedYearsSet = useMemo(() => {
    const s = new Set();
    exercicis.forEach((ex) => {
      if (ex.estat === 'tancat') s.add(Number(ex.any));
    });
    return s;
  }, [exercicis]);

  const isYearClosed = (yearNum) => closedYearsSet.has(Number(yearNum));

  // --- Moviments filtrats per exercici global ---
  const yearMovements = useMemo(() => {
    if (selectedYear === 'Tots') return movements;
    return movements.filter((m) => Number(m.any) === Number(selectedYear));
  }, [movements, selectedYear]);

  // --- Saldo arrossegat d'exercicis anteriors ---
  const priorBalance = useMemo(() => {
    if (selectedYear === 'Tots' || !carryOverEnabled) return 0;
    const yr = Number(selectedYear);
    return movements.reduce((acc, m) => {
      if (Number(m.any) < yr) {
        const imp = Number(m.import || 0);
        return acc + (m.tipus === 'Ingrés' ? imp : -imp);
      }
      return acc;
    }, 0);
  }, [movements, selectedYear, carryOverEnabled]);

  // --- Càlculs d'indicadors (KPIs) i Sparklines ---
  const kpis = useMemo(() => {
    let ingressos = 0;
    let despeses = 0;
    let pendentRetornar = 0;
    let countRetornar = 0;
    let pendentPagar = 0;
    let countPagar = 0;

    yearMovements.forEach((m) => {
      const imp = Number(m.import || 0);
      if (m.tipus === 'Ingrés') ingressos += imp;
      else despeses += imp;

      if (m.retornar) {
        pendentRetornar += imp;
        countRetornar += 1;
      }
      if (!m.pagat) {
        pendentPagar += imp;
        countPagar += 1;
      }
    });

    const saldoExercici = ingressos - despeses;
    const saldoNet = saldoExercici + priorBalance;

    // Sparklines per mes
    const sorted = [...yearMovements].sort((a, b) => a.data.localeCompare(b.data));
    const monthMap = {};
    sorted.forEach((m) => {
      const ym = m.data.slice(0, 7);
      if (!monthMap[ym]) monthMap[ym] = { ing: 0, desp: 0 };
      if (m.tipus === 'Ingrés') monthMap[ym].ing += Number(m.import || 0);
      else monthMap[ym].desp += Number(m.import || 0);
    });
    let accSaldo = priorBalance;
    const saldoSeries = [];
    const ingSeries = [];
    const despSeries = [];
    Object.keys(monthMap)
      .sort()
      .forEach((ym) => {
        accSaldo += monthMap[ym].ing - monthMap[ym].desp;
        saldoSeries.push(accSaldo);
        ingSeries.push(monthMap[ym].ing);
        despSeries.push(monthMap[ym].desp);
      });

    return {
      ingressos,
      despeses,
      saldoExercici,
      priorBalance,
      saldoNet,
      pendentRetornar,
      countRetornar,
      pendentPagar,
      countPagar,
      totalCount: yearMovements.length,
      saldoSeries: saldoSeries.length > 1 ? saldoSeries : [priorBalance, saldoNet],
      ingSeries: ingSeries.length > 1 ? ingSeries : [0, ingressos],
      despSeries: despSeries.length > 1 ? despSeries : [0, despeses]
    };
  }, [yearMovements, priorBalance]);

  // --- Dades per a gràfics ---
  const monthlyChartData = useMemo(() => {
    const map = {};
    yearMovements.forEach((m) => {
      const ym = m.data.slice(0, 7);
      if (!map[ym]) map[ym] = { mes: ym, Ingressos: 0, Despeses: 0 };
      if (m.tipus === 'Ingrés') map[ym].Ingressos += Number(m.import || 0);
      else map[ym].Despeses += Number(m.import || 0);
    });
    return Object.values(map)
      .sort((a, b) => a.mes.localeCompare(b.mes))
      .map((item) => ({
        ...item,
        Ingressos: Number(item.Ingressos.toFixed(2)),
        Despeses: Number(item.Despeses.toFixed(2))
      }));
  }, [yearMovements]);

  const eventStats = useMemo(() => {
    const stats = {};
    events.forEach((ev) => {
      stats[ev.codi] = {
        ...ev,
        ingressos: 0,
        despeses: 0,
        saldo: 0,
        count: 0
      };
    });
    yearMovements.forEach((m) => {
      const code = m.codiEsdeveniment;
      if (!stats[code]) {
        stats[code] = {
          codi: code,
          nom: code,
          tipus: 'Altres',
          actiu: true,
          pressupostIngressos: 0,
          pressupostDespeses: 0,
          ingressos: 0,
          despeses: 0,
          saldo: 0,
          count: 0
        };
      }
      const imp = Number(m.import || 0);
      if (m.tipus === 'Ingrés') stats[code].ingressos += imp;
      else stats[code].despeses += imp;
      stats[code].saldo = stats[code].ingressos - stats[code].despeses;
      stats[code].count += 1;
    });
    return Object.values(stats).sort((a, b) => b.ingressos + b.despeses - (a.ingressos + a.despeses));
  }, [events, yearMovements]);

  const categoryStats = useMemo(() => {
    const stats = {};
    categories.forEach((cat) => {
      stats[cat.codi] = {
        ...cat,
        ingressos: 0,
        despeses: 0,
        saldo: 0,
        count: 0
      };
    });
    yearMovements.forEach((m) => {
      const code = m.codiCategoria;
      if (!stats[code]) {
        stats[code] = {
          codi: code,
          nom: code,
          compteDespeses: '',
          compteIngressos: '',
          activa: true,
          color: '#eab308',
          ingressos: 0,
          despeses: 0,
          saldo: 0,
          count: 0
        };
      }
      const imp = Number(m.import || 0);
      if (m.tipus === 'Ingrés') stats[code].ingressos += imp;
      else stats[code].despeses += imp;
      stats[code].saldo = stats[code].ingressos - stats[code].despeses;
      stats[code].count += 1;
    });
    return Object.values(stats).sort((a, b) => b.despeses + b.ingressos - (a.despeses + a.ingressos));
  }, [categories, yearMovements]);

  const paymentMethodStats = useMemo(() => {
    const methods = ['Efectiu', 'Transferència', 'Datàfon'];
    return methods.map((fp) => {
      let ing = 0;
      let desp = 0;
      let count = 0;
      yearMovements.forEach((m) => {
        if (m.formaPagament === fp) {
          const imp = Number(m.import || 0);
          if (m.tipus === 'Ingrés') ing += imp;
          else desp += imp;
          count += 1;
        }
      });
      return { formaPagament: fp, ingressos: ing, despeses: desp, saldo: ing - desp, count };
    });
  }, [yearMovements]);

  const responsibleStats = useMemo(() => {
    const map = {};
    yearMovements.forEach((m) => {
      const resp = (m.responsable || '').trim() || 'Sense assignar';
      if (!map[resp]) {
        map[resp] = { responsable: resp, ingressos: 0, despeses: 0, pendentRetornar: 0, pendentPagar: 0, count: 0 };
      }
      const imp = Number(m.import || 0);
      if (m.tipus === 'Ingrés') map[resp].ingressos += imp;
      else map[resp].despeses += imp;
      if (m.retornar) map[resp].pendentRetornar += imp;
      if (!m.pagat) map[resp].pendentPagar += imp;
      map[resp].count += 1;
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [yearMovements]);

  const uniqueResponsables = useMemo(() => {
    const s = new Set();
    movements.forEach((m) => {
      if (m.responsable && m.responsable.trim()) s.add(m.responsable.trim());
    });
    return Array.from(s).sort();
  }, [movements]);

  // --- Filtració i ordenació de la llista de Moviments ---
  const filteredMovements = useMemo(() => {
    return yearMovements
      .filter((m) => {
        if (filterTipus !== 'Tots' && m.tipus !== filterTipus) return false;
        if (filterEsdeveniment !== 'Tots' && m.codiEsdeveniment !== filterEsdeveniment) return false;
        if (filterCategoria !== 'Tots' && m.codiCategoria !== filterCategoria) return false;
        if (filterFormaPagament !== 'Tots' && m.formaPagament !== filterFormaPagament) return false;
        if (filterResponsable !== 'Tots') {
          const resp = (m.responsable || '').trim() || 'Sense assignar';
          if (resp !== filterResponsable) return false;
        }
        if (filterPagat === 'Pagats' && !m.pagat) return false;
        if (filterPagat === 'Pendents' && m.pagat) return false;
        if (filterRetornar === 'Pendents' && !m.retornar) return false;
        if (filterRetornar === 'Retornats' && m.retornar) return false;
        if (filterFactura === 'Amb' && !m.factura) return false;
        if (filterFactura === 'Sense' && m.factura) return false;
        if (filterAdjunt === 'Amb' && !(m.adjunts && m.adjunts.length > 0)) return false;
        if (filterAdjunt === 'Sense' && m.adjunts && m.adjunts.length > 0) return false;
        if (dateFrom && m.data < dateFrom) return false;
        if (dateTo && m.data > dateTo) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const evNom = (eventMap[m.codiEsdeveniment]?.nom || '').toLowerCase();
          const catNom = (categoryMap[m.codiCategoria]?.nom || '').toLowerCase();
          const match =
            m.concepte.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q) ||
            (m.responsable || '').toLowerCase().includes(q) ||
            evNom.includes(q) ||
            catNom.includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'data') cmp = a.data.localeCompare(b.data);
        else if (sortField === 'import') cmp = Number(a.import) - Number(b.import);
        else if (sortField === 'concepte') cmp = a.concepte.localeCompare(b.concepte);
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [
    yearMovements,
    filterTipus,
    filterEsdeveniment,
    filterCategoria,
    filterFormaPagament,
    filterResponsable,
    filterPagat,
    filterRetornar,
    filterFactura,
    filterAdjunt,
    dateFrom,
    dateTo,
    searchQuery,
    sortField,
    sortDir,
    eventMap,
    categoryMap
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredMovements.length / pageSize));
  const paginatedMovements = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    return filteredMovements.slice(start, start + pageSize);
  }, [filteredMovements, page, totalPages]);

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [
    selectedYear,
    filterTipus,
    filterEsdeveniment,
    filterCategoria,
    filterFormaPagament,
    filterResponsable,
    filterPagat,
    filterRetornar,
    filterFactura,
    filterAdjunt,
    dateFrom,
    dateTo,
    searchQuery
  ]);

  // --- Accions sobre Moviments ---
  const resetFilters = () => {
    setSearchQuery('');
    setFilterTipus('Tots');
    setFilterEsdeveniment('Tots');
    setFilterCategoria('Tots');
    setFilterFormaPagament('Tots');
    setFilterResponsable('Tots');
    setFilterPagat('Tots');
    setFilterRetornar('Tots');
    setFilterFactura('Tots');
    setFilterAdjunt('Tots');
    setDateFrom('');
    setDateTo('');
  };

  const navigateWithFilter = (filtersObj) => {
    resetFilters();
    if (filtersObj.tipus) setFilterTipus(filtersObj.tipus);
    if (filtersObj.esdeveniment) setFilterEsdeveniment(filtersObj.esdeveniment);
    if (filtersObj.categoria) setFilterCategoria(filtersObj.categoria);
    if (filtersObj.formaPagament) setFilterFormaPagament(filtersObj.formaPagament);
    if (filtersObj.responsable) setFilterResponsable(filtersObj.responsable);
    if (filtersObj.pagat) setFilterPagat(filtersObj.pagat);
    if (filtersObj.retornar) setFilterRetornar(filtersObj.retornar);
    if (filtersObj.adjunt) setFilterAdjunt(filtersObj.adjunt);
    setBreakdownConfig(null);
    setActiveTab('moviments');
  };

  const copyEventWhatsApp = (ev) => {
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
    copyToClipboard(lines.join('\n'), `Resum de "${ev.nom}" copiat per a WhatsApp!`);
  };

  const copyRadarWhatsApp = (pendingReturns, pendingUnpaid) => {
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
    copyToClipboard(lines.join('\n'), 'Avisos de liquidació copiats per a WhatsApp!');
  };

  const exportFullJSON = () => {
    const payload = {
      app: 'El Tresor del Drac',
      version: 4,
      exportedAt: nowStamp(),
      carryOverEnabled,
      exercicis,
      events,
      categories,
      movements,
      auditLogs
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `el_tresor_del_drac_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addAudit('Còpia integral JSON', `${movements.length} moviments, actes, categories i adjunts exportats`);
    notify('Còpia integral (.json) descarregada!');
  };

  const handleImportJSON = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '{}'));
        if (!Array.isArray(parsed.movements) || !Array.isArray(parsed.events) || !Array.isArray(parsed.categories)) {
          notify('El fitxer JSON no té el format vàlid d’El Tresor del Drac.', 'error');
          return;
        }
        setConfirmDialog({
          title: 'Restaurar còpia integral (.json)?',
          message: `Es restauraran ${parsed.movements.length} moviments (amb els seus tiquets adjunts), ${parsed.events.length} actes i ${parsed.categories.length} categories.`,
          onConfirm: () => {
            const nextEvents = parsed.events;
            const nextCats = parsed.categories;
            const nextEx = Array.isArray(parsed.exercicis) ? parsed.exercicis : exercicis;
            const nextLogs = Array.isArray(parsed.auditLogs) ? parsed.auditLogs : auditLogs;
            const nextCarry = typeof parsed.carryOverEnabled === 'boolean' ? parsed.carryOverEnabled : carryOverEnabled;

            setMovements(parsed.movements);
            setEvents(nextEvents);
            setCategories(nextCats);
            setExercicis(nextEx);
            setAuditLogs(nextLogs);
            setCarryOverEnabled(nextCarry);

            pushAllStateToCloud({
              movements: parsed.movements,
              events: nextEvents,
              categories: nextCats,
              exercicis: nextEx,
              auditLogs: nextLogs,
              carryOverEnabled: nextCarry
            });
            addAudit('Restaurar còpia JSON', `${parsed.movements.length} moviments restaurats des de ${file.name}`);
            notify(`Còpia integral restaurada (${parsed.movements.length} moviments)!`);
            setConfirmDialog(null);
          }
        });
      } catch (err) {
        notify('Error en llegir el fitxer JSON.', 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleCreateNewYear = (e) => {
    e.preventDefault();
    const yr = Number(newYearInput);
    if (!yr || yr < 2000 || yr > 2100) {
      notify('Introdueix un any vàlid (ex. 2027).', 'error');
      return;
    }
    if (exercicis.some((ex) => Number(ex.any) === yr)) {
      setSelectedYear(String(yr));
      setNewYearModalOpen(false);
      notify(`L’exercici ${yr} ja existeix i s’ha seleccionat.`, 'info');
      return;
    }
    const nextEx = [{ any: yr, estat: 'obert' }, ...exercicis].sort((a, b) => b.any - a.any);
    setExercicis(nextEx);
    syncMetaToCloud({ exercicis: nextEx });
    setSelectedYear(String(yr));
    setActaYear(yr);
    addAudit('Crear exercici', `Nou exercici comptable ${yr} obert`);
    notify(`Exercici ${yr} creat i activat!`);
    setNewYearModalOpen(false);
  };

  const toggleMovementFlag = (id, field) => {
    if (!canEdit) {
      notify('El perfil Consulta només té permisos de lectura.', 'error');
      return;
    }
    const target = movements.find((m) => m.id === id);
    if (!target) return;
    if (isYearClosed(target.any)) {
      notify(`L'exercici ${target.any} està tancat oficialment. Reobre'l des d'Informes per editar.`, 'error');
      return;
    }
    const nextVal = !target[field];
    const updatedMov = { ...target, [field]: nextVal };
    setMovements((prev) => prev.map((m) => (m.id === id ? updatedMov : m)));
    syncMovementToCloud(updatedMov);

    if (field === 'retornar') {
      addAudit(
        nextVal ? 'Marcar pendent retorn' : 'Marcar retornat',
        `${target.id} · ${target.concepte} · ${formatEUR(target.import)}${target.responsable ? ` (${target.responsable})` : ''}`
      );
      notify(nextVal ? 'Marcat com a pendent de retornar.' : `Retorn marcat com a completat (${formatEUR(target.import)}).`);
    } else if (field === 'pagat') {
      addAudit(
        nextVal ? 'Marcar pagat' : 'Marcar pendent pagament',
        `${target.id} · ${target.concepte} · ${formatEUR(target.import)}`
      );
      notify(nextVal ? 'Moviment marcat com a pagat.' : 'Marcat com a pendent de pagament.');
    } else if (field === 'factura') {
      addAudit('Actualitzar factura', `${target.id} · ${target.concepte} · Factura: ${nextVal ? 'Sí' : 'No'}`);
    }
  };

  const handleSaveMovement = (formData) => {
    if (!canEdit) {
      notify('No tens permisos per desar moviments.', 'error');
      return;
    }
    const yearNum = Number(formData.data.slice(0, 4));
    if (isYearClosed(yearNum)) {
      notify(`L'exercici ${yearNum} està tancat oficialment. No s'hi poden desar moviments.`, 'error');
      return;
    }

    // Assegurar que l'any existeix a exercicis
    if (!exercicis.some((ex) => Number(ex.any) === yearNum)) {
      const nextEx = [{ any: yearNum, estat: 'obert' }, ...exercicis].sort((a, b) => b.any - a.any);
      setExercicis(nextEx);
      syncMetaToCloud({ exercicis: nextEx });
    }

    if (editingMovement) {
      const updatedMov = { ...editingMovement, ...formData, any: yearNum, import: Number(formData.import) };
      setMovements((prev) => prev.map((m) => (m.id === editingMovement.id ? updatedMov : m)));
      syncMovementToCloud(updatedMov);
      addAudit('Editar moviment', `${editingMovement.id} · ${formData.concepte} · ${formatEUR(formData.import)}`);
      notify('Moviment actualitzat correctament.');
    } else {
      const newMov = {
        ...formData,
        id: genId(),
        any: yearNum,
        import: Number(formData.import)
      };
      setMovements((prev) => [newMov, ...prev]);
      syncMovementToCloud(newMov);
      addAudit('Crear moviment', `${newMov.id} · ${newMov.concepte} · ${formatEUR(newMov.import)}`);
      notify('Nou moviment registrat al tresor.');
    }
    setMovementModalOpen(false);
    setEditingMovement(null);
    setOpenOcrOnMount(false);
  };

  const handleDeleteMovement = (mov) => {
    if (!canEdit) {
      notify('No tens permisos per eliminar moviments.', 'error');
      return;
    }
    if (isYearClosed(mov.any)) {
      notify(`L'exercici ${mov.any} està tancat oficialment.`, 'error');
      return;
    }
    setConfirmDialog({
      title: 'Eliminar moviment comptable?',
      message: `S'eliminarà "${mov.concepte}" (${formatEUR(mov.import)}) del dia ${formatDateCA(mov.data)}. Aquesta acció quedarà registrada a l'historial.`,
      onConfirm: () => {
        setMovements((prev) => prev.filter((m) => m.id !== mov.id));
        deleteMovementFromCloud(mov.id);
        if (detailMovementId === mov.id) setDetailMovementId(null);
        addAudit('Eliminar moviment', `${mov.id} · ${mov.concepte} · ${formatEUR(mov.import)}`);
        notify('Moviment eliminat.', 'info');
        setConfirmDialog(null);
      }
    });
  };

  // --- Accions en lot (Selecció múltiple) ---
  const handleBulkAction = (actionType) => {
    if (selectedIds.length === 0) return;
    if (!canEdit && actionType !== 'export') {
      notify('El perfil Consulta no pot modificar registres en lot.', 'error');
      return;
    }
    const selectedMovs = movements.filter((m) => selectedIds.includes(m.id));
    if (actionType === 'export') {
      exportMovementsCSV(selectedMovs, `tresor_drac_seleccio_${selectedMovs.length}.csv`);
      notify(`Exportats ${selectedMovs.length} moviments seleccionats.`);
      return;
    }

    const blocked = selectedMovs.some((m) => isYearClosed(m.any));
    if (blocked) {
      notify('Alguns moviments seleccionats pertanyen a un exercici tancat.', 'error');
      return;
    }

    if (actionType === 'markPaid') {
      const updatedList = movements.map((m) => (selectedIds.includes(m.id) ? { ...m, pagat: true } : m));
      setMovements(updatedList);
      updatedList.filter((m) => selectedIds.includes(m.id)).forEach((m) => syncMovementToCloud(m));
      addAudit('Acció en lot', `${selectedIds.length} moviments marcats com a pagats`);
      notify(`${selectedIds.length} moviments marcats com a pagats.`);
      setSelectedIds([]);
    } else if (actionType === 'markReturned') {
      const updatedList = movements.map((m) => (selectedIds.includes(m.id) ? { ...m, retornar: false } : m));
      setMovements(updatedList);
      updatedList.filter((m) => selectedIds.includes(m.id)).forEach((m) => syncMovementToCloud(m));
      addAudit('Acció en lot', `${selectedIds.length} moviments marcats com a retornats`);
      notify(`${selectedIds.length} moviments marcats com a retornats.`);
      setSelectedIds([]);
    } else if (actionType === 'delete') {
      setConfirmDialog({
        title: `Eliminar ${selectedIds.length} moviments?`,
        message: 'Aquesta operació esborrarà tots els moviments seleccionats de forma permanent.',
        onConfirm: () => {
          const toRemove = [...selectedIds];
          setMovements((prev) => prev.filter((m) => !toRemove.includes(m.id)));
          toRemove.forEach((id) => deleteMovementFromCloud(id));
          addAudit('Eliminar en lot', `${toRemove.length} moviments eliminats`);
          notify(`${toRemove.length} moviments eliminats.`, 'info');
          setSelectedIds([]);
          setConfirmDialog(null);
        }
      });
    }
  };

  // --- Exportació i Importació CSV / JSON ---
  const exportMovementsCSV = (listToExport, filename = 'el_tresor_del_drac.csv') => {
    const headers = [
      'ID',
      'Data',
      'Any',
      'Tipus',
      'Concepte',
      'Import',
      'Codi_Acte',
      'Acte',
      'Codi_Categoria',
      'Categoria',
      'Forma_Pagament',
      'Responsable',
      'Pagat',
      'Retornar',
      'Factura'
    ];
    const rows = listToExport.map((m) => [
      m.id,
      m.data,
      m.any,
      m.tipus,
      `"${(m.concepte || '').replace(/"/g, '""')}"`,
      Number(m.import).toFixed(2).replace('.', ','),
      m.codiEsdeveniment,
      `"${(eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment).replace(/"/g, '""')}"`,
      m.codiCategoria,
      `"${(categoryMap[m.codiCategoria]?.nom || m.codiCategoria).replace(/"/g, '""')}"`,
      m.formaPagament,
      `"${(m.responsable || '').replace(/"/g, '""')}"`,
      m.pagat ? 'Sí' : 'No',
      m.retornar ? 'Sí' : 'No',
      m.factura ? 'Sí' : 'No'
    ]);
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCSV = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = String(e.target?.result || '');
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) {
          notify('El fitxer CSV no conté files vàlides.', 'error');
          return;
        }
        const sep = lines[0].includes(';') ? ';' : ',';
        const parseEuroNumber = (raw) => {
          if (!raw) return 0;
          const cleaned = String(raw)
            .replace(/[€\s"]/g, '')
            .replace(/\.(?=\d{3}(?:[,.]|$))/g, '')
            .replace(',', '.');
          return Math.abs(parseFloat(cleaned)) || 0;
        };
        const parseDateFlexible = (raw) => {
          const s = String(raw || '').trim().replace(/"/g, '');
          if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
          const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
          if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
          return new Date().toISOString().slice(0, 10);
        };

        const imported = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
          if (cols.length < 5) continue;
          const dataIso = parseDateFlexible(cols[1] || cols[0]);
          const rawImp = cols[5] || cols[4] || '0';
          const isNeg = String(rawImp).includes('-');
          const tipusCol = cols[3] || '';
          const tipus =
            tipusCol.toLowerCase().includes('ingr')
              ? 'Ingrés'
              : tipusCol.toLowerCase().includes('desp')
              ? 'Despesa'
              : isNeg
              ? 'Despesa'
              : 'Ingrés';
          const imp = parseEuroNumber(rawImp);
          if (!imp) continue;
          imported.push({
            id: cols[0] && cols[0].length >= 4 ? cols[0] : genId(),
            data: dataIso,
            any: Number(dataIso.slice(0, 4)),
            tipus,
            concepte: cols[4] || cols[2] || 'Moviment importat',
            import: imp,
            codiEsdeveniment: eventMap[cols[6]] ? cols[6] : 'FUNCIONAMENT',
            codiCategoria: categoryMap[cols[8]] ? cols[8] : 'MATERIAL',
            formaPagament: ['Efectiu', 'Transferència', 'Datàfon'].includes(cols[10]) ? cols[10] : 'Efectiu',
            responsable: cols[11] || '',
            pagat: (cols[12] || 'Sí').toLowerCase().startsWith('s'),
            retornar: (cols[13] || 'No').toLowerCase().startsWith('s'),
            factura: (cols[14] || 'No').toLowerCase().startsWith('s'),
            notes: 'Importat des de CSV',
            adjunts: []
          });
        }

        if (imported.length === 0) {
          notify('No s’ha pogut reconèixer cap moviment al fitxer CSV.', 'error');
          return;
        }
        setMovements((prev) => [...imported, ...prev]);
        imported.forEach((m) => syncMovementToCloud(m));
        addAudit('Importar CSV', `${imported.length} moviments importats des de ${file.name}`);
        notify(`S'han importat ${imported.length} moviments correctament.`);
      } catch (err) {
        notify('Error en processar el fitxer CSV.', 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const restoreExcel83 = () => {
    setConfirmDialog({
      title: 'Restaurar les 83 dades originals de l’Excel?',
      message: 'Es restabliran els 83 moviments verificats (20 del 2025 i 63 del 2026), els 12 actes i les 10 categories oficials.',
      onConfirm: () => {
        const initMovs = buildInitialMovements();
        setMovements(initMovs);
        setEvents(INITIAL_ESDEVENIMENTS);
        setCategories(INITIAL_CATEGORIES);
        setExercicis(INITIAL_EXERCICIS);
        pushAllStateToCloud({
          movements: initMovs,
          events: INITIAL_ESDEVENIMENTS,
          categories: INITIAL_CATEGORIES,
          exercicis: INITIAL_EXERCICIS
        });
        addAudit('Restaurar dades Excel', '83 moviments originals restaurats i verificats');
        notify('Dades completes de l’Excel (83 moviments) restaurades!');
        setConfirmDialog(null);
      }
    });
  };

  // --- Estils dinàmics segons Tema Fosc / Clar ---
  const theme = darkMode
    ? {
        bg: 'bg-[#0b1209] bg-[radial-gradient(ellipse_at_top_right,_rgba(234,179,8,0.07),_transparent_50%),radial-gradient(ellipse_at_bottom_left,_rgba(101,163,13,0.08),_transparent_50%)] text-[#f4f6ee]',
        sidebar: 'bg-[#111b0e]/95 backdrop-blur-xl border-[#293b22] shadow-2xl shadow-black/40',
        header: 'bg-[#111b0e]/85 border-[#293b22] shadow-sm shadow-black/20',
        card: 'bg-[#152112]/90 backdrop-blur-md border-[#2b3f23] shadow-lg shadow-black/20 hover:border-[#eab308]/55 hover:shadow-yellow-500/5',
        cardStatic: 'bg-[#152112]/90 backdrop-blur-md border-[#2b3f23] shadow-lg shadow-black/20',
        subCard: 'bg-[#1c2b18]/90 border-[#314728]',
        input: 'bg-[#0f180c] border-[#2e4326] text-[#f4f6ee] placeholder-[#7f9475] focus:border-[#eab308] focus:ring-1 focus:ring-[#eab308]/30',
        muted: 'text-[#9cb092]',
        tableHead: 'bg-[#192715] text-[#b4c7aa]',
        tableRow: 'border-[#25361f] hover:bg-[#1d2d18]/85',
        pill: 'bg-[#1e2f19] text-[#d5e3cd] border-[#334b2a]'
      }
    : {
        bg: 'bg-[#f5f6ee] bg-[radial-gradient(ellipse_at_top_right,_rgba(234,179,8,0.10),_transparent_55%)] text-[#1a2614]',
        sidebar: 'bg-[#192813] text-[#f4f6ee] border-[#2d4524] shadow-xl',
        header: 'bg-white/90 border-[#dce3cf] text-[#1a2614] shadow-xs',
        card: 'bg-white/95 border-[#dce3cf] shadow-sm hover:shadow-md hover:border-[#eab308]',
        cardStatic: 'bg-white/95 border-[#dce3cf] shadow-sm',
        subCard: 'bg-[#f1f4e8] border-[#d6dfc5]',
        input: 'bg-[#f9faf5] border-[#cbd6b8] text-[#1a2614] placeholder-[#718268] focus:border-[#ca8a04] focus:ring-1 focus:ring-[#ca8a04]/30',
        muted: 'text-[#5b6d52]',
        tableHead: 'bg-[#eef2e3] text-[#45563d]',
        tableRow: 'border-[#e4ead7] hover:bg-[#f5f8ed]',
        pill: 'bg-[#eef2e3] text-[#35442e] border-[#d2dcc0]'
      };

  const detailMovement = useMemo(
    () => movements.find((m) => m.id === detailMovementId) || null,
    [movements, detailMovementId]
  );

  // ============================================================================
  // RENDERITZACIÓ DE VISTES
  // ============================================================================

  return (
    <div className={`min-h-screen w-full flex flex-col lg:flex-row font-sans-modern transition-colors duration-300 ${theme.bg}`}>
      {/* ESTILS D'IMPRESSIÓ, PANTALLA COMPLETA, TIPOGRAFIA DISPLAY I TRANSICIONS */}
      <style>{`
        html, body, #root {
          width: 100% !important;
          max-width: 100% !important;
          min-height: 100vh !important;
          margin: 0 !important;
          padding: 0 !important;
          display: block !important;
          text-align: left !important;
        }
        .font-sans-modern {
          font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
        }
        h1, h2, h3, h4, .font-display {
          font-family: 'Outfit', 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
        }
        .num-tabular {
          font-family: 'Outfit', 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
          font-variant-numeric: tabular-nums;
        }
        @keyframes tabEnter {
          from {
            opacity: 0;
            transform: translateY(7px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-tab-enter {
          animation: tabEnter 0.16s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @media print {
          body * { visibility: hidden; }
          ${
            settlementEventCode
              ? '#printable-settlement, #printable-settlement * { visibility: visible; }'
              : '#printable-acta, #printable-acta * { visibility: visible; }'
          }
          #printable-settlement, #printable-acta {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
            padding: 24px !important;
            border: none !important;
          }
        }
        @keyframes emberFloat {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.55; }
          50% { transform: translateY(-10px) scale(1.18); opacity: 0.95; }
        }
        .ember-dot { animation: emberFloat 3.6s ease-in-out infinite; }
      `}</style>

      {/* =====================================================================
          BARRA LATERAL D'ESCRIPTORI (SIDEBAR - AMAGADA A LA PORTADA)
      ===================================================================== */}
      {activeTab !== 'portada' && (
        <aside
          className={`hidden lg:flex flex-col border-r transition-all duration-300 shrink-0 sticky top-0 h-screen z-30 ${
            sidebarCollapsed ? 'w-20' : 'w-68'
          } ${theme.sidebar}`}
        >
          {/* Logotip clicable a Portada */}
          <div className="p-4 flex items-center justify-between border-b border-white/10">
            <button
              onClick={() => setActiveTab('portada')}
              className="flex items-center gap-3 text-left group focus:outline-none"
              title="Tornar a la Portada"
            >
              <DragonEmblem size={40} />
              {!sidebarCollapsed && (
                <div>
                  <div className="font-extrabold tracking-tight text-base text-white group-hover:text-yellow-400 transition-colors">
                    El Tresor del Drac
                  </div>
                  <div className="text-[11px] uppercase tracking-widest text-yellow-400/90 font-semibold">
                    Tresoreria · Colla
                  </div>
                </div>
              )}
            </button>
            <button
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="p-1.5 rounded-lg text-white/60 hover:text-yellow-400 hover:bg-white/10 transition-colors"
              title={sidebarCollapsed ? 'Expandir menú' : 'Col·lapsar menú'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          {/* Navegació principal */}
          <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
            {[
              { id: 'portada', label: 'Portada', icon: Home },
              { id: 'dashboard', label: 'Centre de control', icon: Compass },
              { id: 'moviments', label: 'Moviments', icon: Receipt, badge: yearMovements.length },
              { id: 'actes', label: 'Actes i Pressupostos', icon: FolderKanban, badge: events.length },
              { id: 'categories', label: 'Categories i Comptes', icon: Tag, badge: categories.length },
              { id: 'informes', label: 'Informes i Acta PDF', icon: BarChart3 },
              { id: 'historial', label: 'Historial i Auditoria', icon: History }
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-[#14200f] font-bold shadow-lg shadow-yellow-500/20'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#14200f]' : 'text-yellow-400'}`} />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && item.badge !== undefined && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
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

          {/* Peu de barra lateral: Rol, Estat Offline i PWA */}
          <div className="p-3 border-t border-white/10 space-y-2.5">
            {!sidebarCollapsed && (
              <div className="bg-black/25 rounded-xl p-2.5 border border-white/10">
                <label className="text-[10px] uppercase tracking-wider text-yellow-400/80 font-bold flex items-center gap-1.5 mb-1">
                  <Shield className="w-3 h-3" /> Perfil d’accés actiu
                </label>
                <select
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value);
                    notify(`Perfil canviat a ${e.target.value}`, 'info');
                  }}
                  className="w-full bg-[#1a2915] text-white text-xs rounded-lg px-2.5 py-1.5 border border-white/15 focus:outline-none focus:border-yellow-400"
                >
                  <option value="Administrador">Administrador (Control total)</option>
                  <option value="Tresoreria">Tresoreria (Gestió diària)</option>
                  <option value="Consulta">Consulta (Només lectura)</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setCloudModalOpen(true)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                  cloudStatus === 'synced'
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : cloudStatus === 'connecting'
                    ? 'bg-yellow-500/15 border-yellow-500/35 text-yellow-300'
                    : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                }`}
                title="Estat de sincronització en temps real entre ordinador i mòbil"
              >
                {cloudStatus === 'synced' ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
                {!sidebarCollapsed && (
                  <span>
                    {cloudStatus === 'synced'
                      ? 'Núvol actiu'
                      : cloudStatus === 'connecting'
                      ? 'Connectant...'
                      : 'Connectar Núvol'}
                  </span>
                )}
              </button>

              <button
                onClick={() => setPwaModalOpen(true)}
                className="p-2 rounded-xl bg-white/10 hover:bg-yellow-400 hover:text-[#14200f] text-yellow-300 transition-colors"
                title="Instal·lar App (PWA)"
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* =====================================================================
          CONTINGUT PRINCIPAL + CAPÇALERA SUPERIOR
      ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 w-full pb-20 lg:pb-0">
        <header className={`sticky top-0 z-20 w-full backdrop-blur-md border-b px-4 sm:px-6 lg:px-10 py-3 ${theme.header}`}>
          <div className="w-full max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
            {/* Esquerra: Logotip (sempre visible a portada o mòbil) + cerca ràpida Cmd+K */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab('portada')}
                className={`${activeTab === 'portada' ? 'flex' : 'lg:hidden flex'} items-center gap-2.5 group`}
              >
                <DragonEmblem size={36} />
                <div className="text-left">
                  <span className="font-black text-sm sm:text-base tracking-tight block leading-none group-hover:text-yellow-500 transition-colors">
                    El Tresor del Drac
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-yellow-500">
                    Portal de Tresoreria
                  </span>
                </div>
              </button>

              <button
                onClick={() => setCommandOpen(true)}
                className={`hidden sm:flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs transition-all ${theme.input}`}
              >
                <Search className="w-3.5 h-3.5 text-yellow-500" />
                <span>Cerca ràpida, actes o accions...</span>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-yellow-500/15 text-yellow-500 border border-yellow-500/30">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Dreta: Selector d'Exercici, Tema, Escàner OCR i Nou Moviment */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Selector d'Exercici + Afegir Any + Saldo Arrossegat */}
              <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold ${theme.pill}`}>
                <Calendar className="w-3.5 h-3.5 text-yellow-500" />
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="bg-transparent font-bold focus:outline-none cursor-pointer"
                >
                  <option value="Tots" className="text-black">
                    Tots ({Math.min(...exercicis.map((e) => e.any))}–{Math.max(...exercicis.map((e) => e.any))})
                  </option>
                  {exercicis.map((ex) => (
                    <option key={ex.any} value={String(ex.any)} className="text-black">
                      Exercici {ex.any} {ex.estat === 'tancat' ? '🔒' : ''}
                    </option>
                  ))}
                </select>
                {canEdit && (
                  <button
                    onClick={() => {
                      const nextYr = Math.max(...exercicis.map((e) => Number(e.any))) + 1;
                      setNewYearInput(String(nextYr));
                      setNewYearModalOpen(true);
                    }}
                    className="ml-1 px-1.5 py-0.5 rounded-md bg-yellow-400/20 hover:bg-yellow-400 text-yellow-500 hover:text-[#14200f] font-black transition-colors"
                    title="Crear nou exercici (ex. 2027)"
                  >
                    +
                  </button>
                )}
              </div>

              {selectedYear !== 'Tots' && (
                <button
                  onClick={() => {
                    const nextVal = !carryOverEnabled;
                    setCarryOverEnabled(nextVal);
                    syncMetaToCloud({ carryOverEnabled: nextVal });
                  }}
                  className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors ${
                    carryOverEnabled
                      ? 'bg-yellow-400/20 border-yellow-400/50 text-yellow-400'
                      : theme.pill
                  }`}
                  title="Inclou el saldo sobrant d'exercicis anteriors al càlcul del saldo net"
                >
                  <Repeat className="w-3 h-3" />
                  <span>{carryOverEnabled ? 'Saldo arrossegat: SÍ' : 'Arrossegar saldo'}</span>
                </button>
              )}

              {/* Estat de Sincronització al Núvol (PC <-> Mòbil) */}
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

              {/* Botó Escàner OCR */}
              {canEdit && (
                <button
                  onClick={() => {
                    setEditingMovement(null);
                    setOpenOcrOnMount(true);
                    setMovementModalOpen(true);
                  }}
                  className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${theme.pill} hover:border-yellow-500`}
                  title="Escanejar tiquet o factura amb OCR"
                >
                  <ScanLine className="w-3.5 h-3.5 text-yellow-500" />
                  <span>Escàner OCR</span>
                </button>
              )}

              {/* Commutador Tema Clar / Fosc */}
              <button
                onClick={() => setDarkMode((d) => !d)}
                className={`p-2 rounded-xl border transition-colors ${theme.pill} hover:border-yellow-500`}
                title={darkMode ? 'Canviar a Mode Clar Crema-Oliva' : 'Canviar a Mode Fosc Futurista'}
              >
                {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-[#4d7c0f]" />}
              </button>

              {/* Botó Principal: Nou Moviment */}
              {canEdit && (
                <button
                  onClick={() => {
                    setEditingMovement(null);
                    setOpenOcrOnMount(false);
                    setMovementModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-[#14200f] font-extrabold text-xs sm:text-sm shadow-lg shadow-yellow-500/20 transition-all active:scale-95"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Nou moviment</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Banner d'avís si està en Mode Offline */}
        {!effectiveOnline && (
          <div className="bg-amber-500/20 border-b border-amber-500/40 px-4 py-2 text-xs text-amber-300 flex items-center justify-center gap-2 font-medium">
            <WifiOff className="w-4 h-4" />
            <span>
              Mode fora de línia actiu: pots consultar tots els saldos i registrar moviments que es desaran localment.
            </span>
          </div>
        )}

        {/* ===================================================================
            COS DE CADA PESTANYA
        =================================================================== */}
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-6">
          <div key={activeTab} className="animate-tab-enter space-y-6">
          {/* -----------------------------------------------------------------
              1. PORTADA IMMERSIVA D'ALT IMPACTE
          ----------------------------------------------------------------- */}
          {activeTab === 'portada' && (() => {
            const pendingReturns = yearMovements.filter((m) => m.retornar);
            const pendingUnpaid = yearMovements.filter((m) => !m.pagat);
            const topEvents = eventStats.filter((e) => e.ingressos > 0 || e.despeses > 0).slice(0, 4);
            const activeFeatured =
              topEvents.find((e) => e.codi === featuredEventCode) || topEvents[0] || eventStats[0];
            const featuredBudgetPct =
              activeFeatured?.pressupostDespeses > 0
                ? Math.min(100, Math.round((activeFeatured.despeses / activeFeatured.pressupostDespeses) * 100))
                : 0;

            return (
              <div className="space-y-7">
                {/* 1. HERO IMMERSIU AMB IDENTITAT DEL DRAC */}
                <div className="relative overflow-hidden rounded-3xl border border-yellow-500/35 bg-gradient-to-br from-[#172711] via-[#101c0c] to-[#293d19] p-6 sm:p-10 text-white shadow-2xl">
                  {/* Brases animades i resplendor daurada */}
                  <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-yellow-400/10 blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-24 right-12 w-80 h-80 rounded-full bg-lime-500/10 blur-3xl pointer-events-none" />
                  <div className="ember-dot absolute top-8 right-16 w-3 h-3 rounded-full bg-yellow-400 blur-[1px]" />
                  <div className="ember-dot absolute bottom-12 right-36 w-2.5 h-2.5 rounded-full bg-amber-400" style={{ animationDelay: '1.1s' }} />
                  <div className="ember-dot absolute top-20 right-48 w-2 h-2 rounded-full bg-lime-400" style={{ animationDelay: '2.2s' }} />

                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="space-y-5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/15 border border-yellow-400/35 text-yellow-300 text-xs font-extrabold tracking-wide">
                          <Flame className="w-3.5 h-3.5" /> TRESORERIA OFICIAL · EXERCICI {selectedYear}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                          <Cloud className="w-3.5 h-3.5" /> {kpis.totalCount} moviments verificats
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                        <div className="relative w-fit">
                          <div className="absolute inset-0 bg-yellow-400/25 blur-xl rounded-full" />
                          <div className="relative">
                            <DragonEmblem size={78} />
                          </div>
                        </div>
                        <div>
                          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
                            El Tresor del <span className="text-yellow-400">Drac</span>
                          </h1>
                          <p className="text-sm sm:text-base text-lime-100/80 mt-1.5 leading-relaxed">
                            Gestió econòmica integral de la colla: control d’actes, barres, pirotècnia, subvencions i justificants en temps real.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          onClick={() => setActiveTab('dashboard')}
                          className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-500 text-[#14200f] font-black text-sm shadow-xl shadow-yellow-500/25 hover:scale-[1.02] transition-all"
                        >
                          <Compass className="w-4 h-4" /> Entrar al Centre de control
                        </button>
                        <button
                          onClick={() => setPwaModalOpen(true)}
                          className="flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-lime-100 font-bold text-sm transition-all"
                        >
                          <Smartphone className="w-4 h-4 text-yellow-400" /> Instal·lar App Mòbil
                        </button>
                      </div>
                    </div>

                    {/* Caixa forta en directe (clicable per desglossament) */}
                    <div className="bg-black/40 backdrop-blur-md border border-yellow-400/30 rounded-3xl p-6 min-w-[290px] space-y-4 shadow-xl">
                      <div className="flex items-center justify-between">
                        <span className="text-xs uppercase tracking-wider text-yellow-300 font-extrabold">
                          Caixa del Tresor ({selectedYear})
                        </span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-yellow-400/20 text-yellow-300 font-bold">
                          En directe
                        </span>
                      </div>

                      <button
                        onClick={() =>
                          setBreakdownConfig({
                            title: `Desglossament Saldo Net (${selectedYear})`,
                            subtitle: 'Balanç complet per forma de pagament, actes i categories',
                            movements: yearMovements,
                            filterAction: {}
                          })
                        }
                        className="w-full text-left group"
                      >
                        <div className="text-xs text-lime-200/75">Saldo net disponible</div>
                        <div className="text-4xl font-black text-yellow-400 tracking-tight num-tabular group-hover:underline mt-0.5">
                          {formatEUR(kpis.saldoNet)}
                        </div>
                        {carryOverEnabled && selectedYear !== 'Tots' && (
                          <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">
                            Exercici: {formatEUR(kpis.saldoExercici)} + Anterior: {formatEUR(kpis.priorBalance)}
                          </div>
                        )}
                        <div className="text-[11px] text-yellow-300/85 mt-1 flex items-center gap-1 font-semibold">
                          <span>Inspeccionar desglossament complet</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </div>
                      </button>

                      <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/15 text-xs">
                        <button
                          onClick={() =>
                            setBreakdownConfig({
                              title: `Desglossament d'Ingressos (${selectedYear})`,
                              subtitle: 'Entrades per barres, bolos, patrocinis i subvencions',
                              movements: yearMovements.filter((m) => m.tipus === 'Ingrés'),
                              filterAction: { tipus: 'Ingrés' }
                            })
                          }
                          className="text-left p-2.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/25 transition-colors"
                        >
                          <div className="text-emerald-300/80 font-semibold">Ingressos</div>
                          <div className="font-black text-emerald-300 text-sm mt-0.5 num-tabular">{formatEUR(kpis.ingressos)}</div>
                        </button>
                        <button
                          onClick={() =>
                            setBreakdownConfig({
                              title: `Desglossament de Despeses (${selectedYear})`,
                              subtitle: 'Sortides per begudes, material, pirotècnia i furgos',
                              movements: yearMovements.filter((m) => m.tipus === 'Despesa'),
                              filterAction: { tipus: 'Despesa' }
                            })
                          }
                          className="text-left p-2.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/25 transition-colors"
                        >
                          <div className="text-rose-300/80 font-semibold">Despeses</div>
                          <div className="font-black text-rose-300 text-sm mt-0.5 num-tabular">{formatEUR(kpis.despeses)}</div>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. RADAR D'ATENCIÓ IMMEDIATA */}
                <div className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${theme.cardStatic}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                        <Zap className="w-5 h-5" />
                      </span>
                      <div>
                        <h2 className="font-black text-base sm:text-lg">Radar d’atenció immediata</h2>
                        <p className={`text-xs ${theme.muted}`}>
                          Partides pendents de retornar a membres o factures per liquidar ({selectedYear})
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-extrabold">
                      <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                        Retorns: {formatEUR(kpis.pendentRetornar)}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30">
                        Per pagar: {formatEUR(kpis.pendentPagar)}
                      </span>
                    </div>
                  </div>

                  {pendingReturns.length === 0 && pendingUnpaid.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Tot al dia! No hi ha cap devolució ni factura pendent en aquest exercici.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {pendingReturns.map((m) => (
                        <div
                          key={m.id}
                          className="p-3.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-400 uppercase">
                              <RotateCcw className="w-3.5 h-3.5" /> Pendent retornar a {m.responsable || 'Membre'}
                            </div>
                            <button
                              onClick={() => setDetailMovementId(m.id)}
                              className="font-black text-sm truncate block hover:underline mt-0.5"
                            >
                              {m.concepte}
                            </button>
                            <div className={`text-[11px] ${theme.muted}`}>
                              {formatDateCA(m.data)} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="text-base font-black text-amber-400">{formatEUR(m.import)}</span>
                            {canEdit && (
                              <button
                                onClick={() => toggleMovementFlag(m.id, 'retornar')}
                                className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14200f] font-extrabold text-xs transition-colors"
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
                          className="p-3.5 rounded-2xl border border-orange-500/35 bg-orange-500/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-orange-400 uppercase">
                              <AlertTriangle className="w-3.5 h-3.5" /> Factura / despesa pendent de pagar
                            </div>
                            <button
                              onClick={() => setDetailMovementId(m.id)}
                              className="font-black text-sm truncate block hover:underline mt-0.5"
                            >
                              {m.concepte}
                            </button>
                            <div className={`text-[11px] ${theme.muted}`}>
                              {formatDateCA(m.data)} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="text-base font-black text-orange-400">{formatEUR(m.import)}</span>
                            {canEdit && (
                              <button
                                onClick={() => toggleMovementFlag(m.id, 'pagat')}
                                className="px-3 py-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#14200f] font-extrabold text-xs transition-colors"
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

                {/* 3. ACCESSOS D'ENTRADA PER ESCENARI D'ÚS */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Escenari 1: Gestió de Tresoreria */}
                  <button
                    onClick={() => {
                      if (role === 'Consulta') setRole('Tresoreria');
                      setActiveTab('dashboard');
                    }}
                    className={`text-left p-6 rounded-3xl border transition-all group hover:-translate-y-1 flex flex-col justify-between space-y-4 ${theme.card}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="p-3 rounded-2xl bg-yellow-400/15 text-yellow-400 group-hover:bg-yellow-400 group-hover:text-[#14200f] transition-colors">
                          <Compass className="w-6 h-6" />
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-yellow-400/15 text-yellow-400">
                          Escenari 1
                        </span>
                      </div>
                      <h3 className="text-lg font-black">Gestió de Tresoreria</h3>
                      <p className={`text-xs leading-relaxed ${theme.muted}`}>
                        Control complet de caixa, gràfics interactius, arqueig de bitllets i monedes i traspassos interns.
                      </p>
                    </div>
                    <div className="text-xs font-extrabold text-yellow-400 flex items-center gap-1 pt-2">
                      <span>Obrir panell principal</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </button>

                  {/* Escenari 2: Mode Barra / Tiquet ràpid (OCR) */}
                  <button
                    onClick={() => {
                      if (role === 'Consulta') setRole('Tresoreria');
                      setEditingMovement(null);
                      setOpenOcrOnMount(true);
                      setMovementModalOpen(true);
                    }}
                    className={`text-left p-6 rounded-3xl border transition-all group hover:-translate-y-1 flex flex-col justify-between space-y-4 ${theme.card}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-400 group-hover:text-[#14200f] transition-colors">
                          <ScanLine className="w-6 h-6" />
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400">
                          Escenari 2 · Mòbil
                        </span>
                      </div>
                      <h3 className="text-lg font-black">Mode Barra / Tiquet ràpid</h3>
                      <p className={`text-xs leading-relaxed ${theme.muted}`}>
                        Ideal durant un correfoc o festa: escaneja un tiquet amb OCR o registra una recaptació en segons.
                      </p>
                    </div>
                    <div className="text-xs font-extrabold text-emerald-400 flex items-center gap-1 pt-2">
                      <span>Capturar tiquet o moviment</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </button>

                  {/* Escenari 3: Vista Junta / Auditoria */}
                  <button
                    onClick={() => setActiveTab('informes')}
                    className={`text-left p-6 rounded-3xl border transition-all group hover:-translate-y-1 flex flex-col justify-between space-y-4 ${theme.card}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="p-3 rounded-2xl bg-lime-500/15 text-lime-400 group-hover:bg-lime-400 group-hover:text-[#14200f] transition-colors">
                          <FileCheck2 className="w-6 h-6" />
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-lime-500/15 text-lime-400">
                          Escenari 3 · Assemblea
                        </span>
                      </div>
                      <h3 className="text-lg font-black">Vista Junta / Auditoria</h3>
                      <p className={`text-xs leading-relaxed ${theme.muted}`}>
                        Consulta el tancament d’exercici amb Acta PDF oficial, liquidació per responsables i còpies CSV.
                      </p>
                    </div>
                    <div className="text-xs font-extrabold text-lime-400 flex items-center gap-1 pt-2">
                      <span>Revisar informes i Acta</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </button>
                </div>

                {/* 4. APARADOR DE L'ACTE ESTRELLA + ACTIVITAT RECENT */}
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  {/* Aparador de l'Acte Estrella (3 cols) */}
                  {activeFeatured && (
                    <div className={`lg:col-span-3 rounded-3xl border p-6 flex flex-col justify-between space-y-5 ${theme.cardStatic}`}>
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-yellow-400">
                            <Sparkles className="w-4 h-4" /> Aparador de l’Acte Estrella
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {topEvents.map((ev) => (
                              <button
                                key={ev.codi}
                                onClick={() => setFeaturedEventCode(ev.codi)}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all ${
                                  activeFeatured.codi === ev.codi
                                    ? 'bg-yellow-400 text-[#14200f] border-yellow-400'
                                    : theme.pill
                                }`}
                              >
                                {ev.nom}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pt-1">
                          <div>
                            <h3 className="text-2xl font-black">{activeFeatured.nom}</h3>
                            <p className={`text-xs ${theme.muted}`}>
                              {activeFeatured.tipus} · {activeFeatured.count} moviments comptabilitzats
                            </p>
                          </div>
                          <div className="text-left sm:text-right">
                            <span className={`text-[11px] uppercase font-bold block ${theme.muted}`}>Resultat net</span>
                            <span
                              className={`text-2xl font-black ${
                                activeFeatured.saldo >= 0 ? 'text-yellow-400' : 'text-rose-400'
                              }`}
                            >
                              {activeFeatured.saldo >= 0 ? '+' : ''}
                              {formatEUR(activeFeatured.saldo)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className={`p-3.5 rounded-2xl border ${theme.subCard}`}>
                          <div className={theme.muted}>Ingressos generats</div>
                          <div className="text-lg font-black text-emerald-400 mt-0.5">
                            {formatEUR(activeFeatured.ingressos)}
                          </div>
                        </div>
                        <div className={`p-3.5 rounded-2xl border ${theme.subCard}`}>
                          <div className={theme.muted}>Despeses imputades</div>
                          <div className="text-lg font-black text-rose-400 mt-0.5">
                            {formatEUR(activeFeatured.despeses)}
                          </div>
                        </div>
                      </div>

                      {activeFeatured.pressupostDespeses > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className={theme.muted}>
                              Execució del pressupost de despesa ({formatEUR(activeFeatured.pressupostDespeses)})
                            </span>
                            <span className="font-extrabold text-yellow-400">
                              {Math.round((activeFeatured.despeses / activeFeatured.pressupostDespeses) * 100)}%
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-black/30 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-lime-400 to-yellow-400"
                              style={{ width: `${featuredBudgetPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => setSettlementEventCode(activeFeatured.codi)}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs transition-colors shadow-md shadow-yellow-500/15"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" /> Full de liquidació
                          </button>
                          <button
                            onClick={() =>
                              setBreakdownConfig({
                                title: `Acte: ${activeFeatured.nom}`,
                                subtitle: `${activeFeatured.tipus} · ${activeFeatured.count} moviments`,
                                movements: yearMovements.filter((m) => m.codiEsdeveniment === activeFeatured.codi),
                                filterAction: { esdeveniment: activeFeatured.codi }
                              })
                            }
                            className={`px-3.5 py-2 rounded-xl border font-bold text-xs transition-colors ${theme.pill} hover:border-yellow-500`}
                          >
                            Desglossament →
                          </button>
                        </div>
                        <button
                          onClick={() => setActiveTab('actes')}
                          className="text-xs font-bold text-yellow-500 hover:underline"
                        >
                          Tots els actes ({events.length})
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Activitat recent + Accessos ràpids de caixa (2 cols) */}
                  <div className={`lg:col-span-2 rounded-3xl border p-6 flex flex-col justify-between space-y-4 ${theme.cardStatic}`}>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-black text-base">Últims moviments</h3>
                        <button
                          onClick={() => setActiveTab('moviments')}
                          className="text-xs font-bold text-yellow-500 hover:underline"
                        >
                          Tots ({kpis.totalCount}) →
                        </button>
                      </div>

                      <div className="space-y-2">
                        {[...yearMovements]
                          .sort((a, b) => b.data.localeCompare(a.data))
                          .slice(0, 4)
                          .map((m) => (
                            <button
                              key={m.id}
                              onClick={() => setDetailMovementId(m.id)}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${theme.subCard} hover:border-yellow-500/50`}
                            >
                              <div className="min-w-0 pr-2">
                                <div className="font-bold text-xs truncate">{m.concepte}</div>
                                <div className={`text-[11px] truncate ${theme.muted}`}>
                                  {formatDateCA(m.data)} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                                </div>
                              </div>
                              <div
                                className={`font-black text-xs shrink-0 ${
                                  m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {m.tipus === 'Ingrés' ? '+' : '-'}
                                {formatEUR(m.import)}
                              </div>
                            </button>
                          ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                      <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                        Retorns: {formatEUR(kpis.pendentRetornar)}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30">
                        Per pagar: {formatEUR(kpis.pendentPagar)}
                      </span>
                      {(pendingReturns.length > 0 || pendingUnpaid.length > 0) && (
                        <button
                          onClick={() => copyRadarWhatsApp(pendingReturns, pendingUnpaid)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-colors"
                          title="Copiar resum de pendents per enganxar a WhatsApp"
                        >
                          <Copy className="w-3.5 h-3.5" /> Copiar WhatsApp
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* -----------------------------------------------------------------
              2. CENTRE DE CONTROL (DASHBOARD INTERACTIU)
          ----------------------------------------------------------------- */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Capçalera i eines ràpides de tresoreria */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black tracking-tight">Centre de control financer</h2>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Prem qualsevol targeta o barra del gràfic per inspeccionar el desglossament complet.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setCashCountOpen(true)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${theme.pill} hover:border-yellow-500`}
                  >
                    <Coins className="w-4 h-4 text-yellow-500" /> Arqueig de Caixa
                  </button>
                  {canEdit && (
                    <button
                      onClick={() => setTransferModalOpen(true)}
                      className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${theme.pill} hover:border-yellow-500`}
                    >
                      <Repeat className="w-4 h-4 text-emerald-400" /> Traspàs intern
                    </button>
                  )}
                </div>
              </div>

              {/* 5 Targetes KPI clicables amb Sparklines */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                {/* 1. Saldo Net */}
                <button
                  onClick={() =>
                    setBreakdownConfig({
                      title: `Desglossament Saldo Net (${selectedYear})`,
                      subtitle: 'Distribució per forma de pagament, actes i categories',
                      movements: yearMovements,
                      filterAction: {}
                    })
                  }
                  className={`text-left p-5 rounded-2xl border-t-4 border-t-yellow-400 border transition-all hover:-translate-y-0.5 ${theme.card}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${theme.muted}`}>Saldo net</span>
                    <Wallet className="w-4 h-4 text-yellow-400" />
                  </div>
                  <div className="text-2xl font-black text-yellow-400 num-tabular">{formatEUR(kpis.saldoNet)}</div>
                  {carryOverEnabled && selectedYear !== 'Tots' && (
                    <div className="text-[10px] text-emerald-400 font-bold mt-0.5">
                      Inclou {formatEUR(kpis.priorBalance)} anterior
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-yellow-500">Veure desglossament →</span>
                    <MiniSparkline data={kpis.saldoSeries} color="#eab308" />
                  </div>
                </button>

                {/* 2. Ingressos */}
                <button
                  onClick={() =>
                    setBreakdownConfig({
                      title: `Desglossament d'Ingressos (${selectedYear})`,
                      subtitle: 'Totes les entrades de diners registrades',
                      movements: yearMovements.filter((m) => m.tipus === 'Ingrés'),
                      filterAction: { tipus: 'Ingrés' }
                    })
                  }
                  className={`text-left p-5 rounded-2xl border-t-4 border-t-emerald-500 border transition-all hover:-translate-y-0.5 ${theme.card}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${theme.muted}`}>Ingressos totals</span>
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-black text-emerald-400 num-tabular">{formatEUR(kpis.ingressos)}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-400">Veure desglossament →</span>
                    <MiniSparkline data={kpis.ingSeries} color="#10b981" />
                  </div>
                </button>

                {/* 3. Despeses */}
                <button
                  onClick={() =>
                    setBreakdownConfig({
                      title: `Desglossament de Despeses (${selectedYear})`,
                      subtitle: 'Totes les sortides de diners registrades',
                      movements: yearMovements.filter((m) => m.tipus === 'Despesa'),
                      filterAction: { tipus: 'Despesa' }
                    })
                  }
                  className={`text-left p-5 rounded-2xl border-t-4 border-t-rose-500 border transition-all hover:-translate-y-0.5 ${theme.card}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${theme.muted}`}>Despeses totals</span>
                    <TrendingDown className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="text-2xl font-black text-rose-400 num-tabular">{formatEUR(kpis.despeses)}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-rose-400">Veure desglossament →</span>
                    <MiniSparkline data={kpis.despSeries} color="#f43f5e" />
                  </div>
                </button>

                {/* 4. Pendents de retornar */}
                <button
                  onClick={() =>
                    setBreakdownConfig({
                      title: `Pendents de retornar (${selectedYear})`,
                      subtitle: 'Despeses avançades per membres de la colla',
                      movements: yearMovements.filter((m) => m.retornar),
                      filterAction: { retornar: 'Pendents' }
                    })
                  }
                  className={`text-left p-5 rounded-2xl border-t-4 border-t-amber-500 border transition-all hover:-translate-y-0.5 ${theme.card}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${theme.muted}`}>Pendent retornar</span>
                    <RotateCcw className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-black text-amber-400 num-tabular">{formatEUR(kpis.pendentRetornar)}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-400">
                      {kpis.countRetornar} mov. · Desglossament →
                    </span>
                  </div>
                </button>

                {/* 5. Pendents de pagar */}
                <button
                  onClick={() =>
                    setBreakdownConfig({
                      title: `Pendents de pagar (${selectedYear})`,
                      subtitle: 'Factures o proveïdors encara pendents de liquidació',
                      movements: yearMovements.filter((m) => !m.pagat),
                      filterAction: { pagat: 'Pendents' }
                    })
                  }
                  className={`text-left p-5 rounded-2xl border-t-4 border-t-orange-500 border transition-all hover:-translate-y-0.5 ${theme.card}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${theme.muted}`}>Pendent pagar</span>
                    <AlertCircle className="w-4 h-4 text-orange-400" />
                  </div>
                  <div className="text-2xl font-black text-orange-400 num-tabular">{formatEUR(kpis.pendentPagar)}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-orange-400">
                      {kpis.countPagar} mov. · Desglossament →
                    </span>
                  </div>
                </button>
              </div>

              {/* Alertes ràpides de liquidació d'un sol clic */}
              {(kpis.countRetornar > 0 || kpis.countPagar > 0) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {kpis.countRetornar > 0 && (
                    <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                          <RotateCcw className="w-4 h-4" /> Devolucions pendents a membres ({kpis.countRetornar})
                        </span>
                        <span className="text-sm font-black text-amber-300">{formatEUR(kpis.pendentRetornar)}</span>
                      </div>
                      <div className="space-y-2">
                        {yearMovements
                          .filter((m) => m.retornar)
                          .map((m) => (
                            <div
                              key={m.id}
                              className="flex items-center justify-between gap-3 bg-black/25 px-3 py-2 rounded-xl text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-white">{m.concepte}</span>
                                <span className="text-amber-200/80 ml-2">· {m.responsable || 'Membre'}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-black text-amber-300">{formatEUR(m.import)}</span>
                                {canEdit && (
                                  <button
                                    onClick={() => toggleMovementFlag(m.id, 'retornar')}
                                    className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#14200f] font-extrabold text-[11px]"
                                  >
                                    Marcar retornat
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {kpis.countPagar > 0 && (
                    <div className="rounded-2xl border border-orange-500/35 bg-orange-500/10 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4" /> Factures / despeses pendents de pagar ({kpis.countPagar})
                        </span>
                        <span className="text-sm font-black text-orange-300">{formatEUR(kpis.pendentPagar)}</span>
                      </div>
                      <div className="space-y-2">
                        {yearMovements
                          .filter((m) => !m.pagat)
                          .map((m) => (
                            <div
                              key={m.id}
                              className="flex items-center justify-between gap-3 bg-black/25 px-3 py-2 rounded-xl text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-white">{m.concepte}</span>
                                <span className="text-orange-200/80 ml-2">
                                  · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-black text-orange-300">{formatEUR(m.import)}</span>
                                {canEdit && (
                                  <button
                                    onClick={() => toggleMovementFlag(m.id, 'pagat')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#14200f] font-extrabold text-[11px]"
                                  >
                                    Marcar pagat
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Gràfics Interactius */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Evolució mensual (Àrea) */}
                <div className={`lg:col-span-2 rounded-2xl border p-5 ${theme.cardStatic}`}>
                  <h3 className="font-extrabold text-base mb-1">Evolució mensual d’Ingressos vs. Despeses</h3>
                  <p className={`text-xs mb-4 ${theme.muted}`}>Flux històric de tresoreria per mes</p>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyChartData}>
                        <defs>
                          <linearGradient id="gradIng" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gradDesp" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#eab308" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#293b22' : '#e2e8d5'} />
                        <XAxis dataKey="mes" tick={{ fontSize: 11, fill: darkMode ? '#9cb092' : '#5b6d52' }} />
                        <YAxis tick={{ fontSize: 11, fill: darkMode ? '#9cb092' : '#5b6d52' }} />
                        <Tooltip
                          formatter={(val) => formatEUR(val)}
                          contentStyle={{
                            backgroundColor: darkMode ? '#14200f' : '#ffffff',
                            borderColor: '#eab308',
                            borderRadius: '12px',
                            fontSize: '12px',
                            color: darkMode ? '#f4f6ee' : '#1a2614',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.45)'
                          }}
                          itemStyle={{
                            color: darkMode ? '#f4f6ee' : '#1a2614',
                            fontWeight: 700
                          }}
                          labelStyle={{
                            color: darkMode ? '#fde047' : '#854d0e',
                            fontWeight: 800,
                            marginBottom: '4px'
                          }}
                        />
                        <Legend />
                        <Area type="monotone" dataKey="Ingressos" stroke="#10b981" strokeWidth={2.5} fill="url(#gradIng)" />
                        <Area type="monotone" dataKey="Despeses" stroke="#eab308" strokeWidth={2.5} fill="url(#gradDesp)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Distribució de despeses per Categoria (Donut clicable) */}
                <div className={`rounded-2xl border p-5 ${theme.cardStatic}`}>
                  <h3 className="font-extrabold text-base mb-1">Despeses per Categoria</h3>
                  <p className={`text-xs mb-4 ${theme.muted}`}>Prem una porció per veure el detall</p>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryStats.filter((c) => c.despeses > 0)}
                          dataKey="despeses"
                          nameKey="nom"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={84}
                          paddingAngle={3}
                          onClick={(entry) => {
                            if (!entry) return;
                            setBreakdownConfig({
                              title: `Categoria: ${entry.nom}`,
                              subtitle: `Moviments vinculats a ${entry.nom}`,
                              movements: yearMovements.filter((m) => m.codiCategoria === entry.codi),
                              filterAction: { categoria: entry.codi }
                            });
                          }}
                          className="cursor-pointer"
                        >
                          {categoryStats
                            .filter((c) => c.despeses > 0)
                            .map((cat) => (
                              <Cell key={cat.codi} fill={cat.color || '#eab308'} />
                            ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) => formatEUR(val)}
                          contentStyle={{
                            backgroundColor: darkMode ? '#14200f' : '#ffffff',
                            borderColor: '#eab308',
                            borderRadius: '12px',
                            fontSize: '12px',
                            color: darkMode ? '#f4f6ee' : '#1a2614',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.45)'
                          }}
                          itemStyle={{
                            color: darkMode ? '#fde047' : '#1a2614',
                            fontWeight: 800
                          }}
                          labelStyle={{
                            color: darkMode ? '#f4f6ee' : '#1a2614',
                            fontWeight: 700
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Gràfic de Barres clicable per Acte */}
              <div className={`rounded-2xl border p-5 ${theme.cardStatic}`}>
                <h3 className="font-extrabold text-base mb-1">Ingressos vs. Despeses per Acte</h3>
                <p className={`text-xs mb-4 ${theme.muted}`}>Prem qualsevol barra per obrir el desglossament de l’acte</p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={eventStats.filter((e) => e.ingressos > 0 || e.despeses > 0).slice(0, 8)}
                      onClick={(state) => {
                        const code = state?.activePayload?.[0]?.payload?.codi;
                        if (code) {
                          setBreakdownConfig({
                            title: `Acte: ${eventMap[code]?.nom || code}`,
                            subtitle: 'Desglossament econòmic complet de l’esdeveniment',
                            movements: yearMovements.filter((m) => m.codiEsdeveniment === code),
                            filterAction: { esdeveniment: code }
                          });
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#293b22' : '#e2e8d5'} />
                      <XAxis dataKey="nom" tick={{ fontSize: 11, fill: darkMode ? '#9cb092' : '#5b6d52' }} />
                      <YAxis tick={{ fontSize: 11, fill: darkMode ? '#9cb092' : '#5b6d52' }} />
                      <Tooltip
                        formatter={(val) => formatEUR(val)}
                        contentStyle={{
                          backgroundColor: darkMode ? '#14200f' : '#ffffff',
                          borderColor: '#eab308',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: darkMode ? '#f4f6ee' : '#1a2614',
                          boxShadow: '0 10px 25px rgba(0,0,0,0.45)'
                        }}
                        itemStyle={{
                          color: darkMode ? '#f4f6ee' : '#1a2614',
                          fontWeight: 700
                        }}
                        labelStyle={{
                          color: darkMode ? '#fde047' : '#854d0e',
                          fontWeight: 800,
                          marginBottom: '4px'
                        }}
                      />
                      <Legend />
                      <Bar dataKey="ingressos" name="Ingressos" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="despeses" name="Despeses" fill="#eab308" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              3. LLIBRE DE MOVIMENTS (CRUD + FILTRES AVANÇATS + ACCIONS EN LOT)
          ----------------------------------------------------------------- */}
          {activeTab === 'moviments' && (
            <div className="space-y-5">
              {/* Capçalera i selector de vista */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-black tracking-tight">Llibre de moviments ({filteredMovements.length})</h2>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Filtra per dates, acte, categoria o justificants i gestiona els pagaments al moment.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className={`inline-flex rounded-xl border p-1 ${theme.pill}`}>
                    <button
                      onClick={() => setMovViewMode('table')}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                        movViewMode === 'table' ? 'bg-yellow-400 text-[#14200f]' : ''
                      }`}
                    >
                      <List className="w-3.5 h-3.5" /> Taula
                    </button>
                    <button
                      onClick={() => setMovViewMode('cards')}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                        movViewMode === 'cards' ? 'bg-yellow-400 text-[#14200f]' : ''
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" /> Targetes
                    </button>
                  </div>
                  <button
                    onClick={() => exportMovementsCSV(filteredMovements, `tresor_drac_${selectedYear}.csv`)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${theme.pill} hover:border-yellow-500`}
                  >
                    <Download className="w-3.5 h-3.5 text-yellow-500" /> Exportar CSV
                  </button>
                </div>
              </div>

              {/* Panell de filtres combinables */}
              <div className={`rounded-2xl border p-4 space-y-3 ${theme.cardStatic}`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <div className="relative sm:col-span-2">
                    <Search className="w-3.5 h-3.5 text-yellow-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cerca per concepte, ID, responsable o acte..."
                      className={`w-full pl-9 pr-3 py-2 rounded-xl border ${theme.input}`}
                    />
                  </div>

                  <select
                    value={filterTipus}
                    onChange={(e) => setFilterTipus(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Tipus: Tots</option>
                    <option value="Ingrés">Només Ingressos</option>
                    <option value="Despesa">Només Despeses</option>
                  </select>

                  <select
                    value={filterEsdeveniment}
                    onChange={(e) => setFilterEsdeveniment(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Acte: Tots</option>
                    {events.map((ev) => (
                      <option key={ev.codi} value={ev.codi}>
                        {ev.nom}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterCategoria}
                    onChange={(e) => setFilterCategoria(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Categoria: Totes</option>
                    {categories.map((cat) => (
                      <option key={cat.codi} value={cat.codi}>
                        {cat.nom}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterFormaPagament}
                    onChange={(e) => setFilterFormaPagament(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Pagament: Tots</option>
                    <option value="Efectiu">Efectiu</option>
                    <option value="Transferència">Transferència</option>
                    <option value="Datàfon">Datàfon</option>
                  </select>

                  <select
                    value={filterResponsable}
                    onChange={(e) => setFilterResponsable(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Responsable: Tots</option>
                    <option value="Sense assignar">Sense assignar</option>
                    {uniqueResponsables.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterPagat}
                    onChange={(e) => setFilterPagat(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Estat pagament: Tots</option>
                    <option value="Pagats">Pagats / Cobrats</option>
                    <option value="Pendents">Pendents de pagar</option>
                  </select>

                  <select
                    value={filterRetornar}
                    onChange={(e) => setFilterRetornar(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Devolució: Tots</option>
                    <option value="Pendents">Pendents de retornar</option>
                    <option value="Retornats">Sense retorn pendent</option>
                  </select>

                  <select
                    value={filterFactura}
                    onChange={(e) => setFilterFactura(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Factura: Tots</option>
                    <option value="Amb">Amb factura oficial</option>
                    <option value="Sense">Sense factura</option>
                  </select>

                  <select
                    value={filterAdjunt}
                    onChange={(e) => setFilterAdjunt(e.target.value)}
                    className={`px-3 py-2 rounded-xl border ${theme.input}`}
                  >
                    <option value="Tots">Justificants: Tots</option>
                    <option value="Amb">Amb tiquet / PDF adjunt</option>
                    <option value="Sense">Sense adjunt</option>
                  </select>

                  <div className="flex items-center gap-1.5">
                    <span className={`text-[11px] font-bold shrink-0 ${theme.muted}`}>Des de:</span>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className={`w-full px-2.5 py-2 rounded-xl border ${theme.input}`}
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className={`text-[11px] font-bold shrink-0 ${theme.muted}`}>Fins a:</span>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className={`w-full px-2.5 py-2 rounded-xl border ${theme.input}`}
                    />
                  </div>

                  <div className="flex items-center justify-end sm:col-span-2">
                    <button
                      onClick={resetFilters}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold ${theme.pill} hover:border-yellow-500`}
                    >
                      Netejar filtres
                    </button>
                  </div>
                </div>
              </div>

              {/* Barra d'accions en lot */}
              {selectedIds.length > 0 && (
                <div className="rounded-2xl border border-yellow-400/50 bg-yellow-400/15 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-yellow-400">
                    {selectedIds.length} moviments seleccionats
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {canEdit && (
                      <>
                        <button
                          onClick={() => handleBulkAction('markPaid')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-400 text-[#14200f] font-extrabold"
                        >
                          Marcar pagats
                        </button>
                        <button
                          onClick={() => handleBulkAction('markReturned')}
                          className="px-3 py-1.5 rounded-xl bg-amber-400 text-[#14200f] font-extrabold"
                        >
                          Marcar retornats
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleBulkAction('export')}
                      className="px-3 py-1.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold"
                    >
                      Exportar selecció
                    </button>
                    {canEdit && (
                      <button
                        onClick={() => handleBulkAction('delete')}
                        className="px-3 py-1.5 rounded-xl bg-rose-500 text-white font-extrabold"
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Llista de moviments (Taula o Targetes) */}
              {movViewMode === 'table' ? (
                <div className={`rounded-2xl border overflow-hidden ${theme.cardStatic}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b border-white/10 ${theme.tableHead}`}>
                          <th className="p-3 w-8">
                            <input
                              type="checkbox"
                              checked={
                                paginatedMovements.length > 0 &&
                                paginatedMovements.every((m) => selectedIds.includes(m.id))
                              }
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedIds(paginatedMovements.map((m) => m.id));
                                } else {
                                  setSelectedIds([]);
                                }
                              }}
                              className="accent-yellow-400"
                            />
                          </th>
                          <th className="p-3">
                            <button
                              onClick={() => {
                                setSortField('data');
                                setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                              }}
                              className="flex items-center gap-1 font-extrabold hover:text-yellow-400"
                            >
                              Data <ArrowUpDown className="w-3 h-3" />
                            </button>
                          </th>
                          <th className="p-3">
                            <button
                              onClick={() => {
                                setSortField('concepte');
                                setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                              }}
                              className="flex items-center gap-1 font-extrabold hover:text-yellow-400"
                            >
                              Concepte <ArrowUpDown className="w-3 h-3" />
                            </button>
                          </th>
                          <th className="p-3">Acte / Categoria</th>
                          <th className="p-3">Pagament / Resp.</th>
                          <th className="p-3 text-center">Estats</th>
                          <th className="p-3 text-right">
                            <button
                              onClick={() => {
                                setSortField('import');
                                setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                              }}
                              className="inline-flex items-center gap-1 font-extrabold hover:text-yellow-400"
                            >
                              Import <ArrowUpDown className="w-3 h-3" />
                            </button>
                          </th>
                          <th className="p-3 text-right">Accions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {paginatedMovements.map((m) => {
                          const closed = isYearClosed(m.any);
                          return (
                            <tr key={m.id} className={`transition-colors ${theme.tableRow}`}>
                              <td className="p-3">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(m.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) setSelectedIds((prev) => [...prev, m.id]);
                                    else setSelectedIds((prev) => prev.filter((id) => id !== m.id));
                                  }}
                                  className="accent-yellow-400"
                                />
                              </td>
                              <td className="p-3 whitespace-nowrap font-mono">
                                {formatDateCA(m.data)}
                                {closed && <span className="ml-1" title="Exercici tancat">🔒</span>}
                              </td>
                              <td className="p-3">
                                <button
                                  onClick={() => setDetailMovementId(m.id)}
                                  className="font-bold text-left hover:text-yellow-400 transition-colors flex items-center gap-1.5"
                                >
                                  <span>{m.concepte}</span>
                                  {m.adjunts?.length > 0 && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-yellow-400/20 text-yellow-400 text-[10px] font-bold">
                                      <Paperclip className="w-2.5 h-2.5" /> {m.adjunts.length}
                                    </span>
                                  )}
                                </button>
                              </td>
                              <td className="p-3">
                                <div className="font-semibold">
                                  {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                                </div>
                                <div className={`text-[11px] ${theme.muted}`}>
                                  {categoryMap[m.codiCategoria]?.nom || m.codiCategoria}
                                </div>
                              </td>
                              <td className="p-3">
                                <PaymentChannelBadge method={m.formaPagament} />
                                <div className={`text-[11px] mt-1 ${theme.muted}`}>{m.responsable || '—'}</div>
                              </td>
                              <td className="p-3">
                                <div className="flex items-center justify-center gap-1 flex-wrap">
                                  <button
                                    onClick={() => toggleMovementFlag(m.id, 'pagat')}
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                      m.pagat
                                        ? 'bg-emerald-500/20 text-emerald-400'
                                        : 'bg-orange-500/20 text-orange-400'
                                    }`}
                                    title="Canviar estat de pagament"
                                  >
                                    {m.pagat ? 'Pagat' : 'Pendent'}
                                  </button>
                                  {m.retornar && (
                                    <button
                                      onClick={() => toggleMovementFlag(m.id, 'retornar')}
                                      className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-[#14200f]"
                                      title="Marcar com a retornat"
                                    >
                                      Retornar
                                    </button>
                                  )}
                                  {m.factura && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-400">
                                      Fact.
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td
                                className={`p-3 text-right font-black whitespace-nowrap num-tabular ${
                                  m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {m.tipus === 'Ingrés' ? '+' : '-'}
                                {formatEUR(m.import)}
                              </td>
                              <td className="p-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    onClick={() => setDetailMovementId(m.id)}
                                    className="p-1.5 rounded-lg hover:bg-white/10 text-yellow-400"
                                    title="Detall i justificants"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  {canEdit && !closed && (
                                    <>
                                      <button
                                        onClick={() => {
                                          setEditingMovement(m);
                                          setOpenOcrOnMount(false);
                                          setMovementModalOpen(true);
                                        }}
                                        className="p-1.5 rounded-lg hover:bg-white/10 text-lime-400"
                                        title="Editar"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteMovement(m)}
                                        className="p-1.5 rounded-lg hover:bg-white/10 text-rose-400"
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
                        {paginatedMovements.length === 0 && (
                          <tr>
                            <td colSpan="8" className="p-8 text-center opacity-60">
                              Cap moviment coincideix amb els filtres seleccionats.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {paginatedMovements.map((m) => {
                    const closed = isYearClosed(m.any);
                    return (
                      <div key={m.id} className={`rounded-2xl border p-4 space-y-3 ${theme.card}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[11px] font-mono ${theme.muted}`}>
                                {formatDateCA(m.data)} {closed ? '🔒' : ''}
                              </span>
                              <PaymentChannelBadge method={m.formaPagament} />
                            </div>
                            <button
                              onClick={() => setDetailMovementId(m.id)}
                              className="font-black text-sm text-left hover:text-yellow-400 mt-1 block"
                            >
                              {m.concepte}
                            </button>
                            <div className={`text-xs ${theme.muted}`}>
                              {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment} ·{' '}
                              {categoryMap[m.codiCategoria]?.nom || m.codiCategoria}
                            </div>
                          </div>
                          <div
                            className={`text-base font-black shrink-0 num-tabular ${
                              m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {m.tipus === 'Ingrés' ? '+' : '-'}
                            {formatEUR(m.import)}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => toggleMovementFlag(m.id, 'pagat')}
                              className={`px-2.5 py-1 rounded-lg font-bold ${
                                m.pagat
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-orange-500/20 text-orange-400'
                              }`}
                            >
                              {m.pagat ? 'Pagat' : 'Pendent pagar'}
                            </button>
                            {m.retornar && (
                              <button
                                onClick={() => toggleMovementFlag(m.id, 'retornar')}
                                className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#14200f] font-extrabold"
                              >
                                Retornar ({m.responsable || 'Membre'})
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setDetailMovementId(m.id)}
                              className="p-1.5 rounded-lg bg-white/5 text-yellow-400"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canEdit && !closed && (
                              <button
                                onClick={() => {
                                  setEditingMovement(m);
                                  setOpenOcrOnMount(false);
                                  setMovementModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg bg-white/5 text-lime-400"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Paginació */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between text-xs pt-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className={`flex items-center gap-1 px-3.5 py-2 rounded-xl border font-bold disabled:opacity-40 ${theme.pill}`}
                  >
                    <ChevronLeft className="w-4 h-4" /> Anterior
                  </button>
                  <span className="font-bold">
                    Pàgina {page} de {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className={`flex items-center gap-1 px-3.5 py-2 rounded-xl border font-bold disabled:opacity-40 ${theme.pill}`}
                  >
                    Següent <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* -----------------------------------------------------------------
              4. ACTES I PRESSUPOSTOS
          ----------------------------------------------------------------- */}
          {activeTab === 'actes' && (() => {
            const eventTypes = ['Tots', ...Array.from(new Set(events.map((e) => e.tipus).filter(Boolean)))];
            const visibleEvents =
              eventTypeFilter === 'Tots'
                ? eventStats
                : eventStats.filter((ev) => ev.tipus === eventTypeFilter);

            return (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-black tracking-tight">Actes i Pressupostos ({selectedYear})</h2>
                    <p className={`text-xs sm:text-sm ${theme.muted}`}>
                      Rendiment econòmic per acte, desviació pressupostària i resum ràpid per a WhatsApp.
                    </p>
                  </div>
                  {canEdit && (
                    <button
                      onClick={() => {
                        setEditingEvent(null);
                        setEventModalOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs"
                    >
                      <Plus className="w-4 h-4" /> Nou acte
                    </button>
                  )}
                </div>

                {/* Pestanyes de filtratge per tipus d'acte */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {eventTypes.map((tp) => {
                    const count =
                      tp === 'Tots'
                        ? eventStats.length
                        : eventStats.filter((ev) => ev.tipus === tp).length;
                    return (
                      <button
                        key={tp}
                        onClick={() => setEventTypeFilter(tp)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                          eventTypeFilter === tp
                            ? 'bg-yellow-400 text-[#14200f] border-yellow-400 shadow-sm'
                            : theme.pill
                        }`}
                      >
                        <span>{tp}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                            eventTypeFilter === tp ? 'bg-[#14200f]/15 text-[#14200f]' : 'bg-white/10'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleEvents.map((ev) => {
                  const pctDesp =
                    ev.pressupostDespeses > 0
                      ? Math.min(100, Math.round((ev.despeses / ev.pressupostDespeses) * 100))
                      : 0;
                  return (
                    <div
                      key={ev.codi}
                      onClick={() =>
                        setBreakdownConfig({
                          title: `Acte: ${ev.nom}`,
                          subtitle: `${ev.tipus} · ${ev.count} moviments`,
                          movements: yearMovements.filter((m) => m.codiEsdeveniment === ev.codi),
                          filterAction: { esdeveniment: ev.codi }
                        })
                      }
                      className={`rounded-2xl border p-5 cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between space-y-4 ${theme.card}`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-yellow-500/15 text-yellow-500 font-bold">
                            {ev.tipus}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                copyEventWhatsApp(ev);
                              }}
                              className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-400"
                              title="Copiar resum per a WhatsApp"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            {canEdit && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingEvent(ev);
                                  setEventModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg hover:bg-yellow-500/15 text-yellow-500"
                                title="Editar acte i pressupost"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <h3 className="font-black text-base">{ev.nom}</h3>
                        <p className={`text-[11px] font-mono ${theme.muted}`}>
                          {ev.codi} · {ev.count} moviments
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-white/10">
                        <div>
                          <div className={theme.muted}>Ingressos</div>
                          <div className="font-extrabold text-emerald-400 num-tabular">{formatEUR(ev.ingressos)}</div>
                        </div>
                        <div>
                          <div className={theme.muted}>Despeses</div>
                          <div className="font-extrabold text-rose-400 num-tabular">{formatEUR(ev.despeses)}</div>
                        </div>
                        <div className="text-right">
                          <div className={theme.muted}>Resultat</div>
                          <div
                            className={`font-black num-tabular ${
                              ev.saldo >= 0 ? 'text-yellow-400' : 'text-rose-400'
                            }`}
                          >
                            {ev.saldo >= 0 ? '+' : ''}
                            {formatEUR(ev.saldo)}
                          </div>
                        </div>
                      </div>

                      {ev.pressupostDespeses > 0 && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className={theme.muted}>
                              Pressupost despesa: {formatEUR(ev.pressupostDespeses)}
                            </span>
                            <span className="font-bold text-yellow-400">{pctDesp}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-black/30 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-lime-400 to-yellow-400"
                              style={{ width: `${pctDesp}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSettlementEventCode(ev.codi);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-yellow-400/15 hover:bg-yellow-400 text-yellow-400 hover:text-[#14200f] border border-yellow-400/35 font-extrabold text-[11px] transition-all"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" /> Full de liquidació
                        </button>
                        <span className="text-[11px] font-bold text-yellow-500 flex items-center gap-0.5">
                          Detall <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            );
          })()}

          {/* -----------------------------------------------------------------
              5. CATEGORIES I COMPTES COMPTABLES
          ----------------------------------------------------------------- */}
          {activeTab === 'categories' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-black tracking-tight">Categories i Comptes ({selectedYear})</h2>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Classificació de partides de despesa i ingrés amb vinculació al Pla General Comptable.
                  </p>
                </div>
                {canEdit && (
                  <button
                    onClick={() => {
                      setEditingCategory(null);
                      setCategoryModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs"
                  >
                    <Plus className="w-4 h-4" /> Nova categoria
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {categoryStats.map((cat) => (
                  <div
                    key={cat.codi}
                    onClick={() =>
                      setBreakdownConfig({
                        title: `Categoria: ${cat.nom}`,
                        subtitle: `${cat.count} moviments registrats`,
                        movements: yearMovements.filter((m) => m.codiCategoria === cat.codi),
                        filterAction: { categoria: cat.codi }
                      })
                    }
                    className={`rounded-2xl border p-5 cursor-pointer transition-all hover:-translate-y-0.5 space-y-4 ${theme.card}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color || '#eab308' }}
                        />
                        <div>
                          <h3 className="font-black text-base">{cat.nom}</h3>
                          <span className={`text-[11px] font-mono ${theme.muted}`}>
                            {cat.codi} · {cat.count} mov.
                          </span>
                        </div>
                      </div>
                      {canEdit && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCategory(cat);
                            setCategoryModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-yellow-500/15 text-yellow-500"
                          title="Editar categoria"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2 text-[11px] font-mono">
                      {cat.compteDespeses && (
                        <span className={`px-2 py-0.5 rounded border ${theme.pill}`}>
                          Cta. Desp: {cat.compteDespeses}
                        </span>
                      )}
                      {cat.compteIngressos && (
                        <span className={`px-2 py-0.5 rounded border ${theme.pill}`}>
                          Cta. Ingr: {cat.compteIngressos}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-white/10">
                      <div>
                        <div className={theme.muted}>Ingressos</div>
                        <div className="font-extrabold text-emerald-400 num-tabular">{formatEUR(cat.ingressos)}</div>
                      </div>
                      <div>
                        <div className={theme.muted}>Despeses</div>
                        <div className="font-extrabold text-rose-400 num-tabular">{formatEUR(cat.despeses)}</div>
                      </div>
                      <div className="text-right">
                        <div className={theme.muted}>Balanç</div>
                        <div
                          className={`font-black num-tabular ${
                            cat.saldo >= 0 ? 'text-yellow-400' : 'text-rose-400'
                          }`}
                        >
                          {cat.saldo >= 0 ? '+' : ''}
                          {formatEUR(cat.saldo)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              6. INFORMES, LIQUIDACIONS, ACTA PDF I CÒPIES DE SEGURETAT
          ----------------------------------------------------------------- */}
          {activeTab === 'informes' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight">Informes, Liquidacions i Acta PDF</h2>
                <p className={`text-xs sm:text-sm ${theme.muted}`}>
                  Resums per forma de pagament, liquidació de responsables, tancament oficial d’exercici i còpies JSON/CSV.
                </p>
              </div>

              {/* Resum per Forma de Pagament */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {paymentMethodStats.map((pm) => (
                  <button
                    key={pm.formaPagament}
                    onClick={() =>
                      setBreakdownConfig({
                        title: `Forma de pagament: ${pm.formaPagament}`,
                        subtitle: `${pm.count} moviments en ${selectedYear}`,
                        movements: yearMovements.filter((m) => m.formaPagament === pm.formaPagament),
                        filterAction: { formaPagament: pm.formaPagament }
                      })
                    }
                    className={`text-left rounded-2xl border p-5 space-y-3 transition-all hover:-translate-y-0.5 ${theme.card}`}
                  >
                    <div className="flex items-center justify-between">
                      <PaymentChannelBadge method={pm.formaPagament} />
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-yellow-400/15 text-yellow-400 font-bold num-tabular">
                        {pm.count} mov.
                      </span>
                    </div>
                    <div className="text-2xl font-black text-yellow-400 num-tabular">{formatEUR(pm.saldo)}</div>
                    <div className="flex justify-between text-xs pt-2 border-t border-white/10 num-tabular">
                      <span className="text-emerald-400 font-bold">+{formatEUR(pm.ingressos)}</span>
                      <span className="text-rose-400 font-bold">-{formatEUR(pm.despeses)}</span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Liquidació per Responsable */}
              <div className={`rounded-2xl border p-5 space-y-4 ${theme.cardStatic}`}>
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-yellow-500" /> Liquidació per responsable ({selectedYear})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`border-b border-white/10 ${theme.tableHead}`}>
                        <th className="p-2.5">Responsable</th>
                        <th className="p-2.5 text-center">Mov.</th>
                        <th className="p-2.5 text-right">Ingressos</th>
                        <th className="p-2.5 text-right">Despeses</th>
                        <th className="p-2.5 text-right">Pendent retornar</th>
                        <th className="p-2.5 text-right">Pendent pagar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {responsibleStats.map((rs) => (
                        <tr
                          key={rs.responsable}
                          onClick={() => navigateWithFilter({ responsable: rs.responsable })}
                          className={`cursor-pointer ${theme.tableRow}`}
                        >
                          <td className="p-2.5 font-bold">{rs.responsable}</td>
                          <td className="p-2.5 text-center">{rs.count}</td>
                          <td className="p-2.5 text-right text-emerald-400 font-bold">{formatEUR(rs.ingressos)}</td>
                          <td className="p-2.5 text-right text-rose-400 font-bold">{formatEUR(rs.despeses)}</td>
                          <td className="p-2.5 text-right text-amber-400 font-extrabold">
                            {rs.pendentRetornar > 0 ? formatEUR(rs.pendentRetornar) : '—'}
                          </td>
                          <td className="p-2.5 text-right text-orange-400 font-extrabold">
                            {rs.pendentPagar > 0 ? formatEUR(rs.pendentPagar) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Generador d'Acta Oficial de Tancament d'Exercici (PDF) */}
              {(() => {
                const actaMovs = movements.filter((m) => Number(m.any) === Number(actaYear));
                const actaIng = actaMovs
                  .filter((m) => m.tipus === 'Ingrés')
                  .reduce((s, m) => s + Number(m.import || 0), 0);
                const actaDesp = actaMovs
                  .filter((m) => m.tipus === 'Despesa')
                  .reduce((s, m) => s + Number(m.import || 0), 0);
                const actaSaldo = actaIng - actaDesp;
                const exObj = exercicis.find((e) => Number(e.any) === Number(actaYear));
                const isClosed = exObj?.estat === 'tancat';

                return (
                  <div className={`rounded-2xl border p-6 space-y-5 ${theme.cardStatic}`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-lg flex items-center gap-2">
                          <Award className="w-5 h-5 text-yellow-500" /> Acta Oficial de Tancament d’Exercici
                        </h3>
                        <p className={`text-xs ${theme.muted}`}>
                          Genera el certificat econòmic per a l’assemblea i bloqueja l’exercici per garantir-ne la integritat.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={actaYear}
                          onChange={(e) => setActaYear(Number(e.target.value))}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold ${theme.input}`}
                        >
                          {exercicis.map((ex) => (
                            <option key={ex.any} value={ex.any}>
                              Exercici {ex.any} ({ex.estat})
                            </option>
                          ))}
                        </select>

                        <button
                          onClick={() => window.print()}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs"
                        >
                          <Printer className="w-4 h-4" /> Imprimir / Desar PDF
                        </button>

                        {isAdmin && (
                          <button
                            onClick={() => {
                              const nextStat = isClosed ? 'obert' : 'tancat';
                              const nextEx = exercicis.map((ex) =>
                                Number(ex.any) === Number(actaYear) ? { ...ex, estat: nextStat } : ex
                              );
                              setExercicis(nextEx);
                              syncMetaToCloud({ exercicis: nextEx });
                              addAudit(
                                isClosed ? 'Reobrir exercici' : 'Tancar exercici',
                                `Exercici ${actaYear} marcat com a ${nextStat.toUpperCase()}`
                              );
                              notify(
                                isClosed
                                  ? `Exercici ${actaYear} reobert.`
                                  : `Exercici ${actaYear} tancat i protegit contra edicions!`
                              );
                            }}
                            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                              isClosed
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                                : 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {isClosed ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                            {isClosed ? 'Reobrir exercici' : 'Tancar exercici oficialment'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Camps editables dels signants */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className={`block font-bold mb-1 ${theme.muted}`}>Càrrec / Nom Presidència</label>
                        <input
                          type="text"
                          value={actaPresident}
                          onChange={(e) => setActaPresident(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
                        />
                      </div>
                      <div>
                        <label className={`block font-bold mb-1 ${theme.muted}`}>Càrrec / Nom Tresoreria</label>
                        <input
                          type="text"
                          value={actaTresorer}
                          onChange={(e) => setActaTresorer(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
                        />
                      </div>
                    </div>

                    {/* Document imprimible de l'Acta */}
                    <div id="printable-acta" className={`rounded-2xl border p-6 space-y-5 ${theme.subCard}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-current/15 pb-4">
                        <div>
                          <div className="text-xs font-extrabold uppercase tracking-widest text-yellow-500">
                            El Tresor del Drac · Certificat Comptable
                          </div>
                          <h4 className="text-xl font-black mt-0.5">
                            Tancament de Comptes — Exercici {actaYear}
                          </h4>
                        </div>
                        <div className="text-left sm:text-right text-xs font-mono">
                          <div>Codi: DRAC-{actaYear}-{actaMovs.length}M</div>
                          <div>Estat: {isClosed ? 'TANCAT OFICIALMENT' : 'OBERT / PROVISIONAL'}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
                        <div>
                          <div className="text-xs opacity-75">Total Ingressos {actaYear}</div>
                          <div className="text-lg font-black text-emerald-400">{formatEUR(actaIng)}</div>
                        </div>
                        <div>
                          <div className="text-xs opacity-75">Total Despeses {actaYear}</div>
                          <div className="text-lg font-black text-rose-400">{formatEUR(actaDesp)}</div>
                        </div>
                        <div>
                          <div className="text-xs opacity-75">Resultat Net {actaYear}</div>
                          <div className="text-lg font-black text-yellow-400">{formatEUR(actaSaldo)}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6 pt-4 border-t border-current/15 text-xs">
                        <div>
                          <div className="opacity-70 mb-6">Signatura Presidència / Junta:</div>
                          <div className="font-bold border-t border-current/30 pt-1">{actaPresident}</div>
                        </div>
                        <div>
                          <div className="opacity-70 mb-6">Signatura Tresoreria:</div>
                          <div className="font-bold border-t border-current/30 pt-1">{actaTresorer}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Importació, Exportació i Restauració de Còpies */}
              <div className={`rounded-2xl border p-5 space-y-4 ${theme.cardStatic}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-base flex items-center gap-2">
                      <Database className="w-4 h-4 text-yellow-500" /> Còpies de seguretat i sincronització
                    </h3>
                    <p className={`text-xs ${theme.muted}`}>
                      La còpia integral (.json) conserva també totes les fotos/PDFs dels tiquets, pressupostos i historial.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                  <button
                    onClick={exportFullJSON}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold shadow-md"
                  >
                    <FileJson className="w-4 h-4" /> Exportar còpia integral (.json)
                  </button>

                  <label
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer ${theme.pill} hover:border-yellow-500`}
                  >
                    <Upload className="w-4 h-4 text-yellow-400" /> Restaurar còpia (.json)
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) handleImportJSON(e.target.files[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <button
                    onClick={() => exportMovementsCSV(movements, 'el_tresor_del_drac_complet.csv')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border ${theme.pill} hover:border-yellow-500`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-yellow-500" /> Exportar CSV (Excel)
                  </button>

                  <label
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer ${theme.pill} hover:border-yellow-500`}
                  >
                    <Upload className="w-4 h-4 text-emerald-400" /> Importar CSV
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) handleImportCSV(e.target.files[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <button
                    onClick={restoreExcel83}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30"
                  >
                    <RefreshCw className="w-4 h-4" /> Restaurar dades Excel (83 mov.)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              7. HISTORIAL I AUDITORIA
          ----------------------------------------------------------------- */}
          {activeTab === 'historial' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-black tracking-tight">Historial i Auditoria</h2>
                  <p className={`text-xs sm:text-sm ${theme.muted}`}>
                    Registre cronològic immutable de totes les operacions realitzades al sistema.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['Tots', 'Crear', 'Editar', 'retorn', 'exercici'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setAuditFilter(f)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                        auditFilter === f ? 'bg-yellow-400 text-[#14200f] border-yellow-400' : theme.pill
                      }`}
                    >
                      {f === 'Tots'
                        ? 'Tots'
                        : f === 'retorn'
                        ? 'Pagaments / Retorns'
                        : f === 'exercici'
                        ? 'Tancaments'
                        : f}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border divide-y divide-white/10 ${theme.cardStatic}`}>
                {auditLogs
                  .filter((log) =>
                    auditFilter === 'Tots'
                      ? true
                      : log.accio.toLowerCase().includes(auditFilter.toLowerCase())
                  )
                  .map((log) => (
                    <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-yellow-500/20 text-yellow-500 font-bold">
                            {log.accio}
                          </span>
                          <span className="font-bold">{log.detall}</span>
                        </div>
                        <div className={theme.muted}>
                          Usuari: {log.qui} ({log.rol})
                        </div>
                      </div>
                      <div className={`font-mono shrink-0 ${theme.muted}`}>{log.dataHora}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}
          </div>
        </main>
      </div>

      {/* =====================================================================
          BARRA DE NAVEGACIÓ INFERIOR MÒBIL (APP BAR)
      ===================================================================== */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#121c0f]/95 backdrop-blur-md border-t border-white/15 px-2 py-1.5 flex items-center justify-around text-[10px] font-bold text-white/80">
        <button
          onClick={() => setActiveTab('portada')}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl ${
            activeTab === 'portada' ? 'text-yellow-400' : ''
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Portada</span>
        </button>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl ${
            activeTab === 'dashboard' ? 'text-yellow-400' : ''
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Control</span>
        </button>
        {canEdit && (
          <button
            onClick={() => {
              setEditingMovement(null);
              setOpenOcrOnMount(false);
              setMovementModalOpen(true);
            }}
            className="-mt-5 w-12 h-12 rounded-2xl bg-gradient-to-tr from-yellow-400 to-amber-500 text-[#14200f] flex items-center justify-center shadow-lg shadow-yellow-500/30"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        )}
        <button
          onClick={() => setActiveTab('moviments')}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl ${
            activeTab === 'moviments' ? 'text-yellow-400' : ''
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Moviments</span>
        </button>
        <button
          onClick={() => setActiveTab('actes')}
          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl ${
            activeTab === 'actes' ? 'text-yellow-400' : ''
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>Actes</span>
        </button>
      </nav>

      {/* =====================================================================
          PANELLS LLISCANTS I MODALS INTERACTIUS
      ===================================================================== */}
      {breakdownConfig && (
        <BreakdownDrawer
          config={breakdownConfig}
          theme={theme}
          eventMap={eventMap}
          categoryMap={categoryMap}
          canEdit={canEdit}
          onClose={() => setBreakdownConfig(null)}
          onToggleFlag={toggleMovementFlag}
          onOpenMovement={(id) => {
            setBreakdownConfig(null);
            setDetailMovementId(id);
          }}
          onOpenSettlement={
            breakdownConfig.filterAction?.esdeveniment
              ? () => {
                  const code = breakdownConfig.filterAction.esdeveniment;
                  setBreakdownConfig(null);
                  setSettlementEventCode(code);
                }
              : null
          }
          onFilterInMoviments={() => navigateWithFilter(breakdownConfig.filterAction || {})}
        />
      )}

      {settlementEventCode && (
        <EventSettlementModal
          eventCode={settlementEventCode}
          events={events}
          movements={yearMovements}
          selectedYear={selectedYear}
          categoryMap={categoryMap}
          theme={theme}
          canEdit={canEdit}
          onSelectEvent={(code) => setSettlementEventCode(code)}
          onToggleFlag={toggleMovementFlag}
          onCopyText={(txt, msg) => copyToClipboard(txt, msg)}
          onClose={() => setSettlementEventCode(null)}
        />
      )}

      {detailMovement && (
        <MovementDetailDrawer
          movement={detailMovement}
          theme={theme}
          eventMap={eventMap}
          categoryMap={categoryMap}
          canEdit={canEdit && !isYearClosed(detailMovement.any)}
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
            notify('Justificant adjuntat correctament.');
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
          onClose={() => {
            setMovementModalOpen(false);
            setEditingMovement(null);
            setOpenOcrOnMount(false);
          }}
          onSave={handleSaveMovement}
          onQuickAddEvent={(newEv) => {
            const nextEvents = [...events, newEv];
            setEvents(nextEvents);
            syncMetaToCloud({ events: nextEvents });
            addAudit('Crear acte', `${newEv.codi} · ${newEv.nom}`);
            notify(`Acte "${newEv.nom}" creat!`);
          }}
          onQuickAddCategory={(newCat) => {
            const nextCats = [...categories, newCat];
            setCategories(nextCats);
            syncMetaToCloud({ categories: nextCats });
            addAudit('Crear categoria', `${newCat.codi} · ${newCat.nom}`);
            notify(`Categoria "${newCat.nom}" creada!`);
          }}
        />
      )}

      {cashCountOpen && (
        <CashCountModal
          theme={theme}
          theoreticalCash={paymentMethodStats.find((p) => p.formaPagament === 'Efectiu')?.saldo || 0}
          canEdit={canEdit}
          onClose={() => setCashCountOpen(false)}
          onCreateAdjustment={(diff) => {
            const adj = {
              id: genId(),
              data: new Date().toISOString().slice(0, 10),
              any: new Date().getFullYear(),
              tipus: diff > 0 ? 'Ingrés' : 'Despesa',
              concepte: 'Ajust d’arqueig de caixa físic',
              import: Math.abs(diff),
              codiEsdeveniment: 'FUNCIONAMENT',
              codiCategoria: 'MATERIAL',
              formaPagament: 'Efectiu',
              responsable: role,
              pagat: true,
              retornar: false,
              factura: false,
              notes: 'Generat automàticament des de l’arqueig de caixa',
              adjunts: []
            };
            setMovements((prev) => [adj, ...prev]);
            syncMovementToCloud(adj);
            addAudit('Arqueig de caixa', `Ajust registrat per diferència de ${formatEUR(diff)}`);
            notify(`Ajust de caixa registrat (${formatEUR(diff)}).`);
            setCashCountOpen(false);
          }}
        />
      )}

      {transferModalOpen && (
        <InternalTransferModal
          theme={theme}
          onClose={() => setTransferModalOpen(false)}
          onConfirmTransfer={({ data, amount, direction, concepte }) => {
            const yr = Number(data.slice(0, 4));
            const fromMethod = direction === 'CAIXA_TO_BANC' ? 'Efectiu' : 'Transferència';
            const toMethod = direction === 'CAIXA_TO_BANC' ? 'Transferència' : 'Efectiu';
            const outMov = {
              id: genId(),
              data,
              any: yr,
              tipus: 'Despesa',
              concepte: `${concepte} (Sortida ${fromMethod})`,
              import: amount,
              codiEsdeveniment: 'FUNCIONAMENT',
              codiCategoria: 'BARRES',
              formaPagament: fromMethod,
              responsable: role,
              pagat: true,
              retornar: false,
              factura: false,
              notes: 'Traspàs intern',
              adjunts: []
            };
            const inMov = {
              id: genId(),
              data,
              any: yr,
              tipus: 'Ingrés',
              concepte: `${concepte} (Entrada ${toMethod})`,
              import: amount,
              codiEsdeveniment: 'FUNCIONAMENT',
              codiCategoria: 'BARRES',
              formaPagament: toMethod,
              responsable: role,
              pagat: true,
              retornar: false,
              factura: false,
              notes: 'Traspàs intern',
              adjunts: []
            };
            setMovements((prev) => [inMov, outMov, ...prev]);
            syncMovementToCloud(inMov);
            syncMovementToCloud(outMov);
            addAudit('Traspàs intern', `${formatEUR(amount)} de ${fromMethod} a ${toMethod}`);
            notify(`Traspàs de ${formatEUR(amount)} registrat!`);
            setTransferModalOpen(false);
          }}
        />
      )}

      {eventModalOpen && (
        <EventFormModal
          theme={theme}
          initialData={editingEvent}
          onClose={() => {
            setEventModalOpen(false);
            setEditingEvent(null);
          }}
          onSave={(evData) => {
            if (editingEvent) {
              const nextEvents = events.map((e) => (e.codi === editingEvent.codi ? evData : e));
              setEvents(nextEvents);
              syncMetaToCloud({ events: nextEvents });
              addAudit('Editar acte', `${evData.codi} · ${evData.nom}`);
              notify('Acte i pressupost actualitzats.');
            } else {
              const nextEvents = [...events, evData];
              setEvents(nextEvents);
              syncMetaToCloud({ events: nextEvents });
              addAudit('Crear acte', `${evData.codi} · ${evData.nom}`);
              notify(`Nou acte "${evData.nom}" creat.`);
            }
            setEventModalOpen(false);
            setEditingEvent(null);
          }}
        />
      )}

      {categoryModalOpen && (
        <CategoryFormModal
          theme={theme}
          initialData={editingCategory}
          onClose={() => {
            setCategoryModalOpen(false);
            setEditingCategory(null);
          }}
          onSave={(catData) => {
            if (editingCategory) {
              const nextCats = categories.map((c) => (c.codi === editingCategory.codi ? catData : c));
              setCategories(nextCats);
              syncMetaToCloud({ categories: nextCats });
              addAudit('Editar categoria', `${catData.codi} · ${catData.nom}`);
              notify('Categoria actualitzada.');
            } else {
              const nextCats = [...categories, catData];
              setCategories(nextCats);
              syncMetaToCloud({ categories: nextCats });
              addAudit('Crear categoria', `${catData.codi} · ${catData.nom}`);
              notify(`Nova categoria "${catData.nom}" creada.`);
            }
            setCategoryModalOpen(false);
            setEditingCategory(null);
          }}
        />
      )}

      {/* =====================================================================
          MODAL: SINCRONITZACIÓ EN TEMPS REAL AL NÚVOL (PC <-> MÒBIL)
      ===================================================================== */}
      {cloudModalOpen && (
        <CloudSyncModal
          theme={theme}
          cloudStatus={cloudStatus}
          cloudErrorMsg={cloudErrorMsg}
          projectId={activeFirebaseConfig?.projectId || ''}
          userId={firebaseUser?.uid || ''}
          lastSynced={lastSynced}
          onApplyConfig={(cfgObj) => {
            initialSeedDoneRef.current = false;
            setRuntimeFirebaseCfg(cfgObj);
            notify('Connectant amb la base de dades al núvol...', 'info');
          }}
          onForcePush={() => {
            pushAllStateToCloud();
            notify('Totes les dades actuals s’han pujat al núvol!');
          }}
          onClose={() => setCloudModalOpen(false)}
        />
      )}

      {/* =====================================================================
          MODAL: CREAR NOU EXERCICI COMPTABLE (2027+)
      ===================================================================== */}
      {newYearModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`max-w-sm w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-black text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-yellow-400" /> Nou exercici comptable
              </h3>
              <button onClick={() => setNewYearModalOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateNewYear} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1">Any de l’exercici *</label>
                <input
                  type="number"
                  min="2020"
                  max="2099"
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-base font-black ${theme.input}`}
                  required
                />
                <p className={`text-[11px] mt-1.5 ${theme.muted}`}>
                  Pots activar «Arrossegar saldo» a la barra superior per sumar automàticament el romanent d’anys anteriors.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewYearModalOpen(false)}
                  className={`px-4 py-2 rounded-xl border font-bold ${theme.pill}`}
                >
                  Cancel·lar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold"
                >
                  Crear exercici
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: GUIA D'INSTAL·LACIÓ APP PWA + OFFLINE
      ===================================================================== */}
      {pwaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`max-w-md w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-yellow-400" />
                <h3 className="font-black text-lg">Instal·lar App Mòbil (PWA)</h3>
              </div>
              <button onClick={() => setPwaModalOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs leading-relaxed ${theme.muted}`}>
              <strong>El Tresor del Drac</strong> funciona com una aplicació instal·lable amb suport fora de línia per a correfocs, parades i barres sense cobertura:
            </p>
            <div className={`p-3.5 rounded-2xl border space-y-2 text-xs ${theme.subCard}`}>
              <div>
                <strong className="text-yellow-400">iOS (Safari):</strong> Prem la icona <em>Compartir</em> i selecciona{' '}
                <em>«Afegeix a la pantalla d’inici»</em>.
              </div>
              <div>
                <strong className="text-yellow-400">Android (Chrome):</strong> Prem el menú <em>⋮</em> i selecciona{' '}
                <em>«Instal·la l’aplicació»</em>.
              </div>
            </div>
            <button
              onClick={() => setPwaModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs"
            >
              Entès
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          PALETA DE COMANDES RÀPIDES (CMD / CTRL + K)
      ===================================================================== */}
      {commandOpen && (() => {
        const q = commandSearch.trim().toLowerCase();
        const quickActions = [
          { label: 'Anar a Portada', action: () => setActiveTab('portada') },
          { label: 'Anar a Centre de control', action: () => setActiveTab('dashboard') },
          { label: 'Nou moviment comptable', action: () => { setEditingMovement(null); setMovementModalOpen(true); } },
          { label: 'Escanejar tiquet amb OCR', action: () => { setEditingMovement(null); setOpenOcrOnMount(true); setMovementModalOpen(true); } },
          { label: 'Obrir Arqueig de Caixa físic', action: () => setCashCountOpen(true) },
          { label: 'Veure pendents de retornar', action: () => navigateWithFilter({ retornar: 'Pendents' }) },
          { label: 'Veure pendents de pagar', action: () => navigateWithFilter({ pagat: 'Pendents' }) }
        ].filter((item) => !q || item.label.toLowerCase().includes(q));

        const matchedEvents = q
          ? events
              .filter((ev) => ev.nom.toLowerCase().includes(q) || ev.tipus.toLowerCase().includes(q))
              .slice(0, 4)
          : [];

        const matchedMovs = q
          ? movements
              .filter(
                (m) =>
                  m.concepte.toLowerCase().includes(q) ||
                  (m.responsable || '').toLowerCase().includes(q) ||
                  m.id.toLowerCase().includes(q) ||
                  String(m.import).includes(q)
              )
              .slice(0, 6)
          : [];

        const closePalette = () => {
          setCommandOpen(false);
          setCommandSearch('');
        };

        return (
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-20 p-4"
            onClick={closePalette}
          >
            <div
              className={`max-w-lg w-full rounded-2xl border overflow-hidden shadow-2xl ${theme.cardStatic}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/10">
                <Command className="w-4 h-4 text-yellow-400 shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={commandSearch}
                  onChange={(e) => setCommandSearch(e.target.value)}
                  placeholder="Cerca moviments, actes, responsables o accions..."
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
                <button onClick={closePalette}>
                  <X className="w-4 h-4 opacity-60" />
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto p-2 space-y-3 text-xs">
                {quickActions.length > 0 && (
                  <div className="space-y-1">
                    <div className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                      Accions ràpides
                    </div>
                    {quickActions.map((cmd, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          cmd.action();
                          closePalette();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-yellow-400 hover:text-[#14200f] font-bold transition-colors flex items-center justify-between"
                      >
                        <span>{cmd.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                )}

                {matchedEvents.length > 0 && (
                  <div className="space-y-1">
                    <div className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                      Actes coincidents ({matchedEvents.length})
                    </div>
                    {matchedEvents.map((ev) => (
                      <button
                        key={ev.codi}
                        onClick={() => {
                          setBreakdownConfig({
                            title: `Acte: ${ev.nom}`,
                            subtitle: `${ev.tipus}`,
                            movements: yearMovements.filter((m) => m.codiEsdeveniment === ev.codi),
                            filterAction: { esdeveniment: ev.codi }
                          });
                          closePalette();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-yellow-400 hover:text-[#14200f] font-bold transition-colors flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2">
                          <FolderKanban className="w-3.5 h-3.5 shrink-0" />
                          <span>{ev.nom}</span>
                        </span>
                        <span className="text-[11px] opacity-75">{ev.tipus}</span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedMovs.length > 0 && (
                  <div className="space-y-1">
                    <div className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
                      Moviments coincidents ({matchedMovs.length})
                    </div>
                    {matchedMovs.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setDetailMovementId(m.id);
                          closePalette();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-yellow-400 hover:text-[#14200f] transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{m.concepte}</div>
                          <div className="text-[10px] opacity-75 truncate">
                            {formatDateCA(m.data)} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                            {m.responsable ? ` · ${m.responsable}` : ''}
                          </div>
                        </div>
                        <span className="font-black shrink-0 num-tabular">
                          {m.tipus === 'Ingrés' ? '+' : '-'}
                          {formatEUR(m.import)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {quickActions.length === 0 && matchedEvents.length === 0 && matchedMovs.length === 0 && (
                  <div className="p-6 text-center opacity-60">
                    Cap resultat trobat per «{commandSearch}».
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          DIÀLEG DE CONFIRMACIÓ PERSONALITZAT (SENSE window.confirm)
      ===================================================================== */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`max-w-md w-full rounded-2xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
            <h3 className="font-black text-base text-yellow-400">{confirmDialog.title}</h3>
            <p className={`text-xs leading-relaxed ${theme.muted}`}>{confirmDialog.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold ${theme.pill}`}
              >
                Cancel·lar
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] text-xs font-extrabold"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          NOTIFICACIÓ TOAST FLOTANT
      ===================================================================== */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#162412] border border-yellow-400/50 text-white text-xs font-bold shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-yellow-400 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTS MODULARS (DINS DEL MATEIX FITXER)
// ============================================================================

function CloudSyncModal({
  theme,
  cloudStatus,
  cloudErrorMsg,
  projectId,
  userId,
  lastSynced,
  onApplyConfig,
  onForcePush,
  onClose
}) {
  const [rawInput, setRawInput] = useState('');
  const [parseError, setParseError] = useState('');

  const handleConnect = (e) => {
    e.preventDefault();
    setParseError('');
    try {
      let text = rawInput.trim();
      // Permet enganxar tant JSON pur com l'objecte JS de Firebase Console (apiKey: "...", ...)
      if (text.includes('firebaseConfig')) {
        const match = text.match(/\{[\s\S]*\}/);
        if (match) text = match[0];
      }
      const normalized = text
        .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/'/g, '"')
        .replace(/,\s*}/g, '}');
      const parsed = JSON.parse(normalized);
      if (!parsed.apiKey || !parsed.projectId) {
        setParseError('Falten camps obligatoris (apiKey i projectId).');
        return;
      }
      onApplyConfig(parsed);
    } catch (err) {
      setParseError('No s’ha pogut llegir la configuració. Enganxa l’objecte { apiKey: "...", projectId: "..." } de Firebase.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`max-w-lg w-full rounded-3xl border p-6 space-y-4 shadow-2xl my-auto ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-5 h-5 text-yellow-400" />
            <h3 className="font-black text-lg">Sincronització al Núvol (PC ↔ Mòbil)</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Estat actual */}
        <div className={`p-4 rounded-2xl border space-y-2 text-xs ${theme.subCard}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold">Estat actual:</span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-extrabold ${
                cloudStatus === 'synced'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : cloudStatus === 'connecting'
                  ? 'bg-yellow-500/20 text-yellow-400'
                  : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              {cloudStatus === 'synced'
                ? '✓ Sincronitzat en temps real'
                : cloudStatus === 'connecting'
                ? 'Connectant...'
                : cloudStatus === 'error'
                ? 'Error de connexió'
                : 'Pendent de configurar'}
            </span>
          </div>
          {projectId && (
            <div className="flex justify-between">
              <span className={theme.muted}>Projecte Firebase:</span>
              <span className="font-mono font-bold">{projectId}</span>
            </div>
          )}
          {userId && (
            <div className="flex justify-between gap-2">
              <span className={theme.muted}>Sessió ID:</span>
              <span className="font-mono text-[11px] truncate">{userId}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className={theme.muted}>Última actualització:</span>
            <span className="font-mono">{lastSynced}</span>
          </div>
        </div>

        {cloudErrorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs">
            {cloudErrorMsg}
          </div>
        )}

        {cloudStatus === 'synced' ? (
          <div className="space-y-3 text-xs">
            <p className={`leading-relaxed ${theme.muted}`}>
              Tots els moviments, tiquets, actes i liquidacions que facis des de l’ordinador apareixeran a l’instant al mòbil (i viceversa).
            </p>
            <button
              onClick={onForcePush}
              className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold"
            >
              Forçar resincronització completa al núvol
            </button>
          </div>
        ) : (
          <form onSubmit={handleConnect} className="space-y-3 text-xs">
            <p className={`leading-relaxed ${theme.muted}`}>
              Per activar la sincronització permanent a la teva web de Vercel, enganxa l’objecte <code>firebaseConfig</code> del teu projecte gratuït de <strong>Firebase (Firestore + Auth Anònima)</strong>:
            </p>
            <textarea
              rows={5}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={'{\n  apiKey: "AIzaSy...",\n  authDomain: "el-tresor-drac.firebaseapp.com",\n  projectId: "el-tresor-drac"\n}'}
              className={`w-full p-3 rounded-xl border font-mono text-[11px] ${theme.input}`}
            />
            {parseError && <div className="text-rose-400 font-bold">{parseError}</div>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold"
            >
              Connectar ara i sincronitzar
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function BreakdownDrawer({
  config,
  theme,
  eventMap,
  categoryMap,
  canEdit,
  onClose,
  onToggleFlag,
  onOpenMovement,
  onOpenSettlement,
  onFilterInMoviments
}) {
  const list = config.movements || [];

  const summary = useMemo(() => {
    let ing = 0;
    let desp = 0;
    const byPayment = { Efectiu: 0, Transferència: 0, Datàfon: 0 };
    const byCategory = {};
    list.forEach((m) => {
      const imp = Number(m.import || 0);
      if (m.tipus === 'Ingrés') {
        ing += imp;
        byPayment[m.formaPagament] = (byPayment[m.formaPagament] || 0) + imp;
      } else {
        desp += imp;
        byPayment[m.formaPagament] = (byPayment[m.formaPagament] || 0) - imp;
      }
      const catName = categoryMap[m.codiCategoria]?.nom || m.codiCategoria;
      byCategory[catName] = (byCategory[catName] || 0) + (m.tipus === 'Ingrés' ? imp : -imp);
    });
    return { ing, desp, net: ing - desp, byPayment, byCategory };
  }, [list, categoryMap]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end" onClick={onClose}>
      <div
        className={`w-full max-w-xl h-full border-l p-6 overflow-y-auto flex flex-col justify-between space-y-6 shadow-2xl ${theme.cardStatic}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-5">
          {/* Capçalera */}
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-yellow-400">
                Desglossament interactiu
              </span>
              <h3 className="text-xl font-black mt-0.5">{config.title}</h3>
              <p className={`text-xs ${theme.muted}`}>{config.subtitle}</p>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Totals del desglossament */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className={`p-3 rounded-xl border ${theme.subCard}`}>
              <div className={theme.muted}>Ingressos</div>
              <div className="text-base font-black text-emerald-400">{formatEUR(summary.ing)}</div>
            </div>
            <div className={`p-3 rounded-xl border ${theme.subCard}`}>
              <div className={theme.muted}>Despeses</div>
              <div className="text-base font-black text-rose-400">{formatEUR(summary.desp)}</div>
            </div>
            <div className={`p-3 rounded-xl border ${theme.subCard}`}>
              <div className={theme.muted}>Balanç</div>
              <div className="text-base font-black text-yellow-400">{formatEUR(summary.net)}</div>
            </div>
          </div>

          {/* Per forma de pagament */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-yellow-400">
              Per forma de pagament
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {Object.entries(summary.byPayment).map(([fp, val]) => (
                <div key={fp} className={`p-2.5 rounded-xl border space-y-1.5 ${theme.subCard}`}>
                  <PaymentChannelBadge method={fp} />
                  <div className="font-extrabold text-sm num-tabular">{formatEUR(val)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Llista de moviments inclosos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-yellow-400">
                Moviments inclosos ({list.length})
              </span>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {list.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${theme.subCard}`}
                >
                  <button
                    onClick={() => onOpenMovement(m.id)}
                    className="text-left min-w-0 flex-1 hover:text-yellow-400"
                  >
                    <div className="font-bold truncate">{m.concepte}</div>
                    <div className={`text-[11px] truncate flex items-center gap-1.5 mt-0.5 ${theme.muted}`}>
                      <span>
                        {formatDateCA(m.data)} · {eventMap[m.codiEsdeveniment]?.nom || m.codiEsdeveniment}
                      </span>
                      <PaymentChannelBadge method={m.formaPagament} />
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-extrabold num-tabular ${
                        m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {m.tipus === 'Ingrés' ? '+' : '-'}
                      {formatEUR(m.import)}
                    </span>
                    {canEdit && m.retornar && (
                      <button
                        onClick={() => onToggleFlag(m.id, 'retornar')}
                        className="px-2 py-1 rounded bg-amber-400 text-[#14200f] font-extrabold text-[10px]"
                      >
                        Retornar
                      </button>
                    )}
                    {canEdit && !m.pagat && (
                      <button
                        onClick={() => onToggleFlag(m.id, 'pagat')}
                        className="px-2 py-1 rounded bg-emerald-400 text-[#14200f] font-extrabold text-[10px]"
                      >
                        Pagar
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {list.length === 0 && (
                <div className="p-6 text-center text-xs opacity-60">Cap moviment en aquest desglossament.</div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          {onOpenSettlement && (
            <button
              onClick={onOpenSettlement}
              className="flex-1 py-3 px-4 rounded-xl border border-yellow-400/50 bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-400 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Full de liquidació</span>
            </button>
          )}
          <button
            onClick={onFilterInMoviments}
            className="flex-1 py-3 px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs flex items-center justify-center gap-2"
          >
            <span>Obrir al Llibre filtrat</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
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
  onClose,
  onEdit,
  onToggleFlag,
  onAddAttachment
}) {
  const [previewAtt, setPreviewAtt] = useState(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const handleFileUpload = (file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      onAddAttachment({
        id: genId(),
        nom: file.name,
        tipus: file.type,
        mida: file.size,
        dataUrl: e.target?.result
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end" onClick={onClose}>
      <div
        className={`w-full max-w-lg h-full border-l p-6 overflow-y-auto space-y-5 shadow-2xl ${theme.cardStatic}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <span className="text-[11px] font-mono text-yellow-400">ID: {movement.id}</span>
            <h3 className="text-xl font-black mt-0.5">{movement.concepte}</h3>
            <div className={`text-xs ${theme.muted}`}>{formatDateCA(movement.data)}</div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={`p-4 rounded-2xl border flex items-center justify-between ${theme.subCard}`}>
          <div>
            <div className={`text-xs ${theme.muted}`}>{movement.tipus}</div>
            <div
              className={`text-3xl font-black num-tabular ${
                movement.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {movement.tipus === 'Ingrés' ? '+' : '-'}
              {formatEUR(movement.import)}
            </div>
          </div>
          {canEdit && (
            <button
              onClick={onEdit}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs"
            >
              <Edit3 className="w-3.5 h-3.5" /> Editar
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className={`p-3 rounded-xl border ${theme.subCard}`}>
            <div className={theme.muted}>Acte / Esdeveniment</div>
            <div className="font-bold mt-0.5">
              {eventMap[movement.codiEsdeveniment]?.nom || movement.codiEsdeveniment}
            </div>
          </div>
          <div className={`p-3 rounded-xl border ${theme.subCard}`}>
            <div className={theme.muted}>Categoria</div>
            <div className="font-bold mt-0.5">
              {categoryMap[movement.codiCategoria]?.nom || movement.codiCategoria}
            </div>
          </div>
          <div className={`p-3 rounded-xl border ${theme.subCard}`}>
            <div className={`mb-1 ${theme.muted}`}>Forma de pagament</div>
            <PaymentChannelBadge method={movement.formaPagament} />
          </div>
          <div className={`p-3 rounded-xl border ${theme.subCard}`}>
            <div className={theme.muted}>Responsable</div>
            <div className="font-bold mt-0.5">{movement.responsable || 'Sense assignar'}</div>
          </div>
        </div>

        {/* Commutadors d'estat */}
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <button
            onClick={() => onToggleFlag('pagat')}
            className={`px-3 py-2 rounded-xl border ${
              movement.pagat
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-orange-500/20 border-orange-500/40 text-orange-300'
            }`}
          >
            {movement.pagat ? '✓ Pagat' : '⏳ Pendent de pagar'}
          </button>
          <button
            onClick={() => onToggleFlag('retornar')}
            className={`px-3 py-2 rounded-xl border ${
              movement.retornar
                ? 'bg-amber-400 border-amber-400 text-[#14200f]'
                : theme.pill
            }`}
          >
            {movement.retornar ? '↩ Pendent de retornar' : '✓ Sense retorn pendent'}
          </button>
          <button
            onClick={() => onToggleFlag('factura')}
            className={`px-3 py-2 rounded-xl border ${
              movement.factura
                ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                : theme.pill
            }`}
          >
            {movement.factura ? '📄 Amb factura' : 'Sense factura'}
          </button>
        </div>

        {/* Justificants i adjunts amb Drag & Drop */}
        <div
          onDragOver={(e) => {
            if (!canEdit) return;
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            if (!canEdit) return;
            e.preventDefault();
            setIsDraggingFile(false);
            if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
          }}
          className={`space-y-3 pt-2 border-t border-white/10 rounded-2xl transition-all ${
            isDraggingFile ? 'p-3 bg-yellow-400/15 ring-2 ring-yellow-400' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-yellow-400">
              Justificants i tiquets ({movement.adjunts?.length || 0})
            </span>
            {canEdit && (
              <label className="px-3 py-1.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs cursor-pointer">
                + Pujar o arrossegar
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                  }}
                />
              </label>
            )}
          </div>

          {(movement.adjunts || []).map((att) => (
            <div
              key={att.id}
              className={`p-3 rounded-xl border flex items-center justify-between text-xs ${theme.subCard}`}
            >
              <span className="font-bold truncate">{att.nom}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setPreviewAtt(att)}
                  className="px-2.5 py-1 rounded-lg bg-yellow-500/20 text-yellow-400 font-bold"
                >
                  Veure
                </button>
                {att.dataUrl && (
                  <a
                    href={att.dataUrl}
                    download={att.nom}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold"
                  >
                    Descarregar
                  </a>
                )}
              </div>
            </div>
          ))}

          {(movement.adjunts || []).length === 0 && (
            <div className={`p-4 rounded-xl border text-center text-xs ${theme.subCard} ${theme.muted}`}>
              Encara no hi ha cap tiquet o factura adjunta en aquest moviment.
            </div>
          )}

          {previewAtt && (
            <div className={`p-3 rounded-2xl border space-y-2 ${theme.subCard}`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold truncate">{previewAtt.nom}</span>
                <button
                  onClick={() => setPreviewAtt(null)}
                  className="p-1 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {previewAtt.tipus?.startsWith('image/') ? (
                <img
                  src={previewAtt.dataUrl}
                  alt={previewAtt.nom}
                  className="max-h-72 w-full object-contain rounded-xl bg-black/30"
                />
              ) : (
                <iframe
                  src={previewAtt.dataUrl}
                  title={previewAtt.nom}
                  className="w-full h-72 rounded-xl bg-white"
                />
              )}
            </div>
          )}
        </div>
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
  onClose,
  onSave,
  onQuickAddEvent,
  onQuickAddCategory
}) {
  const [form, setForm] = useState({
    data: initialData?.data || new Date().toISOString().slice(0, 10),
    tipus: initialData?.tipus || 'Despesa',
    concepte: initialData?.concepte || '',
    import: initialData?.import ? String(initialData.import) : '',
    codiEsdeveniment: initialData?.codiEsdeveniment || 'FUNCIONAMENT',
    codiCategoria: initialData?.codiCategoria || 'MATERIAL',
    formaPagament: initialData?.formaPagament || 'Efectiu',
    responsable: initialData?.responsable || '',
    pagat: initialData ? Boolean(initialData.pagat) : true,
    retornar: initialData ? Boolean(initialData.retornar) : false,
    factura: initialData ? Boolean(initialData.factura) : false,
    notes: initialData?.notes || '',
    adjunts: initialData?.adjunts || []
  });

  const [error, setError] = useState('');
  const [ocrOpen, setOcrOpen] = useState(Boolean(openOcrInitially));
  const [ocrScanning, setOcrScanning] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [quickEvName, setQuickEvName] = useState('');
  const [showQuickEv, setShowQuickEv] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [showQuickCat, setShowQuickCat] = useState(false);

  const runSimulatedOcr = (sample) => {
    setOcrScanning(true);
    setTimeout(() => {
      setForm((prev) => ({
        ...prev,
        concepte: sample.concepte,
        import: sample.import,
        data: sample.data,
        tipus: sample.tipus,
        codiCategoria: sample.codiCategoria,
        formaPagament: sample.formaPagament,
        factura: sample.factura
      }));
      setOcrScanning(false);
      setOcrOpen(false);
    }, 650);
  };

  const handleFileAttach = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setForm((prev) => ({
        ...prev,
        adjunts: [
          ...(prev.adjunts || []),
          { id: genId(), nom: file.name, tipus: file.type, mida: file.size, dataUrl: e.target?.result }
        ]
      }));
      // Si el concepte és buit, auto-emplenar amb el nom del tiquet via OCR simulat
      if (!form.concepte) {
        runSimulatedOcr({
          concepte: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
          import: form.import || '45.00',
          data: form.data,
          tipus: 'Despesa',
          codiCategoria: form.codiCategoria,
          formaPagament: form.formaPagament,
          factura: true
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.concepte.trim()) {
      setError('El concepte és obligatori.');
      return;
    }
    const imp = Number(form.import);
    if (!imp || imp <= 0) {
      setError('L’import ha de ser superior a 0 €.');
      return;
    }
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`max-w-2xl w-full rounded-3xl border p-6 space-y-5 shadow-2xl my-auto ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-black text-lg">
            {initialData ? 'Editar moviment' : 'Nou moviment comptable'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOcrOpen((o) => !o)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-yellow-400/20 border border-yellow-400/40 text-yellow-400 text-xs font-bold"
            >
              <ScanLine className="w-3.5 h-3.5" /> Escàner OCR
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Panell d'Escàner OCR intel·ligent */}
        {ocrOpen && (
          <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-yellow-400">
              <span className="flex items-center gap-1.5">
                <Camera className="w-4 h-4" /> Lectura automàtica de tiquets i factures (OCR)
              </span>
              {ocrScanning && <span>Analitzant document...</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {OCR_SAMPLES.map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => runSimulatedOcr(sample)}
                  className={`p-2.5 rounded-xl border text-left text-xs transition-all ${theme.subCard} hover:border-yellow-400`}
                >
                  <div className="font-bold truncate">{sample.nom}</div>
                  <div className="text-yellow-400 font-extrabold mt-0.5">{formatEUR(sample.import)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Plantilles ràpides */}
        {!initialData && (
          <div className="space-y-1.5">
            <div className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
              Plantilles ràpides d’un clic:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      tipus: tpl.tipus,
                      concepte: tpl.concepte,
                      codiCategoria: tpl.codiCategoria,
                      formaPagament: tpl.formaPagament,
                      factura: tpl.factura
                    }))
                  }
                  className={`px-2.5 py-1 rounded-xl border text-xs font-semibold transition-colors ${theme.pill} hover:border-yellow-400`}
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4 text-xs">
          {/* Tipus Ingrés / Despesa */}
          <div className="grid grid-cols-2 gap-2">
            {['Ingrés', 'Despesa'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, tipus: t }))}
                className={`py-2.5 rounded-xl font-extrabold border transition-all ${
                  form.tipus === t
                    ? t === 'Ingrés'
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : 'bg-rose-500 text-white border-rose-500'
                    : theme.subCard
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold mb-1">Data *</label>
              <input
                type="date"
                value={form.data}
                onChange={(e) => setForm({ ...form, data: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">Concepte *</label>
              <input
                type="text"
                value={form.concepte}
                onChange={(e) => setForm({ ...form, concepte: e.target.value })}
                placeholder="Ex: Beguda Punt Taronja, Datàfon Barra..."
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold mb-1">Import (€) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={form.import}
                onChange={(e) => setForm({ ...form, import: e.target.value })}
                placeholder="0.00"
                className={`w-full px-3 py-2 rounded-xl border font-bold ${theme.input}`}
                required
              />
            </div>

            <div>
              <label className="block font-bold mb-1">Forma de pagament</label>
              <select
                value={form.formaPagament}
                onChange={(e) => setForm({ ...form, formaPagament: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              >
                <option value="Efectiu">Efectiu</option>
                <option value="Transferència">Transferència</option>
                <option value="Datàfon">Datàfon</option>
              </select>
            </div>

            <div>
              <label className="block font-bold mb-1">Responsable</label>
              <input
                type="text"
                value={form.responsable}
                onChange={(e) => setForm({ ...form, responsable: e.target.value })}
                placeholder="Ex: Adán, UEC, Paula..."
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              />
            </div>
          </div>

          {/* Acte i Categoria amb creació ràpida inline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold">Acte / Esdeveniment</label>
                <button
                  type="button"
                  onClick={() => setShowQuickEv((s) => !s)}
                  className="text-yellow-500 font-bold hover:underline"
                >
                  + Nou acte
                </button>
              </div>
              <select
                value={form.codiEsdeveniment}
                onChange={(e) => setForm({ ...form, codiEsdeveniment: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              >
                {events.map((ev) => (
                  <option key={ev.codi} value={ev.codi}>
                    {ev.nom}
                  </option>
                ))}
              </select>
              {showQuickEv && (
                <div className="flex gap-1.5 mt-1.5">
                  <input
                    type="text"
                    value={quickEvName}
                    onChange={(e) => setQuickEvName(e.target.value)}
                    placeholder="Nom del nou acte"
                    className={`flex-1 px-2.5 py-1.5 rounded-lg border ${theme.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!quickEvName.trim()) return;
                      const code = quickEvName
                        .trim()
                        .toUpperCase()
                        .replace(/[^A-Z0-9]+/g, '_')
                        .slice(0, 20);
                      onQuickAddEvent({
                        codi: code,
                        nom: quickEvName.trim(),
                        tipus: 'Esdeveniment propi',
                        actiu: true,
                        pressupostIngressos: 0,
                        pressupostDespeses: 0
                      });
                      setForm((f) => ({ ...f, codiEsdeveniment: code }));
                      setQuickEvName('');
                      setShowQuickEv(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-yellow-400 text-[#14200f] font-extrabold"
                  >
                    Crear
                  </button>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold">Categoria</label>
                <button
                  type="button"
                  onClick={() => setShowQuickCat((s) => !s)}
                  className="text-yellow-500 font-bold hover:underline"
                >
                  + Nova categoria
                </button>
              </div>
              <select
                value={form.codiCategoria}
                onChange={(e) => setForm({ ...form, codiCategoria: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              >
                {categories.map((c) => (
                  <option key={c.codi} value={c.codi}>
                    {c.nom}
                  </option>
                ))}
              </select>
              {showQuickCat && (
                <div className="flex gap-1.5 mt-1.5">
                  <input
                    type="text"
                    value={quickCatName}
                    onChange={(e) => setQuickCatName(e.target.value)}
                    placeholder="Nom de la categoria"
                    className={`flex-1 px-2.5 py-1.5 rounded-lg border ${theme.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!quickCatName.trim()) return;
                      const code = quickCatName
                        .trim()
                        .toUpperCase()
                        .replace(/[^A-Z0-9]+/g, '_')
                        .slice(0, 18);
                      onQuickAddCategory({
                        codi: code,
                        nom: quickCatName.trim(),
                        compteDespeses: '629',
                        compteIngressos: '705',
                        activa: true,
                        color: '#eab308'
                      });
                      setForm((f) => ({ ...f, codiCategoria: code }));
                      setQuickCatName('');
                      setShowQuickCat(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-yellow-400 text-[#14200f] font-extrabold"
                  >
                    Crear
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Caselles de verificació */}
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.pagat}
                onChange={(e) => setForm({ ...form, pagat: e.target.checked })}
                className="accent-yellow-400"
              />
              <span>Pagat / Cobrat</span>
            </label>
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.retornar}
                onChange={(e) => setForm({ ...form, retornar: e.target.checked })}
                className="accent-yellow-400"
              />
              <span>Pendent de retornar al responsable</span>
            </label>
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.factura}
                onChange={(e) => setForm({ ...form, factura: e.target.checked })}
                className="accent-yellow-400"
              />
              <span>Disposa de factura oficial</span>
            </label>
          </div>

          {/* Zona Drag & Drop de Justificants */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              if (e.dataTransfer.files?.[0]) handleFileAttach(e.dataTransfer.files[0]);
            }}
            className={`border-2 border-dashed rounded-2xl p-4 text-center space-y-2 transition-all ${
              isDraggingFile
                ? 'border-yellow-400 bg-yellow-400/15 scale-[1.01]'
                : theme.subCard
            }`}
          >
            <label className="cursor-pointer flex flex-col items-center gap-1">
              <Paperclip className="w-5 h-5 text-yellow-500" />
              <span className="font-bold">
                {isDraggingFile
                  ? 'Deixa anar el tiquet o PDF aquí!'
                  : 'Adjunta foto del tiquet o factura PDF'}
              </span>
              <span className={`text-[11px] ${theme.muted}`}>
                Arrossega un fitxer aquí o prem per seleccionar (JPG, PNG, WEBP, PDF · Màx. 10 MB)
              </span>
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleFileAttach(e.target.files[0]);
                }}
              />
            </label>
            {form.adjunts?.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {form.adjunts.map((a) => (
                  <span key={a.id} className="px-2.5 py-1 rounded-lg bg-yellow-400/20 text-yellow-400 font-bold">
                    {a.nom}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl border font-bold ${theme.pill}`}
            >
              Cancel·lar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-[#14200f] font-extrabold shadow-lg"
            >
              Desar moviment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CashCountModal({ theme, theoreticalCash, canEdit, onClose, onCreateAdjustment }) {
  const [counts, setCounts] = useState({});

  const countedTotal = useMemo(() => {
    return DENOMINATIONS.reduce((sum, d) => sum + (Number(counts[d.value]) || 0) * d.value, 0);
  }, [counts]);

  const diff = Number((countedTotal - theoreticalCash).toFixed(2));

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className={`max-w-xl w-full rounded-3xl border p-6 space-y-5 shadow-2xl my-auto ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-yellow-400" />
            <h3 className="font-black text-lg">Arqueig de Caixa físic (Efectiu)</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className={`p-3 rounded-xl border ${theme.subCard}`}>
            <div className={theme.muted}>Saldo teòric app</div>
            <div className="text-base font-black">{formatEUR(theoreticalCash)}</div>
          </div>
          <div className={`p-3 rounded-xl border ${theme.subCard}`}>
            <div className={theme.muted}>Recompte físic</div>
            <div className="text-base font-black text-yellow-400">{formatEUR(countedTotal)}</div>
          </div>
          <div className={`p-3 rounded-xl border ${theme.subCard}`}>
            <div className={theme.muted}>Diferència</div>
            <div
              className={`text-base font-black ${
                Math.abs(diff) < 0.01 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {diff > 0 ? '+' : ''}
              {formatEUR(diff)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1 text-xs">
          {DENOMINATIONS.map((d) => (
            <div key={d.value} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${theme.subCard}`}>
              <span className="font-bold">{d.label}</span>
              <input
                type="number"
                min="0"
                value={counts[d.value] || ''}
                onChange={(e) => setCounts({ ...counts, [d.value]: e.target.value })}
                placeholder="0"
                className={`w-16 px-2 py-1 rounded-lg border text-right font-bold ${theme.input}`}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
          <button
            onClick={() => setCounts({})}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold ${theme.pill}`}
          >
            Posar a zero
          </button>
          <div className="flex items-center gap-2">
            {canEdit && Math.abs(diff) >= 0.01 && (
              <button
                onClick={() => onCreateAdjustment(diff)}
                className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs"
              >
                Registrar ajust de {formatEUR(diff)}
              </button>
            )}
            <button onClick={onClose} className={`px-4 py-2 rounded-xl border text-xs font-bold ${theme.pill}`}>
              Tancar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InternalTransferModal({ theme, onClose, onConfirmTransfer }) {
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState('CAIXA_TO_BANC');
  const [concepte, setConcepte] = useState('Ingrés recaptació caixa al banc');

  const submit = (e) => {
    e.preventDefault();
    if (!Number(amount) || Number(amount) <= 0) return;
    onConfirmTransfer({ data, amount: Number(amount), direction, concepte });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`max-w-md w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-black text-lg flex items-center gap-2">
            <Repeat className="w-5 h-5 text-emerald-400" /> Traspàs intern de fons
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Direcció del traspàs</label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
            >
              <option value="CAIXA_TO_BANC">Efectiu (Caixa) → Transferència (Banc)</option>
              <option value="BANC_TO_CAIXA">Transferència (Banc) → Efectiu (Caixa)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Data</label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
                required
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Import (€)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className={`w-full px-3 py-2 rounded-xl border font-bold ${theme.input}`}
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">Concepte</label>
            <input
              type="text"
              value={concepte}
              onChange={(e) => setConcepte(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={`px-4 py-2 rounded-xl border font-bold ${theme.pill}`}>
              Cancel·lar
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
              Executar traspàs
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EventFormModal({ theme, initialData, onClose, onSave }) {
  const [form, setForm] = useState({
    codi: initialData?.codi || '',
    nom: initialData?.nom || '',
    tipus: initialData?.tipus || 'Esdeveniment propi',
    actiu: initialData ? Boolean(initialData.actiu) : true,
    pressupostIngressos: initialData?.pressupostIngressos || 0,
    pressupostDespeses: initialData?.pressupostDespeses || 0
  });

  const submit = (e) => {
    e.preventDefault();
    if (!form.nom.trim()) return;
    const codi =
      form.codi.trim().toUpperCase() ||
      form.nom
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .slice(0, 20);
    onSave({
      ...form,
      codi,
      pressupostIngressos: Number(form.pressupostIngressos) || 0,
      pressupostDespeses: Number(form.pressupostDespeses) || 0
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`max-w-md w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-black text-lg">{initialData ? 'Editar acte i pressupost' : 'Nou acte'}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Nom de l’acte *</label>
            <input
              type="text"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Codi</label>
              <input
                type="text"
                disabled={Boolean(initialData)}
                value={form.codi}
                onChange={(e) => setForm({ ...form, codi: e.target.value.toUpperCase() })}
                placeholder="AUTO"
                className={`w-full px-3 py-2 rounded-xl border font-mono ${theme.input}`}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Tipus d’acte</label>
              <select
                value={form.tipus}
                onChange={(e) => setForm({ ...form, tipus: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              >
                <option value="Esdeveniment propi">Esdeveniment propi</option>
                <option value="Barra en festa">Barra en festa</option>
                <option value="Correfoc">Correfoc</option>
                <option value="Actuació (bolo)">Actuació (bolo)</option>
                <option value="Parada">Parada</option>
                <option value="Funcionament">Funcionament</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Pressupost Ingressos (€)</label>
              <input
                type="number"
                min="0"
                step="10"
                value={form.pressupostIngressos}
                onChange={(e) => setForm({ ...form, pressupostIngressos: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Pressupost Despeses (€)</label>
              <input
                type="number"
                min="0"
                step="10"
                value={form.pressupostDespeses}
                onChange={(e) => setForm({ ...form, pressupostDespeses: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={`px-4 py-2 rounded-xl border font-bold ${theme.pill}`}>
              Cancel·lar
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
              Desar acte
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CategoryFormModal({ theme, initialData, onClose, onSave }) {
  const [form, setForm] = useState({
    codi: initialData?.codi || '',
    nom: initialData?.nom || '',
    compteDespeses: initialData?.compteDespeses || '602',
    compteIngressos: initialData?.compteIngressos || '',
    activa: initialData ? Boolean(initialData.activa) : true,
    color: initialData?.color || '#eab308'
  });

  const submit = (e) => {
    e.preventDefault();
    if (!form.nom.trim()) return;
    const codi =
      form.codi.trim().toUpperCase() ||
      form.nom
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .slice(0, 18);
    onSave({ ...form, codi });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`max-w-md w-full rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.cardStatic}`}>
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-black text-lg">{initialData ? 'Editar categoria' : 'Nova categoria'}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Nom de la categoria *</label>
            <input
              type="text"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              className={`w-full px-3 py-2 rounded-xl border ${theme.input}`}
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-bold mb-1">Cta. Despeses</label>
              <input
                type="text"
                value={form.compteDespeses}
                onChange={(e) => setForm({ ...form, compteDespeses: e.target.value })}
                placeholder="600"
                className={`w-full px-3 py-2 rounded-xl border font-mono ${theme.input}`}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Cta. Ingressos</label>
              <input
                type="text"
                value={form.compteIngressos}
                onChange={(e) => setForm({ ...form, compteIngressos: e.target.value })}
                placeholder="700"
                className={`w-full px-3 py-2 rounded-xl border font-mono ${theme.input}`}
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Color</label>
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="w-full h-9 rounded-xl cursor-pointer bg-transparent"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={`px-4 py-2 rounded-xl border font-bold ${theme.pill}`}>
              Cancel·lar
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold">
              Desar categoria
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EventSettlementModal({
  eventCode,
  events,
  movements,
  selectedYear,
  categoryMap,
  theme,
  canEdit,
  onSelectEvent,
  onToggleFlag,
  onCopyText,
  onClose
}) {
  const eventObj = events.find((e) => e.codi === eventCode) || events[0];
  const evMovs = useMemo(
    () =>
      movements
        .filter((m) => m.codiEsdeveniment === eventObj?.codi)
        .sort((a, b) => a.data.localeCompare(b.data)),
    [movements, eventObj]
  );

  const metrics = useMemo(() => {
    let ingressos = 0;
    let despeses = 0;
    const byMethod = {
      Efectiu: { ing: 0, desp: 0 },
      Transferència: { ing: 0, desp: 0 },
      Datàfon: { ing: 0, desp: 0 }
    };
    const byCat = {};

    evMovs.forEach((m) => {
      const imp = Number(m.import || 0);
      const fp = byMethod[m.formaPagament] ? m.formaPagament : 'Efectiu';
      if (m.tipus === 'Ingrés') {
        ingressos += imp;
        byMethod[fp].ing += imp;
      } else {
        despeses += imp;
        byMethod[fp].desp += imp;
      }
      const catName = categoryMap[m.codiCategoria]?.nom || m.codiCategoria;
      if (!byCat[catName]) byCat[catName] = { ing: 0, desp: 0 };
      if (m.tipus === 'Ingrés') byCat[catName].ing += imp;
      else byCat[catName].desp += imp;
    });

    const pendingReturns = evMovs.filter((m) => m.retornar);
    const pendingUnpaid = evMovs.filter((m) => !m.pagat);
    const totalPendingReturns = pendingReturns.reduce((s, m) => s + Number(m.import || 0), 0);
    const totalPendingUnpaid = pendingUnpaid.reduce((s, m) => s + Number(m.import || 0), 0);

    return {
      ingressos,
      despeses,
      saldo: ingressos - despeses,
      byMethod,
      byCat,
      pendingReturns,
      pendingUnpaid,
      totalPendingReturns,
      totalPendingUnpaid,
      isSettled: pendingReturns.length === 0 && pendingUnpaid.length === 0
    };
  }, [evMovs, categoryMap]);

  if (!eventObj) return null;

  const handleCopyWhatsApp = () => {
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
    onCopyText(lines.join('\n'), `Full de liquidació de "${eventObj.nom}" copiat per a WhatsApp!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className={`max-w-4xl w-full rounded-3xl border p-5 sm:p-7 space-y-6 shadow-2xl my-auto max-h-[92vh] overflow-y-auto ${theme.cardStatic}`}>
        {/* Barra superior de control (no s'imprimeix) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 print:hidden">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-yellow-400/20 text-yellow-400">
              <FileCheck2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-black text-lg">Full de liquidació d’acte</h3>
              <p className={`text-xs ${theme.muted}`}>Tancament econòmic detallat per esdeveniment</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={eventObj.codi}
              onChange={(e) => onSelectEvent(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs font-extrabold ${theme.input}`}
            >
              {events.map((ev) => (
                <option key={ev.codi} value={ev.codi}>
                  {ev.nom}
                </option>
              ))}
            </select>

            <button
              onClick={handleCopyWhatsApp}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold transition-colors"
            >
              <Copy className="w-3.5 h-3.5" /> WhatsApp
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] text-xs font-extrabold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
            </button>

            <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Àrea imprimible del Full de Liquidació */}
        <div id="printable-settlement" className="space-y-6">
          {/* Capçalera oficial del document */}
          <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${theme.subCard}`}>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-yellow-500">
                El Tresor del Drac · Liquidació d’Esdeveniment ({selectedYear})
              </div>
              <h4 className="text-2xl font-black mt-0.5">{eventObj.nom}</h4>
              <div className={`text-xs mt-1 ${theme.muted}`}>
                Tipus: <strong>{eventObj.tipus}</strong> · Codi: <span className="font-mono">{eventObj.codi}</span> · {evMovs.length} moviments
              </div>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1.5">
              {metrics.isSettled ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-extrabold">
                  <CheckCircle2 className="w-4 h-4" /> Acte 100% liquidat
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 text-xs font-extrabold">
                  <AlertTriangle className="w-4 h-4" /> Pendent de tancar liquidacions
                </span>
              )}
              <span className={`text-[11px] font-mono ${theme.muted}`}>Emès: {nowStamp()}</span>
            </div>
          </div>

          {/* 4 Indicadors principals de l'acte */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className={`p-4 rounded-2xl border ${theme.subCard}`}>
              <div className={theme.muted}>Ingressos totals</div>
              <div className="text-xl font-black text-emerald-400 mt-1">{formatEUR(metrics.ingressos)}</div>
            </div>
            <div className={`p-4 rounded-2xl border ${theme.subCard}`}>
              <div className={theme.muted}>Despeses totals</div>
              <div className="text-xl font-black text-rose-400 mt-1">{formatEUR(metrics.despeses)}</div>
            </div>
            <div className={`p-4 rounded-2xl border ${theme.subCard}`}>
              <div className={theme.muted}>Resultat net acte</div>
              <div className={`text-xl font-black mt-1 ${metrics.saldo >= 0 ? 'text-yellow-400' : 'text-rose-400'}`}>
                {metrics.saldo >= 0 ? '+' : ''}
                {formatEUR(metrics.saldo)}
              </div>
            </div>
            <div className={`p-4 rounded-2xl border ${theme.subCard}`}>
              <div className={theme.muted}>Pendents liquidar</div>
              <div className="text-xl font-black text-amber-400 mt-1">
                {formatEUR(metrics.totalPendingReturns + metrics.totalPendingUnpaid)}
              </div>
            </div>
          </div>

          {/* Desglossament per Caixa (Efectiu / Datàfon / Transferència) + Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className={`rounded-2xl border p-4 space-y-3 ${theme.subCard}`}>
              <div className="font-extrabold uppercase tracking-wider text-yellow-500">
                Arqueig per forma de pagament
              </div>
              <div className="space-y-2">
                {Object.entries(metrics.byMethod).map(([fp, vals]) => {
                  const netFp = vals.ing - vals.desp;
                  return (
                    <div key={fp} className="flex items-center justify-between p-2.5 rounded-xl bg-black/15">
                      <div className="space-y-1">
                        <PaymentChannelBadge method={fp} />
                        <div className={`text-[11px] num-tabular ${theme.muted}`}>
                          Ing: {formatEUR(vals.ing)} · Desp: {formatEUR(vals.desp)}
                        </div>
                      </div>
                      <div className={`font-black text-sm num-tabular ${netFp >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {netFp >= 0 ? '+' : ''}
                        {formatEUR(netFp)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-2xl border p-4 space-y-3 ${theme.subCard}`}>
              <div className="font-extrabold uppercase tracking-wider text-yellow-500">
                Partides per categoria
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {Object.entries(metrics.byCat).map(([catName, vals]) => (
                  <div key={catName} className="flex items-center justify-between p-2.5 rounded-xl bg-black/15">
                    <span className="font-bold">{catName}</span>
                    <div className="flex items-center gap-3 font-bold">
                      {vals.ing > 0 && <span className="text-emerald-400">+{formatEUR(vals.ing)}</span>}
                      {vals.desp > 0 && <span className="text-rose-400">-{formatEUR(vals.desp)}</span>}
                    </div>
                  </div>
                ))}
                {Object.keys(metrics.byCat).length === 0 && (
                  <div className="opacity-60 text-center py-4">Sense moviments registrats</div>
                )}
              </div>
            </div>
          </div>

          {/* Control d'accions pendents d'aquest acte */}
          {!metrics.isSettled && (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-2.5 text-xs">
              <div className="font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Partides pendents de tancar en aquest acte
              </div>
              <div className="space-y-2">
                {metrics.pendingReturns.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 bg-black/20 px-3 py-2 rounded-xl">
                    <span>
                      <strong className="text-amber-300">[Retorn]</strong> {m.concepte} ({m.responsable || 'Membre'}) —{' '}
                      <strong>{formatEUR(m.import)}</strong>
                    </span>
                    {canEdit && (
                      <button
                        onClick={() => onToggleFlag(m.id, 'retornar')}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#14200f] font-extrabold text-[11px] print:hidden"
                      >
                        Marcar retornat
                      </button>
                    )}
                  </div>
                ))}
                {metrics.pendingUnpaid.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 bg-black/20 px-3 py-2 rounded-xl">
                    <span>
                      <strong className="text-orange-300">[Per pagar]</strong> {m.concepte} —{' '}
                      <strong>{formatEUR(m.import)}</strong>
                    </span>
                    {canEdit && (
                      <button
                        onClick={() => onToggleFlag(m.id, 'pagat')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-400 text-[#14200f] font-extrabold text-[11px] print:hidden"
                      >
                        Marcar pagat
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Taula completa de moviments de l'acte */}
          <div className={`rounded-2xl border overflow-hidden ${theme.subCard}`}>
            <div className="px-4 py-2.5 border-b border-white/10 font-extrabold text-xs uppercase tracking-wider text-yellow-500">
              Detall cronològic de moviments ({evMovs.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b border-white/10 ${theme.tableHead}`}>
                    <th className="p-2.5">Data</th>
                    <th className="p-2.5">Concepte</th>
                    <th className="p-2.5">Categoria</th>
                    <th className="p-2.5">Pagament</th>
                    <th className="p-2.5">Estat</th>
                    <th className="p-2.5 text-right">Import</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {evMovs.map((m) => (
                    <tr key={m.id}>
                      <td className="p-2.5 font-mono whitespace-nowrap">{formatDateCA(m.data)}</td>
                      <td className="p-2.5 font-bold">{m.concepte}</td>
                      <td className="p-2.5">{categoryMap[m.codiCategoria]?.nom || m.codiCategoria}</td>
                      <td className="p-2.5">
                        <PaymentChannelBadge method={m.formaPagament} />
                      </td>
                      <td className="p-2.5">
                        {!m.pagat ? 'Pendent pagar' : m.retornar ? 'Pendent retornar' : 'Liquidat'}
                      </td>
                      <td
                        className={`p-2.5 text-right font-black whitespace-nowrap num-tabular ${
                          m.tipus === 'Ingrés' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {m.tipus === 'Ingrés' ? '+' : '-'}
                        {formatEUR(m.import)}
                      </td>
                    </tr>
                  ))}
                  {evMovs.length === 0 && (
                    <tr>
                      <td colSpan="6" className="p-6 text-center opacity-60">
                        Aquest acte encara no té moviments registrats en l’exercici {selectedYear}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
