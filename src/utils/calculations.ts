import { DEFAULT_EVENT_LABEL } from '../constants/treasury';
import type {
  ActProject,
  ActWithTotals,
  BarCloseCalculation,
  BarCloseFormState,
  CashflowPoint,
  CategoryBreakdownItem,
  FilteredSummary,
  KpiBreakdownData,
  KpiBreakdownKey,
  KpiPartida,
  MonthlyPoint,
  Movement,
  MovementFilters,
  SortColumn,
  SortDirection,
  TreasuryStats,
  YearComparison,
} from '../types/treasury';
import { formatDateShort, formatEUR, formatNegEUR, formatPosEUR, formatSignedEUR, roundMoney } from './formatters';

export function computeTreasuryStats(yearMovements: Movement[]): TreasuryStats {
  let ingressos = 0;
  let despeses = 0;
  let efectiuNet = 0;
  let bancReal = 0;
  let retornsPendentsTotal = 0;
  let facturesPendentsTotal = 0;
  const retornsList: Movement[] = [];
  const facturesList: Movement[] = [];

  for (const m of yearMovements) {
    const amt = Number(m.amount) || 0;
    const isCash = m.paymentMethod === 'Caixa Efectiu';
    if (m.type === 'ingres') {
      ingressos += amt;
      if (isCash) {
        efectiuNet += amt;
      } else {
        bancReal += amt;
      }
    } else {
      despeses += amt;
      // Regla contable sense doble recompte: un avançament de membre es classifica com a retorn;
      // només les factures sense avançament entren a factures pendents.
      if (m.pendingReturn) {
        retornsPendentsTotal += amt;
        retornsList.push(m);
      } else if (m.status === 'pendent') {
        facturesPendentsTotal += amt;
        facturesList.push(m);
      } else if (isCash) {
        efectiuNet -= amt;
      } else {
        bancReal -= amt;
      }
    }
  }

  return {
    ingressos: roundMoney(ingressos),
    despeses: roundMoney(despeses),
    saldo: roundMoney(ingressos - despeses),
    efectiu: roundMoney(efectiuNet),
    banc: roundMoney(bancReal),
    retornsPendentsTotal: roundMoney(retornsPendentsTotal),
    facturesPendentsTotal: roundMoney(facturesPendentsTotal),
    retornsList,
    facturesList,
    count: yearMovements.length,
  };
}

export function computeBarClose(form: BarCloseFormState): BarCloseCalculation {
  const billsSum =
    Math.max(0, parseInt(form.b50, 10) || 0) * 50 +
    Math.max(0, parseInt(form.b20, 10) || 0) * 20 +
    Math.max(0, parseInt(form.b10, 10) || 0) * 10 +
    Math.max(0, parseInt(form.b5, 10) || 0) * 5;
  const coins = Math.max(0, parseFloat(String(form.coinsTotal).replace(',', '.')) || 0);
  const cashCounted = roundMoney(billsSum + coins);
  const tpv = roundMoney(Math.max(0, parseFloat(String(form.tpvTotal).replace(',', '.')) || 0));
  const initialFloat = roundMoney(Math.max(0, parseFloat(String(form.initialFloat).replace(',', '.')) || 0));
  const netCash = roundMoney(cashCounted - initialFloat);
  const grossTotal = roundMoney(cashCounted + tpv);
  const netProfit = roundMoney(grossTotal - initialFloat);
  return { billsSum, coins, cashCounted, netCash, tpv, initialFloat, grossTotal, netProfit };
}

/**
 * Construeix els apunts d'arqueig de barra preservant el quadrat exacte entre Efectiu i Compte Bancari (TPV),
 * fins i tot quan l'efectiu comptat és inferior al fons inicial de canvi.
 */
export function buildBarCloseMovements(
  form: BarCloseFormState,
  calc: BarCloseCalculation,
  nowTs = Date.now()
): Movement[] {
  const baseConcept = `${form.label.trim() || 'Tancament Barra'} - ${form.act}`;
  const entries: Movement[] = [];

  if (calc.netCash > 0) {
    entries.push({
      id: `mov-${nowTs}-cash`,
      date: form.date,
      type: 'ingres',
      concept: calc.tpv > 0 ? `${baseConcept} (Efectiu)` : baseConcept,
      amount: calc.netCash,
      category: 'Barres',
      act: form.act,
      esdeveniment: 'Barra Nocturna',
      paymentMethod: 'Caixa Efectiu',
      status: 'pagat',
      pendingReturn: false,
      member: 'Comissió Barra',
      notes: `Arqueig efectiu: ${formatEUR(calc.cashCounted)} - Fons inicial ${formatEUR(calc.initialFloat)}`,
      receiptImage: '',
    });
  } else if (calc.netCash < 0 && calc.tpv > 0) {
    // Si falta efectiu respecte al fons inicial, es reflecteix a Caixa Efectiu i el TPV entra íntegre al Banc
    entries.push({
      id: `mov-${nowTs}-cash-adj`,
      date: form.date,
      type: 'despesa',
      concept: `${baseConcept} (Ajust efectiu fons inicial)`,
      amount: Math.abs(calc.netCash),
      category: 'Barres',
      act: form.act,
      esdeveniment: 'Barra Nocturna',
      paymentMethod: 'Caixa Efectiu',
      status: 'pagat',
      pendingReturn: false,
      member: 'Comissió Barra',
      notes: `Diferència fons inicial: comptat ${formatEUR(calc.cashCounted)} vs fons ${formatEUR(calc.initialFloat)}`,
      receiptImage: '',
    });
  }

  if (calc.tpv > 0) {
    entries.push({
      id: `mov-${nowTs + 1}-tpv`,
      date: form.date,
      type: 'ingres',
      concept: `${baseConcept} (Datàfon / TPV)`,
      amount: calc.tpv,
      category: 'Barres',
      act: form.act,
      esdeveniment: 'Barra Nocturna',
      paymentMethod: 'Datàfon / TPV',
      status: 'pagat',
      pendingReturn: false,
      member: 'Comissió Barra',
      notes: 'Cobraments amb targeta / datàfon TPV',
      receiptImage: '',
    });
  }

  return entries;
}

export function computeActsWithTotals(acts: ActProject[], yearMovements: Movement[]): ActWithTotals[] {
  const byAct = new Map<string, { ingressos: number; despeses: number; movements: Movement[] }>();
  for (const m of yearMovements) {
    let bucket = byAct.get(m.act);
    if (!bucket) {
      bucket = { ingressos: 0, despeses: 0, movements: [] };
      byAct.set(m.act, bucket);
    }
    const amt = Number(m.amount) || 0;
    if (m.type === 'ingres') bucket.ingressos += amt;
    else bucket.despeses += amt;
    bucket.movements.push(m);
  }

  return acts.map((act) => {
    const bucket = byAct.get(act.name);
    const ingressos = roundMoney(bucket?.ingressos ?? 0);
    const despeses = roundMoney(bucket?.despeses ?? 0);
    const budget = Number(act.budget) || 0;
    const budgetPercent = budget > 0 ? Math.round((despeses / budget) * 100) : 0;
    return {
      ...act,
      budget,
      budgetPercent,
      ingressos,
      despeses,
      balanc: roundMoney(ingressos - despeses),
      movements: bucket?.movements ?? [],
    };
  });
}

export function computeCategoryBreakdown(yearMovements: Movement[]): CategoryBreakdownItem[] {
  const map = new Map<string, number>();
  for (const m of yearMovements) {
    if (m.type !== 'despesa') continue;
    map.set(m.category, (map.get(m.category) || 0) + (Number(m.amount) || 0));
  }
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value: roundMoney(value) }))
    .sort((a, b) => b.value - a.value);
}

export function computeMonthlySeries(yearMovements: Movement[]): MonthlyPoint[] {
  const months = ['Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'];
  const data: MonthlyPoint[] = months.map((label, idx) => ({
    name: label,
    monthIndex: idx + 1,
    Ingressos: 0,
    Despeses: 0,
  }));

  for (const m of yearMovements) {
    const mStr = (m.date || '').split('-')[1];
    const idx = parseInt(mStr, 10) - 1;
    if (idx >= 0 && idx < 12) {
      if (m.type === 'ingres') data[idx].Ingressos += Number(m.amount) || 0;
      else data[idx].Despeses += Number(m.amount) || 0;
    }
  }

  return data.map((d) => ({
    ...d,
    Ingressos: roundMoney(d.Ingressos),
    Despeses: roundMoney(d.Despeses),
  }));
}

/** Calcula la corba de flux de caixa acumulat mes a mes */
export function computeCashflowSeries(monthlySeries: MonthlyPoint[]): CashflowPoint[] {
  return monthlySeries.reduce<CashflowPoint[]>((acc, item, idx) => {
    const prevCumulative = idx > 0 ? acc[idx - 1].cumulative : 0;
    const net = roundMoney((Number(item.Ingressos) || 0) - (Number(item.Despeses) || 0));
    const cumulative = roundMoney(prevCumulative + net);
    acc.push({
      name: item.name,
      monthIndex: item.monthIndex,
      monthCode: String(item.monthIndex).padStart(2, '0'),
      net,
      cumulative,
      hasActivity: item.Ingressos > 0 || item.Despeses > 0,
    });
    return acc;
  }, []);
}

function calcDeltaPct(current: number, previous: number): number | null {
  if (Math.abs(previous) < 0.01) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

/** Compara l'exercici seleccionat amb l'exercici immediatament anterior */
export function computeYearComparison(
  allMovements: Movement[],
  selectedYear: string
): YearComparison | null {
  if (!/^\d{4}$/.test(selectedYear)) return null;
  const prevYear = String(Number(selectedYear) - 1);
  const currentMovs = allMovements.filter((m) => (m.date || '').startsWith(selectedYear));
  const prevMovs = allMovements.filter((m) => (m.date || '').startsWith(prevYear));
  if (prevMovs.length === 0) {
    return {
      prevYear,
      hasPreviousData: false,
      saldoDeltaPct: null,
      ingressosDeltaPct: null,
      despesesDeltaPct: null,
    };
  }
  const currStats = computeTreasuryStats(currentMovs);
  const prevStats = computeTreasuryStats(prevMovs);
  return {
    prevYear,
    hasPreviousData: true,
    saldoDeltaPct: calcDeltaPct(currStats.saldo, prevStats.saldo),
    ingressosDeltaPct: calcDeltaPct(currStats.ingressos, prevStats.ingressos),
    despesesDeltaPct: calcDeltaPct(currStats.despeses, prevStats.despeses),
  };
}

export function filterMovements(
  yearMovements: Movement[],
  filters: MovementFilters,
  sanitizedSearch: string
): Movement[] {
  return yearMovements.filter((m) => {
    if (filters.type !== 'tots' && m.type !== filters.type) return false;
    if (filters.category !== 'totes' && m.category !== filters.category) return false;
    if (filters.act !== 'tots' && m.act !== filters.act) return false;
    if (filters.event !== 'tots' && (m.esdeveniment || DEFAULT_EVENT_LABEL) !== filters.event) {
      return false;
    }
    if (filters.month && filters.month !== 'tots') {
      const mMonth = (m.date || '').split('-')[1] || '';
      if (mMonth !== filters.month) return false;
    }
    if (filters.status === 'pagat' && (m.status !== 'pagat' || m.pendingReturn)) return false;
    if (filters.status === 'pendent' && (m.status !== 'pendent' || m.pendingReturn)) return false;
    if (filters.status === 'retorn' && !m.pendingReturn) return false;
    if (filters.payment === 'banc') {
      if (m.paymentMethod === 'Caixa Efectiu') return false;
      if (m.type === 'despesa' && (m.status === 'pendent' || m.pendingReturn)) return false;
    } else if (filters.payment !== 'tots' && m.paymentMethod !== filters.payment) {
      return false;
    }

    if (sanitizedSearch) {
      const match =
        (m.concept || '').toLowerCase().includes(sanitizedSearch) ||
        (m.act || '').toLowerCase().includes(sanitizedSearch) ||
        (m.esdeveniment || '').toLowerCase().includes(sanitizedSearch) ||
        (m.category || '').toLowerCase().includes(sanitizedSearch) ||
        (m.member || '').toLowerCase().includes(sanitizedSearch) ||
        (m.paymentMethod || '').toLowerCase().includes(sanitizedSearch) ||
        (m.notes || '').toLowerCase().includes(sanitizedSearch);
      if (!match) return false;
    }
    return true;
  });
}

export function sortMovements(
  list: Movement[],
  sortColumn: SortColumn,
  sortDirection: SortDirection
): Movement[] {
  const getStatusLabel = (m: Movement) =>
    m.pendingReturn ? 'Retornar' : m.status === 'pendent' ? 'Pendent pagar' : 'Liquidat';

  return [...list].sort((a, b) => {
    let cmp = 0;
    if (sortColumn === 'date') {
      cmp = (a.date || '').localeCompare(b.date || '');
    } else if (sortColumn === 'concept') {
      cmp = (a.concept || '').localeCompare(b.concept || '', 'ca', { sensitivity: 'base' });
    } else if (sortColumn === 'act') {
      cmp = (a.act || '').localeCompare(b.act || '', 'ca', { sensitivity: 'base' });
    } else if (sortColumn === 'status') {
      cmp = getStatusLabel(a).localeCompare(getStatusLabel(b), 'ca', { sensitivity: 'base' });
    } else if (sortColumn === 'amount') {
      const signedA = a.type === 'ingres' ? Number(a.amount) || 0 : -(Number(a.amount) || 0);
      const signedB = b.type === 'ingres' ? Number(b.amount) || 0 : -(Number(b.amount) || 0);
      cmp = signedA - signedB;
    }

    if (cmp !== 0) {
      return sortDirection === 'asc' ? cmp : -cmp;
    }
    return (b.date || '').localeCompare(a.date || '');
  });
}

export function computeFilteredSummary(list: Movement[]): FilteredSummary {
  let ingressos = 0;
  let despeses = 0;
  for (const m of list) {
    const amt = Number(m.amount) || 0;
    if (m.type === 'ingres') ingressos += amt;
    else despeses += amt;
  }
  return {
    ingressos: roundMoney(ingressos),
    despeses: roundMoney(despeses),
    net: roundMoney(ingressos - despeses),
    count: list.length,
  };
}

export function computeKpiBreakdown(
  key: KpiBreakdownKey,
  yearMovements: Movement[],
  stats: TreasuryStats,
  selectedYear: string
): KpiBreakdownData {
  if (key === 'saldo') {
    const liquidExpenses = yearMovements.filter(
      (m) => m.type === 'despesa' && m.status === 'pagat' && !m.pendingReturn
    );
    const liquidExpensesTotal = roundMoney(
      liquidExpenses.reduce((acc, m) => acc + (Number(m.amount) || 0), 0)
    );

    return {
      key: 'saldo',
      title: 'Desglòs · Saldo Net Caixa',
      subtitle: `Composició comptable completa de l'exercici ${selectedYear}`,
      total: stats.saldo,
      tone: stats.saldo >= 0 ? 'gold' : 'negative',
      partidas: [
        {
          label: 'Ingressos Totals verificats',
          amount: stats.ingressos,
          count: yearMovements.filter((m) => m.type === 'ingres').length,
          tone: 'positive',
        },
        {
          label: 'Despeses liquidades (Efectiu + Banc)',
          amount: -liquidExpensesTotal,
          count: liquidExpenses.length,
          tone: 'negative',
        },
        {
          label: 'Factures pendents de pagament',
          amount: -stats.facturesPendentsTotal,
          count: stats.facturesList.length,
          tone: 'negative',
        },
        {
          label: 'Avançaments pendents retornar a membres',
          amount: -stats.retornsPendentsTotal,
          count: stats.retornsList.length,
          tone: 'negative',
        },
      ],
      movements: yearMovements,
      filterPreset: {},
    };
  }

  if (key === 'ingressos') {
    const list = yearMovements.filter((m) => m.type === 'ingres');
    const byCat = new Map<string, { amount: number; count: number }>();
    for (const m of list) {
      const cat = m.category || 'Altres';
      const prev = byCat.get(cat) || { amount: 0, count: 0 };
      byCat.set(cat, { amount: roundMoney(prev.amount + (Number(m.amount) || 0)), count: prev.count + 1 });
    }
    const partidas: KpiPartida[] = Array.from(byCat.entries())
      .sort((a, b) => b[1].amount - a[1].amount)
      .map(([label, val]) => ({ label, amount: val.amount, count: val.count, tone: 'positive' }));

    return {
      key: 'ingressos',
      title: 'Desglòs · Ingressos Totals',
      subtitle: `${list.length} apunts d'entrada registrats (${selectedYear})`,
      total: stats.ingressos,
      tone: 'positive',
      partidas,
      movements: list,
      filterPreset: { type: 'ingres' },
    };
  }

  if (key === 'despeses') {
    const list = yearMovements.filter((m) => m.type === 'despesa');
    const byCat = new Map<string, { amount: number; count: number }>();
    for (const m of list) {
      const cat = m.category || 'Altres';
      const prev = byCat.get(cat) || { amount: 0, count: 0 };
      byCat.set(cat, { amount: roundMoney(prev.amount + (Number(m.amount) || 0)), count: prev.count + 1 });
    }
    const partidas: KpiPartida[] = Array.from(byCat.entries())
      .sort((a, b) => b[1].amount - a[1].amount)
      .map(([label, val]) => ({ label, amount: -val.amount, count: val.count, tone: 'negative' }));

    return {
      key: 'despeses',
      title: 'Desglòs · Despeses Totals',
      subtitle: `${list.length} apunts de sortida — inclou ${formatNegEUR(stats.facturesPendentsTotal)} pendents`,
      total: -stats.despeses,
      tone: 'negative',
      partidas,
      movements: list,
      filterPreset: { type: 'despesa' },
    };
  }

  const bankList = yearMovements.filter(
    (m) =>
      m.paymentMethod !== 'Caixa Efectiu' &&
      !(m.type === 'despesa' && (m.status === 'pendent' || m.pendingReturn))
  );
  const byMethod = new Map<string, { amount: number; count: number }>();
  for (const m of bankList) {
    const method = m.paymentMethod || 'Transferència';
    const signed = m.type === 'ingres' ? Number(m.amount) || 0 : -(Number(m.amount) || 0);
    const prev = byMethod.get(method) || { amount: 0, count: 0 };
    byMethod.set(method, { amount: roundMoney(prev.amount + signed), count: prev.count + 1 });
  }
  const partidas: KpiPartida[] = Array.from(byMethod.entries())
    .sort((a, b) => Math.abs(b[1].amount) - Math.abs(a[1].amount))
    .map(([label, val]) => ({
      label,
      amount: val.amount,
      count: val.count,
      tone: val.amount >= 0 ? 'positive' : 'negative',
    }));

  return {
    key: 'banc',
    title: 'Desglòs · Compte Bancari Real Avui',
    subtitle: `Operacions bancàries liquidades avui (exclou ${formatNegEUR(stats.facturesPendentsTotal + stats.retornsPendentsTotal)} pendents)`,
    total: stats.banc,
    tone: stats.banc >= 0 ? 'sky' : 'negative',
    partidas,
    movements: bankList,
    filterPreset: { payment: 'banc' },
  };
}

export function buildRadarSummaryText(selectedYear: string, stats: TreasuryStats): string {
  return [
    `🐉 *EL TRESOR DEL DRAC — RESUM TRESORERIA (${selectedYear})*`,
    `💰 Saldo net disponible: *${formatEUR(stats.saldo)}*`,
    `   • Efectiu en mà: ${formatEUR(stats.efectiu)} | Compte Bancari: ${formatEUR(stats.banc)}`,
    `📈 Ingressos: ${formatPosEUR(stats.ingressos)} | 📉 Despeses: ${formatNegEUR(stats.despeses)}`,
    '',
    `⚡ *RADAR D'ATENCIÓ IMMEDIATA:*`,
    `• Retorns pendents a membres: *${formatNegEUR(stats.retornsPendentsTotal)}*`,
    ...stats.retornsList.map((r) => `   - ${r.concept} (${r.member}): ${formatNegEUR(r.amount)}`),
    `• Factures pendents de pagar: *${formatNegEUR(stats.facturesPendentsTotal)}*`,
    ...stats.facturesList.map((f) => `   - ${f.concept} (${f.act}): ${formatNegEUR(f.amount)}`),
  ].join('\n');
}

export function buildActWhatsAppText(act: ActWithTotals): string {
  return [
    `🔥 *BALANÇ D'ACTE: ${act.name.toUpperCase()}*`,
    `📅 Data: ${formatDateShort(act.date)} (${act.status})`,
    `📈 Ingressos: *${formatPosEUR(act.ingressos)}*`,
    `📉 Despeses: *${formatNegEUR(act.despeses)}*${act.budget > 0 ? ` (Pressupost: ${formatEUR(act.budget)})` : ''}`,
    `💰 Resultat net: *${formatSignedEUR(act.balanc)}* (${act.movements.length} moviments)`,
  ].join('\n');
}

export function openWhatsAppWithText(text: string): void {
  const encoded = encodeURIComponent(text);
  window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
}
