import { describe, expect, it } from 'vitest';
import { parseReceiptOcrText } from '../ocr';

describe('parseReceiptOcrText', () => {
  it('extrae total, fecha, proveedor y categoría sugerida de un tiquet realista', () => {
    const sample = [
      'SUPERMERCAT BONPREU S.A.',
      'NIF: A08123456',
      'Data: 14/06/2026 19:42',
      'Cervesa llauna x24      18,40',
      'Gel 10kg                 5,60',
      'SUBTOTAL                24,00',
      'TOTAL A PAGAR EUR       24,00',
    ].join('\n');

    const parsed = parseReceiptOcrText(sample);
    expect(parsed.amount).toBe('24,00');
    expect(parsed.date).toBe('2026-06-14');
    expect(parsed.concept).toBe('Tiquet SUPERMERCAT BONPREU S.A.');
    expect(parsed.suggestedCategory).toBe('Barres');
  });

  it('usa el importe decimal máximo como fallback si no aparece la palabra TOTAL', () => {
    const sample = [
      'FERRETERIA EL CLAU',
      '2026-09-02',
      'Cargols M8 12.50',
      'Pintura ignífuga 48.90',
    ].join('\n');

    const parsed = parseReceiptOcrText(sample);
    expect(parsed.amount).toBe('48,90');
    expect(parsed.date).toBe('2026-09-02');
    expect(parsed.concept).toBe('Tiquet FERRETERIA EL CLAU');
    expect(parsed.suggestedCategory).toBe('Material');
  });

  it('devuelve campos vacíos si el texto OCR está vacío', () => {
    const parsed = parseReceiptOcrText('   ');
    expect(parsed.amount).toBe('');
    expect(parsed.date).toBe('');
    expect(parsed.concept).toBe('');
    expect(parsed.suggestedCategory).toBeUndefined();
  });
});
