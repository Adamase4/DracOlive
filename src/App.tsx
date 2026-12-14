import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Undo2 } from 'lucide-react';
import { INITIAL_ACTS, INITIAL_EVENTS, INITIAL_MOVEMENTS } from './constants/seedData';
import {
  APP_ID,
  CATEGORIES_DESPESA,
  CATEGORIES_INGRES,
  DEFAULT_EVENT_LABEL,
  DEFAULT_FILTERS,
  STORAGE_KEY_ACTS,
  STORAGE_KEY_CATEGORIES_DESPESA,
  STORAGE_KEY_CATEGORIES_INGRES,
  STORAGE_KEY_DARK,
  STORAGE_KEY_EVENTS,
  STORAGE_KEY_FB_CUSTOM,
  STORAGE_KEY_MOVEMENTS,
  STORAGE_KEY_PIN_UNLOCKED,
  STORAGE_KEY_YEARS,
} from './constants/treasury';
import { FloatingSidebar } from './components/layout/FloatingSidebar';
import { Header } from './components/layout/Header';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ActFormModal } from './components/modals/ActFormModal';
import { BarCloseModal } from './components/modals/BarCloseModal';
import { KpiBreakdownModal } from './components/modals/KpiBreakdownModal';
import { MovementDetailModal } from './components/modals/MovementDetailModal';
import { MovementFormModal } from './components/modals/MovementFormModal';
import { SpotlightModal } from './components/modals/SpotlightModal';
import {
  CaptureReceiptModal,
  CloudModal,
  InstallPwaModal,
  PinModal,
  ReceiptPreviewModal,
  YearModal,
} from './components/modals/UtilityModals';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { ActsView } from './components/views/ActsView';
import { MovementsView } from './components/views/MovementsView';
import { PendingView } from './components/views/PendingView';
import { PortadaView } from './components/views/PortadaView';
import { ReportsView } from './components/views/ReportsView';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useToast } from './hooks/useToast';
import {
  deleteActDoc,
  deleteMovementDoc,
  deleteReceiptFromStorage,
  getActiveFirebaseConfig,
  getEnvFirebaseConfig,
  hasCustomFirebaseConfig,
  renameActAndMovementsInCloud,
  replaceCloudDataInBatches,
  saveActDoc,
  saveMovementDoc,
  saveSecurityPinHash,
  subscribeToCloud,
  syncListsDoc,
  uploadReceiptWithFallback,
  type FirebaseHandles,
} from './services/firebase';
import type {
  ActFormState,
  ActProject,
  ActWithTotals,
  BarCloseFormState,
  ConfirmDialogState,
  FirebaseConfig,
  FirebaseStatus,
  KpiBreakdownKey,
  Movement,
  MovementFilters,
  MovementFormState,
  MovementType,
  SortColumn,
  SortDirection,
  TabId,
} from './types/treasury';
import {
  buildBarCloseMovements,
  buildRadarSummaryText,
  computeActsWithTotals,
  computeBarClose,
  computeCashflowSeries,
  computeCategoryBreakdown,
  computeFilteredSummary,
  computeKpiBreakdown,
  computeMonthlySeries,
  computeTreasuryStats,
  computeYearComparison,
  filterMovements,
  openWhatsAppWithText,
  sortMovements,
} from './utils/calculations';
import { formatEUR, roundMoney, todayIso } from './utils/formatters';
import { compressReceiptImage } from './utils/image';
import { readStorageJson, writeMovementsStorageSafe, writeStorageJson } from './utils/localStorageSafe';
import { runReceiptOcr } from './utils/ocr';
import {
  buildCsvContent,
  extractRowsFromCsv,
  extractSheetsFromXlsx,
  mapRowsToMovements,
} from './utils/spreadsheets';
import { getThemeClasses } from './utils/theme';
import {
  hashPin,
  sanitizeAct,
  sanitizeMovement,
  sanitizeSearchQuery,
  validateBackupPayload,
} from './utils/validation';

const ControlView = lazy(() => import('./components/views/ControlView'));

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => readStorageJson<boolean>(STORAGE_KEY_DARK, true));
  const [activeTab, setActiveTab] = useState<TabId>('portada');

  const [yearsList, setYearsList] = useState<string[]>(() => {
    const saved = readStorageJson<unknown>(STORAGE_KEY_YEARS, null);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved.filter((y): y is string => typeof y === 'string' && /^\d{4}$/.test(y));
    }
    return ['2026', '2025'];
  });
  const [selectedYear, setSelectedYear] = useState<string>('Tots');
  const [showYearModal, setShowYearModal] = useState<boolean>(false);
  const [newYearInput, setNewYearInput] = useState<string>('2027');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilters, setActiveFilters] = useState<MovementFilters>(DEFAULT_FILTERS);
  const [sortColumn, setSortColumn] = useState<SortColumn>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [activeKpiBreakdown, setActiveKpiBreakdown] = useState<KpiBreakdownKey | null>(null);
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(null);

  const [movements, setMovements] = useState<Movement[]>(() => {
    const saved = readStorageJson<unknown>(STORAGE_KEY_MOVEMENTS, null);
    if (Array.isArray(saved) && saved.length > 0) {
      const clean = saved
        .map((m, i) => sanitizeMovement(m, i))
        .filter((m): m is Movement => m !== null);
      if (clean.length > 0) return clean;
    }
    return INITIAL_MOVEMENTS;
  });

  const [acts, setActs] = useState<ActProject[]>(() => {
    const saved = readStorageJson<unknown>(STORAGE_KEY_ACTS, null);
    if (Array.isArray(saved) && saved.length > 0) {
      const clean = saved
        .map((a, i) => sanitizeAct(a, i))
        .filter((a): a is ActProject => a !== null);
      if (clean.length > 0) return clean;
    }
    return INITIAL_ACTS;
  });

  const [eventsList, setEventsList] = useState<string[]>(() => {
    const saved = readStorageJson<unknown>(STORAGE_KEY_EVENTS, null);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved.filter((e): e is string => typeof e === 'string' && e.trim().length > 0);
    }
    return INITIAL_EVENTS;
  });

  const [categoriesIngres, setCategoriesIngres] = useState<string[]>(() => {
    const saved = readStorageJson<unknown>(STORAGE_KEY_CATEGORIES_INGRES, null);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved.filter((c): c is string => typeof c === 'string' && c.trim().length > 0);
    }
    return [...CATEGORIES_INGRES];
  });

  const [categoriesDespesa, setCategoriesDespesa] = useState<string[]>(() => {
    const saved = readStorageJson<unknown>(STORAGE_KEY_CATEGORIES_DESPESA, null);
    if (Array.isArray(saved) && saved.length > 0) {
      return saved.filter((c): c is string => typeof c === 'string' && c.trim().length > 0);
    }
    return [...CATEGORIES_DESPESA];
  });

  // Seguretat PIN (suporta hash SHA-256 + migració de legacyPin + límit d'intents)
  const [cloudPinHash, setCloudPinHash] = useState<string>('');
  const [cloudLegacyPin, setCloudLegacyPin] = useState<string>('');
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
  const [failedPinAttempts, setFailedPinAttempts] = useState<number>(0);
  const [pinCooldownUntil, setPinCooldownUntil] = useState<number>(0);
  const [cooldownSec, setCooldownSec] = useState<number>(0);

  // Firebase Núvol
  const [fbConfig, setFbConfig] = useState<FirebaseConfig | null>(() => getActiveFirebaseConfig());
  const [fbStatus, setFbStatus] = useState<FirebaseStatus>('offline');
  const [fbErrorMsg, setFbErrorMsg] = useState<string>('');
  const [showCloudModal, setShowCloudModal] = useState<boolean>(false);
  const [rawFbConfigText, setRawFbConfigText] = useState<string>('');
  const fbHandlesRef = useRef<FirebaseHandles | null>(null);

  // Modals generals
  const [showMovementModal, setShowMovementModal] = useState<boolean>(false);
  const [editingMovement, setEditingMovement] = useState<Movement | null>(null);
  const [showActModal, setShowActModal] = useState<boolean>(false);
  const [editingAct, setEditingAct] = useState<ActProject | null>(null);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [showCaptureModal, setShowCaptureModal] = useState<boolean>(false);
  const [previewReceipt, setPreviewReceipt] = useState<Partial<Movement> | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [copiedId, setCopiedId] = useState<string>('');
  const [uploadingReceipt, setUploadingReceipt] = useState<boolean>(false);
  const [captureLoading, setCaptureLoading] = useState<boolean>(false);
  const [ocrEnabled, setOcrEnabled] = useState<boolean>(true);
  const [ocrProgress, setOcrProgress] = useState<number>(0);

  // Spotlight
  const [showSpotlightModal, setShowSpotlightModal] = useState<boolean>(false);
  const [spotlightQuery, setSpotlightQuery] = useState<string>('');

  // Arqueig Barra
  const [showBarCloseModal, setShowBarCloseModal] = useState<boolean>(false);
  const [barCloseForm, setBarCloseForm] = useState<BarCloseFormState>({
    act: 'Nit de les Bèsties III',
    date: todayIso(),
    label: 'Tancament Barra',
    b50: '',
    b20: '',
    b10: '',
    b5: '',
    coinsTotal: '',
    tpvTotal: '',
    initialFloat: '200',
  });

  const [formMov, setFormMov] = useState<MovementFormState>({
    date: todayIso(),
    type: 'despesa',
    concept: '',
    amount: '',
    category: 'Pirotècnia',
    act: 'Nit de les Bèsties III',
    esdeveniment: DEFAULT_EVENT_LABEL,
    paymentMethod: 'Transferència',
    status: 'pagat',
    pendingReturn: false,
    member: 'Tresoreria',
    notes: '',
    receiptImage: '',
  });

  const [formAct, setFormAct] = useState<ActFormState>({
    name: '',
    date: todayIso(),
    budget: '',
    status: 'Actiu',
    description: '',
  });

  const { toast, showToast, dismissToast } = useToast();
  const { canNativeInstall, isInstalled, promptInstall } = usePwaInstall();
  const theme = useMemo(() => getThemeClasses(darkMode), [darkMode]);

  // Cooldown timer pel PIN
  useEffect(() => {
    if (pinCooldownUntil <= Date.now()) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((pinCooldownUntil - Date.now()) / 1000));
      setCooldownSec(rem);
      if (rem === 0) {
        setFailedPinAttempts(0);
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [pinCooldownUntil]);

  // Llistes derivades sense setState síncron dins useEffect
  const effectiveYearsList = useMemo(() => {
    const merged = new Set(yearsList);
    for (const m of movements) {
      const yr = (m.date || '').slice(0, 4);
      if (/^\d{4}$/.test(yr)) merged.add(yr);
    }
    return Array.from(merged).sort((a, b) => b.localeCompare(a));
  }, [yearsList, movements]);

  const effectiveEventsList = useMemo(() => {
    const merged = new Set(eventsList);
    for (const m of movements) {
      if (m.esdeveniment) merged.add(m.esdeveniment);
    }
    return Array.from(merged);
  }, [eventsList, movements]);

  const effectiveCategoriesIngres = useMemo(() => {
    const merged = new Set(categoriesIngres);
    for (const m of movements) {
      if (m.type === 'ingres' && m.category) merged.add(m.category);
    }
    return Array.from(merged);
  }, [categoriesIngres, movements]);

  const effectiveCategoriesDespesa = useMemo(() => {
    const merged = new Set(categoriesDespesa);
    for (const m of movements) {
      if (m.type === 'despesa' && m.category) merged.add(m.category);
    }
    return Array.from(merged);
  }, [categoriesDespesa, movements]);

  const allCategories = useMemo(
    () => Array.from(new Set([...effectiveCategoriesIngres, ...effectiveCategoriesDespesa])),
    [effectiveCategoriesIngres, effectiveCategoriesDespesa]
  );

  // Persistència local segura i color-scheme natiu (scrollbars en mode fosc)
  useEffect(() => {
    writeStorageJson(STORAGE_KEY_DARK, darkMode);
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  // Torna a la part superior al canviar de pestanya
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEY_YEARS, effectiveYearsList);
  }, [effectiveYearsList]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEY_EVENTS, effectiveEventsList);
  }, [effectiveEventsList]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEY_CATEGORIES_INGRES, effectiveCategoriesIngres);
  }, [effectiveCategoriesIngres]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEY_CATEGORIES_DESPESA, effectiveCategoriesDespesa);
  }, [effectiveCategoriesDespesa]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEY_ACTS, acts);
  }, [acts]);

  useEffect(() => {
    writeMovementsStorageSafe(STORAGE_KEY_MOVEMENTS, movements);
  }, [movements]);

  // Drecera global ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightQuery('');
        setShowSpotlightModal((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Connexió Firebase en temps real sense fugues ni duplicats
  const isFirebaseConfigured = Boolean(fbConfig && fbConfig.apiKey && fbConfig.projectId);
  const effectiveFbStatus: FirebaseStatus = isFirebaseConfigured ? fbStatus : 'offline';

  useEffect(() => {
    if (!fbConfig || !fbConfig.apiKey || !fbConfig.projectId) {
      fbHandlesRef.current = null;
      return;
    }

    const unsubscribe = subscribeToCloud(
      fbConfig,
      {
        onStatus: (status, errMsg) => {
          setFbStatus(status);
          if (errMsg !== undefined) setFbErrorMsg(errMsg);
        },
        onMovements: (cloudMovs) => setMovements(cloudMovs),
        onActs: (cloudActs) => setActs(cloudActs),
        onSecurity: ({ pinHash, legacyPin }) => {
          setCloudPinHash(pinHash);
          setCloudLegacyPin(legacyPin);
        },
        onLists: ({ events, years, categoriesIngres: cloudCatIn, categoriesDespesa: cloudCatOut }) => {
          if (events && events.length > 0) {
            setEventsList((prev) => Array.from(new Set([...prev, ...events])));
          }
          if (years && years.length > 0) {
            setYearsList((prev) => Array.from(new Set([...prev, ...years])).sort((a, b) => b.localeCompare(a)));
          }
          if (cloudCatIn && cloudCatIn.length > 0) {
            setCategoriesIngres((prev) => Array.from(new Set([...prev, ...cloudCatIn])));
          }
          if (cloudCatOut && cloudCatOut.length > 0) {
            setCategoriesDespesa((prev) => Array.from(new Set([...prev, ...cloudCatOut])));
          }
        },
        onSeedNeeded: async (db) => {
          await replaceCloudDataInBatches(db, INITIAL_MOVEMENTS, INITIAL_ACTS, false);
        },
      },
      (handles) => {
        fbHandlesRef.current = handles;
      }
    );

    return () => {
      unsubscribe();
    };
  }, [fbConfig]);

  // Control d'edició i PIN
  const hasPinProtection = Boolean(cloudPinHash || cloudLegacyPin);
  const canEdit = !hasPinProtection || isUnlocked;

  const requireEditPermission = useCallback(
    (callback: () => void) => {
      if (!canEdit) {
        setPinError('Introdueix el PIN de 4 dígits per editar.');
        setPinInput('');
        setShowPinModal(true);
        return;
      }
      callback();
    },
    [canEdit]
  );

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownSec > 0) return;

    const candidateHash = await hashPin(pinInput, APP_ID);
    const matchesHash = Boolean(cloudPinHash) && candidateHash === cloudPinHash;
    const matchesLegacy = !cloudPinHash && Boolean(cloudLegacyPin) && pinInput === cloudLegacyPin;

    if (matchesHash || matchesLegacy) {
      setIsUnlocked(true);
      setFailedPinAttempts(0);
      try {
        sessionStorage.setItem(STORAGE_KEY_PIN_UNLOCKED, 'true');
      } catch {
        // ignore
      }
      // Migra automàticament un PIN antic en text pla cap a SHA-256
      if (matchesLegacy && fbHandlesRef.current) {
        void saveSecurityPinHash(fbHandlesRef.current.db, candidateHash).catch(console.error);
      }
      setShowPinModal(false);
      setPinInput('');
      setPinError('');
      showToast('Sessió de Tresoreria desbloquejada');
    } else {
      const nextAttempts = failedPinAttempts + 1;
      setFailedPinAttempts(nextAttempts);
      if (nextAttempts >= 5) {
        setPinCooldownUntil(Date.now() + 30_000);
        setCooldownSec(30);
        setPinError('Massa intents fallits. Espera 30 segons abans de tornar-ho a provar.');
      } else {
        setPinError(`PIN incorrecte (${nextAttempts}/5). Torna-ho a provar.`);
      }
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinError('El PIN ha de tenir exactament 4 dígits numèrics.');
      return;
    }
    const hashed = await hashPin(newPinInput, APP_ID);
    setCloudPinHash(hashed);
    setCloudLegacyPin('');
    setIsUnlocked(true);
    try {
      sessionStorage.setItem(STORAGE_KEY_PIN_UNLOCKED, 'true');
    } catch {
      // ignore
    }
    if (fbHandlesRef.current) {
      try {
        await saveSecurityPinHash(fbHandlesRef.current.db, hashed);
      } catch (err) {
        console.error(err);
      }
    }
    setNewPinInput('');
    setPinError('');
    setShowPinModal(false);
    showToast('PIN protegit (SHA-256) activat i sincronitzat');
  };

  const handleRemovePin = async () => {
    setCloudPinHash('');
    setCloudLegacyPin('');
    setIsUnlocked(false);
    try {
      sessionStorage.removeItem(STORAGE_KEY_PIN_UNLOCKED);
    } catch {
      // ignore
    }
    if (fbHandlesRef.current) {
      try {
        await saveSecurityPinHash(fbHandlesRef.current.db, '');
      } catch (err) {
        console.error(err);
      }
    }
    setShowPinModal(false);
    showToast('Protecció per PIN desactivada');
  };

  // Operacions CRUD
  const saveMovementToCloud = useCallback(
    async (mov: Movement) => {
      if (!fbHandlesRef.current) return;
      try {
        await saveMovementDoc(fbHandlesRef.current.db, mov);
      } catch (err) {
        console.error('Error desant moviment al núvol:', err);
        showToast('Desat localment (error puntual de xarxa)');
      }
    },
    [showToast]
  );

  const syncListsToCloud = useCallback(
    async (
      nextEvents: string[],
      nextYears: string[],
      nextCatIngres: string[] = effectiveCategoriesIngres,
      nextCatDespesa: string[] = effectiveCategoriesDespesa
    ) => {
      if (!fbHandlesRef.current) return;
      try {
        await syncListsDoc(
          fbHandlesRef.current.db,
          nextEvents,
          nextYears,
          nextCatIngres,
          nextCatDespesa
        );
      } catch (err) {
        console.error('Error sincronitzant llistes:', err);
      }
    },
    [effectiveCategoriesIngres, effectiveCategoriesDespesa]
  );

  const openNewMovementModal = useCallback(
    (prefill: Partial<MovementFormState> = {}) => {
      requireEditPermission(() => {
        setEditingMovement(null);
        setFormMov({
          date: prefill.date || todayIso(),
          type: prefill.type || 'despesa',
          concept: prefill.concept || '',
          amount: prefill.amount || '',
          category: prefill.category || (prefill.type === 'ingres' ? 'Barres' : 'Pirotècnia'),
          act: prefill.act || acts[0]?.name || 'Nit de les Bèsties III',
          esdeveniment: prefill.esdeveniment || DEFAULT_EVENT_LABEL,
          paymentMethod: prefill.paymentMethod || 'Transferència',
          status: prefill.status || 'pagat',
          pendingReturn: Boolean(prefill.pendingReturn),
          member: prefill.member || 'Tresoreria',
          notes: prefill.notes || '',
          receiptImage: prefill.receiptImage || '',
          receiptStoragePath: prefill.receiptStoragePath,
        });
        setShowMovementModal(true);
      });
    },
    [acts, requireEditPermission]
  );

  const openEditMovementModal = useCallback(
    (mov: Movement) => {
      requireEditPermission(() => {
        setEditingMovement(mov);
        setFormMov({
          date: mov.date,
          type: mov.type,
          concept: mov.concept,
          amount: String(mov.amount),
          category: mov.category,
          act: mov.act,
          esdeveniment: mov.esdeveniment || DEFAULT_EVENT_LABEL,
          paymentMethod: mov.paymentMethod,
          status: mov.pendingReturn ? 'pagat' : mov.status,
          pendingReturn: mov.pendingReturn,
          member: mov.member,
          notes: mov.notes || '',
          receiptImage: mov.receiptImage || '',
          receiptStoragePath: mov.receiptStoragePath,
        });
        setShowMovementModal(true);
      });
    },
    [requireEditPermission]
  );

  const handleQuickCreateInlineAct = async (cleanName: string) => {
    const exists = acts.find((a) => a.name.toLowerCase() === cleanName.toLowerCase());
    if (exists) {
      setFormMov((prev) => ({ ...prev, act: exists.name }));
      return;
    }
    const newActObj: ActProject = {
      id: `act-${Date.now()}`,
      name: cleanName,
      date: formMov.date || todayIso(),
      budget: 0,
      status: 'Actiu',
      description: 'Creat des del formulari de moviments',
    };
    setActs((prev) => [newActObj, ...prev]);
    setFormMov((prev) => ({ ...prev, act: newActObj.name }));
    showToast(`Acte "${newActObj.name}" afegit`);
    if (fbHandlesRef.current) {
      try {
        await saveActDoc(fbHandlesRef.current.db, newActObj);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleQuickCreateInlineEvent = async (cleanName: string) => {
    let nextEvents = effectiveEventsList;
    if (!effectiveEventsList.some((ev) => ev.toLowerCase() === cleanName.toLowerCase())) {
      nextEvents = [...effectiveEventsList, cleanName];
      setEventsList(nextEvents);
    }
    setFormMov((prev) => ({ ...prev, esdeveniment: cleanName }));
    showToast(`Esdeveniment "${cleanName}" afegit`);
    await syncListsToCloud(nextEvents, effectiveYearsList);
  };

  const handleQuickCreateInlineCategory = async (cleanName: string, type: MovementType) => {
    const isIngres = type === 'ingres';
    const currentList = isIngres ? effectiveCategoriesIngres : effectiveCategoriesDespesa;
    const existing = currentList.find((c) => c.toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      setFormMov((prev) => ({ ...prev, category: existing }));
      return;
    }

    let nextCatIngres = effectiveCategoriesIngres;
    let nextCatDespesa = effectiveCategoriesDespesa;
    if (isIngres) {
      nextCatIngres = [...effectiveCategoriesIngres, cleanName];
      setCategoriesIngres(nextCatIngres);
    } else {
      nextCatDespesa = [...effectiveCategoriesDespesa, cleanName];
      setCategoriesDespesa(nextCatDespesa);
    }

    setFormMov((prev) => ({ ...prev, category: cleanName }));
    showToast(`Categoria "${cleanName}" afegida`);
    await syncListsToCloud(effectiveEventsList, effectiveYearsList, nextCatIngres, nextCatDespesa);
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(String(formMov.amount).replace(',', '.'));
    if (!formMov.concept.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      showToast('Revisa el concepte i l’import del moviment');
      return;
    }

    const isPendingReturn = formMov.type === 'despesa' && Boolean(formMov.pendingReturn);
    const movObj: Movement = {
      id: editingMovement ? editingMovement.id : `mov-${Date.now()}`,
      date: formMov.date,
      type: formMov.type,
      concept: formMov.concept.trim(),
      amount: roundMoney(numericAmount),
      category: formMov.category,
      act: formMov.act,
      esdeveniment: formMov.esdeveniment || DEFAULT_EVENT_LABEL,
      paymentMethod: formMov.paymentMethod,
      status: formMov.type === 'ingres' || isPendingReturn ? 'pagat' : formMov.status,
      pendingReturn: isPendingReturn,
      member: formMov.member.trim() || 'Tresoreria',
      notes: formMov.notes.trim(),
      receiptImage: formMov.receiptImage || '',
      ...(formMov.receiptStoragePath ? { receiptStoragePath: formMov.receiptStoragePath } : {}),
    };

    const movYear = (movObj.date || '').slice(0, 4);
    if (/^\d{4}$/.test(movYear) && !yearsList.includes(movYear)) {
      const nextYears = [movYear, ...yearsList].sort((a, b) => b.localeCompare(a));
      setYearsList(nextYears);
      void syncListsToCloud(eventsList, nextYears);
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

  const handleRequestDeleteMovement = (mov: Movement) => {
    requireEditPermission(() => {
      setConfirmDialog({
        title: 'Eliminar moviment?',
        message: `S’eliminarà permanentment «${mov.concept}» (${formatEUR(mov.amount)}) tant en local com al núvol.`,
        confirmLabel: 'Sí, eliminar',
        tone: 'danger',
        onConfirm: async () => {
          setMovements((prev) => prev.filter((m) => m.id !== mov.id));
          if (selectedMovementId === mov.id) setSelectedMovementId(null);
          showToast('Moviment eliminat');
          if (fbHandlesRef.current) {
            try {
              await deleteMovementDoc(fbHandlesRef.current.db, mov.id);
              await deleteReceiptFromStorage(fbHandlesRef.current.storage, mov.receiptStoragePath);
            } catch (err) {
              console.error('Error esborrant moviment al núvol:', err);
            }
          }
        },
      });
    });
  };

  const handleMarkReturned = (mov: Movement) => {
    requireEditPermission(async () => {
      const previous = { ...mov };
      const updated: Movement = { ...mov, pendingReturn: false, status: 'pagat' };
      setMovements((prev) => prev.map((m) => (m.id === mov.id ? updated : m)));
      showToast(`Retorn a ${mov.member} liquidat`, {
        label: 'Desfer',
        onClick: async () => {
          setMovements((prev) => prev.map((m) => (m.id === previous.id ? previous : m)));
          await saveMovementToCloud(previous);
          showToast('Canvi desfet');
        },
      });
      await saveMovementToCloud(updated);
    });
  };

  const handleMarkPaid = (mov: Movement) => {
    requireEditPermission(async () => {
      const previous = { ...mov };
      const updated: Movement = { ...mov, status: 'pagat' };
      setMovements((prev) => prev.map((m) => (m.id === mov.id ? updated : m)));
      showToast(`Factura "${mov.concept}" pagada`, {
        label: 'Desfer',
        onClick: async () => {
          setMovements((prev) => prev.map((m) => (m.id === previous.id ? previous : m)));
          await saveMovementToCloud(previous);
          showToast('Canvi desfet');
        },
      });
      await saveMovementToCloud(updated);
    });
  };

  const handleBatchSettle = (ids: string[]) => {
    requireEditPermission(async () => {
      const idSet = new Set(ids);
      const affected = movements.filter(
        (m) => idSet.has(m.id) && m.type === 'despesa' && (m.status === 'pendent' || m.pendingReturn)
      );
      if (affected.length === 0) return;

      const snapshots = affected.map((m) => ({ ...m }));
      const settledMap = new Map(
        affected.map((m) => [m.id, { ...m, status: 'pagat' as const, pendingReturn: false }])
      );

      setMovements((prev) => prev.map((m) => settledMap.get(m.id) ?? m));
      showToast(`Liquidats ${affected.length} apunts en lot`, {
        label: 'Desfer',
        onClick: async () => {
          const revertMap = new Map(snapshots.map((s) => [s.id, s]));
          setMovements((prev) => prev.map((m) => revertMap.get(m.id) ?? m));
          for (const prevItem of snapshots) {
            await saveMovementToCloud(prevItem);
          }
          showToast('Liquidació en lot desfeta');
        },
      });

      for (const updatedItem of settledMap.values()) {
        await saveMovementToCloud(updatedItem);
      }
    });
  };

  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const compressed = await compressReceiptImage(file);
      const uploaded = await uploadReceiptWithFallback(
        fbHandlesRef.current?.storage ?? null,
        compressed.blob,
        compressed.dataUrl
      );
      setFormMov((prev) => ({
        ...prev,
        receiptImage: uploaded.receiptImage,
        receiptStoragePath: uploaded.receiptStoragePath,
      }));
      showToast(
        uploaded.storedInCloud
          ? 'Tiquet pujat a Firebase Storage i optimitzat'
          : `Tiquet optimitzat (~${Math.round(compressed.sizeBytes / 1024)} KB) i adjuntat`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No s’ha pogut processar la imatge';
      showToast(msg);
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleCaptureReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCaptureLoading(true);
    setOcrProgress(0);
    try {
      const compressed = await compressReceiptImage(file);
      const uploaded = await uploadReceiptWithFallback(
        fbHandlesRef.current?.storage ?? null,
        compressed.blob,
        compressed.dataUrl
      );

      let ocrConcept = '';
      let ocrAmount = '';
      let ocrDate = '';
      let ocrCategory: string | undefined;

      if (ocrEnabled) {
        try {
          const parsed = await runReceiptOcr(compressed.blob, setOcrProgress);
          ocrConcept = parsed.concept;
          ocrAmount = parsed.amount;
          ocrDate = parsed.date;
          ocrCategory = parsed.suggestedCategory;
        } catch (ocrErr) {
          console.warn('OCR no disponible, continuant amb la imatge adjuntada:', ocrErr);
        }
      }

      const fileNameClean = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').trim();
      setShowCaptureModal(false);
      openNewMovementModal({
        type: 'despesa',
        date: ocrDate || todayIso(),
        amount: ocrAmount,
        category: ocrCategory || 'Pirotècnia',
        concept: ocrConcept || (fileNameClean ? `Tiquet: ${fileNameClean}` : 'Tiquet adjuntat'),
        receiptImage: uploaded.receiptImage,
        receiptStoragePath: uploaded.receiptStoragePath,
        notes: ocrAmount
          ? 'Dades detectades automàticament amb OCR local (revisa abans de desar)'
          : uploaded.storedInCloud
          ? 'Justificant pujat a Firebase Storage'
          : 'Justificant capturat i comprimit automàticament',
      });
      if (ocrAmount) {
        showToast(`OCR completat: detectats ${ocrAmount} €`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error llegint la imatge del tiquet';
      showToast(msg);
    } finally {
      setCaptureLoading(false);
      setOcrProgress(0);
    }
  };

  // Actes CRUD
  const openNewActModal = () => {
    requireEditPermission(() => {
      setEditingAct(null);
      setFormAct({
        name: '',
        date: todayIso(),
        budget: '',
        status: 'Actiu',
        description: '',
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
        description: act.description || '',
      });
      setShowActModal(true);
    });
  };

  const handleSaveAct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formAct.name.trim();
    if (!cleanName) return;

    const actObj: ActProject = {
      id: editingAct ? editingAct.id : `act-${Date.now()}`,
      name: cleanName,
      date: formAct.date,
      budget: Math.max(0, roundMoney(parseFloat(String(formAct.budget).replace(',', '.')) || 0)),
      status: formAct.status,
      description: formAct.description.trim(),
    };

    const renamed = Boolean(editingAct && editingAct.name !== actObj.name);
    const affectedMovs = renamed
      ? movements.filter((m) => m.act === editingAct?.name)
      : [];

    if (editingAct) {
      setActs((prev) => prev.map((a) => (a.id === actObj.id ? actObj : a)));
      if (renamed) {
        setMovements((prev) =>
          prev.map((m) => (m.act === editingAct.name ? { ...m, act: actObj.name } : m))
        );
      }
      showToast(`Acte "${actObj.name}" actualitzat`);
    } else {
      setActs((prev) => [actObj, ...prev]);
      showToast(`Acte "${actObj.name}" creat`);
    }

    setShowActModal(false);
    if (fbHandlesRef.current) {
      try {
        if (renamed && affectedMovs.length > 0) {
          await renameActAndMovementsInCloud(fbHandlesRef.current.db, actObj, affectedMovs);
        } else {
          await saveActDoc(fbHandlesRef.current.db, actObj);
        }
      } catch (err) {
        console.error('Error sincronitzant acte al núvol:', err);
        showToast('Acte desat localment (error puntual de xarxa)');
      }
    }
  };

  const handleRequestDeleteAct = (act: ActWithTotals) => {
    requireEditPermission(() => {
      setConfirmDialog({
        title: `Eliminar l’acte «${act.name}»?`,
        message:
          act.movements.length > 0
            ? `Aquest acte té ${act.movements.length} moviments associats (els moviments NO s’esborraran, però perdran la fitxa d’acte). Vols continuar?`
            : 'S’eliminarà aquesta fitxa d’acte tant en local com al núvol.',
        confirmLabel: 'Sí, eliminar acte',
        tone: 'danger',
        onConfirm: async () => {
          setActs((prev) => prev.filter((a) => a.id !== act.id));
          showToast(`Acte "${act.name}" eliminat`);
          if (fbHandlesRef.current) {
            try {
              await deleteActDoc(fbHandlesRef.current.db, act.id);
            } catch (err) {
              console.error(err);
            }
          }
        },
      });
    });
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

  // Arqueig Barra
  const barCloseCalc = useMemo(() => computeBarClose(barCloseForm), [barCloseForm]);

  const handleConfirmBarClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (barCloseCalc.netProfit <= 0) {
      showToast('El resultat net ha de ser superior a 0 €');
      return;
    }

    const newEntries = buildBarCloseMovements(barCloseForm, barCloseCalc);
    if (newEntries.length === 0) {
      showToast('No hi ha cap import vàlid per registrar');
      return;
    }

    setMovements((prev) => [...newEntries, ...prev]);
    setShowBarCloseModal(false);
    showToast(
      newEntries.length > 1
        ? `Registrats ${newEntries.length} apunts (Efectiu + TPV) per ${formatEUR(barCloseCalc.netProfit)}!`
        : `Ingrés net de barra (${formatEUR(barCloseCalc.netProfit)}) registrat!`
    );
    for (const entry of newEntries) {
      await saveMovementToCloud(entry);
    }
  };

  // Càlculs memoitzats
  const yearFilteredMovements = useMemo<Movement[]>(() => {
    const sorted = [...movements].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (selectedYear === 'Tots') return sorted;
    return sorted.filter((m) => (m.date || '').startsWith(selectedYear));
  }, [movements, selectedYear]);

  const stats = useMemo(() => computeTreasuryStats(yearFilteredMovements), [yearFilteredMovements]);
  const sanitizedSearch = useMemo(() => sanitizeSearchQuery(searchQuery), [searchQuery]);

  const filteredMovementsList = useMemo(
    () => filterMovements(yearFilteredMovements, activeFilters, sanitizedSearch),
    [yearFilteredMovements, activeFilters, sanitizedSearch]
  );

  const sortedMovementsList = useMemo(
    () => sortMovements(filteredMovementsList, sortColumn, sortDirection),
    [filteredMovementsList, sortColumn, sortDirection]
  );

  const hasActiveMovFilters = useMemo(
    () =>
      Boolean(sanitizedSearch) ||
      activeFilters.type !== 'tots' ||
      activeFilters.category !== 'totes' ||
      activeFilters.act !== 'tots' ||
      activeFilters.event !== 'tots' ||
      activeFilters.status !== 'tots' ||
      activeFilters.payment !== 'tots' ||
      activeFilters.month !== 'tots',
    [sanitizedSearch, activeFilters]
  );

  const filteredMovementsSummary = useMemo(
    () => computeFilteredSummary(filteredMovementsList),
    [filteredMovementsList]
  );

  const activeKpiData = useMemo(
    () =>
      activeKpiBreakdown
        ? computeKpiBreakdown(activeKpiBreakdown, yearFilteredMovements, stats, selectedYear)
        : null,
    [activeKpiBreakdown, yearFilteredMovements, stats, selectedYear]
  );

  const selectedMovement = useMemo(
    () => (selectedMovementId ? movements.find((m) => m.id === selectedMovementId) ?? null : null),
    [selectedMovementId, movements]
  );

  const selectedMovementIndex = useMemo(
    () =>
      selectedMovementId
        ? sortedMovementsList.findIndex((m) => m.id === selectedMovementId)
        : -1,
    [selectedMovementId, sortedMovementsList]
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(yearFilteredMovements),
    [yearFilteredMovements]
  );

  const monthlySeries = useMemo(
    () => computeMonthlySeries(yearFilteredMovements),
    [yearFilteredMovements]
  );

  const cashflowSeries = useMemo(() => computeCashflowSeries(monthlySeries), [monthlySeries]);

  const yearComparison = useMemo(
    () => computeYearComparison(movements, selectedYear),
    [movements, selectedYear]
  );

  const actsWithTotals = useMemo(
    () => computeActsWithTotals(acts, yearFilteredMovements),
    [acts, yearFilteredMovements]
  );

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

  const pendingTotalCount = stats.retornsList.length + stats.facturesList.length;

  const updateFilter = <K extends keyof MovementFilters>(key: K, value: MovementFilters[K]) => {
    setActiveFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setActiveFilters(DEFAULT_FILTERS);
  };

  const openMovementsBreakdown = useCallback(
    (preset: Partial<MovementFilters> & { query?: string } = {}) => {
      setSearchQuery(preset.query || '');
      setActiveFilters({
        type: preset.type || 'tots',
        category: preset.category || 'totes',
        act: preset.act || 'tots',
        event: preset.event || 'tots',
        status: preset.status || 'tots',
        payment: preset.payment || 'tots',
        month: preset.month || 'tots',
      });
      setActiveKpiBreakdown(null);
      setActiveTab('moviments');
    },
    []
  );

  const handleSortColumn = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(col);
      setSortDirection(col === 'date' || col === 'amount' ? 'desc' : 'asc');
    }
  };

  // Exportació, importació i WhatsApp
  const handleShareRadarWhatsApp = useCallback(() => {
    openWhatsAppWithText(buildRadarSummaryText(selectedYear, stats));
  }, [selectedYear, stats]);

  const handleCopyRadarSummary = () => {
    const text = buildRadarSummaryText(selectedYear, stats);
    void navigator.clipboard?.writeText(text);
    setCopiedId('radar');
    showToast('Resum copiat al porta-retalls');
    window.setTimeout(() => setCopiedId(''), 2000);
  };

  const handleExportJSON = () => {
    const payload = {
      app: 'El Tresor del Drac',
      exportedAt: new Date().toISOString(),
      movements,
      acts,
      events: effectiveEventsList,
      categoriesIngres: effectiveCategoriesIngres,
      categoriesDespesa: effectiveCategoriesDespesa,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tresor-del-drac-copia-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Còpia integral (.json) descarregada');
  };

  const handleExportCSV = (subset?: Movement[]) => {
    const listToExport = subset && subset.length > 0 ? subset : sortedMovementsList;
    const csvContent = buildCsvContent(listToExport);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tresor-del-drac-${selectedYear}${subset ? '-seleccio' : ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      subset
        ? `Exportats ${subset.length} apunts seleccionats (.csv)`
        : 'Full de càlcul (.csv) exportat amb protecció de cel·les'
    );
  };

  const processSpreadsheetFile = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const lowerName = file.name.toLowerCase();
      let imported: Movement[] = [];

      if (
        lowerName.endsWith('.xlsx') ||
        (buffer.byteLength >= 2 && new Uint8Array(buffer)[0] === 0x50 && new Uint8Array(buffer)[1] === 0x4b)
      ) {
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

      setConfirmDialog({
        title: `Importar ${uniqueMovs.length} moviments?`,
        message: `Aquesta acció substituirà els ${movements.length} moviments actuals pels ${uniqueMovs.length} registres trobats a «${file.name}» (en local i al núvol). Recomanem exportar una còpia .json abans.`,
        confirmLabel: 'Confirmar importació',
        tone: 'warning',
        onConfirm: async () => {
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
                description: 'Acte importat des d’Excel / CSV',
              });
            }
          });

          const mergedActs = newActsToAdd.length > 0 ? [...newActsToAdd, ...acts] : acts;
          setMovements(uniqueMovs);
          if (newActsToAdd.length > 0) setActs(mergedActs);

          if (fbHandlesRef.current) {
            try {
              await replaceCloudDataInBatches(fbHandlesRef.current.db, uniqueMovs, newActsToAdd, false);
              showToast(`Importats i sincronitzats ${uniqueMovs.length} moviments!`);
            } catch (cloudErr) {
              console.error('Error sincronitzant importació al núvol:', cloudErr);
              showToast(`Importats ${uniqueMovs.length} moviments en local (error de xarxa a Firebase)`);
            }
          } else {
            showToast(`Importats ${uniqueMovs.length} moviments correctament!`);
          }
        },
      });
    } catch (err: unknown) {
      console.error('Error important full de càlcul:', err);
      const msg = err instanceof Error ? err.message : 'No s’ha pogut llegir el fitxer Excel/CSV';
      showToast(msg);
    }
  };

  const handleImportSpreadsheet = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    requireEditPermission(() => {
      void processSpreadsheetFile(file);
    });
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
      reader.onload = (ev: ProgressEvent<FileReader>) => {
        try {
          const parsed: unknown = JSON.parse(String(ev.target?.result || '{}'));
          const validated = validateBackupPayload(parsed);
          if (!validated) {
            showToast('El fitxer JSON no conté moviments vàlids');
            return;
          }
          setConfirmDialog({
            title: `Restaurar còpia de seguretat (${validated.movements.length} apunts)?`,
            message: `Es substituiran tots els moviments actuals (${movements.length}) pels ${validated.movements.length} moviments validats del fitxer «${file.name}».`,
            confirmLabel: 'Sí, restaurar còpia',
            tone: 'warning',
            onConfirm: async () => {
              setMovements(validated.movements);
              if (validated.acts && validated.acts.length > 0) setActs(validated.acts);
              if (validated.events && validated.events.length > 0) setEventsList(validated.events);
              if (validated.categoriesIngres && validated.categoriesIngres.length > 0) {
                setCategoriesIngres(validated.categoriesIngres);
              }
              if (validated.categoriesDespesa && validated.categoriesDespesa.length > 0) {
                setCategoriesDespesa(validated.categoriesDespesa);
              }
              if (fbHandlesRef.current) {
                try {
                  await replaceCloudDataInBatches(
                    fbHandlesRef.current.db,
                    validated.movements,
                    validated.acts,
                    Boolean(validated.acts && validated.acts.length > 0)
                  );
                } catch (err) {
                  console.error(err);
                  showToast('Restaurat en local (error de xarxa al núvol)');
                  return;
                }
              }
              showToast(`Restaurats ${validated.movements.length} moviments correctament`);
            },
          });
        } catch {
          showToast('Error llegint el fitxer .json (si és un Excel/CSV, usa «Importar Excel»)');
        }
      };
      reader.readAsText(file);
    });
  };

  const handleRequestSyncOfficialExcel = () => {
    requireEditPermission(() => {
      setConfirmDialog({
        title: 'Substituir tota la base de dades pels 83 moviments oficials?',
        message:
          'ATENCIÓ: Aquesta acció sobreescriurà TOTS els moviments i actes actuals (en local i a Firebase) amb les 83 dades oficials inicials. Exporta una còpia .json abans si tens apunts nous.',
        confirmLabel: 'Sí, carregar 83 oficials',
        tone: 'danger',
        onConfirm: async () => {
          setMovements(INITIAL_MOVEMENTS);
          setActs(INITIAL_ACTS);
          setEventsList(INITIAL_EVENTS);
          if (fbHandlesRef.current) {
            try {
              await replaceCloudDataInBatches(
                fbHandlesRef.current.db,
                INITIAL_MOVEMENTS,
                INITIAL_ACTS,
                true
              );
              await syncListsDoc(fbHandlesRef.current.db, INITIAL_EVENTS, ['2026', '2025']);
              showToast('83 moviments oficials sincronitzats al Núvol!');
            } catch (err) {
              console.error('Error sincronitzant Excel oficial:', err);
              showToast('Actualitzat en local (revisa permisos de Firebase)');
            }
          } else {
            showToast('83 moviments oficials carregats correctament!');
          }
        },
      });
    });
  };

  const handleSaveCustomFirebase = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const extractKey = (key: string) => {
        const regex = new RegExp(`${key}\\s*:\\s*["']([^"']+)["']`);
        const match = rawFbConfigText.match(regex);
        return match ? match[1] : '';
      };
      const parsed: FirebaseConfig = {
        apiKey: extractKey('apiKey'),
        authDomain: extractKey('authDomain'),
        projectId: extractKey('projectId'),
        storageBucket: extractKey('storageBucket'),
        messagingSenderId: extractKey('messagingSenderId'),
        appId: extractKey('appId'),
      };
      if (!parsed.apiKey || !parsed.projectId) {
        showToast('Enganxa el bloc firebaseConfig complet (amb apiKey i projectId)');
        return;
      }
      writeStorageJson(STORAGE_KEY_FB_CUSTOM, parsed);
      setFbConfig(parsed);
      setShowCloudModal(false);
      showToast('Connectant amb Firebase en temps real...');
    } catch {
      showToast('No s’ha pogut llegir la configuració');
    }
  };

  const handleResetCustomFirebase = () => {
    try {
      localStorage.removeItem(STORAGE_KEY_FB_CUSTOM);
    } catch {
      // ignore
    }
    setFbConfig(getEnvFirebaseConfig());
    setShowCloudModal(false);
    showToast('Configuració Firebase per defecte restablerta');
  };

  const handlePrintActa = useCallback(() => {
    setActiveTab('informes');
    window.setTimeout(() => window.print(), 250);
  }, []);

  return (
    <div
      className={`min-h-dvh w-full relative overflow-x-hidden transition-colors duration-300 ${theme.bg} pb-24 md:pb-10`}
    >
      {/* Atmòsfera editorial superior i malla arquitectònica subtil (Obsidian Precision) */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden z-0 no-print"
        aria-hidden="true"
      >
        <div
          className={`absolute inset-x-0 top-0 h-[560px] ${
            darkMode ? 'ambient-aurora-dark' : 'ambient-aurora-light'
          }`}
        />
        {darkMode && <div className="hidden md:block absolute inset-0 obsidian-grid" />}
      </div>

      {/* Notificació flotant (Toast) amb acció Desfer (Undo) opcional */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-16 sm:top-20 right-3 sm:right-4 z-50 max-w-[calc(100vw-1.5rem)] flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm shadow-2xl animate-view-enter no-print specular-top ${
            darkMode
              ? 'bg-[#141D17] border-[#EAB308]/35 text-[#F4F6F3]'
              : 'bg-[#163020] border-[#163020] text-white'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#EAB308] shrink-0" />
          <span className="font-semibold truncate">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                const fn = toast.action?.onClick;
                dismissToast();
                void fn?.();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] text-[#0D130F] font-bold text-xs cursor-pointer shrink-0 transition"
            >
              <Undo2 className="w-3 h-3" />
              <span>{toast.action.label}</span>
            </button>
          )}
        </div>
      )}

      {/* Barra Superior */}
      <Header
        darkMode={darkMode}
        theme={theme}
        selectedYear={selectedYear}
        yearsList={effectiveYearsList}
        fbStatus={effectiveFbStatus}
        hasPinProtection={hasPinProtection}
        canEdit={canEdit}
        onSelectTab={setActiveTab}
        onOpenSpotlight={() => {
          setSpotlightQuery('');
          setShowSpotlightModal(true);
        }}
        onChangeYear={setSelectedYear}
        onAddYear={() => requireEditPermission(() => setShowYearModal(true))}
        onOpenCloud={() => setShowCloudModal(true)}
        onOpenPin={() => {
          setPinError('');
          setPinInput('');
          setNewPinInput('');
          setShowPinModal(true);
        }}
        onOpenReceiptCapture={() => requireEditPermission(() => setShowCaptureModal(true))}
        onNewMovement={() => openNewMovementModal()}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      {/* Cos Principal + Menú Flotant */}
      <div className="w-full px-3 sm:px-6 pt-5 flex gap-6 relative z-10 md:pl-24">
        <FloatingSidebar
          darkMode={darkMode}
          theme={theme}
          activeTab={activeTab}
          movementsCount={stats.count}
          actsCount={acts.length}
          pendingTotalCount={pendingTotalCount}
          canEdit={canEdit}
          onSelectTab={setActiveTab}
          onOpenBarClose={() => requireEditPermission(() => setShowBarCloseModal(true))}
          onOpenInstall={() => setShowInstallModal(true)}
        />

        <main className="flex-1 min-w-0 space-y-6">
          {activeTab === 'portada' && (
            <PortadaView
              darkMode={darkMode}
              theme={theme}
              selectedYear={selectedYear}
              stats={stats}
              actsWithTotals={actsWithTotals}
              sparklineSeries={sparklineSeries}
              liquidityRatio={liquidityRatio}
              copiedId={copiedId}
              onSelectTab={setActiveTab}
              onOpenBarClose={() => requireEditPermission(() => setShowBarCloseModal(true))}
              onOpenInstall={() => setShowInstallModal(true)}
              onOpenMovementsBreakdown={openMovementsBreakdown}
              onSelectMovement={(m) => setSelectedMovementId(m.id)}
              onMarkReturned={handleMarkReturned}
              onMarkPaid={handleMarkPaid}
              onShareWhatsApp={handleShareRadarWhatsApp}
              onCopySummary={handleCopyRadarSummary}
            />
          )}

          {activeTab === 'control' && (
            <Suspense
              fallback={
                <div className={`rounded-3xl border p-12 text-center text-sm font-bold ${theme.card}`}>
                  Carregant gràfics del Centre de Control...
                </div>
              }
            >
              <ControlView
                darkMode={darkMode}
                theme={theme}
                selectedYear={selectedYear}
                stats={stats}
                monthlySeries={monthlySeries}
                cashflowSeries={cashflowSeries}
                categoryBreakdown={categoryBreakdown}
                yearComparison={yearComparison}
                onOpenKpiBreakdown={setActiveKpiBreakdown}
                onOpenBarClose={() => requireEditPermission(() => setShowBarCloseModal(true))}
                onShareWhatsApp={handleShareRadarWhatsApp}
                onDrilldownMovements={openMovementsBreakdown}
              />
            </Suspense>
          )}

          {activeTab === 'moviments' && (
            <MovementsView
              darkMode={darkMode}
              theme={theme}
              selectedYear={selectedYear}
              totalYearCount={yearFilteredMovements.length}
              sortedMovements={sortedMovementsList}
              filteredSummary={filteredMovementsSummary}
              searchQuery={searchQuery}
              activeFilters={activeFilters}
              hasActiveFilters={hasActiveMovFilters}
              sortColumn={sortColumn}
              sortDirection={sortDirection}
              acts={acts}
              eventsList={effectiveEventsList}
              allCategories={allCategories}
              onChangeSearch={setSearchQuery}
              onUpdateFilter={updateFilter}
              onResetFilters={resetAllFilters}
              onSortColumn={handleSortColumn}
              onToggleSortDirection={() => setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              onSelectMovement={(m) => setSelectedMovementId(m.id)}
              onPreviewReceipt={setPreviewReceipt}
              onEditMovement={openEditMovementModal}
              onDeleteMovement={handleRequestDeleteMovement}
              onNewMovement={() => openNewMovementModal()}
              onImportSpreadsheet={handleImportSpreadsheet}
              onExportCsv={handleExportCSV}
              onBatchSettle={handleBatchSettle}
            />
          )}

          {activeTab === 'actes' && (
            <ActsView
              darkMode={darkMode}
              theme={theme}
              actsWithTotals={actsWithTotals}
              onOpenBarClose={() => requireEditPermission(() => setShowBarCloseModal(true))}
              onNewAct={openNewActModal}
              onEditAct={openEditActModal}
              onDeleteAct={handleRequestDeleteAct}
              onOpenMovementsForAct={openMovementsBreakdown}
              onNewMovementForAct={(actName) => openNewMovementModal({ act: actName })}
            />
          )}

          {activeTab === 'pendents' && (
            <PendingView
              theme={theme}
              stats={stats}
              onSelectMovement={(m) => setSelectedMovementId(m.id)}
              onMarkReturned={handleMarkReturned}
              onMarkPaid={handleMarkPaid}
              onShareWhatsApp={handleShareRadarWhatsApp}
            />
          )}

          {activeTab === 'informes' && (
            <ReportsView
              darkMode={darkMode}
              theme={theme}
              selectedYear={selectedYear}
              stats={stats}
              actsWithTotals={actsWithTotals}
              monthlySeries={monthlySeries}
              categoryBreakdown={categoryBreakdown}
              fbStatus={effectiveFbStatus}
              onShareWhatsApp={handleShareRadarWhatsApp}
              onExportJson={handleExportJSON}
              onImportJson={handleImportJSON}
              onImportSpreadsheet={handleImportSpreadsheet}
              onSyncOfficialData={handleRequestSyncOfficialExcel}
              onOpenCloud={() => setShowCloudModal(true)}
            />
          )}
        </main>
      </div>

      {/* Barra Inferior Mòbil */}
      <MobileBottomNav
        theme={theme}
        activeTab={activeTab}
        pendingTotalCount={pendingTotalCount}
        onSelectTab={setActiveTab}
      />

      {/* Modals */}
      <KpiBreakdownModal
        data={activeKpiData}
        theme={theme}
        onClose={() => setActiveKpiBreakdown(null)}
        onSelectMovement={(m) => setSelectedMovementId(m.id)}
        onOpenMovements={openMovementsBreakdown}
      />

      <MovementDetailModal
        movement={selectedMovement}
        darkMode={darkMode}
        theme={theme}
        positionLabel={
          selectedMovementIndex >= 0
            ? `${selectedMovementIndex + 1} / ${sortedMovementsList.length}`
            : undefined
        }
        canPrev={selectedMovementIndex > 0}
        canNext={
          selectedMovementIndex >= 0 && selectedMovementIndex < sortedMovementsList.length - 1
        }
        onPrev={() => {
          if (selectedMovementIndex > 0) {
            setSelectedMovementId(sortedMovementsList[selectedMovementIndex - 1].id);
          }
        }}
        onNext={() => {
          if (
            selectedMovementIndex >= 0 &&
            selectedMovementIndex < sortedMovementsList.length - 1
          ) {
            setSelectedMovementId(sortedMovementsList[selectedMovementIndex + 1].id);
          }
        }}
        onClose={() => setSelectedMovementId(null)}
        onOpenInLedger={openMovementsBreakdown}
        onEdit={openEditMovementModal}
        onMarkReturned={handleMarkReturned}
        onMarkPaid={handleMarkPaid}
        onPreviewReceipt={setPreviewReceipt}
      />

      <SpotlightModal
        open={showSpotlightModal}
        query={spotlightQuery}
        theme={theme}
        actsWithTotals={actsWithTotals}
        movements={movements}
        onChangeQuery={setSpotlightQuery}
        onClose={() => setShowSpotlightModal(false)}
        onNewMovement={() => openNewMovementModal()}
        onOpenBarClose={() => requireEditPermission(() => setShowBarCloseModal(true))}
        onOpenReceiptCapture={() => requireEditPermission(() => setShowCaptureModal(true))}
        onSelectTab={setActiveTab}
        onPrintActa={handlePrintActa}
        onOpenActMovements={openMovementsBreakdown}
        onSelectMovement={(m) => setSelectedMovementId(m.id)}
      />

      <BarCloseModal
        open={showBarCloseModal}
        form={barCloseForm}
        calc={barCloseCalc}
        acts={acts}
        theme={theme}
        onChangeForm={setBarCloseForm}
        onSubmit={handleConfirmBarClose}
        onClose={() => setShowBarCloseModal(false)}
      />

      <MovementFormModal
        open={showMovementModal}
        editingMovement={editingMovement}
        form={formMov}
        acts={acts}
        eventsList={effectiveEventsList}
        categoriesIngres={effectiveCategoriesIngres}
        categoriesDespesa={effectiveCategoriesDespesa}
        uploadingReceipt={uploadingReceipt}
        darkMode={darkMode}
        theme={theme}
        onChangeForm={setFormMov}
        onQuickCreateAct={handleQuickCreateInlineAct}
        onQuickCreateEvent={handleQuickCreateInlineEvent}
        onQuickCreateCategory={handleQuickCreateInlineCategory}
        onReceiptFileChange={handleReceiptFileChange}
        onPreviewReceipt={(concept, receiptImage) => setPreviewReceipt({ concept, receiptImage })}
        onSubmit={handleSaveMovement}
        onClose={() => setShowMovementModal(false)}
      />

      <ActFormModal
        open={showActModal}
        editingAct={editingAct}
        form={formAct}
        theme={theme}
        onChangeForm={setFormAct}
        onSubmit={handleSaveAct}
        onClose={() => setShowActModal(false)}
      />

      <YearModal
        open={showYearModal}
        value={newYearInput}
        theme={theme}
        onChange={setNewYearInput}
        onSubmit={handleAddYear}
        onClose={() => setShowYearModal(false)}
      />

      <PinModal
        open={showPinModal}
        hasPinProtection={hasPinProtection}
        isUnlocked={isUnlocked}
        pinInput={pinInput}
        newPinInput={newPinInput}
        pinError={pinError}
        cooldownSec={cooldownSec}
        theme={theme}
        onChangePinInput={setPinInput}
        onChangeNewPinInput={setNewPinInput}
        onVerifyPin={handleVerifyPin}
        onSaveNewPin={handleSaveNewPin}
        onRemovePin={handleRemovePin}
        onClose={() => setShowPinModal(false)}
      />

      <CloudModal
        open={showCloudModal}
        fbConfig={fbConfig}
        fbStatus={effectiveFbStatus}
        fbErrorMsg={fbErrorMsg}
        hasCustomConfig={hasCustomFirebaseConfig()}
        rawFbConfigText={rawFbConfigText}
        theme={theme}
        onChangeRawConfig={setRawFbConfigText}
        onSaveCustomConfig={handleSaveCustomFirebase}
        onResetCustomConfig={handleResetCustomFirebase}
        onSyncOfficialData={handleRequestSyncOfficialExcel}
        onClose={() => setShowCloudModal(false)}
      />

      <CaptureReceiptModal
        open={showCaptureModal}
        loading={captureLoading}
        ocrEnabled={ocrEnabled}
        ocrProgress={ocrProgress}
        theme={theme}
        onToggleOcr={setOcrEnabled}
        onFileUpload={handleCaptureReceiptUpload}
        onClose={() => setShowCaptureModal(false)}
      />

      <InstallPwaModal
        open={showInstallModal}
        canNativeInstall={canNativeInstall}
        isInstalled={isInstalled}
        onNativeInstall={async () => {
          const res = await promptInstall();
          if (res === 'accepted') {
            setShowInstallModal(false);
            showToast('Aplicació instal·lada correctament!');
          }
        }}
        theme={theme}
        onClose={() => setShowInstallModal(false)}
      />

      <ReceiptPreviewModal
        preview={previewReceipt}
        theme={theme}
        onClose={() => setPreviewReceipt(null)}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        onCancel={() => setConfirmDialog(null)}
        theme={theme}
      />
    </div>
  );
}
