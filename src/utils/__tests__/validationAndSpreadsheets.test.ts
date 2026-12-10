import { describe, expect, it } from 'vitest';
import {
  buildCsvContent,
  extractRowsFromCsv,
  mapRowsToMovements,
  parseSmartAmount,
  parseSmartDate,
} from '../spreadsheets';
import {
  hashPin,
  isValidReceiptSrc,
  sanitizeCsvCell,
  validateBackupPayload,
} from '../validation';

describe('seguridad y validación', () => {
  it('valida isValidReceiptSrc bloqueando protocol-relative, http inseguro y svg', () => {
    expect(isValidReceiptSrc('https://firebasestorage.googleapis.com/v0/b/app/o/tiquet.jpg')).toBe(true);
    expect(isValidReceiptSrc('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toBe(true);
    expect(isValidReceiptSrc('/uploads/tiquet.png')).toBe(true);

    expect(isValidReceiptSrc('//evil.example.com/payload.png')).toBe(false);
    expect(isValidReceiptSrc('http://insecure.example.com/a.jpg')).toBe(false);
    expect(isValidReceiptSrc('javascript:alert(1)')).toBe(false);
    expect(isValidReceiptSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isValidReceiptSrc('/../secret.png')).toBe(false);
  });

  it('protege celdas CSV contra Formula Injection y escapa comillas', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(sanitizeCsvCell('+1+2')).toBe(`"'+1+2"`);
    expect(sanitizeCsvCell('-SUM(A1)')).toBe(`"'-SUM(A1)"`);
    expect(sanitizeCsvCell('@HYPERLINK("http://x")')).toBe(`"'@HYPERLINK(""http://x"")"`);
    expect(sanitizeCsvCell('Concepte "normal"')).toBe(`"Concepte ""normal"""`);

    const csv = buildCsvContent([
      {
        id: 'MOV-1',
        date: '2026-10-31',
        type: 'despesa',
        concept: '=1+1',
        amount: 25.5,
        category: 'Cat "A"',
        act: 'Acte',
        esdeveniment: 'Sense esdeveniment específic',
        paymentMethod: 'Mètode "B"',
        status: 'pagat',
        pendingReturn: false,
        member: 'Tresoreria',
        notes: '+nota',
      },
    ]);
    expect(csv).toContain(`"'=1+1"`);
    expect(csv).toContain(`"Cat ""A"""`);
    expect(csv).toContain(`"Mètode ""B"""`);
    expect(csv).toContain(`"'+nota"`);
  });

  it('valida backups JSON descartando registros inválidos y recibos inseguros', () => {
    const validated = validateBackupPayload({
      movements: [
        {
          id: 'M1',
          date: '2026-10-10',
          type: 'despesa',
          concept: 'Vàlid',
          amount: 50,
          receiptImage: '//evil.com/x.png',
        },
        {
          id: 'M1', // duplicado
          date: '2026-10-11',
          type: 'ingres',
          concept: 'Segon',
          amount: 20,
        },
        {
          id: 'BAD',
          concept: 'Import zero',
          amount: 0,
        },
      ],
    });
    expect(validated).not.toBeNull();
    expect(validated!.movements).toHaveLength(2);
    expect(validated!.movements[0].receiptImage).toBe('');
    expect(validated!.movements[0].id).not.toBe(validated!.movements[1].id);
  });

  it('genera hashes deterministas para el PIN', async () => {
    const h1 = await hashPin('1234', 'el-tresor-del-drac-v1');
    const h2 = await hashPin('1234', 'el-tresor-del-drac-v1');
    const h3 = await hashPin('4321', 'el-tresor-del-drac-v1');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain('1234');
  });
});

describe('spreadsheets parsing', () => {
  it('parsea importes europeos, americanos y negativos entre paréntesis', () => {
    expect(parseSmartAmount('1.250,50 €')).toBe(1250.5);
    expect(parseSmartAmount('(85,25)')).toBe(-85.25);
    expect(parseSmartAmount('1,250.75')).toBe(1250.75);
    expect(parseSmartAmount('-42,10')).toBe(-42.1);
  });

  it('parsea fechas ISO, europeas y series numéricas de Excel', () => {
    expect(parseSmartDate('2026-10-31')).toBe('2026-10-31');
    expect(parseSmartDate('31/10/2026')).toBe('2026-10-31');
    expect(parseSmartDate('46326')).toBe('2026-10-31');
    expect(parseSmartDate('no-es-data')).toBe('');
  });

  it('no falla con TypeError cuando hay filas más cortas que la cabecera', () => {
    const csv = [
      'Data;Concepte;Import;Categoria;Acte;Esdeveniment;MetodePagament;Estat;PendentRetorn;Membre;Notes',
      '31/10/2026;Pirotècnia;-500,00', // fila corta con solo 3 columnas!
      '31/10/2026;Total;-500,00', // fila resumen que debe ignorarse
    ].join('\n');
    const buffer = new TextEncoder().encode(csv).buffer;
    const rows = extractRowsFromCsv(buffer);
    const movements = mapRowsToMovements(rows);
    expect(movements).toHaveLength(1);
    expect(movements[0].concept).toBe('Pirotècnia');
    expect(movements[0].type).toBe('despesa');
    expect(movements[0].amount).toBe(500);
    expect(movements[0].date).toBe('2026-10-31');
  });
});
