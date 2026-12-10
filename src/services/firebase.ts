import { deleteApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, type Auth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  onSnapshot,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';
import { APP_ID, STORAGE_KEY_FB_CUSTOM } from '../constants/treasury';
import type { ActProject, FirebaseConfig, Movement } from '../types/treasury';
import { sanitizeAct, sanitizeMovement } from '../utils/validation';

export function getEnvFirebaseConfig(): FirebaseConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '';
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '';
  if (!apiKey || !projectId) return null;
  return {
    apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
  };
}

/**
 * Prioritza la configuració personalitzada desada explícitament a localStorage;
 * si no n'hi ha, usa les variables d'entorn VITE_FIREBASE_*.
 */
export function getActiveFirebaseConfig(): FirebaseConfig | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_FB_CUSTOM);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<FirebaseConfig>;
      if (parsed && parsed.apiKey && parsed.projectId) {
        return {
          apiKey: parsed.apiKey,
          authDomain: parsed.authDomain || '',
          projectId: parsed.projectId,
          storageBucket: parsed.storageBucket || '',
          messagingSenderId: parsed.messagingSenderId || '',
          appId: parsed.appId || '',
        };
      }
    }
  } catch {
    // ignore malformed localStorage
  }
  return getEnvFirebaseConfig();
}

export function hasCustomFirebaseConfig(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY_FB_CUSTOM));
  } catch {
    return false;
  }
}

export interface FirebaseHandles {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage | null;
}

export async function initFirebaseSession(config: FirebaseConfig): Promise<FirebaseHandles> {
  const appName = `tresor-drac-${config.projectId}`;
  const existing = getApps().find((a) => a.name === appName);
  let app: FirebaseApp;
  if (existing) {
    const sameKey = existing.options.apiKey === config.apiKey;
    if (sameKey) {
      app = existing;
    } else {
      await deleteApp(existing);
      app = initializeApp(config, appName);
    }
  } else {
    app = initializeApp(config, appName);
  }
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = config.storageBucket ? getStorage(app) : null;
  return { app, auth, db, storage };
}

export interface CloudSubscriptionCallbacks {
  onStatus: (status: 'connecting' | 'synced' | 'error', errorMsg?: string) => void;
  onMovements: (movements: Movement[]) => void;
  onActs: (acts: ActProject[]) => void;
  onSecurity: (pinData: { pinHash: string; legacyPin: string }) => void;
  onLists: (lists: {
    events?: string[];
    years?: string[];
    categoriesIngres?: string[];
    categoriesDespesa?: string[];
  }) => void;
  onSeedNeeded: (db: Firestore) => Promise<void>;
}

/**
 * Connecta a Firebase i subscriu tots els listeners amb neteja segura (sense fugues ni duplicats en StrictMode).
 */
export function subscribeToCloud(
  config: FirebaseConfig,
  callbacks: CloudSubscriptionCallbacks,
  onReady: (handles: FirebaseHandles) => void
): () => void {
  let cancelled = false;
  let unsubAuth: (() => void) | null = null;
  let unsubMovs: (() => void) | null = null;
  let unsubActs: (() => void) | null = null;
  let unsubSec: (() => void) | null = null;
  let unsubLists: (() => void) | null = null;
  let seeded = false;

  const cleanupSnapshots = () => {
    unsubMovs?.();
    unsubActs?.();
    unsubSec?.();
    unsubLists?.();
    unsubMovs = null;
    unsubActs = null;
    unsubSec = null;
    unsubLists = null;
  };

  void (async () => {
    try {
      callbacks.onStatus('connecting', '');
      const handles = await initFirebaseSession(config);
      if (cancelled) return;
      onReady(handles);

      await signInAnonymously(handles.auth);
      if (cancelled) return;

      unsubAuth = onAuthStateChanged(handles.auth, (user) => {
        if (cancelled || !user) return;
        cleanupSnapshots();

        const movCol = collection(handles.db, 'artifacts', APP_ID, 'public', 'data', 'movements');
        unsubMovs = onSnapshot(
          movCol,
          async (snap) => {
            if (cancelled) return;
            if (snap.empty && !seeded) {
              seeded = true;
              try {
                await callbacks.onSeedNeeded(handles.db);
              } catch (err) {
                console.error('Error sembrant dades inicials:', err);
              }
            } else if (!snap.empty) {
              const cloudMovs = snap.docs
                .map((d, idx) => sanitizeMovement({ ...d.data(), id: d.id }, idx))
                .filter((m): m is Movement => m !== null)
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
              callbacks.onMovements(cloudMovs);
            }
            callbacks.onStatus('synced', '');
          },
          (err) => {
            if (cancelled) return;
            console.error('Firestore movs error:', err);
            callbacks.onStatus('error', err.message || 'Error de permisos a Firestore');
          }
        );

        const actsCol = collection(handles.db, 'artifacts', APP_ID, 'public', 'data', 'acts');
        unsubActs = onSnapshot(
          actsCol,
          (snap) => {
            if (cancelled || snap.empty) return;
            const cloudActs = snap.docs
              .map((d, idx) => sanitizeAct({ ...d.data(), id: d.id }, idx))
              .filter((a): a is ActProject => a !== null)
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            callbacks.onActs(cloudActs);
          },
          (err) => console.error('Firestore acts error:', err)
        );

        const secDoc = doc(handles.db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'security');
        unsubSec = onSnapshot(
          secDoc,
          (snap) => {
            if (cancelled) return;
            if (snap.exists()) {
              const data = snap.data();
              callbacks.onSecurity({
                pinHash: typeof data?.pinHash === 'string' ? data.pinHash : '',
                legacyPin: typeof data?.pin === 'string' ? data.pin : '',
              });
            } else {
              callbacks.onSecurity({ pinHash: '', legacyPin: '' });
            }
          },
          (err) => console.error('Firestore security error:', err)
        );

        const listsDoc = doc(handles.db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'lists');
        unsubLists = onSnapshot(
          listsDoc,
          (snap) => {
            if (cancelled || !snap.exists()) return;
            const data = snap.data();
            callbacks.onLists({
              events: Array.isArray(data?.events) ? (data.events as string[]) : undefined,
              years: Array.isArray(data?.years) ? (data.years as string[]) : undefined,
              categoriesIngres: Array.isArray(data?.categoriesIngres)
                ? (data.categoriesIngres as string[])
                : undefined,
              categoriesDespesa: Array.isArray(data?.categoriesDespesa)
                ? (data.categoriesDespesa as string[])
                : undefined,
            });
          },
          (err) => console.error('Firestore lists error:', err)
        );
      });
    } catch (err: unknown) {
      if (cancelled) return;
      console.error('Error inicialitzant Firebase:', err);
      const message = err instanceof Error ? err.message : 'Error connectant amb Firebase';
      callbacks.onStatus('error', message);
    }
  })();

  return () => {
    cancelled = true;
    unsubAuth?.();
    cleanupSnapshots();
  };
}

export async function saveMovementDoc(db: Firestore, mov: Movement): Promise<void> {
  await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'movements', mov.id), mov);
}

export async function deleteMovementDoc(db: Firestore, id: string): Promise<void> {
  await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'movements', id));
}

export async function saveActDoc(db: Firestore, act: ActProject): Promise<void> {
  await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'acts', act.id), act);
}

export async function deleteActDoc(db: Firestore, actId: string): Promise<void> {
  await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'acts', actId));
}

/** Actualitza en lot tots els moviments afectats quan es reanomena un acte */
export async function renameActAndMovementsInCloud(
  db: Firestore,
  act: ActProject,
  affectedMovements: Movement[]
): Promise<void> {
  const CHUNK = 400;
  const ops: Array<() => void> = [];
  let batch = writeBatch(db);
  let count = 0;

  const commitIfNeeded = async (force = false) => {
    if (count >= CHUNK || (force && count > 0)) {
      await batch.commit();
      batch = writeBatch(db);
      count = 0;
    }
  };

  batch.set(doc(db, 'artifacts', APP_ID, 'public', 'data', 'acts', act.id), act);
  count++;

  for (const mov of affectedMovements) {
    batch.set(doc(db, 'artifacts', APP_ID, 'public', 'data', 'movements', mov.id), {
      ...mov,
      act: act.name,
    });
    count++;
    await commitIfNeeded();
  }
  await commitIfNeeded(true);
  void ops;
}

export async function syncListsDoc(
  db: Firestore,
  events: string[],
  years: string[],
  categoriesIngres?: string[],
  categoriesDespesa?: string[]
): Promise<void> {
  await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'lists'), {
    events,
    years,
    ...(categoriesIngres ? { categoriesIngres } : {}),
    ...(categoriesDespesa ? { categoriesDespesa } : {}),
    updatedAt: new Date().toISOString(),
  });
}

export async function saveSecurityPinHash(db: Firestore, pinHash: string): Promise<void> {
  await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'security'), {
    pin: '',
    pinHash,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Substitueix moviments i actes en lots segurs: escriu primer les dades noves
 * i després elimina únicament els documents obsolets per evitar estats buits en cas d'error de xarxa.
 */
export async function replaceCloudDataInBatches(
  db: Firestore,
  newMovs: Movement[],
  newActs?: ActProject[],
  replaceActs = false
): Promise<void> {
  const movCol = collection(db, 'artifacts', APP_ID, 'public', 'data', 'movements');
  const existingMovSnap = await getDocs(movCol);
  const nextMovIds = new Set(newMovs.map((m) => m.id));

  type BatchOp = { kind: 'set'; ref: ReturnType<typeof doc>; data: unknown } | { kind: 'delete'; ref: ReturnType<typeof doc> };
  const ops: BatchOp[] = [];

  // 1. Escriu totes les dades noves primer
  for (const m of newMovs) {
    ops.push({
      kind: 'set',
      ref: doc(db, 'artifacts', APP_ID, 'public', 'data', 'movements', m.id),
      data: m,
    });
  }
  if (newActs && newActs.length > 0) {
    for (const a of newActs) {
      ops.push({
        kind: 'set',
        ref: doc(db, 'artifacts', APP_ID, 'public', 'data', 'acts', a.id),
        data: a,
      });
    }
  }

  // 2. Elimina únicament els documents que ja no existeixen
  existingMovSnap.docs.forEach((d) => {
    if (!nextMovIds.has(d.id)) {
      ops.push({ kind: 'delete', ref: d.ref });
    }
  });

  if (replaceActs && newActs) {
    const actsCol = collection(db, 'artifacts', APP_ID, 'public', 'data', 'acts');
    const existingActsSnap = await getDocs(actsCol);
    const nextActIds = new Set(newActs.map((a) => a.id));
    existingActsSnap.docs.forEach((d) => {
      if (!nextActIds.has(d.id)) {
        ops.push({ kind: 'delete', ref: d.ref });
      }
    });
  }

  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + CHUNK_SIZE)) {
      if (op.kind === 'delete') batch.delete(op.ref);
      else batch.set(op.ref, op.data);
    }
    await batch.commit();
  }
}

/**
 * Puja una foto de tiquet a Firebase Storage si està disponible i habilitat;
 * en cas contrari (offline o Storage no configurat), retorna el dataUrl comprimit com a fallback.
 */
export async function uploadReceiptWithFallback(
  storage: FirebaseStorage | null,
  blob: Blob,
  fallbackDataUrl: string
): Promise<{ receiptImage: string; receiptStoragePath?: string; storedInCloud: boolean }> {
  if (!storage) {
    return { receiptImage: fallbackDataUrl, storedInCloud: false };
  }
  const storagePath = `artifacts/${APP_ID}/receipts/receipt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
    const url = await getDownloadURL(storageRef);
    return { receiptImage: url, receiptStoragePath: storagePath, storedInCloud: true };
  } catch (err) {
    console.warn('Firebase Storage no disponible, usant fallback Base64 comprimit:', err);
    return { receiptImage: fallbackDataUrl, storedInCloud: false };
  }
}

export async function deleteReceiptFromStorage(
  storage: FirebaseStorage | null,
  storagePath?: string
): Promise<void> {
  if (!storage || !storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // ignore if already removed or permission missing
  }
}
