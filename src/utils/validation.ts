import { DEFAULT_EVENT_LABEL } from '../constants/treasury';
import type { ActProject, Movement, MovementStatus, MovementType } from '../types/treasury';
import { roundMoney, todayIso } from './formatters';

/** Sanititza la cadena de cerca eliminant caràcters de control i espais sobrants */
export function sanitizeSearchQuery(raw: string): string {
  let cleaned = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    const ch = raw[i];
    if (code <= 31 || code === 127 || ch === '<' || ch === '>') continue;
    cleaned += ch;
  }
  return cleaned.replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * Valida que la URL o Data URI del tiquet sigui segura abans de renderitzar-la.
 * Bloqueja URLs protocol-relative (//evil.com), javascript:, svg+xml i http sense xifrar.
 */
export function isValidReceiptSrc(src?: string): boolean {
  if (!src || typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }
  // Permet rutes relatives locals segures (/assets/...) però mai //host
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Neutralitza cel·les contra CSV / Formula Injection (=, +, -, @, tab, CR)
 * i escapa les cometes dobles.
 */
export function sanitizeCsvCell(raw: unknown): string {
  const str = String(raw ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Calcula un hash SHA-256 en hexadecimal amb salt d'aplicació per no guardar el PIN en text pla */
export async function hashPin(pin: string, appSalt: string): Promise<string> {
  const payload = `${appSalt}:pin:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback determinista només per a entorns sense SubtleCrypto (tests o HTTP no segur)
  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

/** Normalitza i valida un moviment procedent de JSON extern o localStorage */
export function sanitizeMovement(raw: unknown, fallbackIndex: number): Movement | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const amount = roundMoney(Number(obj.amount));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const type: MovementType = obj.type === 'ingres' ? 'ingres' : 'despesa';
  const concept = String(obj.concept ?? '').trim().slice(0, 240);
  if (!concept) return null;

  const dateRaw = String(obj.date ?? '').trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : todayIso();

  const rawPendingReturn = type === 'despesa' && Boolean(obj.pendingReturn);
  // Evita l'estat incoherent (pendent pagar + pendent retornar simultanis)
  const status: MovementStatus =
    type === 'despesa' && !rawPendingReturn && obj.status === 'pendent' ? 'pendent' : 'pagat';

  const receiptRaw = typeof obj.receiptImage === 'string' ? obj.receiptImage.trim() : '';
  const receiptImage = isValidReceiptSrc(receiptRaw) ? receiptRaw : '';

  const idRaw = String(obj.id ?? '').trim();
  const id = idRaw || `MOV-${String(fallbackIndex + 1).padStart(3, '0')}`;

  return {
    id,
    date,
    type,
    concept,
    amount,
    category: String(obj.category ?? '').trim().slice(0, 80) || (type === 'ingres' ? 'Barres' : 'Altres'),
    act: String(obj.act ?? '').trim().slice(0, 120) || 'Gestió i Estructura Colla',
    esdeveniment: String(obj.esdeveniment ?? '').trim().slice(0, 120) || DEFAULT_EVENT_LABEL,
    paymentMethod: String(obj.paymentMethod ?? '').trim().slice(0, 80) || 'Transferència',
    status,
    pendingReturn: rawPendingReturn,
    member: String(obj.member ?? '').trim().slice(0, 100) || 'Tresoreria',
    notes: String(obj.notes ?? '').trim().slice(0, 600),
    receiptImage,
    ...(typeof obj.receiptStoragePath === 'string' && obj.receiptStoragePath.trim()
      ? { receiptStoragePath: obj.receiptStoragePath.trim() }
      : {}),
  };
}

export function sanitizeAct(raw: unknown, fallbackIndex: number): ActProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = String(obj.name ?? '').trim().slice(0, 120);
  if (!name) return null;
  const dateRaw = String(obj.date ?? '').trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : todayIso();
  const budget = Math.max(0, roundMoney(Number(obj.budget) || 0));
  const idRaw = String(obj.id ?? '').trim();
  return {
    id: idRaw || `act-${Date.now()}-${fallbackIndex}`,
    name,
    date,
    budget,
    status: obj.status === 'Tancat' ? 'Tancat' : 'Actiu',
    description: String(obj.description ?? '').trim().slice(0, 400),
  };
}

export interface ValidatedBackup {
  movements: Movement[];
  acts?: ActProject[];
  events?: string[];
  categoriesIngres?: string[];
  categoriesDespesa?: string[];
}

export function validateBackupPayload(raw: unknown): ValidatedBackup | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.movements)) return null;

  const seenIds = new Set<string>();
  const movements: Movement[] = [];
  obj.movements.forEach((item, idx) => {
    const clean = sanitizeMovement(item, idx);
    if (!clean) return;
    let finalId = clean.id;
    while (seenIds.has(finalId)) {
      finalId = `${clean.id}-${idx + 1}`;
    }
    seenIds.add(finalId);
    movements.push({ ...clean, id: finalId });
  });

  if (movements.length === 0) return null;

  const acts = Array.isArray(obj.acts)
    ? obj.acts
        .map((a, idx) => sanitizeAct(a, idx))
        .filter((a): a is ActProject => a !== null)
    : undefined;

  const sanitizeStringList = (val: unknown): string[] | undefined =>
    Array.isArray(val)
      ? Array.from(
          new Set(
            val
              .filter((item): item is string => typeof item === 'string')
              .map((item) => item.trim())
              .filter(Boolean)
          )
        )
      : undefined;

  const events = sanitizeStringList(obj.events);
  const categoriesIngres = sanitizeStringList(obj.categoriesIngres);
  const categoriesDespesa = sanitizeStringList(obj.categoriesDespesa);

  return { movements, acts, events, categoriesIngres, categoriesDespesa };
}
