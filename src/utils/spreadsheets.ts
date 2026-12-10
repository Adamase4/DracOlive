import { DEFAULT_EVENT_LABEL } from '../constants/treasury';
import type { Movement, MovementStatus, MovementType } from '../types/treasury';
import { roundMoney, todayIso } from './formatters';
import { sanitizeCsvCell } from './validation';

const MAX_SPREADSHEET_BYTES = 10 * 1024 * 1024; // 10 MB comprimit
const MAX_DECOMPRESSED_ENTRY_BYTES = 25 * 1024 * 1024; // 25 MB per full (anti Zip Bomb)
const MAX_ZIP_ENTRIES = 250;
const MAX_IMPORT_ROWS = 10000;

export const normalizeHeaderKey = (raw: string): string =>
  String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const parseSmartAmount = (raw: unknown): number => {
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
  if (Number.isNaN(num)) return 0;
  return isNeg ? -Math.abs(num) : num;
};

export const parseSmartDate = (raw: unknown): string => {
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
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
    }
  }
  // Format europeu DD/MM/YYYY, DD-MM-YYYY o DD/MM/YY
  const euMatch = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (euMatch) {
    const d = parseInt(euMatch[1], 10);
    const m = parseInt(euMatch[2], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const year = euMatch[3].length === 2 ? `20${euMatch[3]}` : euMatch[3];
      return `${year}-${euMatch[2].padStart(2, '0')}-${euMatch[1].padStart(2, '0')}`;
    }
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

async function readStreamTextWithLimit(stream: ReadableStream<Uint8Array>, maxBytes: number): Promise<string> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error('El fitxer Excel supera el límit segur de descompressió (25 MB).');
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8').decode(merged);
}

/** Llegeix totes les fulles d'un fitxer Excel (.xlsx) sense dependències externes i amb protecció anti Zip Bomb */
export const extractSheetsFromXlsx = async (buffer: ArrayBuffer): Promise<string[][][]> => {
  if (buffer.byteLength > MAX_SPREADSHEET_BYTES) {
    throw new Error('El fitxer supera el límit màxim de 10 MB.');
  }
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
  if (cdCount > MAX_ZIP_ENTRIES) {
    throw new Error('El fitxer Excel conté massa entrades internes.');
  }

  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map<string, { method: number; compSize: number; uncompSize: number; localOffset: number }>();

  for (let i = 0; i < cdCount; i++) {
    if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const uncompSize = view.getUint32(cdOffset + 24, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localOffset = view.getUint32(cdOffset + 42, true);
    const name = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    entries.set(name, { method, compSize, uncompSize, localOffset });
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  const readZipText = async (path: string): Promise<string | null> => {
    const entry = entries.get(path);
    if (!entry) return null;
    if (entry.uncompSize > MAX_DECOMPRESSED_ENTRY_BYTES) {
      throw new Error('El full d’Excel és massa gran per processar-lo de manera segura.');
    }
    const lh = entry.localOffset;
    if (lh + 30 > bytes.length || view.getUint32(lh, true) !== 0x04034b50) return null;
    const lhNameLen = view.getUint16(lh + 26, true);
    const lhExtraLen = view.getUint16(lh + 28, true);
    const dataStart = lh + 30 + lhNameLen + lhExtraLen;
    if (dataStart + entry.compSize > bytes.length) return null;
    const rawSlice = bytes.subarray(dataStart, dataStart + entry.compSize);
    if (entry.method === 0) return decoder.decode(rawSlice);
    if (entry.method === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Aquest navegador no suporta .xlsx directe. Desa el fitxer com a CSV.');
      }
      const stream = new Blob([rawSlice]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await readStreamTextWithLimit(stream, MAX_DECOMPRESSED_ENTRY_BYTES);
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
    const rowNodes = Array.from(docXml.getElementsByTagNameNS('*', 'row')).slice(0, MAX_IMPORT_ROWS);
    const rows: string[][] = [];
    rowNodes.forEach((rowNode) => {
      const cells: string[] = [];
      const cNodes = Array.from(rowNode.getElementsByTagNameNS('*', 'c'));
      cNodes.forEach((cNode) => {
        const ref = cNode.getAttribute('r') || '';
        const colIdx = ref ? colLettersToIndex(ref) : cells.length;
        if (colIdx > 200) return; // evita columnes fantasma gegants
        const cellType = cNode.getAttribute('t') || '';
        let val = '';
        if (cellType === 's') {
          const vNode = cNode.getElementsByTagNameNS('*', 'v')[0];
          const idx = parseInt(vNode?.textContent || '', 10);
          val = !Number.isNaN(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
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
export const extractRowsFromCsv = (buffer: ArrayBuffer): string[][] => {
  if (buffer.byteLength > MAX_SPREADSHEET_BYTES) {
    throw new Error('El fitxer CSV supera el límit màxim de 10 MB.');
  }
  let raw = new TextDecoder('utf-8').decode(buffer);
  if (raw.includes('\uFFFD')) {
    try {
      raw = new TextDecoder('windows-1252').decode(buffer);
    } catch {
      // manté UTF-8 si el navegador no suporta windows-1252
    }
  }
  raw = raw.replace(/^\uFEFF/, '');
  const lines = raw
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .slice(0, MAX_IMPORT_ROWS);
  if (lines.length === 0) return [];

  const sample = lines.slice(0, 5).join('\n');
  const countChar = (ch: string) =>
    (sample.match(new RegExp(ch === '\t' ? '\t' : `\\${ch}`, 'g')) || []).length;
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

const safeCell = (row: string[], idx: number): string =>
  idx >= 0 && idx < row.length ? String(row[idx] ?? '').trim() : '';

/** Mapeja automàticament qualsevol taula Excel/CSV a l'estructura de Moviments */
export const mapRowsToMovements = (rows: string[][]): Movement[] => {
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
  const fallbackDate = todayIso();

  for (let r = bestHeaderIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every((c) => !String(c || '').trim())) continue;

    const rawConcept = safeCell(row, conceptIdx);
    if (/^(total|subtotal|saldo|balanc|balanç|resum|suma)\b/i.test(rawConcept)) continue;

    let type: MovementType = 'despesa';
    let amount = 0;

    if (incomeIdx >= 0 || expenseIdx >= 0) {
      const incVal = incomeIdx >= 0 ? Math.abs(parseSmartAmount(safeCell(row, incomeIdx))) : 0;
      const expVal = expenseIdx >= 0 ? Math.abs(parseSmartAmount(safeCell(row, expenseIdx))) : 0;
      if (incVal > 0 && expVal === 0) {
        type = 'ingres';
        amount = incVal;
      } else if (expVal > 0) {
        type = 'despesa';
        amount = expVal;
      } else if (amountIdx >= 0) {
        const signed = parseSmartAmount(safeCell(row, amountIdx));
        if (signed === 0) continue;
        type = signed >= 0 ? 'ingres' : 'despesa';
        amount = Math.abs(signed);
      } else {
        continue;
      }
    } else if (amountIdx >= 0) {
      const signed = parseSmartAmount(safeCell(row, amountIdx));
      if (signed === 0) continue;
      const typeCell = safeCell(row, typeIdx);
      if (typeCell) {
        const tNorm = normalizeHeaderKey(typeCell);
        if (tNorm.includes('ingr') || tNorm.includes('entr') || typeCell.trim() === '+' || tNorm === 'i') {
          type = 'ingres';
        } else if (tNorm.includes('desp') || tNorm.includes('gast') || tNorm.includes('sort') || typeCell.trim() === '-' || tNorm === 'd') {
          type = 'despesa';
        } else {
          type = signed >= 0 ? 'ingres' : 'despesa';
        }
      } else {
        type = signed >= 0 ? 'ingres' : 'despesa';
      }
      amount = Math.abs(signed);
    } else {
      const numericCell = row.find((c) => /[0-9]/.test(c) && !parseSmartDate(c) && parseSmartAmount(c) !== 0);
      if (!numericCell) continue;
      const signed = parseSmartAmount(numericCell);
      type = signed >= 0 ? 'ingres' : 'despesa';
      amount = Math.abs(signed);
    }

    if (amount <= 0) continue;

    const parsedDate = parseSmartDate(safeCell(row, dateIdx));
    const date = parsedDate || row.map(parseSmartDate).find(Boolean) || fallbackDate;
    const category = safeCell(row, categoryIdx) || (type === 'ingres' ? 'Barres' : 'Altres');
    const act = safeCell(row, actIdx) || 'Gestió i Estructura Colla';
    const esdeveniment = safeCell(row, eventIdx) || DEFAULT_EVENT_LABEL;
    const paymentMethod = safeCell(row, methodIdx) || 'Transferència';
    const returnNorm = normalizeHeaderKey(safeCell(row, returnIdx));
    const pendingReturn =
      type === 'despesa' &&
      (returnNorm === 'si' ||
        returnNorm === 'true' ||
        returnNorm === '1' ||
        returnNorm.includes('pend') ||
        returnNorm.includes('retorn'));
    const statusNorm = normalizeHeaderKey(safeCell(row, statusIdx));
    // Evita estat incoherent: si és avançat per membre (pendingReturn), l'estat davant proveïdor és pagat
    const status: MovementStatus =
      type === 'despesa' && !pendingReturn && statusNorm.includes('pend') ? 'pendent' : 'pagat';
    const member = safeCell(row, memberIdx) || 'Tresoreria';
    const notes = safeCell(row, notesIdx);
    const concept = rawConcept || category || act || `Moviment ${imported.length + 1}`;
    const rawId = safeCell(row, idIdx);
    const id = rawId || `MOV-${String(imported.length + 1).padStart(3, '0')}`;

    imported.push({
      id,
      date,
      type,
      concept,
      amount: roundMoney(amount),
      category,
      act,
      esdeveniment,
      paymentMethod,
      status,
      pendingReturn,
      member,
      notes,
      receiptImage: '',
    });
  }

  return imported;
};

/** Genera un CSV amb BOM UTF-8 i cel·les protegides contra Formula Injection */
export const buildCsvContent = (movements: Movement[]): string => {
  const headers = [
    'Data',
    'Tipus',
    'Concepte',
    'Import',
    'Categoria',
    'Acte',
    'Esdeveniment',
    'MetodePagament',
    'Estat',
    'PendentRetorn',
    'Membre',
    'Notes',
  ];
  const rows = movements.map((m) =>
    [
      sanitizeCsvCell(m.date),
      sanitizeCsvCell(m.type),
      sanitizeCsvCell(m.concept),
      String(m.amount).replace('.', ','),
      sanitizeCsvCell(m.category),
      sanitizeCsvCell(m.act),
      sanitizeCsvCell(m.esdeveniment || DEFAULT_EVENT_LABEL),
      sanitizeCsvCell(m.paymentMethod),
      sanitizeCsvCell(m.status),
      m.pendingReturn ? 'SI' : 'NO',
      sanitizeCsvCell(m.member),
      sanitizeCsvCell(m.notes || ''),
    ].join(';')
  );
  return '\uFEFF' + [headers.join(';'), ...rows].join('\n');
};
