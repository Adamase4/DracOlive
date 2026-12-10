import type { Movement } from '../types/treasury';

export function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorageJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Desa els moviments a localStorage. Si excedeix la quota del navegador (~5 MB)
 * a causa de fotos Base64, reintenta desant els registres sense les imatges data:URI
 * per no perdre mai la comptabilitat offline.
 */
export function writeMovementsStorageSafe(key: string, movements: Movement[]): { saved: boolean; strippedReceipts: boolean } {
  if (writeStorageJson(key, movements)) {
    return { saved: true, strippedReceipts: false };
  }
  const compact = movements.map((m) =>
    m.receiptImage && m.receiptImage.startsWith('data:')
      ? { ...m, receiptImage: '' }
      : m
  );
  const saved = writeStorageJson(key, compact);
  return { saved, strippedReceipts: saved };
}
