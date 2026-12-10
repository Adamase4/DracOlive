import type { ThemeClasses } from '../types/treasury';

export function getThemeClasses(darkMode: boolean): ThemeClasses {
  if (darkMode) {
    return {
      bg: 'bg-[#060c05] text-white',
      card: 'bg-[#0d190a]/85 md:backdrop-blur-xl border-white/[0.09] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_18px_40px_-15px_rgba(0,0,0,0.75)]',
      cardHover:
        'hover:border-yellow-400/45 hover:bg-[#11210d]/90 hover:shadow-[inset_0_1px_0_0_rgba(250,204,21,0.22),0_20px_45px_-12px_rgba(250,204,21,0.12)] hover:-translate-y-0.5',
      subCard:
        'bg-white/[0.03] border-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
      input:
        'bg-[#091207]/95 border-white/[0.14] text-white placeholder-white/45 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20',
      option: 'bg-[#0d190a] text-white',
      muted: 'text-white/65',
      header: 'bg-[#070f06]/90 border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.55)]',
      pill: 'bg-white/[0.06] border-white/[0.12] text-white/90',
      divider: 'border-white/10',
      divideList: 'divide-white/10',
      accentText: 'text-yellow-400',
      accentBadge: 'bg-yellow-400/15 border border-yellow-400/25 text-yellow-300',
      incomeText: 'text-emerald-400',
      expenseText: 'text-rose-400',
      amberText: 'text-amber-300',
      roseText: 'text-rose-300',
      emeraldText: 'text-emerald-300',
      skyText: 'text-sky-400',
      subtleHover: 'hover:bg-white/[0.05]',
      warningBtn:
        'bg-yellow-400/15 hover:bg-yellow-400/25 border border-yellow-400/40 text-yellow-300',
    };
  }

  return {
    bg: 'bg-[#f2f6f0] text-[#14200f]',
    card: 'bg-white/95 md:backdrop-blur-xl border-[#d4e2cf] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.9),0_12px_30px_-10px_rgba(20,32,15,0.08)]',
    cardHover: 'hover:border-amber-500/50 hover:bg-white hover:-translate-y-0.5',
    subCard: 'bg-[#f7faf5] border-[#dce6d7]',
    input:
      'bg-white border-[#c2d4bc] text-[#14200f] placeholder-[#14200f]/45 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20',
    option: 'bg-white text-[#14200f]',
    muted: 'text-[#31452a]/75',
    header: 'bg-white/90 border-[#dce6d7] shadow-sm',
    pill: 'bg-[#ebf2e8] border-[#c8dac2] text-[#14200f]',
    divider: 'border-[#dce6d7]',
    divideList: 'divide-[#dce6d7]',
    accentText: 'text-amber-800',
    accentBadge: 'bg-amber-500/15 border border-amber-600/25 text-amber-900',
    incomeText: 'text-emerald-700',
    expenseText: 'text-rose-700',
    amberText: 'text-amber-800',
    roseText: 'text-rose-700',
    emeraldText: 'text-emerald-800',
    skyText: 'text-sky-700',
    subtleHover: 'hover:bg-[#14200f]/[0.04]',
    warningBtn:
      'bg-amber-500/15 hover:bg-amber-500/25 border border-amber-600/35 text-amber-900',
  };
}
