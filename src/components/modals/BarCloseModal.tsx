import React from 'react';
import { Coins, Share2 } from 'lucide-react';
import type { ActProject, BarCloseCalculation, BarCloseFormState, ThemeClasses } from '../../types/treasury';
import { openWhatsAppWithText } from '../../utils/calculations';
import { formatDateShort, formatEUR, formatNegEUR, formatPosEUR } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface BarCloseModalProps {
  open: boolean;
  form: BarCloseFormState;
  calc: BarCloseCalculation;
  acts: ActProject[];
  theme: ThemeClasses;
  onChangeForm: (next: BarCloseFormState) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const BarCloseModal: React.FC<BarCloseModalProps> = ({
  open,
  form,
  calc,
  acts,
  theme,
  onChangeForm,
  onSubmit,
  onClose,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Arqueig i Tancament de Barra"
      headerIcon={<Coins className="w-5 h-5 text-yellow-500" />}
      maxWidthClass="max-w-lg"
      theme={theme}
    >
      <form onSubmit={onSubmit} className="space-y-3.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="bar-act" className="block font-bold mb-1">
              Acte de la barra
            </label>
            <select
              id="bar-act"
              value={form.act}
              onChange={(e) => onChangeForm({ ...form, act: e.target.value })}
              className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
            >
              {acts.map((a) => (
                <option key={a.id} value={a.name} className={theme.option}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bar-date" className="block font-bold mb-1">
              Data tancament
            </label>
            <input
              id="bar-date"
              type="date"
              value={form.date}
              onChange={(e) => onChangeForm({ ...form, date: e.target.value })}
              className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="bar-label" className="block font-bold mb-1">
            Torn / Concepte
          </label>
          <input
            id="bar-label"
            type="text"
            value={form.label}
            onChange={(e) => onChangeForm({ ...form, label: e.target.value })}
            placeholder="Ex: Recaptació Barra Nit"
            className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
          />
        </div>

        <div className={`p-3.5 rounded-2xl border space-y-2.5 ${theme.subCard}`}>
          <div className={`font-extrabold ${theme.accentText}`}>
            1. Recompte de Bitllets i Monedes (Efectiu)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { key: 'b50', label: 'Bitllets 50 €' },
                { key: 'b20', label: 'Bitllets 20 €' },
                { key: 'b10', label: 'Bitllets 10 €' },
                { key: 'b5', label: 'Bitllets 5 €' },
              ] as const
            ).map((b) => (
              <div key={b.key}>
                <label htmlFor={`bar-${b.key}`} className={`block text-[10px] font-bold mb-1 ${theme.muted}`}>
                  {b.label}
                </label>
                <input
                  id={`bar-${b.key}`}
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form[b.key]}
                  onChange={(e) => onChangeForm({ ...form, [b.key]: e.target.value })}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-center font-bold outline-none ${theme.input}`}
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label htmlFor="bar-coins" className="block font-bold mb-1">
                Total Monedes (€)
              </label>
              <input
                id="bar-coins"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={form.coinsTotal}
                onChange={(e) => onChangeForm({ ...form, coinsTotal: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
              />
            </div>
            <div>
              <label htmlFor="bar-tpv" className="block font-bold mb-1">
                Total Datàfon / TPV (€)
              </label>
              <input
                id="bar-tpv"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={form.tpvTotal}
                onChange={(e) => onChangeForm({ ...form, tpvTotal: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="bar-float" className="font-bold">
            Fons de caixa inicial a descomptar (canvi):
          </label>
          <input
            id="bar-float"
            type="text"
            inputMode="decimal"
            value={form.initialFloat}
            onChange={(e) => onChangeForm({ ...form, initialFloat: e.target.value })}
            className={`w-32 px-3 py-2 rounded-xl border text-right font-bold outline-none ${theme.input}`}
          />
        </div>

        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-1.5">
          <div className="flex justify-between gap-2 text-xs">
            <span>
              Efectiu net (comptat {formatEUR(calc.cashCounted)} - fons {formatEUR(calc.initialFloat)}):
            </span>
            <strong className={`num-tabular shrink-0 ${calc.netCash >= 0 ? theme.incomeText : theme.expenseText}`}>
              {calc.netCash >= 0 ? formatPosEUR(calc.netCash) : formatNegEUR(calc.netCash)}
            </strong>
          </div>
          <div className="flex justify-between gap-2 text-xs">
            <span>Cobraments Datàfon / TPV (directe a Banc):</span>
            <strong className={`num-tabular shrink-0 ${theme.incomeText}`}>{formatPosEUR(calc.tpv)}</strong>
          </div>
          <div
            className={`flex justify-between gap-2 text-sm font-black pt-1.5 border-t border-emerald-500/20 ${
              calc.netProfit >= 0 ? theme.incomeText : theme.expenseText
            }`}
          >
            <span>INGRÉS NET TOTAL BARRA:</span>
            <span className="font-display text-lg num-tabular shrink-0">
              {calc.netProfit >= 0 ? formatPosEUR(calc.netProfit) : formatNegEUR(calc.netProfit)}
            </span>
          </div>
          {calc.tpv > 0 && calc.netCash !== 0 && (
            <div className={`text-[11px] pt-1 ${theme.emeraldText}`}>
              {calc.netCash > 0
                ? 'Es registraran 2 apunts separats (Efectiu i Datàfon/TPV) perquè el marcador de caixa quadri al cèntim.'
                : 'Es registrarà el TPV íntegre al Banc i un ajust d’efectiu negatiu pel fons inicial perquè Efectiu i Banc quadrin exactament.'}
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              openWhatsAppWithText(
                `🍻 *TANCAMENT BARRA: ${form.act.toUpperCase()}*\n📅 Data: ${formatDateShort(form.date)}\n💵 Efectiu comptat: ${formatEUR(calc.cashCounted)}\n💳 Datàfon / TPV: ${formatEUR(calc.tpv)}\n🔄 Fons inicial descomptat: -${formatEUR(calc.initialFloat)}\n💰 *INGRÉS NET BARRA: ${formatEUR(calc.netProfit)}*`
              )
            }
            className={`px-3.5 py-2.5 rounded-xl bg-emerald-500/20 font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${theme.emeraldText}`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold cursor-pointer"
          >
            Registrar ingrés net
          </button>
        </div>
      </form>
    </Modal>
  );
};
