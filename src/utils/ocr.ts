import { parseSmartAmount, parseSmartDate } from './spreadsheets';

export interface ParsedReceiptOcr {
  rawText: string;
  amount: string;
  date: string;
  concept: string;
  suggestedCategory?: string;
}

const CATEGORY_HINTS: Array<{ pattern: RegExp; category: string }> = [
  { pattern: /(pirot|petard|carretill|sortidor|traca)/i, category: 'Pirotècnia' },
  { pattern: /(cerves|begud|refresc|gel|supermercat|mercadona|bonpreu|consum|vermut|barra|bar\b)/i, category: 'Barres' },
  { pattern: /(gasoil|benzina|repsol|cepsa|galp|peatge|furgo|lloguer|transport)/i, category: 'Transport' },
  { pattern: /(ferreter|cargol|pintura|cinta|leroy|bauhaus|material|bricol)/i, category: 'Material' },
  { pattern: /(sopar|dinar|entrep|forn|fleca|restaurant|pizzer|menjar|aigua)/i, category: 'Dietes i Colles' },
  { pattern: /(farmaci|extintor|ambul|seguretat)/i, category: 'Seguretat' },
];

/**
 * Extreu import total, data, concepte i categoria suggerida a partir de text OCR en brut.
 */
export function parseReceiptOcrText(rawText: string): ParsedReceiptOcr {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2);

  // 1. Buscar import prioritzant línies amb TOTAL / IMPORT / A PAGAR / EUR
  let bestAmount = 0;
  const totalRegex = /(total|import|pagar|eur|€)[^0-9]*([0-9]{1,5}[.,][0-9]{2})/i;
  for (const line of lines) {
    const match = line.match(totalRegex);
    if (match) {
      const val = Math.abs(parseSmartAmount(match[2]));
      if (val > bestAmount && val < 100000) bestAmount = val;
    }
  }

  // Fallback: import decimal més gran del tiquet (excloent codis postals o números llargs)
  if (bestAmount === 0) {
    const priceMatches = rawText.match(/\b\d{1,4}[.,]\d{2}\b/g) || [];
    for (const token of priceMatches) {
      const val = Math.abs(parseSmartAmount(token));
      if (val > bestAmount && val < 50000) bestAmount = val;
    }
  }

  // 2. Buscar data en format DD/MM/YYYY, DD-MM-YYYY o YYYY-MM-DD
  let detectedDate = '';
  const dateCandidates = rawText.match(/\b(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})\b/g) || [];
  for (const cand of dateCandidates) {
    const parsed = parseSmartDate(cand);
    if (parsed && parsed >= '2020-01-01' && parsed <= '2035-12-31') {
      detectedDate = parsed;
      break;
    }
  }

  // 3. Buscar nom del proveïdor (primera línia llegible amb lletres que no sigui CIF/NIF/Factura)
  const merchantLine = lines.find(
    (l) =>
      /[A-Za-zÀ-ÿ]{3,}/.test(l) &&
      !/^(nif|cif|tel|telf|factura|tiquet|ticket|data|fecha|hora|iva|total|subtotal|caixa)/i.test(l)
  );
  const concept = merchantLine ? `Tiquet ${merchantLine.slice(0, 60)}` : '';

  // 4. Categoria suggerida
  let suggestedCategory: string | undefined;
  for (const hint of CATEGORY_HINTS) {
    if (hint.pattern.test(rawText)) {
      suggestedCategory = hint.category;
      break;
    }
  }

  return {
    rawText,
    amount: bestAmount > 0 ? bestAmount.toFixed(2).replace('.', ',') : '',
    date: detectedDate,
    concept,
    suggestedCategory,
  };
}

/**
 * Executa OCR real al navegador carregant tesseract.js sota demanda (0 KB al bundle inicial).
 */
export async function runReceiptOcr(
  image: Blob | string,
  onProgress?: (percent: number) => void
): Promise<ParsedReceiptOcr> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('spa', 1, {
    logger: (info) => {
      if (info.status === 'recognizing text' && typeof info.progress === 'number') {
        onProgress?.(Math.round(info.progress * 100));
      }
    },
  });
  try {
    const { data } = await worker.recognize(image);
    return parseReceiptOcrText(data.text || '');
  } finally {
    await worker.terminate();
  }
}
