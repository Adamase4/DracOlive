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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Informes, còpies i acta de tresoreria
          </h1>
          <p className={`text-xs sm:text-sm ${theme.muted}`}>
            Genera l’acta oficial per a l’Assemblea, gestiona còpies de seguretat i revisa el núvol
          </p>
        </div>
        <button
          type="button"
          onClick={onShareWhatsApp}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${theme.whatsappBtn}`}
        >
          <Share2 className="w-4 h-4" />
          <span>Enviar resum per WhatsApp</span>
        </button>
      </div>

      {/* 3 targetes alineades al peu amb flex-col + mt-auto i jerarquia de botons coherent */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 no-print">
        <div className={`rounded-2xl border p-5 flex flex-col gap-3 ${theme.card}`}>
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${theme.subCard} ${theme.accentText}`}>
            <Printer className="w-4 h-4" />
          </div>
          <h2 className="font-display font-bold text-base">Acta econòmica PDF</h2>
          <p className={`text-xs leading-relaxed ${theme.muted}`}>
            Imprimeix o desa en PDF l’estat de comptes oficial amb el balanç per actes i pendents per presentar a la Junta.
          </p>
          <button
            type="button"
            onClick={() => window.print()}
            className={`mt-auto w-full py-2.5 px-4 rounded-xl text-xs transition cursor-pointer ${theme.primaryBtn}`}
          >
            Imprimir / Desar Acta PDF
          </button>
        </div>

        <div className={`rounded-2xl border p-5 flex flex-col gap-3 ${theme.card}`}>
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${theme.subCard} ${theme.incomeText}`}>
            <Download className="w-4 h-4" />
          </div>
          <h2 className="font-display font-bold text-base">Còpia integral i importació</h2>
          <p className={`text-xs leading-relaxed ${theme.muted}`}>
            Exporta una còpia completa (.json), restaura un fitxer previ o importa dades des d’Excel/CSV.
          </p>
          <div className="mt-auto space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className={`py-2 px-3 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
              >
                Exportar .json
              </button>
              <label className={`py-2 px-3 rounded-xl text-center text-xs cursor-pointer transition ${theme.secondaryBtn}`}>
                Restaurar .json
                <input type="file" accept=".json" onChange={onImportJson} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className={`py-2 px-3 rounded-xl text-center text-xs cursor-pointer transition ${theme.secondaryBtn}`}>
                Excel / CSV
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
                className={`py-2 px-3 rounded-xl font-semibold text-xs transition cursor-pointer ${theme.warningBtn}`}
              >
                83 oficials
              </button>
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 flex flex-col gap-3 ${theme.card}`}>
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${theme.subCard} ${theme.skyText}`}>
            <Cloud className="w-4 h-4" />
          </div>
          <h2 className="font-display font-bold text-base">Sincronització al núvol</h2>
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
            className={`mt-auto w-full py-2.5 px-4 rounded-xl text-xs transition cursor-pointer ${theme.secondaryBtn}`}
          >
            Configurar / Revisar núvol
          </button>
        </div>
      </div>

      {/* Vista prèvia imprimible de l'Acta */}
      <div className={`rounded-2xl border p-5 sm:p-6 space-y-5 print-surface ${theme.card}`}>
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${theme.divider}`}>
          <div>
            <h2 className="font-display font-bold text-xl">
              Resum comptable oficial — El Tresor del Drac
            </h2>
            <p className={`text-xs print-muted ${theme.muted}`}>
              Exercici: {selectedYear} · Emès el {issuedDateLabel}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className={`text-xs print-muted ${theme.muted}`}>
              Saldo net ({formatEUR(stats.efectiu)} efectiu · {formatEUR(stats.banc)} banc)
            </div>
            <div className={`font-display font-extrabold text-2xl num-tabular print-accent ${theme.accentText}`}>
              {formatEUR(stats.saldo)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Total ingressos</div>
            <div
              className={`font-bold text-base num-tabular mt-0.5 print-income ${
                stats.ingressos === 0 ? theme.muted : theme.incomeText
              }`}
            >
              {formatPosEUR(stats.ingressos)}
            </div>
          </div>
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Total despeses</div>
            <div
              className={`font-bold text-base num-tabular mt-0.5 print-expense ${
                stats.despeses === 0 ? theme.muted : theme.expenseText
              }`}
            >
              {formatNegEUR(stats.despeses)}
            </div>
          </div>
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Retorns pendents</div>
            <div
              className={`font-bold text-base num-tabular mt-0.5 ${
                stats.retornsPendentsTotal > 0 ? `print-expense ${theme.expenseText}` : `print-muted ${theme.muted}`
              }`}
            >
              {formatNegEUR(stats.retornsPendentsTotal)}
            </div>
          </div>
          <div className={`p-3 rounded-xl border print-surface ${theme.subCard}`}>
            <div className={`print-muted ${theme.muted}`}>Factures per pagar</div>
            <div
              className={`font-bold text-base num-tabular mt-0.5 ${
                stats.facturesPendentsTotal > 0 ? `print-expense ${theme.expenseText}` : `print-muted ${theme.muted}`
              }`}
            >
              {formatNegEUR(stats.facturesPendentsTotal)}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-display font-bold text-sm">Desglossament per actes i partides</h3>
          <div className="overflow-x-auto custom-scroll">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={`border-b ${theme.divider} ${theme.muted}`}>
                  <th className="py-2 pr-4 font-semibold">Acte / Partida</th>
                  <th className="py-2 px-3 text-right font-semibold">Ingressos</th>
                  <th className="py-2 px-3 text-right font-semibold">Despeses</th>
                  <th className="py-2 pl-3 text-right font-semibold">Balanç net</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${theme.divideList}`}>
                {actsWithTotals.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-medium">{a.name}</td>
                    <td
                      className={`py-2.5 px-3 text-right font-semibold num-tabular ${
                        a.ingressos > 0 ? `print-income ${theme.incomeText}` : `print-muted ${theme.muted}`
                      }`}
                    >
                      {formatPosEUR(a.ingressos)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-semibold num-tabular ${
                        a.despeses > 0 ? `print-expense ${theme.expenseText}` : `print-muted ${theme.muted}`
                      }`}
                    >
                      {formatNegEUR(a.despeses)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-semibold num-tabular ${
                        a.balanc > 0
                          ? `print-income ${theme.incomeText}`
                          : a.balanc < 0
                          ? `print-expense ${theme.expenseText}`
                          : `print-muted ${theme.muted}`
                      }`}
                    >
                      {a.balanc === 0 ? formatEUR(0) : formatSignedEUR(a.balanc)}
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
