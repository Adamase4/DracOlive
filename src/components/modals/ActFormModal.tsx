import React from 'react';
import type { ActFormState, ActProject, ThemeClasses } from '../../types/treasury';
import { Modal } from '../ui/Modal';

interface ActFormModalProps {
  open: boolean;
  editingAct: ActProject | null;
  form: ActFormState;
  theme: ThemeClasses;
  onChangeForm: (next: ActFormState) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const ActFormModal: React.FC<ActFormModalProps> = ({
  open,
  editingAct,
  form,
  theme,
  onChangeForm,
  onSubmit,
  onClose,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingAct ? 'Editar Acte o Projecte' : 'Crear Nou Acte o Projecte'}
      maxWidthClass="max-w-md"
      theme={theme}
    >
      <form onSubmit={onSubmit} className="space-y-3 text-xs">
        <div>
          <label htmlFor="act-name" className="block font-bold mb-1">
            Nom de l’acte
          </label>
          <input
            id="act-name"
            type="text"
            required
            placeholder="Ex: Correfoc de Primavera 2027"
            value={form.name}
            onChange={(e) => onChangeForm({ ...form, name: e.target.value })}
            className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="act-date" className="block font-bold mb-1">
              Data
            </label>
            <input
              id="act-date"
              type="date"
              value={form.date}
              onChange={(e) => onChangeForm({ ...form, date: e.target.value })}
              className={`w-full px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
            />
          </div>
          <div>
            <label htmlFor="act-budget" className="block font-bold mb-1">
              Pressupost (€)
            </label>
            <input
              id="act-budget"
              type="number"
              min="0"
              step="0.01"
              placeholder="1500"
              value={form.budget}
              onChange={(e) => onChangeForm({ ...form, budget: e.target.value })}
              className={`w-full px-2.5 py-2 rounded-xl border outline-none ${theme.input}`}
            />
          </div>
          <div>
            <label htmlFor="act-status" className="block font-bold mb-1">
              Estat
            </label>
            <select
              id="act-status"
              value={form.status}
              onChange={(e) => onChangeForm({ ...form, status: e.target.value })}
              className={`w-full px-2.5 py-2 rounded-xl border font-bold outline-none ${theme.input}`}
            >
              <option value="Actiu" className={theme.option}>Actiu</option>
              <option value="Tancat" className={theme.option}>Tancat</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="act-desc" className="block font-bold mb-1">
            Descripció
          </label>
          <input
            id="act-desc"
            type="text"
            placeholder="Breu resum de l'acte..."
            value={form.description}
            onChange={(e) => onChangeForm({ ...form, description: e.target.value })}
            className={`w-full px-3 py-2 rounded-xl border outline-none ${theme.input}`}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl border font-bold cursor-pointer ${theme.pill}`}
          >
            Cancel·lar
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold cursor-pointer"
          >
            {editingAct ? 'Guardar canvis' : 'Crear acte'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
