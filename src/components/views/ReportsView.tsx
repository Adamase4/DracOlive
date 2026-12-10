import React, { useState } from 'react';
import { Cloud, Download, Printer, Share2 } from 'lucide-react';
import type { ActWithTotals, FirebaseStatus, ThemeClasses, TreasuryStats } from '../../types/treasury';
import {
  formatEUR,
  formatNegEUR,
  formatPosEUR,
  formatSignedEUR,
} from '../../utils/formatters';

interface ReportsViewProps {
  theme: ThemeClasses;
  selectedYear: string;
  stats: TreasuryStats;
  actsWithTotals: ActWithTotals[];
  fbStatus: FirebaseStatus;
  onShareWhatsApp: () => void;
  onExportJson: () => void;
  onImportJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onImportSpreadsheet: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSyncOfficialData: () => void;
  onOpenCloud: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  theme,
  selectedYear,
  stats,
  actsWithTotals,
  fbStatus,
  onShareWhatsApp,
  onExportJson,
  onImportJson,
  onImportSpreadsheet,
  onSyncOfficialData,
  onOpenCloud,
}) => {
  const [issuedDateLabel] = useState(() => new Date().toLocaleDateString('ca-ES'));

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-black">
            Informes, Còpies i Acta de Tresoreria
          </h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Genera l’acta oficial per a l’Assemblea, exporta còpies de seguretat i gestiona el núvol
          </p>
        </div>
        <button
          type="button"
          onClick={onShareWhatsApp}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs transition cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>Enviar resum per WhatsApp</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 no-print">
        <div className={`rounded-2xl border p-5 space-y-3 ${theme.card}`}>
          <div className={`w-10 h-10 rounded-xl bg-yellow-400/15 flex items-center justify-center ${theme.accentText}`}>
            <Printer className="w-5 h-5" />
          </div>
          <h3 className="font-display font-extrabold text-base">Acta Econòmica PDF</h3>
          <p className={`text-xs leading-relaxed ${theme.muted}`}>
            Imprimeix o desa en PDF l’estat de comptes oficial amb el balanç per actes i pendents per presentar a la Junta.
          </p>
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full py-2.5 px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs transition cursor-pointer"
          >
            Imprimir / Desar Acta PDF
          </button>
        </div>

        <div className={`rounded-2xl border p-5 space-y-3 ${theme.card}`}>
          <div className={`w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center ${theme.incomeText}`}>
            <Download className="w-5 h-5" />
          </div>
          <h3 className="font-display font-extrabold text-base">Còpia Integral (.json)</h3>
          <p className={`text-xs leading-relaxed ${theme.muted}`}>
            Descarrega una còpia de seguretat completa de tots els moviments i tiquets o restaura una còpia prèvia.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold text-xs transition cursor-pointer"
            >
              Exportar .json
            </button>
            <label className={`flex-1 py-2.5 px-3 rounded-xl border text-center font-bold text-xs cursor-pointer transition ${theme.pill}`}>
              Restaurar .json
              <input type="file" accept=".json" onChange={onImportJson} className="hidden" />
            </label>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <label className={`flex-1 py-2 px-3 rounded-xl border text-center font-bold text-xs cursor-pointer transition ${theme.pill} hover:border-yellow-400`}>
              Importar Excel / CSV
              <input
                type="file"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={onImportSpreadsheet}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={onSyncOfficialData}
              className={`flex-1 py-2 px-3 rounded-xl font-extrabold text-xs transition cursor-pointer ${theme.warningBtn}`}
            >
              Carregar 83 oficials
            </button>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 space-y-3 ${theme.card}`}>
          <div className={`w-10 h-10 rounded-xl bg-sky-500/15 flex items-center justify-center ${theme.skyText}`}>
            <Cloud className="w-5 h-5" />
          </div>
          <h3 className="font-display font-extrabold text-base">Sincronització al Núvol</h3>
          <p className={`text-xs leading-relaxed ${theme.muted}`}>
            Estat actual:{' '}
            <strong className={fbStatus === 'synced' ? theme.incomeText : theme.amberText}>
              {fbStatus === 'synced'
                ? 'Connectat i sincronitzat en temps real'
                : 'Mode local (configura Firebase)'}
            </strong>
          </p>
          <button
            type="button"
            onClick={onOpenCloud}
            className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
          >
            Configurar / Revisar Núvol
          </button>
        </div>
      </div>

      {/* Vista prèvia imprimible de l'Acta (amb classes print-* per contrast impecable en PDF) */}
      <div className={`rounded-2xl border p-6 space-y-5 print-surface ${theme.card}`}>
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${theme.divider}`}>
          <div>
            <h2 className="font-display font-black text-xl">
              Resum Comptable Oficial — El Tresor del Drac
            </h2>
            <p className={`text-xs print-muted ${theme.muted}`}>
              Exercici: {selectedYear} · Emès el {issuedDateLabel}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className={`text-xs print-muted ${theme.muted}`}>
              Saldo Net en Caixa ({formatEUR(stats.efectiu)} efectiu · {formatEUR(stats.banc)} banc)
            </div>
            <div className={`font-display font-black text-2xl num-tabular print-accent ${theme.accentText}`}>
              {formatEUR(stats.saldo)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Total Ingressos</div>
            <div className={`font-black text-base num-tabular mt-0.5 print-income ${theme.incomeText}`}>
              {formatPosEUR(stats.ingressos)}
            </div>
          </div>
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Total Despeses</div>
            <div className={`font-black text-base num-tabular mt-0.5 print-expense ${theme.expenseText}`}>
              {formatNegEUR(stats.despeses)}
            </div>
          </div>
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Retorns Pendents</div>
            <div className={`font-black text-base num-tabular mt-0.5 print-expense ${theme.expenseText}`}>
              {formatNegEUR(stats.retornsPendentsTotal)}
            </div>
          </div>
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Factures Per Pagar</div>
            <div className={`font-black text-base num-tabular mt-0.5 print-expense ${theme.expenseText}`}>
              {formatNegEUR(stats.facturesPendentsTotal)}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-display font-bold text-sm">Desglossament per Actes i Partides</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={`border-b opacity-80 ${theme.divider}`}>
                  <th className="py-2 pr-4">Acte / Partida</th>
                  <th className="py-2 px-3 text-right">Ingressos</th>
                  <th className="py-2 px-3 text-right">Despeses</th>
                  <th className="py-2 pl-3 text-right">Balanç Net</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${theme.divideList}`}>
                {actsWithTotals.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 pr-4 font-semibold">{a.name}</td>
                    <td className={`py-2 px-3 text-right font-bold num-tabular print-income ${theme.incomeText}`}>
                      {formatPosEUR(a.ingressos)}
                    </td>
                    <td className={`py-2 px-3 text-right font-bold num-tabular print-expense ${theme.expenseText}`}>
                      {formatNegEUR(a.despeses)}
                    </td>
                    <td
                      className={`py-2 pl-3 text-right font-bold num-tabular ${
                        a.balanc >= 0 ? `print-income ${theme.incomeText}` : `print-expense ${theme.expenseText}`
                      }`}
                    >
                      {formatSignedEUR(a.balanc)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
