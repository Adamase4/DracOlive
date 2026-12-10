const eurNumberFormatter = new Intl.NumberFormat('ca-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const roundMoney = (val: number): number => Math.round((Number(val) || 0) * 100) / 100;

export const formatEUR = (val: number | string): string => {
  const num = Number(val) || 0;
  const formatted = eurNumberFormatter.format(Math.abs(num));
  return `${num < 0 ? '-' : ''}${formatted} €`;
};

/** Formata imports d'entrada / ingrés amb el signe "+" visible */
export const formatPosEUR = (val: number | string): string => {
  const num = Math.abs(Number(val) || 0);
  return num > 0 ? `+${formatEUR(num)}` : formatEUR(0);
};

/** Formata imports de sortida / despesa / pendent amb el signe "-" visible */
export const formatNegEUR = (val: number | string): string => {
  const num = Math.abs(Number(val) || 0);
  return num > 0 ? formatEUR(-num) : formatEUR(0);
};

/** Formata imports amb signe explícit (+ per positius, - per negatius) */
export const formatSignedEUR = (val: number | string): string => {
  const num = Number(val) || 0;
  if (num > 0) return `+${formatEUR(num)}`;
  return formatEUR(num);
};

export const formatDateShort = (iso?: string): string => {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

export const todayIso = (): string => new Date().toISOString().slice(0, 10);
