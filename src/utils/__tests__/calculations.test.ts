import { describe, expect, it } from 'vitest';
import { INITIAL_ACTS, INITIAL_MOVEMENTS } from '../../constants/seedData';
import type { BarCloseFormState, Movement } from '../../types/treasury';
import {
  buildBarCloseMovements,
  computeActsWithTotals,
  computeBarClose,
  computeCashflowSeries,
  computeKpiBreakdown,
  computeMonthlySeries,
  computeTreasuryStats,
  computeYearComparison,
  filterMovements,
  sortMovements,
} from '../calculations';
import { DEFAULT_FILTERS } from '../../constants/treasury';

describe('computeTreasuryStats', () => {
  it('calcula correctamente ingresos, gastos, saldo, efectivo y banco', () => {
    const movs: Movement[] = [
      {
        id: '1',
        date: '2026-10-01',
        type: 'ingres',
        concept: 'Barra',
        amount: 1000,
        category: 'Barres',
        act: 'Acte 1',
        paymentMethod: 'Caixa Efectiu',
        status: 'pagat',
        pendingReturn: false,
        member: 'Tresoreria',
      },
      {
        id: '2',
        date: '2026-10-02',
        type: 'ingres',
        concept: 'Subvenció',
        amount: 500,
        category: 'Subvencions',
        act: 'Acte 1',
        paymentMethod: 'Transferència',
        status: 'pagat',
        pendingReturn: false,
        member: 'Tresoreria',
      },
      {
        id: '3',
        date: '2026-10-03',
        type: 'despesa',
        concept: 'Gel',
        amount: 120.5,
        category: 'Barres',
        act: 'Acte 1',
        paymentMethod: 'Caixa Efectiu',
        status: 'pagat',
        pendingReturn: false,
        member: 'Tresoreria',
      },
      {
        id: '4',
        date: '2026-10-04',
        type: 'despesa',
        concept: 'Factura pendent',
        amount: 200,
        category: 'Seguretat',
        act: 'Acte 1',
        paymentMethod: 'Transferència',
        status: 'pendent',
        pendingReturn: false,
        member: 'Tresoreria',
      },
      {
        id: '5',
        date: '2026-10-05',
        type: 'despesa',
        concept: 'Furgo avançada',
        amount: 80,
        category: 'Transport',
        act: 'Acte 1',
        paymentMethod: 'Avançat per membre',
        status: 'pagat',
        pendingReturn: true,
        member: 'Adán',
      },
    ];

    const stats = computeTreasuryStats(movs);
    expect(stats.ingressos).toBe(1500);
    expect(stats.despeses).toBe(400.5);
    expect(stats.saldo).toBe(1099.5);
    expect(stats.efectiu).toBe(879.5);
    expect(stats.banc).toBe(500);
    expect(stats.facturesPendentsTotal).toBe(200);
    expect(stats.retornsPendentsTotal).toBe(80);
  });

  it('evita el doble conteo si un movimiento heredado trae status=pendent y pendingReturn=true', () => {
    const movs: Movement[] = [
      {
        id: '1',
        date: '2026-10-01',
        type: 'ingres',
        concept: 'Ingrés',
        amount: 500,
        category: 'Barres',
        act: 'Acte 1',
        paymentMethod: 'Transferència',
        status: 'pagat',
        pendingReturn: false,
        member: 'Tresoreria',
      },
      {
        id: '2',
        date: '2026-10-02',
        type: 'despesa',
        concept: 'Incoherent',
        amount: 100,
        category: 'Transport',
        act: 'Acte 1',
        paymentMethod: 'Avançat per membre',
        status: 'pendent',
        pendingReturn: true,
        member: 'Adán',
      },
    ];

    const stats = computeTreasuryStats(movs);
    expect(stats.retornsPendentsTotal).toBe(100);
    expect(stats.facturesPendentsTotal).toBe(0);
    expect(stats.retornsList).toHaveLength(1);
    expect(stats.facturesList).toHaveLength(0);

    const kpi = computeKpiBreakdown('saldo', movs, stats, '2026');
    const sumPartidas = kpi.partidas.reduce((acc, p) => acc + p.amount, 0);
    expect(sumPartidas).toBe(stats.saldo);
  });
});

describe('computeBarClose & buildBarCloseMovements', () => {
  const baseForm: BarCloseFormState = {
    act: 'Nit de les Bèsties III',
    date: '2026-10-31',
    label: 'Tancament Barra',
    b50: '2',
    b20: '5',
    b10: '10',
    b5: '4',
    coinsTotal: '30,50',
    tpvTotal: '400',
    initialFloat: '200',
  };

  it('separa correctamente efectivo neto y TPV cuando ambos son positivos', () => {
    const calc = computeBarClose(baseForm);
    // 100 + 100 + 100 + 20 + 30.50 = 350.50 cash; netCash = 150.50; tpv = 400; netProfit = 550.50
    expect(calc.cashCounted).toBe(350.5);
    expect(calc.netCash).toBe(150.5);
    expect(calc.tpv).toBe(400);
    expect(calc.netProfit).toBe(550.5);

    const entries = buildBarCloseMovements(baseForm, calc, 1000);
    expect(entries).toHaveLength(2);
    expect(entries[0].paymentMethod).toBe('Caixa Efectiu');
    expect(entries[0].amount).toBe(150.5);
    expect(entries[1].paymentMethod).toBe('Datàfon / TPV');
    expect(entries[1].amount).toBe(400);
  });

  it('cuadra exactamente Efectivo y Banco cuando el efectivo contado es menor que el fondo inicial pero TPV compensa', () => {
    const form: BarCloseFormState = {
      ...baseForm,
      b50: '1',
      b20: '0',
      b10: '0',
      b5: '0',
      coinsTotal: '100',
      tpvTotal: '300',
      initialFloat: '200',
    };
    const calc = computeBarClose(form);
    expect(calc.cashCounted).toBe(150);
    expect(calc.netCash).toBe(-50);
    expect(calc.netProfit).toBe(250);

    const entries = buildBarCloseMovements(form, calc, 2000);
    expect(entries).toHaveLength(2);
    const stats = computeTreasuryStats(entries);
    expect(stats.banc).toBe(300);
    expect(stats.efectiu).toBe(-50);
    expect(stats.saldo).toBe(250);
  });
});

describe('computeActsWithTotals & filter/sort', () => {
  it('agrupa los 83 movimientos iniciales en O(N) con totales coherentes', () => {
    const actsTotals = computeActsWithTotals(INITIAL_ACTS, INITIAL_MOVEMENTS);
    const totalMovsMatched = actsTotals.reduce((acc, a) => acc + a.movements.length, 0);
    expect(totalMovsMatched).toBe(INITIAL_MOVEMENTS.length);
  });

  it('filtra y ordena por importe con signo correctamente', () => {
    const filtered = filterMovements(INITIAL_MOVEMENTS, { ...DEFAULT_FILTERS, type: 'ingres' }, 'barra');
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((m) => m.type === 'ingres')).toBe(true);

    const sortedAsc = sortMovements(filtered, 'amount', 'asc');
    expect(sortedAsc[0].amount).toBeLessThanOrEqual(sortedAsc[sortedAsc.length - 1].amount);
  });

  it('filtra correctamente por mes (MM)', () => {
    const movs: Movement[] = [
      {
        id: 'm1',
        date: '2026-03-10',
        type: 'ingres',
        concept: 'Març',
        amount: 200,
        category: 'Barres',
        act: 'Acte',
        paymentMethod: 'Caixa Efectiu',
        status: 'pagat',
        pendingReturn: false,
        member: 'Tresoreria',
      },
      {
        id: 'm2',
        date: '2026-05-12',
        type: 'despesa',
        concept: 'Maig',
        amount: 90,
        category: 'Material',
        act: 'Acte',
        paymentMethod: 'Transferència',
        status: 'pagat',
        pendingReturn: false,
        member: 'Tresoreria',
      },
    ];

    expect(filterMovements(movs, { ...DEFAULT_FILTERS, month: '03' }, '')).toHaveLength(1);
    expect(filterMovements(movs, { ...DEFAULT_FILTERS, month: '05' }, '')[0].id).toBe('m2');
  });
});

describe('computeCashflowSeries & computeYearComparison', () => {
  const sampleMovs: Movement[] = [
    {
      id: 'a1',
      date: '2025-04-10',
      type: 'ingres',
      concept: 'Subvenció 2025',
      amount: 1000,
      category: 'Subvencions',
      act: 'Acte 2025',
      paymentMethod: 'Transferència',
      status: 'pagat',
      pendingReturn: false,
      member: 'Tresoreria',
    },
    {
      id: 'a2',
      date: '2025-04-20',
      type: 'despesa',
      concept: 'Pirotècnia 2025',
      amount: 400,
      category: 'Pirotècnia',
      act: 'Acte 2025',
      paymentMethod: 'Transferència',
      status: 'pagat',
      pendingReturn: false,
      member: 'Tresoreria',
    },
    {
      id: 'b1',
      date: '2026-01-15',
      type: 'ingres',
      concept: 'Quotes 2026',
      amount: 1200,
      category: 'Quotes',
      act: 'General',
      paymentMethod: 'Transferència',
      status: 'pagat',
      pendingReturn: false,
      member: 'Tresoreria',
    },
    {
      id: 'b2',
      date: '2026-02-10',
      type: 'despesa',
      concept: 'Factura pendent',
      amount: 200,
      category: 'Seguretat',
      act: 'General',
      paymentMethod: 'Transferència',
      status: 'pendent',
      pendingReturn: false,
      member: 'Tresoreria',
    },
    {
      id: 'b3',
      date: '2026-02-18',
      type: 'despesa',
      concept: 'Avançat membre',
      amount: 100,
      category: 'Transport',
      act: 'General',
      paymentMethod: 'Avançat per membre',
      status: 'pagat',
      pendingReturn: true,
      member: 'Adán',
    },
  ];

  it('calcula saldo neto mensual y saldo acumulado en los 12 meses', () => {
    const movs2026 = sampleMovs.filter((m) => m.date.startsWith('2026'));
    const monthly = computeMonthlySeries(movs2026);
    const series = computeCashflowSeries(monthly);
    expect(series).toHaveLength(12);
    expect(series[0].monthCode).toBe('01');
    expect(series[0].net).toBe(1200);
    expect(series[0].cumulative).toBe(1200);
    expect(series[0].hasActivity).toBe(true);
    expect(series[1].monthCode).toBe('02');
    expect(series[1].net).toBe(-300);
    expect(series[1].cumulative).toBe(900);
    expect(series[2].hasActivity).toBe(false);
    expect(series[2].cumulative).toBe(900);
  });

  it('calcula comparativa interanual YoY cuando hay año anterior y gestiona Tots o año sin previos', () => {
    expect(computeYearComparison(sampleMovs, 'Tots')).toBeNull();
    const noPrev = computeYearComparison(sampleMovs, '2025');
    expect(noPrev?.hasPreviousData).toBe(false);

    const yoy = computeYearComparison(sampleMovs, '2026');
    expect(yoy?.hasPreviousData).toBe(true);
    expect(yoy?.prevYear).toBe('2025');
    // 2025 ingressos 1000 -> 2026 ingressos 1200 => +20%
    expect(yoy?.ingressosDeltaPct).toBeCloseTo(20, 1);
    // 2025 despeses 400 -> 2026 despeses 300 => -25%
    expect(yoy?.despesesDeltaPct).toBeCloseTo(-25, 1);
    // 2025 saldo 600 -> 2026 saldo 900 => +50%
    expect(yoy?.saldoDeltaPct).toBeCloseTo(50, 1);
  });
});
