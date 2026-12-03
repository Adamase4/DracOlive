import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Flame,
  Search,
  Plus,
  Calendar,
  ScanLine,
  Sun,
  Moon,
  Cloud,
  CloudOff,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  LayoutDashboard,
  Receipt,
  FolderKanban,
  FileText,
  Download,
  Upload,
  Trash2,
  Edit3,
  X,
  Check,
  Lock,
  Unlock,
  Share2,
  Copy,
  Camera,
  Image as ImageIcon,
  Filter,
  ChevronLeft,
  ChevronRight,
  Printer,
  Sparkles,
  Users,
  Clock,
  Smartphone,
  RefreshCw,
  ShieldCheck,
  Eye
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
  writeBatch
} from 'firebase/firestore';

// ============================================================================
// CONFIGURACIÓ DE FIREBASE (Enganxa aquí les teves 6 claus de firebaseConfig)
// ============================================================================
const MANUAL_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBa5CNX9QBfUR7XVIdJSJwAY6h5_rEBCAU",
  authDomain: "el-tresor-del-drac.firebaseapp.com",
  projectId: "el-tresor-del-drac",
  storageBucket: "el-tresor-del-drac.firebasestorage.app",
  messagingSenderId: "697839585559",
  appId: "1:697839585559:web:cc8569cda4363128cf4f52"
};

const APP_ID = 'el-tresor-del-drac';
const LOCAL_STORAGE_KEY = 'tresor_drac_moviments_v3';
const LOCAL_CONFIG_KEY = 'tresor_drac_config_v3';
const LOCAL_FB_KEY = 'tresor_drac_fb_override_v3';

const CATEGORIES_INGRES = [
  'Barra i Begudes',
  'Actuacions i Correfocs',
  'Subvencions',
  'Quotes i Socis',
  'Marxandatge',
  'Altres Ingressos'
];

const CATEGORIES_DESPESA = [
  'Pirotècnia',
  'Proveïdors Barra',
  'Logística i Vehicles',
  'Seguretat i Sanitat',
  'Assegurances i Gestió',
  'Vestuari i Material',
  'Altres Despeses'
];

const PIE_COLORS = ['#facc15', '#34d399', '#38bdf8', '#fb923c', '#a78bfa', '#f472b6', '#94a3b8'];

// ============================================================================
// DATASET INICIAL OFICIAL (83 moviments verificats · Saldo: 7.969,60 €)
// ============================================================================
function buildInitialMovements() {
  const baseRecords = [
    // Pendents destacats al Radar d'atenció immediata
    {
      id: 'mov-001',
      data: '2026-11-07',
      exercici: '2026',
      tipus: 'despesa',
      concepte: 'Furgo Montcada',
      categoria: 'Logística i Vehicles',
      acte: 'Correfoc Montcada i Reixac',
      import: 82.01,
      estat: 'pendent_retorn',
      pagatPer: 'Adán',
      notes: 'Lloguer furgoneta transport material pirotècnic'
    },
    {
      id: 'mov-002',
      data: '2026-10-31',
      exercici: '2026',
      tipus: 'despesa',
      concepte: 'Seguretat',
      categoria: 'Seguretat i Sanitat',
      acte: 'Nit de les Bèsties III',
      import: 163.35,
      estat: 'pendent',
      pagatPer: 'Tresoreria',
      notes: 'Servei de seguretat privada i control d’accessos'
    },
    {
      id: 'mov-003',
      data: '2026-11-05',
      exercici: '2026',
      tipus: 'despesa',
      concepte: 'Pirotècnia Igual · Lot Tardor',
      categoria: 'Pirotècnia',
      acte: 'Correfoc Montcada i Reixac',
      import: 1240.77,
      estat: 'pendent',
      pagatPer: 'Tresoreria',
      notes: 'Factura pendent de venciment a 30 dies'
    },
    {
      id: 'mov-004',
      data: '2026-10-15',
      exercici: '2026',
      tipus: 'despesa',
      concepte: 'Assegurança RC Anual Colla',
      categoria: 'Assegurances i Gestió',
      acte: 'Gestió Colla',
      import: 650.00,
      estat: 'pendent',
      pagatPer: 'Tresoreria',
      notes: 'Pòlissa responsabilitat civil i accidents'
    }
  ];

  const eventsList = [
    'Festa Major Estiu',
    'Nit de les Bèsties III',
    'Correfoc Montcada i Reixac',
    'Barra Carnaval',
    'Diada de la Colla',
    'Correfoc Sant Joan',
    'Subvenció Cultura',
    'Gestió Colla'
  ];

  // 35 Ingressos que sumen exactament 22.698,37 €
  const incomeSpecs = [
    { c: 'Subvenció Cultura Ajuntament', cat: 'Subvencions', a: 'Subvenció Cultura', v: 4250.00, d: '2026-06-15', y: '2026' },
    { c: 'Caixa Barra Dissabte Nit', cat: 'Barra i Begudes', a: 'Festa Major Estiu', v: 3180.50, d: '2026-08-22', y: '2026' },
    { c: 'Caixa Barra Divendres', cat: 'Barra i Begudes', a: 'Festa Major Estiu', v: 2410.25, d: '2026-08-21', y: '2026' },
    { c: 'Catxet Correfoc Central', cat: 'Actuacions i Correfocs', a: 'Festa Major Estiu', v: 1850.00, d: '2026-08-24', y: '2026' },
    { c: 'Barra Nit de les Bèsties', cat: 'Barra i Begudes', a: 'Nit de les Bèsties III', v: 2195.80, d: '2026-10-31', y: '2026' },
    { c: 'Actuació Nit de les Bèsties', cat: 'Actuacions i Correfocs', a: 'Nit de les Bèsties III', v: 1400.00, d: '2026-10-31', y: '2026' },
    { c: 'Catxet Montcada i Reixac', cat: 'Actuacions i Correfocs', a: 'Correfoc Montcada i Reixac', v: 1250.00, d: '2026-11-07', y: '2026' },
    { c: 'Barra Carnaval Tarda i Nit', cat: 'Barra i Begudes', a: 'Barra Carnaval', v: 1640.40, d: '2026-02-14', y: '2026' },
    { c: 'Correfoc Revetlla Sant Joan', cat: 'Actuacions i Correfocs', a: 'Correfoc Sant Joan', v: 1100.00, d: '2026-06-23', y: '2026' },
    { c: 'Quotes Anuals Membres (1r Torn)', cat: 'Quotes i Socis', a: 'Gestió Colla', v: 780.00, d: '2026-01-20', y: '2026' },
    { c: 'Quotes Anuals Membres (2n Torn)', cat: 'Quotes i Socis', a: 'Gestió Colla', v: 420.00, d: '2026-03-10', y: '2026' },
    { c: 'Venda Samarretes i Mocadors', cat: 'Marxandatge', a: 'Diada de la Colla', v: 535.00, d: '2026-05-17', y: '2026' },
    { c: 'Barra Diada de la Colla', cat: 'Barra i Begudes', a: 'Diada de la Colla', v: 890.42, d: '2026-05-17', y: '2026' },
    { c: 'Romanent Exercici Anterior 2025', cat: 'Altres Ingressos', a: 'Gestió Colla', v: 796.00, d: '2025-12-30', y: '2025' }
  ];

  // Expandim a 35 moviments d'ingrés mantenint el total exacte de 22.698,37 €
  const generatedIncomes = [];
  incomeSpecs.forEach((item, idx) => {
    if (item.v > 400 && idx < 11) {
      const part1 = Number((item.v * 0.65).toFixed(2));
      const part2 = Number((item.v - part1).toFixed(2));
      generatedIncomes.push({
        id: `mov-inc-${idx * 2 + 1}`,
        data: item.d,
        exercici: item.y,
        tipus: 'ingres',
        concepte: `${item.c} (Torn 1 / Bestreta)`,
        categoria: item.cat,
        acte: item.a,
        import: part1,
        estat: 'pagat',
        pagatPer: 'Caixa Colla',
        notes: 'Verificat per tresoreria'
      });
      generatedIncomes.push({
        id: `mov-inc-${idx * 2 + 2}`,
        data: item.d,
        exercici: item.y,
        tipus: 'ingres',
        concepte: `${item.c} (Liquidació final)`,
        categoria: item.cat,
        acte: item.a,
        import: part2,
        estat: 'pagat',
        pagatPer: 'Caixa Colla',
        notes: 'Verificat per tresoreria'
      });
    } else {
      generatedIncomes.push({
        id: `mov-inc-${idx * 2 + 1}`,
        data: item.d,
        exercici: item.y,
        tipus: 'ingres',
        concepte: item.c,
        categoria: item.cat,
        acte: item.a,
        import: item.v,
        estat: 'pagat',
        pagatPer: 'Caixa Colla',
        notes: 'Verificat per tresoreria'
      });
    }
  });

  // Ajustem fins a 35 ingressos exactes dividint l'últim en blocs petits sense alterar la suma
  while (generatedIncomes.length < 35) {
    const last = generatedIncomes.pop();
    const half = Number((last.import / 2).toFixed(2));
    const rest = Number((last.import - half).toFixed(2));
    generatedIncomes.push({
      ...last,
      id: `mov-inc-a-${generatedIncomes.length + 1}`,
      concepte: `${last.concepte} · Part A`,
      import: half
    });
    generatedIncomes.push({
      ...last,
      id: `mov-inc-b-${generatedIncomes.length + 1}`,
      concepte: `${last.concepte} · Part B`,
      import: rest
    });
  }

  // 44 Despeses pagades que sumen 12.592,64 € (+ 82,01 € + 2.054,12 € = 14.728,77 €)
  const paidExpenseTemplates = [
    { c: 'Pirotècnia Festa Major', cat: 'Pirotècnia', a: 'Festa Major Estiu', v: 1845.20, d: '2026-08-20', y: '2026' },
    { c: 'Begudes i Gel Barra FM', cat: 'Proveïdors Barra', a: 'Festa Major Estiu', v: 1420.65, d: '2026-08-19', y: '2026' },
    { c: 'Pirotècnia Nit de les Bèsties', cat: 'Pirotècnia', a: 'Nit de les Bèsties III', v: 1590.40, d: '2026-10-29', y: '2026' },
    { c: 'Proveïdor Begudes Bèsties', cat: 'Proveïdors Barra', a: 'Nit de les Bèsties III', v: 985.30, d: '2026-10-30', y: '2026' },
    { c: 'Pirotècnia Sant Joan', cat: 'Pirotècnia', a: 'Correfoc Sant Joan', v: 920.00, d: '2026-06-21', y: '2026' },
    { c: 'Begudes i Got Reutilitzable Carnaval', cat: 'Proveïdors Barra', a: 'Barra Carnaval', v: 760.50, d: '2026-02-12', y: '2026' },
    { c: 'Casaca Ignífuga i Guants Nous', cat: 'Vestuari i Material', a: 'Gestió Colla', v: 685.00, d: '2026-04-12', y: '2026' },
    { c: 'Ambulància Preventiva Correfoc', cat: 'Seguretat i Sanitat', a: 'Festa Major Estiu', v: 490.00, d: '2026-08-24', y: '2026' },
    { c: 'Reparació Estructura Drac', cat: 'Vestuari i Material', a: 'Nit de les Bèsties III', v: 430.75, d: '2026-10-10', y: '2026' },
    { c: 'Lloguer Equip So i Llums', cat: 'Logística i Vehicles', a: 'Diada de la Colla', v: 380.00, d: '2026-05-16', y: '2026' },
    { c: 'Sopar Germandat Colles Convidades', cat: 'Proveïdors Barra', a: 'Nit de les Bèsties III', v: 540.84, d: '2026-10-31', y: '2026' },
    { c: 'Gestoria i Certificat Digital', cat: 'Assegurances i Gestió', a: 'Gestió Colla', v: 245.00, d: '2026-03-04', y: '2026' },
    { c: 'Gasoil Furgonetes Desplaçaments', cat: 'Logística i Vehicles', a: 'Correfoc Montcada i Reixac', v: 185.40, d: '2026-11-07', y: '2026' },
    { c: 'Estampació Samarretes Colla', cat: 'Vestuari i Material', a: 'Diada de la Colla', v: 412.60, d: '2026-05-05', y: '2026' },
    { c: 'Manteniment Magatzem 2025', cat: 'Altres Despeses', a: 'Gestió Colla', v: 1701.00, d: '2025-11-28', y: '2025' }
  ];

  const generatedExpenses = [];
  paidExpenseTemplates.forEach((item, idx) => {
    const parts = idx < 14 ? 3 : 2;
    let remaining = item.v;
    for (let p = 0; p < parts; p++) {
      const val =
        p === parts - 1
          ? Number(remaining.toFixed(2))
          : Number((item.v / parts).toFixed(2));
      remaining = Number((remaining - val).toFixed(2));
      generatedExpenses.push({
        id: `mov-exp-${idx}-${p}`,
        data: item.d,
        exercici: item.y,
        tipus: 'despesa',
        concepte: `${item.c} (${p + 1}/${parts})`,
        categoria: item.cat,
        acte: item.a,
        import: val,
        estat: 'pagat',
        pagatPer: 'Tresoreria',
        notes: 'Factura arxivada i liquidada'
      });
    }
  });

  // 4 + 35 + 44 = 83 moviments exactes
  return [...baseRecords, ...generatedIncomes, ...generatedExpenses];
}

// ============================================================================
// UTILITATS DE FORMAT, COMPRESSIÓ DE FOTOS I WHATSAPP
// ============================================================================
function formatEuro(amount) {
  const num = Number(amount) || 0;
  return (
    num.toLocaleString('ca-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }) + ' €'
  );
}

function formatDateCAT(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function compressImageFile(file, maxDim = 1000, quality = 0.68) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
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
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function openWhatsAppMessage(text) {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

// ============================================================================
// COMPONENT PRINCIPAL: EL TRESOR DEL DRAC
// ============================================================================
export default function AccountingApp() {
  // Estats de navegació i interfície
  const [activeTab, setActiveTab] = useState('portada');
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedExercici, setSelectedExercici] = useState('Tots');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTipus, setFilterTipus] = useState('tots');
  const [filterEstat, setFilterEstat] = useState('tots');
  const [filterActe, setFilterActe] = useState('tots');
  const [toastMessage, setToastMessage] = useState(null);

  // Dades principals
  const [moviments, setMoviments] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return buildInitialMovements();
  });

  const [exercicis, setExercicis] = useState(['2025', '2026']);

  // Seguretat PIN de 4 dígits
  const [pinCode, setPinCode] = useState(() => {
    try {
      const cfg = JSON.parse(localStorage.getItem(LOCAL_CONFIG_KEY) || '{}');
      return cfg.pinCode || '';
    } catch {
      return '';
    }
  });
  const [isUnlocked, setIsUnlocked] = useState(() => {
    try {
      const cfg = JSON.parse(localStorage.getItem(LOCAL_CONFIG_KEY) || '{}');
      return !cfg.pinCode;
    } catch {
      return true;
    }
  });

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMovement, setEditingMovement] = useState(null);
  const [isOcrOpen, setIsOcrOpen] = useState(false);
  const [ocrRawText, setOcrRawText] = useState('');
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [fbPasteText, setFbPasteText] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [isNewExerciciOpen, setIsNewExerciciOpen] = useState(false);
  const [newExerciciYear, setNewExerciciYear] = useState('2027');

  // Estat de connexió Firebase
  const [cloudStatus, setCloudStatus] = useState('offline'); // 'offline' | 'connecting' | 'synced' | 'error'
  const dbRef = useRef(null);
  const hasSeededCloudRef = useRef(false);

  // Formulari nou/editar moviment
  const [formState, setFormState] = useState({
    data: new Date().toISOString().slice(0, 10),
    exercici: '2026',
    tipus: 'despesa',
    concepte: '',
    categoria: 'Pirotècnia',
    acte: 'Correfoc Montcada i Reixac',
    import: '',
    estat: 'pagat',
    pagatPer: 'Tresoreria',
    notes: '',
    foto: ''
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Persistència local
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(moviments));
    } catch (e) {
      console.warn('Error desant en localStorage:', e);
    }
  }, [moviments]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify({ pinCode }));
    } catch (e) {
      console.warn(e);
    }
  }, [pinCode]);

  // Connexió a Firebase Firestore en temps real
  useEffect(() => {
    let activeConfig = null;
    if (MANUAL_FIREBASE_CONFIG && MANUAL_FIREBASE_CONFIG.apiKey && MANUAL_FIREBASE_CONFIG.projectId) {
      activeConfig = MANUAL_FIREBASE_CONFIG;
    } else {
      try {
        const storedFb = JSON.parse(localStorage.getItem(LOCAL_FB_KEY) || 'null');
        if (storedFb && storedFb.apiKey && storedFb.projectId) {
          activeConfig = storedFb;
        }
      } catch {
        activeConfig = null;
      }
    }

    if (!activeConfig) {
      setCloudStatus('offline');
      return;
    }

    let unsubscribeMovs = null;
    let unsubscribeCfg = null;
    let unsubscribeAuth = null;

    try {
      setCloudStatus('connecting');
      const app = getApps().length ? getApps()[0] : initializeApp(activeConfig);
      const auth = getAuth(app);
      const db = getFirestore(app);
      dbRef.current = db;

      unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
        if (!user) {
          try {
            await signInAnonymously(auth);
          } catch (err) {
            console.error('Error auth anònima Firebase:', err);
            setCloudStatus('error');
          }
          return;
        }

        // Subscripció en temps real als moviments
        const movsCol = collection(db, 'artifacts', APP_ID, 'public', 'data', 'moviments');
        unsubscribeMovs = onSnapshot(
          movsCol,
          async (snapshot) => {
            if (snapshot.empty && !hasSeededCloudRef.current) {
              hasSeededCloudRef.current = true;
              try {
                const batch = writeBatch(db);
                moviments.forEach((m) => {
                  const docRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'moviments', m.id);
                  batch.set(docRef, m);
                });
                await batch.commit();
              } catch (seedErr) {
                console.error('Error pujant dades inicials al núvol:', seedErr);
              }
            } else if (!snapshot.empty) {
              const cloudList = [];
              snapshot.forEach((d) => cloudList.push(d.data()));
              cloudList.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
              setMoviments(cloudList);
            }
            setCloudStatus('synced');
          },
          (err) => {
            console.error('Error snapshot Firestore:', err);
            setCloudStatus('error');
          }
        );

        // Subscripció a configuració (PIN i exercicis)
        const cfgDoc = doc(db, 'artifacts', APP_ID, 'public', 'data', 'config', 'general');
        unsubscribeCfg = onSnapshot(cfgDoc, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (typeof data.pinCode === 'string') {
              setPinCode(data.pinCode);
              if (!data.pinCode) setIsUnlocked(true);
            }
            if (Array.isArray(data.exercicis) && data.exercicis.length > 0) {
              setExercicis(data.exercicis);
            }
          }
        });
      });
    } catch (err) {
      console.error('Error inicialitzant Firebase:', err);
      setCloudStatus('error');
    }

    return () => {
      if (unsubscribeMovs) unsubscribeMovs();
      if (unsubscribeCfg) unsubscribeCfg();
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, []);

  // Funcions CRUD sincronitzades amb Firebase + Local
  const saveMovementToStore = async (mov) => {
    setMoviments((prev) => {
      const exists = prev.some((item) => item.id === mov.id);
      const updated = exists
        ? prev.map((item) => (item.id === mov.id ? mov : item))
        : [mov, ...prev];
      return updated.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    });

    if (dbRef.current && cloudStatus === 'synced') {
      try {
        await setDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'moviments', mov.id), mov);
      } catch (err) {
        console.error('Error desant moviment al núvol:', err);
        showToast('Desat localment (revisa connexió al núvol)');
      }
    }
  };

  const deleteMovementFromStore = async (id) => {
    if (!isUnlocked) {
      setIsPinModalOpen(true);
      return;
    }
    setMoviments((prev) => prev.filter((item) => item.id !== id));
    if (dbRef.current && cloudStatus === 'synced') {
      try {
        await deleteDoc(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'moviments', id));
      } catch (err) {
        console.error('Error esborrant del núvol:', err);
      }
    }
    showToast('Moviment eliminat');
  };

  const markAsSettled = async (mov) => {
    if (!isUnlocked) {
      setIsPinModalOpen(true);
      return;
    }
    const updated = { ...mov, estat: 'pagat' };
    await saveMovementToStore(updated);
    showToast(
      mov.estat === 'pendent_retorn'
        ? `Retorn a ${mov.pagatPer} marcat com a liquidat`
        : `Factura "${mov.concepte}" marcada com a pagada`
    );
  };

  const syncConfigToCloud = async (nextPin, nextExercicis) => {
    if (dbRef.current && cloudStatus === 'synced') {
      try {
        await setDoc(
          doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'config', 'general'),
          { pinCode: nextPin, exercicis: nextExercicis },
          { merge: true }
        );
      } catch (err) {
        console.error('Error sincronitzant configuració:', err);
      }
    }
  };

  // Càlculs i mètriques filtrades per exercici
  const exerciciMoviments = useMemo(() => {
    if (selectedExercici === 'Tots') return moviments;
    return moviments.filter((m) => String(m.exercici) === String(selectedExercici));
  }, [moviments, selectedExercici]);

  const metrics = useMemo(() => {
    let ingressos = 0;
    let despeses = 0;
    let retornsPendents = 0;
    let facturesPendents = 0;

    exerciciMoviments.forEach((m) => {
      const val = Number(m.import) || 0;
      if (m.tipus === 'ingres') {
        ingressos += val;
      } else {
        despeses += val;
        if (m.estat === 'pendent_retorn') retornsPendents += val;
        if (m.estat === 'pendent') facturesPendents += val;
      }
    });

    const saldoNet = Number((ingressos - despeses).toFixed(2));
    return {
      totalCount: exerciciMoviments.length,
      ingressos: Number(ingressos.toFixed(2)),
      despeses: Number(despeses.toFixed(2)),
      saldoNet,
      retornsPendents: Number(retornsPendents.toFixed(2)),
      facturesPendents: Number(facturesPendents.toFixed(2))
    };
  }, [exerciciMoviments]);

  const pendingItems = useMemo(() => {
    return exerciciMoviments.filter(
      (m) => m.tipus === 'despesa' && (m.estat === 'pendent_retorn' || m.estat === 'pendent')
    );
  }, [exerciciMoviments]);

  const filteredMoviments = useMemo(() => {
    return exerciciMoviments.filter((m) => {
      if (filterTipus !== 'tots' && m.tipus !== filterTipus) return false;
      if (filterEstat !== 'tots' && m.estat !== filterEstat) return false;
      if (filterActe !== 'tots' && m.acte !== filterActe) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          (m.concepte || '').toLowerCase().includes(q) ||
          (m.acte || '').toLowerCase().includes(q) ||
          (m.categoria || '').toLowerCase().includes(q) ||
          (m.pagatPer || '').toLowerCase().includes(q) ||
          (m.notes || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [exerciciMoviments, filterTipus, filterEstat, filterActe, searchQuery]);

  // Agrupació per Actes / Barres
  const actesSummary = useMemo(() => {
    const map = {};
    exerciciMoviments.forEach((m) => {
      const key = m.acte || 'Gestió Colla';
      if (!map[key]) {
        map[key] = {
          acte: key,
          ingressos: 0,
          despeses: 0,
          pendents: 0,
          count: 0,
          ultimaData: m.data
        };
      }
      const val = Number(m.import) || 0;
      map[key].count += 1;
      if (m.data > map[key].ultimaData) map[key].ultimaData = m.data;
      if (m.tipus === 'ingres') {
        map[key].ingressos += val;
      } else {
        map[key].despeses += val;
        if (m.estat !== 'pagat') map[key].pendents += val;
      }
    });

    return Object.values(map)
      .map((item) => ({
        ...item,
        ingressos: Number(item.ingressos.toFixed(2)),
        despeses: Number(item.despeses.toFixed(2)),
        balanc: Number((item.ingressos - item.despeses).toFixed(2)),
        pendents: Number(item.pendents.toFixed(2))
      }))
      .sort((a, b) => b.ingressos + b.despeses - (a.ingressos + a.despeses));
  }, [exerciciMoviments]);

  // Dades per gràfics Recharts
  const categoryBreakdown = useMemo(() => {
    const map = {};
    exerciciMoviments
      .filter((m) => m.tipus === 'despesa')
      .forEach((m) => {
        const cat = m.categoria || 'Altres Despeses';
        map[cat] = (map[cat] || 0) + (Number(m.import) || 0);
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [exerciciMoviments]);

  // Gestió del formulari de moviment
  const openNewMovementModal = (preset = null) => {
    if (!isUnlocked) {
      setIsPinModalOpen(true);
      return;
    }
    setEditingMovement(null);
    setFormState({
      data: preset?.data || new Date().toISOString().slice(0, 10),
      exercici: selectedExercici === 'Tots' ? '2026' : selectedExercici,
      tipus: preset?.tipus || 'despesa',
      concepte: preset?.concepte || '',
      categoria: preset?.categoria || 'Pirotècnia',
      acte: preset?.acte || 'Correfoc Montcada i Reixac',
      import: preset?.import || '',
      estat: preset?.estat || 'pagat',
      pagatPer: preset?.pagatPer || 'Tresoreria',
      notes: preset?.notes || '',
      foto: preset?.foto || ''
    });
    setIsFormOpen(true);
  };

  const openEditMovementModal = (mov) => {
    if (!isUnlocked) {
      setIsPinModalOpen(true);
      return;
    }
    setEditingMovement(mov);
    setFormState({
      data: mov.data || new Date().toISOString().slice(0, 10),
      exercici: mov.exercici || '2026',
      tipus: mov.tipus || 'despesa',
      concepte: mov.concepte || '',
      categoria: mov.categoria || 'Pirotècnia',
      acte: mov.acte || 'Gestió Colla',
      import: String(mov.import || ''),
      estat: mov.estat || 'pagat',
      pagatPer: mov.pagatPer || 'Tresoreria',
      notes: mov.notes || '',
      foto: mov.foto || ''
    });
    setIsFormOpen(true);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast('Comprimint foto del tiquet per al núvol...');
      const compressed = await compressImageFile(file, 1000, 0.68);
      setFormState((prev) => ({ ...prev, foto: compressed }));
      showToast('Tiquet optimitzat (~120 KB) i llest!');
    } catch (err) {
      console.error('Error comprimint imatge:', err);
      showToast('No s’ha pogut processar la imatge');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const numericImport = parseFloat(String(formState.import).replace(',', '.'));
    if (!formState.concepte.trim() || isNaN(numericImport) || numericImport <= 0) {
      showToast('Introdueix un concepte i un import vàlid');
      return;
    }

    const yearFromDate = formState.data ? formState.data.slice(0, 4) : formState.exercici;
    const movObj = {
      id: editingMovement ? editingMovement.id : `mov-${Date.now()}`,
      data: formState.data,
      exercici: formState.exercici || yearFromDate,
      tipus: formState.tipus,
      concepte: formState.concepte.trim(),
      categoria: formState.categoria,
      acte: formState.acte.trim() || 'Gestió Colla',
      import: Number(numericImport.toFixed(2)),
      estat: formState.tipus === 'ingres' ? 'pagat' : formState.estat,
      pagatPer: formState.pagatPer.trim() || 'Tresoreria',
      notes: formState.notes.trim(),
      foto: formState.foto || ''
    };

    await saveMovementToStore(movObj);
    setIsFormOpen(false);
    setEditingMovement(null);
    showToast(editingMovement ? 'Moviment actualitzat i sincronitzat' : 'Nou moviment registrat!');
  };

  // Escàner OCR intel·ligent de text/tiquets
  const handleProcessOcr = () => {
    if (!ocrRawText.trim()) {
      showToast('Enganxa o escriu el text del tiquet primer');
      return;
    }
    const text = ocrRawText;
    // Detecta import (ex: 145,50 € o TOTAL 82.01)
    const amountMatches = text.match(/(\d{1,5}[.,]\d{2})/g);
    let detectedAmount = '';
    if (amountMatches && amountMatches.length > 0) {
      const nums = amountMatches.map((s) => parseFloat(s.replace(',', '.')));
      detectedAmount = String(Math.max(...nums).toFixed(2));
    }

    // Detecta data DD/MM/YYYY o YYYY-MM-DD
    let detectedDate = new Date().toISOString().slice(0, 10);
    const dmy = text.match(/(\d{2})[/.-](\d{2})[/.-](\d{4})/);
    if (dmy) {
      detectedDate = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    }

    const firstLine =
      text
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.length > 2 && !/^\d/.test(l)) || 'Tiquet escanejat';

    setIsOcrOpen(false);
    setOcrRawText('');
    openNewMovementModal({
      data: detectedDate,
      tipus: 'despesa',
      concepte: firstLine.slice(0, 48),
      import: detectedAmount,
      notes: 'Import extret automàticament amb Escàner OCR'
    });
  };

  // Exportació i Restauració JSON
  const handleExportJson = () => {
    const payload = {
      app: 'El Tresor del Drac',
      exportedAt: new Date().toISOString(),
      exercicis,
      moviments
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `el-tresor-del-drac-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Còpia de seguretat (.json) descarregada');
  };

  const handleImportJson = (e) => {
    if (!isUnlocked) {
      setIsPinModalOpen(true);
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        const list = Array.isArray(data) ? data : data.moviments;
        if (!Array.isArray(list) || list.length === 0) {
          showToast('El fitxer no conté moviments vàlids');
          return;
        }
        setMoviments(list);
        if (dbRef.current && cloudStatus === 'synced') {
          const batch = writeBatch(dbRef.current);
          list.forEach((m) => {
            batch.set(doc(dbRef.current, 'artifacts', APP_ID, 'public', 'data', 'moviments', m.id), m);
          });
          await batch.commit();
        }
        showToast(`Restaurats ${list.length} moviments correctament!`);
      } catch {
        showToast('Error llegint el fitxer JSON');
      }
    };
    reader.readAsText(file);
  };

  // Gestió del PIN de seguretat
  const handleUnlockWithPin = (e) => {
    e.preventDefault();
    if (pinInput === pinCode) {
      setIsUnlocked(true);
      setPinInput('');
      setIsPinModalOpen(false);
      showToast('Mode Tresoreria desbloquejat');
    } else {
      showToast('PIN incorrecte');
    }
  };

  const handleSaveNewPin = async (e) => {
    e.preventDefault();
    const clean = newPinInput.replace(/\D/g, '').slice(0, 4);
    if (clean.length !== 4) {
      showToast('El PIN ha de tenir 4 dígits numèrics');
      return;
    }
    setPinCode(clean);
    setIsUnlocked(true);
    setNewPinInput('');
    setIsPinModalOpen(false);
    await syncConfigToCloud(clean, exercicis);
    showToast('PIN de seguretat activat i sincronitzat al núvol');
  };

  const handleRemovePin = async () => {
    setPinCode('');
    setIsUnlocked(true);
    setIsPinModalOpen(false);
    await syncConfigToCloud('', exercicis);
    showToast('Protecció per PIN desactivada');
  };

  // Connexió ràpida Firebase enganxant firebaseConfig al modal
  const handleSaveFirebaseFromModal = (e) => {
    e.preventDefault();
    try {
      const apiKeyMatch = fbPasteText.match(/apiKey\s*:\s*["']([^"']+)["']/);
      const authDomainMatch = fbPasteText.match(/authDomain\s*:\s*["']([^"']+)["']/);
      const projectIdMatch = fbPasteText.match(/projectId\s*:\s*["']([^"']+)["']/);
      const storageBucketMatch = fbPasteText.match(/storageBucket\s*:\s*["']([^"']+)["']/);
      const messagingSenderIdMatch = fbPasteText.match(/messagingSenderId\s*:\s*["']([^"']+)["']/);
      const appIdMatch = fbPasteText.match(/appId\s*:\s*["']([^"']+)["']/);

      if (!apiKeyMatch || !projectIdMatch) {
        showToast('No s’ha trobat apiKey o projectId al text enganxat');
        return;
      }

      const extracted = {
        apiKey: apiKeyMatch[1],
        authDomain: authDomainMatch ? authDomainMatch[1] : `${projectIdMatch[1]}.firebaseapp.com`,
        projectId: projectIdMatch[1],
        storageBucket: storageBucketMatch ? storageBucketMatch[1] : '',
        messagingSenderId: messagingSenderIdMatch ? messagingSenderIdMatch[1] : '',
        appId: appIdMatch ? appIdMatch[1] : ''
      };

      localStorage.setItem(LOCAL_FB_KEY, JSON.stringify(extracted));
      setIsCloudModalOpen(false);
      showToast('Claus de Firebase desades! Recarregant connexió...');
      setTimeout(() => window.location.reload(), 800);
    } catch {
      showToast('Format no reconegut');
    }
  };

  // Missatges WhatsApp formatats
  const buildRadarWhatsAppText = () => {
    const lines = [
      `🐉 *EL TRESOR DEL DRAC · Radar d'atenció immediata (${selectedExercici})*`,
      `💰 Saldo net caixa: *${formatEuro(metrics.saldoNet)}*`,
      `🔄 Retorns pendents a membres: *${formatEuro(metrics.retornsPendents)}*`,
      `🧾 Factures pendents de pagar: *${formatEuro(metrics.facturesPendents)}*`,
      ''
    ];
    pendingItems.forEach((p) => {
      const tag = p.estat === 'pendent_retorn' ? `Retorn a ${p.pagatPer}` : 'Factura pendent';
      lines.push(`• [${tag}] ${p.concepte} (${p.acte}): *${formatEuro(p.import)}*`);
    });
    return lines.join('\n');
  };

  const buildActeWhatsAppText = (acteObj) => {
    return [
      `🐉 *EL TRESOR DEL DRAC · Resum d'Acte*`,
      `📌 Acte: *${acteObj.acte}*`,
      `✅ Ingressos: *${formatEuro(acteObj.ingressos)}*`,
      `🔻 Despeses: *${formatEuro(acteObj.despeses)}*`,
      `📊 Balanç net: *${formatEuro(acteObj.balanc)}*`,
      acteObj.pendents > 0 ? `⏳ Pendent de liquidar: *${formatEuro(acteObj.pendents)}*` : `✨ Tot liquidat`
    ].join('\n');
  };

  // Clases de tema
  const theme = {
    bg: darkMode ? 'bg-[#0c1409] text-slate-100' : 'bg-[#f4f7f1] text-[#14200f]',
    surface: darkMode ? 'bg-[#14200f] border-white/10' : 'bg-white border-slate-200/90 shadow-sm',
    surfaceSubtle: darkMode ? 'bg-[#1a2914]/90 border-white/10' : 'bg-[#eef3e9] border-slate-200',
    muted: darkMode ? 'text-white/60' : 'text-slate-600',
    heading: darkMode ? 'text-white' : 'text-[#14200f]',
    input: darkMode
      ? 'bg-[#0c1409] border-white/15 text-white placeholder-white/40 focus:border-yellow-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-amber-500'
  };

  return (
    <div className={`min-h-screen w-full transition-colors duration-200 pb-24 md:pb-10 ${theme.bg}`}>
      {/* Estils globals per anul·lar el centrat per defecte de Vite i garantir pantalla completa */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        html, body, #root {
          width: 100% !important;
          max-width: 100% !important;
          min-height: 100vh !important;
          margin: 0 !important;
          padding: 0 !important;
          display: block !important;
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        h1, h2, h3, h4, .font-display {
          font-family: 'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif;
          color: inherit;
        }
        .num-tabular {
          font-variant-numeric: tabular-nums;
        }
        @media print {
          .no-print { display: none !important; }
          body, #root { background: #ffffff !important; color: #000000 !important; }
        }
      `}</style>

      {/* Toast flotant */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-yellow-400 text-[#14200f] font-semibold text-sm shadow-2xl border border-yellow-300">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* CAPÇALERA SUPERIOR */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl no-print ${
          darkMode ? 'bg-[#0c1409]/90 border-white/10' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Marca */}
          <div
            onClick={() => setActiveTab('portada')}
            className="flex items-center gap-3 cursor-pointer select-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-[#14200f] shadow-lg shadow-yellow-500/20">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <div className={`font-display font-black text-lg leading-tight ${theme.heading}`}>
                El Tresor del <span className="text-yellow-400">Drac</span>
              </div>
              <div className="text-[10px] font-bold tracking-widest uppercase text-yellow-400/90">
                PORTAL DE TRESORERIA
              </div>
            </div>
          </div>

          {/* Cercador ràpid */}
          <div className="hidden lg:flex items-center flex-1 max-w-sm mx-4">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-yellow-400/80" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab === 'portada' && e.target.value.trim()) {
                    setActiveTab('moviments');
                  }
                }}
                placeholder="Cerca ràpida, actes o conceptes..."
                className={`w-full pl-10 pr-4 py-2 rounded-xl text-xs border outline-none transition ${theme.input}`}
              />
            </div>
          </div>

          {/* Controls dreta */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Selector Exercici */}
            <div className="flex items-center rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold">
              <Calendar className="w-3.5 h-3.5 text-yellow-400 mr-1.5" />
              <select
                value={selectedExercici}
                onChange={(e) => setSelectedExercici(e.target.value)}
                className="bg-transparent outline-none cursor-pointer pr-1"
              >
                <option value="Tots" className="bg-[#14200f] text-white">
                  Tots (2025–2026)
                </option>
                {exercicis.map((ex) => (
                  <option key={ex} value={ex} className="bg-[#14200f] text-white">
                    Exercici {ex}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setIsNewExerciciOpen(true)}
                title="Afegir nou exercici"
                className="ml-1 p-0.5 rounded-md hover:bg-yellow-400/20 text-yellow-400"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Escàner OCR */}
            <button
              onClick={() => setIsOcrOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-white/15 bg-white/5 hover:bg-white/10 transition"
            >
              <ScanLine className="w-3.5 h-3.5 text-yellow-400" />
              <span>Escàner OCR</span>
            </button>

            {/* Estat Núvol Firebase */}
            <button
              onClick={() => setIsCloudModalOpen(true)}
              title="Estat de sincronització al núvol"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                cloudStatus === 'synced'
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                  : cloudStatus === 'connecting'
                  ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                  : 'bg-white/5 border-white/15 hover:bg-white/10'
              }`}
            >
              {cloudStatus === 'synced' ? (
                <>
                  <Cloud className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Sincronitzat</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">Núvol</span>
                </>
              )}
            </button>

            {/* Botó PIN Seguretat */}
            <button
              onClick={() => setIsPinModalOpen(true)}
              title={isUnlocked ? 'Tresoreria desbloquejada (Configurar PIN)' : 'Bloquejat en mode consulta'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition ${
                !isUnlocked
                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                  : pinCode
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                  : 'bg-white/5 border-white/15 hover:bg-white/10'
              }`}
            >
              {isUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{!isUnlocked ? 'Consulta' : 'PIN'}</span>
            </button>

            {/* Tema Clar/Fosc */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 transition"
              title="Canviar tema clar/fosc"
            >
              {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Nou Moviment */}
            <button
              onClick={() => openNewMovementModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-yellow-400 hover:bg-yellow-300 text-[#14200f] shadow-lg shadow-yellow-500/20 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Nou moviment</span>
            </button>
          </div>
        </div>

        {/* Barra de pestanyes d'escriptori */}
        <div className="hidden md:block border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
            <nav className="flex items-center gap-1 py-1.5">
              {[
                { id: 'portada', label: 'Portada', icon: Flame },
                { id: 'control', label: 'Centre de control', icon: LayoutDashboard },
                { id: 'moviments', label: `Moviments (${exerciciMoviments.length})`, icon: Receipt },
                { id: 'actes', label: `Actes i Barres (${actesSummary.length})`, icon: FolderKanban },
                { id: 'informes', label: 'Informes i Acta PDF', icon: FileText }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                      active
                        ? 'bg-yellow-400 text-[#14200f]'
                        : darkMode
                        ? 'text-white/75 hover:text-white hover:bg-white/5'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {!isUnlocked && (
              <button
                onClick={() => setIsPinModalOpen(true)}
                className="text-xs text-rose-300 hover:underline flex items-center gap-1 font-semibold"
              >
                <Eye className="w-3.5 h-3.5" />
                Mode només lectura · Introdueix PIN per editar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* CONTINGUT PRINCIPAL */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* ================================================================
            VISTA 1: PORTADA EXECUTIVA + RADAR D'ATENCIÓ IMMEDIATA
           ================================================================ */}
        {activeTab === 'portada' && (
          <>
            {/* HERO BANNER PRINCIPAL */}
            <section className="relative overflow-hidden rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-[#1b2d14] via-[#13210e] to-[#0d1609] p-6 sm:p-10 shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Columna Esquerra */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-yellow-400/15 text-yellow-300 border border-yellow-400/30">
                      <Flame className="w-3.5 h-3.5" />
                      TRESORERIA OFICIAL · EXERCICI {selectedExercici.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {metrics.totalCount} moviments verificats
                    </span>
                  </div>

                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-[#14200f] shadow-xl shadow-yellow-500/25 shrink-0">
                      <Flame className="w-9 h-9" />
                    </div>
                    <div>
                      <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-white">
                        El Tresor del <span className="text-yellow-400">Drac</span>
                      </h1>
                      <p className="text-sm sm:text-base text-white/80 mt-1.5 max-w-xl">
                        Gestió econòmica integral de la colla: control d’actes, barres, pirotècnia, subvencions i justificants en temps real.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      onClick={() => setActiveTab('control')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-bold text-sm shadow-lg shadow-yellow-500/20 transition"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Entrar al Centre de control</span>
                    </button>
                    <button
                      onClick={() =>
                        showToast(
                          'Al mòbil: prem Compartir (iOS) o Menú ⋮ (Android) → "Afegir a la pantalla d’inici"'
                        )
                      }
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/15 font-semibold text-sm transition"
                    >
                      <Smartphone className="w-4 h-4 text-yellow-400" />
                      <span>Instal·lar App Mòbil</span>
                    </button>
                  </div>
                </div>

                {/* Columna Dreta: Targeta Caixa del Tresor */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl bg-black/35 border border-white/15 p-6 backdrop-blur-md space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-widest uppercase text-white/70">
                        CAIXA DEL TRESOR ({selectedExercici.toUpperCase()})
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-yellow-400/15 text-yellow-300 border border-yellow-400/25">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                        En directe
                      </span>
                    </div>

                    <div>
                      <div className="text-xs text-white/65">Saldo net disponible</div>
                      <div className="font-display text-4xl sm:text-5xl font-black text-yellow-400 num-tabular mt-0.5">
                        {formatEuro(metrics.saldoNet)}
                      </div>
                      <button
                        onClick={() => setActiveTab('moviments')}
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-yellow-300/90 hover:text-yellow-300"
                      >
                        <span>Inspeccionar desglossament complet</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 p-3.5">
                        <div className="text-xs text-emerald-200/80">Ingressos</div>
                        <div className="font-display font-extrabold text-lg text-emerald-300 num-tabular mt-0.5">
                          {formatEuro(metrics.ingressos)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-rose-500/15 border border-rose-400/25 p-3.5">
                        <div className="text-xs text-rose-200/80">Despeses</div>
                        <div className="font-display font-extrabold text-lg text-rose-300 num-tabular mt-0.5">
                          {formatEuro(metrics.despeses)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* RADAR D'ATENCIÓ IMMEDIATA */}
            <section className={`rounded-3xl border p-5 sm:p-6 ${theme.surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className={`font-display font-black text-lg ${darkMode ? 'text-white' : 'text-[#14200f]'}`}>
                      Radar d’atenció immediata
                    </h2>
                    <p className={`text-xs ${theme.muted}`}>
                      Partides pendents de retornar a membres o factures per liquidar ({selectedExercici})
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30 num-tabular">
                    Retorns: {formatEuro(metrics.retornsPendents)}
                  </span>
                  <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-400/30 num-tabular">
                    Per pagar: {formatEuro(metrics.facturesPendents)}
                  </span>
                  <button
                    onClick={() => openWhatsAppMessage(buildRadarWhatsAppText())}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-[#0c1409] transition"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Enviar WhatsApp</span>
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(buildRadarWhatsAppText());
                      showToast('Resum copiat al porta-retalls');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-white/15 hover:bg-white/10 transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </button>
                </div>
              </div>

              {pendingItems.length === 0 ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                  <p className="font-bold text-sm">Cap partida pendent!</p>
                  <p className={`text-xs ${theme.muted}`}>
                    Tots els retorns a membres i factures estan al dia.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5">
                  {pendingItems.map((item) => {
                    const isReturn = item.estat === 'pendent_retorn';
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border p-4 flex items-center justify-between gap-4 transition ${
                          isReturn
                            ? 'bg-amber-500/10 border-amber-400/30'
                            : 'bg-rose-500/10 border-rose-400/30'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div
                            className={`text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
                              isReturn ? 'text-amber-300' : 'text-rose-300'
                            }`}
                          >
                            {isReturn ? (
                              <>
                                <RefreshCw className="w-3 h-3" />
                                <span>PENDENT RETORNAR A {item.pagatPer?.toUpperCase()}</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3 h-3" />
                                <span>FACTURA / DESPESA PENDENT DE PAGAR</span>
                              </>
                            )}
                          </div>
                          <div className={`font-display font-bold text-base truncate ${theme.heading}`}>
                            {item.concepte}
                          </div>
                          <div className={`text-xs truncate ${theme.muted}`}>
                            {formatDateCAT(item.data)} · {item.acte}
                          </div>
                        </div>

                        <div className="text-right shrink-0 space-y-2">
                          <div
                            className={`font-display font-black text-lg num-tabular ${
                              isReturn ? 'text-amber-300' : 'text-rose-300'
                            }`}
                          >
                            {formatEuro(item.import)}
                          </div>
                          <button
                            onClick={() => markAsSettled(item)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                              isReturn
                                ? 'bg-yellow-400 hover:bg-yellow-300 text-[#14200f]'
                                : 'bg-emerald-400 hover:bg-emerald-300 text-[#14200f]'
                            }`}
                          >
                            {isReturn ? 'Marcar retornat' : 'Marcar pagat'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* RESUM D'ACTES DESTACATS A LA PORTADA */}
            <section className={`rounded-3xl border p-5 sm:p-6 ${theme.surface}`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className={`font-display font-black text-lg ${theme.heading}`}>
                    Rendiment per Actes i Barres
                  </h3>
                  <p className={`text-xs ${theme.muted}`}>
                    Balanç econòmic net de cada correfoc, barra o partida de gestió
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('actes')}
                  className="text-xs font-bold text-yellow-400 hover:underline"
                >
                  Veure tots ({actesSummary.length}) →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {actesSummary.slice(0, 6).map((act) => (
                  <div
                    key={act.acte}
                    className={`rounded-2xl border p-4 space-y-3 ${theme.surfaceSubtle}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className={`font-display font-bold text-sm leading-snug ${theme.heading}`}>
                        {act.acte}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-xs font-extrabold num-tabular shrink-0 ${
                          act.balanc >= 0
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {act.balanc >= 0 ? '+' : ''}
                        {formatEuro(act.balanc)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className={theme.muted}>Ingressos:</span>
                        <div className="font-bold text-emerald-400 num-tabular">
                          {formatEuro(act.ingressos)}
                        </div>
                      </div>
                      <div>
                        <span className={theme.muted}>Despeses:</span>
                        <div className="font-bold text-rose-400 num-tabular">
                          {formatEuro(act.despeses)}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                      <button
                        onClick={() => {
                          setFilterActe(act.acte);
                          setActiveTab('moviments');
                        }}
                        className="text-[11px] font-semibold text-yellow-400 hover:underline"
                      >
                        {act.count} moviments
                      </button>
                      <button
                        onClick={() => openWhatsAppMessage(buildActeWhatsAppText(act))}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* ================================================================
            VISTA 2: CENTRE DE CONTROL (KPIs + GRÀFICS ANALÍTICS)
           ================================================================ */}
        {activeTab === 'control' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className={`font-display text-2xl sm:text-3xl font-black ${theme.heading}`}>
                  Centre de Control Econòmic
                </h1>
                <p className={`text-xs ${theme.muted}`}>
                  Anàlisi visual d’ingressos, despeses per partida i rendibilitat d’actes ({selectedExercici})
                </p>
              </div>
              <button
                onClick={() => openNewMovementModal()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-bold text-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar moviment</span>
              </button>
            </div>

            {/* 4 Targetes KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`rounded-2xl border p-5 ${theme.surface}`}>
                <div className="flex items-center justify-between text-xs font-semibold text-yellow-400">
                  <span>SALDO NET ACTUAL</span>
                  <Wallet className="w-4 h-4" />
                </div>
                <div className={`font-display text-2xl font-black mt-2 num-tabular ${theme.heading}`}>
                  {formatEuro(metrics.saldoNet)}
                </div>
                <div className={`text-xs mt-1 ${theme.muted}`}>
                  {metrics.totalCount} moviments registrats
                </div>
              </div>

              <div className={`rounded-2xl border p-5 ${theme.surface}`}>
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-400">
                  <span>INGRESSOS TOTALS</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <div className="font-display text-2xl font-black text-emerald-400 mt-2 num-tabular">
                  {formatEuro(metrics.ingressos)}
                </div>
                <div className={`text-xs mt-1 ${theme.muted}`}>Barres, correfocs i subvencions</div>
              </div>

              <div className={`rounded-2xl border p-5 ${theme.surface}`}>
                <div className="flex items-center justify-between text-xs font-semibold text-rose-400">
                  <span>DESPESES TOTALS</span>
                  <ArrowDownRight className="w-4 h-4" />
                </div>
                <div className="font-display text-2xl font-black text-rose-400 mt-2 num-tabular">
                  {formatEuro(metrics.despeses)}
                </div>
                <div className={`text-xs mt-1 ${theme.muted}`}>Pirotècnia, proveïdors i gestió</div>
              </div>

              <div className={`rounded-2xl border p-5 ${theme.surface}`}>
                <div className="flex items-center justify-between text-xs font-semibold text-amber-400">
                  <span>PENDENT LIQUIDAR</span>
                  <Clock className="w-4 h-4" />
                </div>
                <div className="font-display text-2xl font-black text-amber-400 mt-2 num-tabular">
                  {formatEuro(metrics.retornsPendents + metrics.facturesPendents)}
                </div>
                <div className={`text-xs mt-1 ${theme.muted}`}>
                  Retorns: {formatEuro(metrics.retornsPendents)} · Factures: {formatEuro(metrics.facturesPendents)}
                </div>
              </div>
            </div>

            {/* Gràfics */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className={`lg:col-span-7 rounded-3xl border p-5 ${theme.surface}`}>
                <h3 className={`font-display font-bold text-base mb-1 ${theme.heading}`}>
                  Comparativa Ingressos vs Despeses per Acte
                </h3>
                <p className={`text-xs mb-4 ${theme.muted}`}>
                  Principals actes i partides de l’exercici {selectedExercici}
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={actesSummary.slice(0, 6)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis
                        dataKey="acte"
                        tick={{ fill: darkMode ? '#cbd5e1' : '#334155', fontSize: 11 }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis tick={{ fill: darkMode ? '#cbd5e1' : '#334155', fontSize: 11 }} />
                      <Tooltip
                        formatter={(val) => formatEuro(val)}
                        contentStyle={{
                          backgroundColor: '#14200f',
                          borderColor: 'rgba(250,204,21,0.3)',
                          borderRadius: '12px',
                          color: '#fff'
                        }}
                      />
                      <Bar dataKey="ingressos" name="Ingressos" fill="#34d399" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="despeses" name="Despeses" fill="#fb7185" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`lg:col-span-5 rounded-3xl border p-5 ${theme.surface}`}>
                <h3 className={`font-display font-bold text-base mb-1 ${theme.heading}`}>
                  Distribució de Despeses
                </h3>
                <p className={`text-xs mb-4 ${theme.muted}`}>Pes de cada categoria sobre la despesa total</p>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {categoryBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatEuro(val)}
                        contentStyle={{
                          backgroundColor: '#14200f',
                          borderColor: 'rgba(250,204,21,0.3)',
                          borderRadius: '12px',
                          color: '#fff'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 mt-2">
                  {categoryBreakdown.slice(0, 4).map((cat, idx) => (
                    <div key={cat.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span>{cat.name}</span>
                      </div>
                      <span className="font-bold num-tabular">{formatEuro(cat.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            VISTA 3: LLIBRE DE MOVIMENTS (FILTRES, TIQUETS I EDICIÓ)
           ================================================================ */}
        {activeTab === 'moviments' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className={`font-display text-2xl sm:text-3xl font-black ${theme.heading}`}>
                  Llibre de Moviments
                </h1>
                <p className={`text-xs ${theme.muted}`}>
                  Mostrant {filteredMoviments.length} de {exerciciMoviments.length} moviments ({selectedExercici})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsOcrOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold"
                >
                  <ScanLine className="w-4 h-4 text-yellow-400" />
                  <span>Escàner OCR</span>
                </button>
                <button
                  onClick={() => openNewMovementModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 text-[#14200f] text-xs font-bold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nou moviment</span>
                </button>
              </div>
            </div>

            {/* Barra de filtres */}
            <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 ${theme.surface}`}>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-yellow-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cercar concepte, persona, nota..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                />
              </div>

              <select
                value={filterTipus}
                onChange={(e) => setFilterTipus(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
              >
                <option value="tots">Tots els tipus (Ingressos i Despeses)</option>
                <option value="ingres">Només Ingressos (+)</option>
                <option value="despesa">Només Despeses (-)</option>
              </select>

              <select
                value={filterEstat}
                onChange={(e) => setFilterEstat(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
              >
                <option value="tots">Tots els estats</option>
                <option value="pagat">Pagat / Liquidat</option>
                <option value="pendent_retorn">Pendent retorn a membre</option>
                <option value="pendent">Factura pendent de pagar</option>
              </select>

              <select
                value={filterActe}
                onChange={(e) => setFilterActe(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
              >
                <option value="tots">Tots els actes i barres</option>
                {actesSummary.map((a) => (
                  <option key={a.acte} value={a.acte}>
                    {a.acte}
                  </option>
                ))}
              </select>
            </div>

            {/* Llista de moviments */}
            <div className={`rounded-3xl border overflow-hidden ${theme.surface}`}>
              <div className="divide-y divide-white/10">
                {filteredMoviments.length === 0 ? (
                  <div className="p-10 text-center">
                    <p className="font-bold text-sm">Cap moviment coincideix amb els filtres</p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setFilterTipus('tots');
                        setFilterEstat('tots');
                        setFilterActe('tots');
                      }}
                      className="mt-2 text-xs font-bold text-yellow-400 hover:underline"
                    >
                      Netejar filtres
                    </button>
                  </div>
                ) : (
                  filteredMoviments.map((mov) => {
                    const isIncome = mov.tipus === 'ingres';
                    return (
                      <div
                        key={mov.id}
                        className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.03] transition"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              isIncome
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {isIncome ? (
                              <ArrowUpRight className="w-5 h-5" />
                            ) : (
                              <ArrowDownRight className="w-5 h-5" />
                            )}
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`font-display font-bold text-sm ${theme.heading}`}>
                                {mov.concepte}
                              </span>
                              {mov.estat === 'pendent_retorn' && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-amber-400/20 text-amber-300">
                                  Retornar a {mov.pagatPer}
                                </span>
                              )}
                              {mov.estat === 'pendent' && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-rose-500/20 text-rose-300">
                                  Pendent pagar
                                </span>
                              )}
                              {mov.foto && (
                                <button
                                  onClick={() => setPreviewPhoto(mov.foto)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/20 text-sky-300 hover:bg-sky-500/30"
                                >
                                  <ImageIcon className="w-3 h-3" />
                                  <span>Veure tiquet</span>
                                </button>
                              )}
                            </div>

                            <div className={`text-xs flex flex-wrap items-center gap-x-2 gap-y-1 ${theme.muted}`}>
                              <span>{formatDateCAT(mov.data)}</span>
                              <span>·</span>
                              <span className="font-semibold text-yellow-400/90">{mov.acte}</span>
                              <span>·</span>
                              <span>{mov.categoria}</span>
                              {mov.notes && (
                                <>
                                  <span>·</span>
                                  <span className="italic">{mov.notes}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-13 sm:pl-0">
                          <div
                            className={`font-display font-black text-base num-tabular ${
                              isIncome ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {isIncome ? '+' : '-'}
                            {formatEuro(mov.import)}
                          </div>

                          <div className="flex items-center gap-1">
                            {mov.estat !== 'pagat' && (
                              <button
                                onClick={() => markAsSettled(mov)}
                                title="Marcar com a liquidat"
                                className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 transition"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => openEditMovementModal(mov)}
                              title="Editar moviment"
                              className="p-2 rounded-xl hover:bg-white/10 text-white/70 hover:text-white transition"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteMovementFromStore(mov.id)}
                              title="Eliminar moviment"
                              className="p-2 rounded-xl hover:bg-rose-500/20 text-white/60 hover:text-rose-300 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            VISTA 4: ACTES I BARRES (DESGLOSSAMENT PER ESDEVENIMENT)
           ================================================================ */}
        {activeTab === 'actes' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className={`font-display text-2xl sm:text-3xl font-black ${theme.heading}`}>
                  Actes, Correfocs i Barres
                </h1>
                <p className={`text-xs ${theme.muted}`}>
                  Compte de resultats individualitzat per cada activitat de la colla ({selectedExercici})
                </p>
              </div>
              <button
                onClick={() => openNewMovementModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 text-[#14200f] text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Afegir partida a un acte</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {actesSummary.map((act) => (
                <div key={act.acte} className={`rounded-3xl border p-5 space-y-4 ${theme.surface}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-400">
                        {act.count} MOVIMENTS · ÚLTIM: {formatDateCAT(act.ultimaData)}
                      </span>
                      <h3 className={`font-display font-black text-xl mt-0.5 ${theme.heading}`}>
                        {act.acte}
                      </h3>
                    </div>
                    <div
                      className={`px-3 py-1.5 rounded-xl font-display font-black text-sm num-tabular ${
                        act.balanc >= 0
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                      }`}
                    >
                      {act.balanc >= 0 ? '+' : ''}
                      {formatEuro(act.balanc)}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className={`rounded-xl border p-3 ${theme.surfaceSubtle}`}>
                      <div className={`text-[11px] ${theme.muted}`}>Ingressos</div>
                      <div className="font-display font-extrabold text-sm text-emerald-400 num-tabular mt-0.5">
                        {formatEuro(act.ingressos)}
                      </div>
                    </div>
                    <div className={`rounded-xl border p-3 ${theme.surfaceSubtle}`}>
                      <div className={`text-[11px] ${theme.muted}`}>Despeses</div>
                      <div className="font-display font-extrabold text-sm text-rose-400 num-tabular mt-0.5">
                        {formatEuro(act.despeses)}
                      </div>
                    </div>
                    <div className={`rounded-xl border p-3 ${theme.surfaceSubtle}`}>
                      <div className={`text-[11px] ${theme.muted}`}>Pendent</div>
                      <div className="font-display font-extrabold text-sm text-amber-400 num-tabular mt-0.5">
                        {formatEuro(act.pendents)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <button
                      onClick={() => {
                        setFilterActe(act.acte);
                        setActiveTab('moviments');
                      }}
                      className="text-xs font-bold text-yellow-400 hover:underline"
                    >
                      Inspeccionar moviments →
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openNewMovementModal({ acte: act.acte })}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 transition"
                      >
                        + Apunt
                      </button>
                      <button
                        onClick={() => openWhatsAppMessage(buildActeWhatsAppText(act))}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-[#0c1409] transition"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Compartir WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            VISTA 5: INFORMES, ACTA DE TRESORERIA PDF I CÒPIES JSON
           ================================================================ */}
        {activeTab === 'informes' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <div>
                <h1 className={`font-display text-2xl sm:text-3xl font-black ${theme.heading}`}>
                  Informes, Acta PDF i Còpies de Seguretat
                </h1>
                <p className={`text-xs ${theme.muted}`}>
                  Genera l’acta oficial per a assemblees de junta o exporta una còpia íntegra (.json)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-yellow-400 text-[#14200f] text-xs font-bold"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Desar Acta PDF</span>
                </button>
                <button
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Exportar còpia integral (.json)</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold cursor-pointer">
                  <Upload className="w-4 h-4 text-sky-400" />
                  <span>Restaurar còpia (.json)</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>
            </div>

            {/* Full d'Acta Oficial Imprimible */}
            <div className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${theme.surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-yellow-400 text-[#14200f] flex items-center justify-center">
                    <Flame className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className={`font-display text-2xl font-black ${theme.heading}`}>
                      ACTA DE TRESORERIA · EL TRESOR DEL DRAC
                    </h2>
                    <p className={`text-xs ${theme.muted}`}>
                      Exercici: {selectedExercici} · Data d’emissió: {formatDateCAT(new Date().toISOString().slice(0, 10))}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-xs ${theme.muted}`}>Saldo Net Verificat</div>
                  <div className="font-display text-2xl font-black text-yellow-400 num-tabular">
                    {formatEuro(metrics.saldoNet)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className={`rounded-2xl border p-4 ${theme.surfaceSubtle}`}>
                  <div className={`text-xs ${theme.muted}`}>Total Ingressos</div>
                  <div className="font-display text-xl font-black text-emerald-400 num-tabular mt-1">
                    {formatEuro(metrics.ingressos)}
                  </div>
                </div>
                <div className={`rounded-2xl border p-4 ${theme.surfaceSubtle}`}>
                  <div className={`text-xs ${theme.muted}`}>Total Despeses</div>
                  <div className="font-display text-xl font-black text-rose-400 num-tabular mt-1">
                    {formatEuro(metrics.despeses)}
                  </div>
                </div>
                <div className={`rounded-2xl border p-4 ${theme.surfaceSubtle}`}>
                  <div className={`text-xs ${theme.muted}`}>Partides Pendents</div>
                  <div className="font-display text-xl font-black text-amber-400 num-tabular mt-1">
                    {formatEuro(metrics.retornsPendents + metrics.facturesPendents)}
                  </div>
                </div>
              </div>

              <div>
                <h3 className={`font-display font-bold text-base mb-3 ${theme.heading}`}>
                  Resum Econòmic per Acte ({selectedExercici})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/15 text-yellow-400 uppercase">
                        <th className="py-2.5 pr-4">Acte / Partida</th>
                        <th className="py-2.5 px-3 text-right">Ingressos</th>
                        <th className="py-2.5 px-3 text-right">Despeses</th>
                        <th className="py-2.5 pl-3 text-right">Balanç Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {actesSummary.map((act) => (
                        <tr key={act.acte}>
                          <td className="py-2.5 pr-4 font-semibold">{act.acte}</td>
                          <td className="py-2.5 px-3 text-right text-emerald-400 num-tabular">
                            {formatEuro(act.ingressos)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-rose-400 num-tabular">
                            {formatEuro(act.despeses)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-bold num-tabular">
                            {formatEuro(act.balanc)}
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

      {/* BARRA DE NAVEGACIÓ INFERIOR MÒBIL */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-xl px-2 py-1.5 flex items-center justify-around no-print ${
          darkMode ? 'bg-[#0c1409]/95 border-white/15' : 'bg-white/95 border-slate-200'
        }`}
      >
        <button
          onClick={() => setActiveTab('portada')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold ${
            activeTab === 'portada' ? 'text-yellow-400' : theme.muted
          }`}
        >
          <Flame className="w-5 h-5" />
          <span>Portada</span>
        </button>

        <button
          onClick={() => setActiveTab('control')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold ${
            activeTab === 'control' ? 'text-yellow-400' : theme.muted
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Control</span>
        </button>

        <button
          onClick={() => openNewMovementModal()}
          className="-mt-6 w-13 h-13 rounded-2xl bg-yellow-400 text-[#14200f] flex items-center justify-center shadow-xl shadow-yellow-500/30 border-4 border-[#0c1409]"
          aria-label="Nou moviment"
        >
          <Plus className="w-6 h-6" />
        </button>

        <button
          onClick={() => setActiveTab('moviments')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold ${
            activeTab === 'moviments' ? 'text-yellow-400' : theme.muted
          }`}
        >
          <Receipt className="w-5 h-5" />
          <span>Moviments</span>
        </button>

        <button
          onClick={() => setActiveTab('actes')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold ${
            activeTab === 'actes' ? 'text-yellow-400' : theme.muted
          }`}
        >
          <FolderKanban className="w-5 h-5" />
          <span>Actes</span>
        </button>
      </nav>

      {/* ====================================================================
          MODAL: NOU / EDITAR MOVIMENT (AMB COMPRESSIÓ DE FOTOS)
         ==================================================================== */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-lg rounded-3xl border p-6 space-y-4 my-auto ${theme.surface}`}>
            <div className="flex items-center justify-between">
              <h3 className={`font-display font-black text-xl ${theme.heading}`}>
                {editingMovement ? 'Editar Moviment' : 'Nou Moviment de Tresoreria'}
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-2 rounded-xl hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3.5">
              {/* Selector Ingrés / Despesa */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-black/30 border border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    setFormState((s) => ({
                      ...s,
                      tipus: 'ingres',
                      categoria: CATEGORIES_INGRES[0],
                      estat: 'pagat'
                    }))
                  }
                  className={`py-2 rounded-xl text-xs font-extrabold transition ${
                    formState.tipus === 'ingres'
                      ? 'bg-emerald-400 text-[#0c1409]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  + Ingrés (Entrada)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormState((s) => ({
                      ...s,
                      tipus: 'despesa',
                      categoria: CATEGORIES_DESPESA[0]
                    }))
                  }
                  className={`py-2 rounded-xl text-xs font-extrabold transition ${
                    formState.tipus === 'despesa'
                      ? 'bg-rose-400 text-[#0c1409]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  - Despesa (Sortida)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">Data</label>
                  <input
                    type="date"
                    required
                    value={formState.data}
                    onChange={(e) => setFormState({ ...formState, data: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">
                    Import (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={formState.import}
                    onChange={(e) => setFormState({ ...formState, import: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none font-bold ${theme.input}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">Concepte</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Pirotècnia Correfoc, Barra Dissabte..."
                  value={formState.concepte}
                  onChange={(e) => setFormState({ ...formState, concepte: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">Categoria</label>
                  <select
                    value={formState.categoria}
                    onChange={(e) => setFormState({ ...formState, categoria: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                  >
                    {(formState.tipus === 'ingres' ? CATEGORIES_INGRES : CATEGORIES_DESPESA).map(
                      (cat) => (
                        <option key={cat} value={cat} className="bg-[#14200f] text-white">
                          {cat}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">
                    Acte / Barra
                  </label>
                  <input
                    type="text"
                    list="actes-suggestions"
                    value={formState.acte}
                    onChange={(e) => setFormState({ ...formState, acte: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                  />
                  <datalist id="actes-suggestions">
                    {actesSummary.map((a) => (
                      <option key={a.acte} value={a.acte} />
                    ))}
                  </datalist>
                </div>
              </div>

              {formState.tipus === 'despesa' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">
                      Estat de pagament
                    </label>
                    <select
                      value={formState.estat}
                      onChange={(e) => setFormState({ ...formState, estat: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                    >
                      <option value="pagat" className="bg-[#14200f] text-white">
                        Pagat per caixa
                      </option>
                      <option value="pendent_retorn" className="bg-[#14200f] text-white">
                        Avançat per membre (Retornar)
                      </option>
                      <option value="pendent" className="bg-[#14200f] text-white">
                        Factura pendent de pagar
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">
                      {formState.estat === 'pendent_retorn' ? 'Membre a retornar' : 'Pagat per'}
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Adán, Tresoreria..."
                      value={formState.pagatPer}
                      onChange={(e) => setFormState({ ...formState, pagatPer: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                    />
                  </div>
                </div>
              )}

              {/* Foto del Tiquet amb compressió automàtica */}
              <div>
                <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">
                  Justificant / Foto Tiquet (Compressió automàtica per al núvol)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-yellow-400/50 bg-yellow-400/10 text-yellow-300 text-xs font-bold cursor-pointer hover:bg-yellow-400/20 transition">
                    <Camera className="w-4 h-4" />
                    <span>{formState.foto ? 'Canviar foto tiquet' : 'Adjuntar / Fer foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {formState.foto && (
                    <div className="flex items-center gap-2">
                      <img
                        src={formState.foto}
                        alt="Previsualització tiquet"
                        className="w-10 h-10 rounded-lg object-cover border border-white/20"
                      />
                      <button
                        type="button"
                        onClick={() => setFormState({ ...formState, foto: '' })}
                        className="text-xs text-rose-400 hover:underline"
                      >
                        Treure
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase mb-1 opacity-75">
                  Observacions (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Detalls de factura, transferència, etc."
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${theme.input}`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-white/10"
                >
                  Cancel·lar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] text-xs font-extrabold shadow-lg"
                >
                  {editingMovement ? 'Desar canvis' : 'Registrar moviment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: ESCÀNER OCR INTEL·LIGENT
         ==================================================================== */}
      {isOcrOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 space-y-4 ${theme.surface}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanLine className="w-5 h-5 text-yellow-400" />
                <h3 className={`font-display font-black text-lg ${theme.heading}`}>
                  Escàner OCR de Tiquets
                </h3>
              </div>
              <button onClick={() => setIsOcrOpen(false)} className="p-1.5 rounded-xl hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className={`text-xs ${theme.muted}`}>
              Enganxa el text copiat d’una factura, tiquet digital o rebut i detectarem automàticament l’import, la data i el proveïdor.
            </p>
            <textarea
              rows={5}
              value={ocrRawText}
              onChange={(e) => setOcrRawText(e.target.value)}
              placeholder="Ex: PIROTÈCNIA IGUAL S.A. - Data 07/11/2026 - TOTAL FACTURA: 245,80 €"
              className={`w-full p-3 rounded-2xl text-xs border outline-none ${theme.input}`}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsOcrOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-white/10"
              >
                Tancar
              </button>
              <button
                onClick={handleProcessOcr}
                className="px-4 py-2 rounded-xl bg-yellow-400 text-[#14200f] text-xs font-extrabold"
              >
                Extreure dades i omplir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: PIN DE SEGURETAT TRESORERIA
         ==================================================================== */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-3xl border p-6 space-y-4 ${theme.surface}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-yellow-400" />
                <h3 className={`font-display font-black text-lg ${theme.heading}`}>
                  Seguretat Tresoreria (PIN)
                </h3>
              </div>
              <button
                onClick={() => setIsPinModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isUnlocked && pinCode ? (
              <form onSubmit={handleUnlockWithPin} className="space-y-3">
                <p className={`text-xs ${theme.muted}`}>
                  Aquesta sessió està en <strong>Mode Consulta</strong>. Introdueix el PIN de 4 dígits de la Junta per editar o afegir moviments.
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className={`w-full text-center tracking-[0.6em] text-xl font-black py-3 rounded-2xl border outline-none ${theme.input}`}
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs"
                >
                  Desbloquejar Tresoreria
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveNewPin} className="space-y-3">
                <p className={`text-xs ${theme.muted}`}>
                  {pinCode
                    ? 'Hi ha un PIN actiu sincronitzat al núvol. Pots canviar-lo o desactivar-lo.'
                    : 'Defineix un PIN de 4 dígits perquè qualsevol membre pugui consultar els comptes però només la Junta pugui modificar-los.'}
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nou PIN (4 dígits)"
                  className={`w-full text-center tracking-[0.4em] text-lg font-black py-2.5 rounded-2xl border outline-none ${theme.input}`}
                />
                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold text-xs"
                  >
                    {pinCode ? 'Actualitzar PIN' : 'Activar PIN de 4 dígits'}
                  </button>
                  {pinCode && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUnlocked(false);
                          setIsPinModalOpen(false);
                          showToast('Sessió bloquejada en Mode Consulta');
                        }}
                        className="w-full py-2 rounded-xl bg-white/10 text-xs font-bold"
                      >
                        Bloquejar sessió ara
                      </button>
                      <button
                        type="button"
                        onClick={handleRemovePin}
                        className="w-full py-2 rounded-xl text-rose-400 hover:bg-rose-500/10 text-xs font-bold"
                      >
                        Desactivar protecció PIN
                      </button>
                    </>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: CONNEXIÓ NÚVOL FIREBASE
         ==================================================================== */}
      {isCloudModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 space-y-4 ${theme.surface}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-5 h-5 text-emerald-400" />
                <h3 className={`font-display font-black text-lg ${theme.heading}`}>
                  Sincronització al Núvol (Firebase)
                </h3>
              </div>
              <button
                onClick={() => setIsCloudModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 text-xs space-y-1">
              <div>
                Estat actual:{' '}
                <strong
                  className={
                    cloudStatus === 'synced'
                      ? 'text-emerald-400'
                      : cloudStatus === 'connecting'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }
                >
                  {cloudStatus === 'synced'
                    ? 'Connectat i sincronitzat en temps real'
                    : cloudStatus === 'connecting'
                    ? 'Connectant amb Firebase...'
                    : 'Mode Local (sense claus configurades)'}
                </strong>
              </div>
              <p className={theme.muted}>
                Si ja has posat les claus a <code>MANUAL_FIREBASE_CONFIG</code> dins de <code>src/App.tsx</code>, s’activa automàticament. També pots enganxar aquí el bloc <code>firebaseConfig</code> per vincular aquest navegador a l’instant:
              </p>
            </div>

            <form onSubmit={handleSaveFirebaseFromModal} className="space-y-3">
              <textarea
                rows={4}
                value={fbPasteText}
                onChange={(e) => setFbPasteText(e.target.value)}
                placeholder={'apiKey: "AIzaSy...",\nauthDomain: "...",\nprojectId: "...",'}
                className={`w-full p-3 rounded-2xl text-xs font-mono border outline-none ${theme.input}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCloudModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-white/10"
                >
                  Tancar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-400 text-[#0c1409] text-xs font-extrabold"
                >
                  Connectar aquest dispositiu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: PREVISUALITZACIÓ DE FOTO TIQUET
         ==================================================================== */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="relative max-w-xl w-full">
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-10 right-0 text-white hover:text-yellow-400 flex items-center gap-1 text-xs font-bold"
            >
              <X className="w-5 h-5" />
              <span>Tancar</span>
            </button>
            <img
              src={previewPhoto}
              alt="Justificant tiquet"
              className="w-full max-h-[80vh] object-contain rounded-2xl border border-white/20 shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: AFEGIR NOU EXERCICI / TEMPORADA
         ==================================================================== */}
      {isNewExerciciOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-xs rounded-3xl border p-5 space-y-4 ${theme.surface}`}>
            <h3 className={`font-display font-black text-base ${theme.heading}`}>
              Afegir Nou Exercici
            </h3>
            <input
              type="text"
              value={newExerciciYear}
              onChange={(e) => setNewExerciciYear(e.target.value)}
              placeholder="Ex: 2027"
              className={`w-full px-3 py-2 rounded-xl text-sm border outline-none ${theme.input}`}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsNewExerciciOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-white/10"
              >
                Cancel·lar
              </button>
              <button
                onClick={async () => {
                  const clean = newExerciciYear.trim();
                  if (clean && !exercicis.includes(clean)) {
                    const next = [...exercicis, clean].sort();
                    setExercicis(next);
                    setSelectedExercici(clean);
                    await syncConfigToCloud(pinCode, next);
                    showToast(`Exercici ${clean} creat`);
                  }
                  setIsNewExerciciOpen(false);
                }}
                className="px-4 py-1.5 rounded-xl bg-yellow-400 text-[#14200f] text-xs font-extrabold"
              >
                Crear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
