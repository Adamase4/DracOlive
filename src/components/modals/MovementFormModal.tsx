import React, { useState } from 'react';
import { CalendarDays, Camera } from 'lucide-react';
import {
  PAYMENT_METHODS,
  QUICK_TEMPLATES,
} from '../../constants/treasury';
import type { ActProject, Movement, MovementFormState, MovementStatus, MovementType, ThemeClasses } from '../../types/treasury';
import { Modal } from '../ui/Modal';

interface MovementFormModalProps {
  open: boolean;
  editingMovement: Movement | null;
  form: MovementFormState;
  acts: ActProject[];
  eventsList: string[];
  categoriesIngres: string[];
  categoriesDespesa: string[];
  uploadingReceipt: boolean;
  darkMode: boolean;
  theme: ThemeClasses;
  onChangeForm: (updater: (prev: MovementFormState) => MovementFormState) => void;
  onQuickCreateAct: (name: string) => Promise<void>;
  onQuickCreateEvent: (name: string) => Promise<void>;
  onQuickCreateCategory: (name: string, type: MovementType) => Promise<void>;
  onReceiptFileChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onPreviewReceipt: (concept: string, src: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const MovementFormModal: React.FC<MovementFormModalProps> = ({
  open,
  editingMovement,
  form,
  acts,
  eventsList,
  categoriesIngres,
  categoriesDespesa,
  uploadingReceipt,
  darkMode,
  theme,
  onChangeForm,
  onQuickCreateAct,
  onQuickCreateEvent,
  onQuickCreateCategory,
  onReceiptFileChange,
  onPreviewReceipt,
  onSubmit,
  onClose,
}) => {
  const [inlineNewActOpen, setInlineNewActOpen] = useState(false);
  const [inlineNewActName, setInlineNewActName] = useState('');
  const [inlineNewEventOpen, setInlineNewEventOpen] = useState(false);
  const [inlineNewEventName, setInlineNewEventName] = useState('');
  const [inlineNewCategoryOpen, setInlineNewCategoryOpen] = useState(false);
  const [inlineNewCategoryName, setInlineNewCategoryName] = useState('');

  const handleAddAct = async () => {
    const clean = inlineNewActName.trim();
    if (!clean) return;
    await onQuickCreateAct(clean);
    setInlineNewActName('');
    setInlineNewActOpen(false);
  };

  const handleAddEvent = async () => {
    const clean = inlineNewEventName.trim();
    if (!clean) return;
    await onQuickCreateEvent(clean);
    setInlineNewEventName('');
    setInlineNewEventOpen(false);
  };

  const handleAddCategory = async () => {
    const clean = inlineNewCategoryName.trim();
    if (!clean) return;
    await onQuickCreateCategory(clean, form.type);
    setInlineNewCategoryName('');
    setInlineNewCategoryOpen(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingMovement ? 'Editar Moviment' : 'Nou Moviment de Tresoreria'}
      maxWidthClass="max-w-lg"
      theme={theme}
    >
      <form onSubmit={onSubmit} className="space-y-3.5 text-xs">
        {!editingMovement && (
          <div className="space-y-1.5">
            <div className={`text-[10px] font-extrabold uppercase tracking-wider ${theme.muted}`}>
              Plantilles ràpides (1 clic):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    onChangeForm((prev) => ({
                      ...prev,
                      type: tpl.type,
                      category: tpl.category,
                      concept: tpl.concept,
                      paymentMethod: tpl.paymentMethod,
                      pendingReturn: false,
                    }))
                  }
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${theme.pill} hover:border-yellow-400`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`grid grid-cols-2 gap-2 p-1 rounded-xl ${darkMode ? 'bg-black/25' : 'bg-[#ebf2e8]'}`}>
          <button
            type="button"
            onClick={() => {
              setInlineNewCategoryOpen(false);
              onChangeForm((prev) => ({
                ...prev,
                type: 'ingres',
                category: categoriesIngres[0] || 'Barres',
                status: 'pagat',
                pendingReturn: false,
              }));
            }}
            className={`py-2 rounded-lg font-extrabold transition cursor-pointer ${
              form.type === 'ingres' ? 'bg-emerald-500 text-[#091107]' : theme.muted
            }`}
          >
            + Ingrés
          </button>
          <button
            type="button"
            onClick={() => {
              setInlineNewCategoryOpen(false);
              onChangeForm((prev) => ({
                ...prev,
                type: 'despesa',
                category: categoriesDespesa[0] || 'Pirotècnia',
              }));
            }}
            className={`py-2 rounded-lg font-extrabold transition cursor-pointer ${
              form.type === 'despesa' ? 'bg-rose-500 text-white' : theme.muted
            }`}
          >
            - Despesa
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="mov-date" className="block font-bold mb-1">
              Data
            </label>
            <input
              id="mov-date"
              type="date"
              required
              value={form.date}
              onChange={(e) => onChangeForm((prev) => ({ ...prev, date: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
            />
          </div>
          <div>
            <label htmlFor="mov-amount" className="block font-bold mb-1">
              Import (€)
            </label>
            <input
              id="mov-amount"
              type="text"
              inputMode="decimal"
              required
              placeholder="0,00"
              value={form.amount}
              onChange={(e) => onChangeForm((prev) => ({ ...prev, amount: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="mov-concept" className="block font-bold mb-1">
            Concepte
          </label>
          <input
            id="mov-concept"
            type="text"
            required
            placeholder="Ex: Pirotècnia Correfoc, Barra Nit..."
            value={form.concept}
            onChange={(e) => onChangeForm((prev) => ({ ...prev, concept: e.target.value }))}
            className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="mov-act" className="font-bold">
                Acte associat
              </label>
              <button
                type="button"
                onClick={() => setInlineNewActOpen((v) => !v)}
                className={`text-[11px] font-extrabold hover:underline cursor-pointer ${theme.accentText}`}
              >
                {inlineNewActOpen ? 'Cancel·lar' : '+ Nou acte'}
              </button>
            </div>
            {inlineNewActOpen ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Nom del nou acte..."
                  value={inlineNewActName}
                  onChange={(e) => setInlineNewActName(e.target.value)}
                  className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                />
                <button
                  type="button"
                  onClick={() => void handleAddAct()}
                  className="px-2.5 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold cursor-pointer shrink-0"
                >
                  Afegir
                </button>
              </div>
            ) : (
              <select
                id="mov-act"
                value={form.act}
                onChange={(e) => onChangeForm((prev) => ({ ...prev, act: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
              >
                {acts.map((a) => (
                  <option key={a.id} value={a.name} className={theme.option}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="mov-event" className="font-bold flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5 text-yellow-500" />
                <span>Esdeveniment</span>
              </label>
              <button
                type="button"
                onClick={() => setInlineNewEventOpen((v) => !v)}
                className={`text-[11px] font-extrabold hover:underline cursor-pointer ${theme.accentText}`}
              >
                {inlineNewEventOpen ? 'Cancel·lar' : '+ Nou esdev.'}
              </button>
            </div>
            {inlineNewEventOpen ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Ex: Cercavila Diürna..."
                  value={inlineNewEventName}
                  onChange={(e) => setInlineNewEventName(e.target.value)}
                  className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                />
                <button
                  type="button"
                  onClick={() => void handleAddEvent()}
                  className="px-2.5 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold cursor-pointer shrink-0"
                >
                  Afegir
                </button>
              </div>
            ) : (
              <select
                id="mov-event"
                value={form.esdeveniment}
                onChange={(e) => onChangeForm((prev) => ({ ...prev, esdeveniment: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
              >
                {eventsList.map((ev) => (
                  <option key={ev} value={ev} className={theme.option}>
                    {ev}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className={inlineNewCategoryOpen ? 'sm:col-span-3' : ''}>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="mov-category" className="font-bold">
                Categoria
              </label>
              <button
                type="button"
                onClick={() => setInlineNewCategoryOpen((v) => !v)}
                className={`text-[11px] font-extrabold hover:underline cursor-pointer ${theme.accentText}`}
              >
                {inlineNewCategoryOpen ? 'Cancel·lar' : '+ Nova cat.'}
              </button>
            </div>
            {inlineNewCategoryOpen ? (
              <div className="flex gap-1.5">
                <input
                  id="mov-category-new"
                  name="newCategory"
                  type="text"
                  placeholder={`Nova categoria de ${form.type === 'ingres' ? 'ingrés' : 'despesa'}...`}
                  value={inlineNewCategoryName}
                  onChange={(e) => setInlineNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddCategory();
                    }
                  }}
                  className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
                />
                <button
                  type="button"
                  onClick={() => void handleAddCategory()}
                  className="px-3 py-2 rounded-xl bg-yellow-400 text-[#14200f] font-extrabold cursor-pointer shrink-0"
                >
                  Afegir
                </button>
              </div>
            ) : (
              <select
                id="mov-category"
                value={form.category}
                onChange={(e) => onChangeForm((prev) => ({ ...prev, category: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
              >
                {(form.type === 'ingres' ? categoriesIngres : categoriesDespesa).map((c) => (
                  <option key={c} value={c} className={theme.option}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label htmlFor="mov-payment" className="block font-bold mb-1">
              Mètode de pagament
            </label>
            <select
              id="mov-payment"
              value={form.paymentMethod}
              onChange={(e) => onChangeForm((prev) => ({ ...prev, paymentMethod: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm} className={theme.option}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="mov-member" className="block font-bold mb-1">
              Membre / Resp.
            </label>
            <input
              id="mov-member"
              type="text"
              value={form.member}
              onChange={(e) => onChangeForm((prev) => ({ ...prev, member: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
            />
          </div>
        </div>

        {form.type === 'despesa' && (
          <div className={`p-3 rounded-xl border space-y-2 ${theme.subCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="mov-status" className="font-bold">
                Estat de la factura / pagament:
              </label>
              <select
                id="mov-status"
                value={form.status}
                disabled={form.pendingReturn}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    status: e.target.value as MovementStatus,
                    pendingReturn: e.target.value === 'pendent' ? false : prev.pendingReturn,
                  }))
                }
                className={`px-2.5 py-1 rounded-lg border font-bold outline-none disabled:opacity-50 ${theme.input}`}
              >
                <option value="pagat" className={theme.option}>Pagat / Liquidat</option>
                <option value="pendent" className={theme.option}>Pendent de pagar</option>
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.pendingReturn}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    pendingReturn: e.target.checked,
                    status: e.target.checked ? 'pagat' : prev.status,
                  }))
                }
                className="rounded accent-yellow-400"
              />
              <span className={`font-semibold ${theme.amberText}`}>
                Avançat de butxaca (Pendent retornar al membre)
              </span>
            </label>
            {form.pendingReturn && (
              <p className={`text-[11px] ${theme.muted}`}>
                La factura ja ha estat pagada pel membre i queda registrada únicament com a retorn pendent (sense doble recompte).
              </p>
            )}
          </div>
        )}

        {/* Adjuntar foto del tiquet */}
        <div className={`p-3 rounded-xl border space-y-2.5 ${theme.subCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-yellow-500 shrink-0" />
              <span>
                {uploadingReceipt
                  ? 'Comprimint i pujant tiquet...'
                  : form.receiptImage
                  ? 'Tiquet adjuntat i optimitzat ✓'
                  : 'Adjuntar foto del tiquet (compressió auto)'}
              </span>
            </div>
            <label className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${theme.warningBtn}`}>
              {form.receiptImage ? 'Canviar foto' : 'Pujar foto'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void onReceiptFileChange(e)}
                className="hidden"
              />
            </label>
          </div>
          {form.receiptImage && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <img
                src={form.receiptImage}
                alt="Miniatura tiquet"
                onClick={() => onPreviewReceipt(form.concept || 'Tiquet adjunt', form.receiptImage)}
                className="h-16 w-24 object-cover rounded-lg border border-yellow-400/40 cursor-pointer"
                title="Prem per ampliar el tiquet"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeForm((prev) => ({ ...prev, receiptImage: '', receiptStoragePath: undefined }))
                }
                className={`px-2.5 py-1 rounded-lg bg-rose-500/15 font-bold cursor-pointer ${theme.expenseText}`}
              >
                Treure foto
              </button>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="mov-notes" className="block font-bold mb-1">
            Notes addicionals
          </label>
          <input
            id="mov-notes"
            type="text"
            placeholder="Núm. factura, observacions..."
            value={form.notes}
            onChange={(e) => onChangeForm((prev) => ({ ...prev, notes: e.target.value }))}
            className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2.5 rounded-xl border font-bold cursor-pointer ${theme.pill}`}
          >
            Cancel·lar
          </button>
          <button
            type="submit"
            disabled={uploadingReceipt}
            className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-[#14200f] font-extrabold cursor-pointer"
          >
            Desar moviment
          </button>
        </div>
      </form>
    </Modal>
  );
};
