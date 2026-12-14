import type { ThemeClasses } from '../types/treasury';

/**
 * Sistema de tokens "Foc i Calma Financera"
 * - Fosc ("Nit de Correfoc"): #090C0A canvas · #111613 superfície · #171F1A elevat · #EAB308 or de brasa
 * - Clar ("Pergamí i Bosc"): #F5F6F2 canvas · #FFFFFF paper · #EDF0EA subtil · #163020 bosc profund
 */
export function getThemeClasses(darkMode: boolean): ThemeClasses {
  if (darkMode) {
    return {
      bg: 'bg-[#090C0A] text-[#F4F6F3]',
      card: 'bg-[#111613] border-white/[0.085] shadow-[0_1px_0_0_rgba(255,255,255,0.03)]',
      cardHover: 'hover:border-white/[0.18] hover:bg-[#151C18]',
      subCard: 'bg-[#0D120F] border-white/[0.07]',
      heroSurface:
        'bg-gradient-to-br from-[#131C16] via-[#101612] to-[#0C110E] border-white/[0.1] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.85)]',
      heroSubCard: 'bg-[#0A0F0C]/85 border-white/[0.08]',
      input:
        'bg-[#0C110E] border-white/[0.12] text-[#F4F6F3] placeholder-[#8F9E93]/70 focus:border-[#EAB308] focus:ring-2 focus:ring-[#EAB308]/20',
      option: 'bg-[#111613] text-[#F4F6F3]',
      muted: 'text-[#8F9E93]',
      header:
        'bg-[#090C0A]/72 border-white/[0.085] shadow-[inset_0_-1px_0_rgba(255,255,255,0.03)]',
      pill: 'bg-[#161D19] border-white/[0.1] text-[#E4EAE5]',
      divider: 'border-white/[0.08]',
      divideList: 'divide-white/[0.07]',
      accentText: 'text-[#EAB308]',
      accentBadge: 'bg-[#EAB308]/12 border border-[#EAB308]/25 text-[#FACC15]',
      incomeText: 'text-emerald-400',
      expenseText: 'text-rose-400',
      amberText: 'text-amber-300',
      roseText: 'text-rose-300',
      emeraldText: 'text-emerald-300',
      skyText: 'text-sky-400',
      subtleHover: 'hover:bg-white/[0.04]',
      primaryBtn:
        'bg-[#EAB308] hover:bg-[#FACC15] active:scale-[0.98] text-[#0D130F] font-bold shadow-[0_1px_2px_rgba(0,0,0,0.4)]',
      secondaryBtn:
        'bg-[#171F1A] hover:bg-[#1E2822] active:scale-[0.98] border border-white/[0.11] text-[#E8EEE9] font-semibold',
      whatsappBtn:
        'bg-emerald-500/10 hover:bg-emerald-500/18 active:scale-[0.98] border border-emerald-400/25 text-emerald-300 font-semibold',
      warningBtn:
        'bg-[#EAB308]/12 hover:bg-[#EAB308]/20 active:scale-[0.98] border border-[#EAB308]/30 text-[#FACC15]',
      sidebarSurface:
        'bg-[#0D130F]/76 backdrop-blur-2xl border-white/[0.11] ring-1 ring-inset ring-white/[0.04] shadow-[0_24px_60px_-14px_rgba(0,0,0,0.88)]',
      bottomNavSurface:
        'bg-[#0A0F0C]/78 backdrop-blur-2xl border-white/[0.11] shadow-[0_-10px_28px_rgba(0,0,0,0.55)]',
    };
  }

  return {
    bg: 'bg-[#F5F6F2] text-[#121B14]',
    card: 'bg-white border-[#E1E6DE] shadow-[0_1px_2px_rgba(18,27,20,0.04)]',
    cardHover: 'hover:border-[#C5D1C1] hover:bg-[#FCFDFB]',
    subCard: 'bg-[#F3F5F0] border-[#E3E8DF]',
    heroSurface:
      'bg-gradient-to-br from-white via-[#FBFDF9] to-[#EFF4EC] border-[#D8E1D4] shadow-[0_8px_30px_-18px_rgba(22,48,32,0.14)]',
    heroSubCard: 'bg-white border-[#E1E6DE] shadow-[0_1px_2px_rgba(18,27,20,0.03)]',
    input:
      'bg-white border-[#CFD8CB] text-[#121B14] placeholder-[#556459]/60 focus:border-[#163020] focus:ring-2 focus:ring-[#163020]/15',
    option: 'bg-white text-[#121B14]',
    muted: 'text-[#556459]',
    header: 'bg-[#F5F6F2]/76 border-[#D8E0D4]/85 shadow-[inset_0_-1px_0_rgba(255,255,255,0.65)]',
    pill: 'bg-white border-[#D9E0D5] text-[#1D2B20]',
    divider: 'border-[#E4E9E1]',
    divideList: 'divide-[#E9EDE6]',
    accentText: 'text-[#A16207]',
    accentBadge: 'bg-[#FEF3C7] border border-[#F59E0B]/30 text-[#92400E]',
    incomeText: 'text-emerald-700',
    expenseText: 'text-rose-700',
    amberText: 'text-amber-800',
    roseText: 'text-rose-700',
    emeraldText: 'text-emerald-800',
    skyText: 'text-sky-700',
    subtleHover: 'hover:bg-[#121B14]/[0.035]',
    primaryBtn:
      'bg-[#163020] hover:bg-[#1E422C] active:scale-[0.98] text-[#FACC15] font-bold shadow-[0_1px_2px_rgba(18,27,20,0.12)]',
    secondaryBtn:
      'bg-white hover:bg-[#EDF0EA] active:scale-[0.98] border border-[#D4DCD0] text-[#162218] font-semibold',
    whatsappBtn:
      'bg-emerald-600/8 hover:bg-emerald-600/14 active:scale-[0.98] border border-emerald-700/20 text-emerald-800 font-semibold',
    warningBtn:
      'bg-[#FEF3C7] hover:bg-[#FDE68A] active:scale-[0.98] border border-[#F59E0B]/35 text-[#92400E]',
    sidebarSurface:
      'bg-white/80 backdrop-blur-2xl border-[#D5DED1] ring-1 ring-inset ring-white/80 shadow-[0_20px_48px_-14px_rgba(18,27,20,0.16)]',
    bottomNavSurface:
      'bg-white/82 backdrop-blur-2xl border-[#DCE3D8] shadow-[0_-8px_24px_rgba(18,27,20,0.08)]',
  };
}
