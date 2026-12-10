import React from 'react';
import { Camera, Cloud, ShieldCheck } from 'lucide-react';
import type { FirebaseConfig, FirebaseStatus, Movement, ThemeClasses } from '../../types/treasury';
import { isValidReceiptSrc } from '../../utils/validation';
import { Modal } from '../ui/Modal';

export const YearModal: React.FC<{
  open: boolean;
  value: string;
  theme: ThemeClasses;
  onChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}> = ({ open, value, theme, onChange, onSubmit, onClose }) => (
  <Modal open={open} onClose={onClose} title="Nou Exercici Anual" maxWidthClass="max-w-xs" theme={theme}>
    <form onSubmit={onSubmit} className="space-y-3 text-xs">
      <label htmlFor="new-year-input" className="block font-bold">
        Any de l’exercici (ex. 2027):
      </label>
      <input
        id="new-year-input"
        type="text"
        maxLength={4}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        className={`w-full px-3 py-2.5 rounded-xl border font-bold text-center text-base outline-none ${theme.input}`}
      />
      <button
        type="submit"
        className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold cursor-pointer"
      >
        Afegir exercici
      </button>
    </form>
  </Modal>
);

export const PinModal: React.FC<{
  open: boolean;
  hasPinProtection: boolean;
  isUnlocked: boolean;
  pinInput: string;
  newPinInput: string;
  pinError: string;
  cooldownSec: number;
  theme: ThemeClasses;
  onChangePinInput: (val: string) => void;
  onChangeNewPinInput: (val: string) => void;
  onVerifyPin: (e: React.FormEvent) => void;
  onSaveNewPin: (e: React.FormEvent) => void;
  onRemovePin: () => void;
  onClose: () => void;
}> = ({
  open,
  hasPinProtection,
  isUnlocked,
  pinInput,
  newPinInput,
  pinError,
  cooldownSec,
  theme,
  onChangePinInput,
  onChangeNewPinInput,
  onVerifyPin,
  onSaveNewPin,
  onRemovePin,
  onClose,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Seguretat Tresoreria (PIN)"
    headerIcon={<ShieldCheck className="w-5 h-5 text-yellow-500" />}
    maxWidthClass="max-w-sm"
    theme={theme}
  >
    {pinError && (
      <div className={`p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-bold ${theme.expenseText}`}>
        {pinError}
      </div>
    )}

    {hasPinProtection && !isUnlocked ? (
      <form onSubmit={onVerifyPin} className="space-y-3 text-xs">
        <p className={theme.muted}>
          L’edició està bloquejada per evitar canvis accidentals. Introdueix el PIN de 4 dígits de la Junta:
        </p>
        <input
          id="pin-verify-input"
          name="pin"
          type="password"
          autoComplete="current-password"
          maxLength={4}
          inputMode="numeric"
          autoFocus
          disabled={cooldownSec > 0}
          placeholder="••••"
          aria-label="PIN de 4 dígits"
          value={pinInput}
          onChange={(e) => onChangePinInput(e.target.value.replace(/\D/g, ''))}
          className={`w-full text-center tracking-[0.6em] text-xl font-black py-3 rounded-xl border outline-none disabled:opacity-50 ${theme.input}`}
        />
        <button
          type="submit"
          disabled={cooldownSec > 0}
          className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-[#14200f] font-extrabold cursor-pointer"
        >
          {cooldownSec > 0 ? `Espera ${cooldownSec}s...` : 'Desbloquejar Tresoreria'}
        </button>
      </form>
    ) : (
      <form onSubmit={onSaveNewPin} className="space-y-3 text-xs">
        <p className={theme.muted}>
          Defineix un PIN de 4 dígits (emmagatzemat com a hash SHA-256) per protegir l’edició a la interfície.
        </p>
        <input
          id="pin-new-input"
          name="newPin"
          type="password"
          autoComplete="new-password"
          maxLength={4}
          inputMode="numeric"
          placeholder="Nou PIN (4 dígits)"
          aria-label="Nou PIN de 4 dígits"
          value={newPinInput}
          onChange={(e) => onChangeNewPinInput(e.target.value.replace(/\D/g, ''))}
          className={`w-full text-center tracking-[0.4em] text-lg font-black py-2.5 rounded-xl border outline-none ${theme.input}`}
        />
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold cursor-pointer"
        >
          {hasPinProtection ? 'Actualitzar PIN' : 'Activar PIN de 4 dígits'}
        </button>
        {hasPinProtection && (
          <button
            type="button"
            onClick={onRemovePin}
            className={`w-full py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 font-bold cursor-pointer ${theme.expenseText}`}
          >
            Desactivar protecció PIN
          </button>
        )}
        <p className={`text-[11px] leading-relaxed pt-1 ${theme.muted}`}>
          Nota de seguretat: per protecció estricta a nivell de servidor, desplega el fitxer <code>firestore.rules</code> amb comptes de Junta a Firebase Auth.
        </p>
      </form>
    )}
  </Modal>
);

export const CloudModal: React.FC<{
  open: boolean;
  fbConfig: FirebaseConfig | null;
  fbStatus: FirebaseStatus;
  fbErrorMsg: string;
  hasCustomConfig: boolean;
  rawFbConfigText: string;
  theme: ThemeClasses;
  onChangeRawConfig: (val: string) => void;
  onSaveCustomConfig: (e: React.FormEvent) => void;
  onResetCustomConfig: () => void;
  onSyncOfficialData: () => void;
  onClose: () => void;
}> = ({
  open,
  fbConfig,
  fbStatus,
  fbErrorMsg,
  hasCustomConfig,
  rawFbConfigText,
  theme,
  onChangeRawConfig,
  onSaveCustomConfig,
  onResetCustomConfig,
  onSyncOfficialData,
  onClose,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Sincronització al Núvol (Firebase)"
    headerIcon={<Cloud className="w-5 h-5 text-emerald-500" />}
    maxWidthClass="max-w-lg"
    theme={theme}
  >
    <div className={`p-3.5 rounded-2xl border text-xs space-y-1 ${theme.subCard}`}>
      <div className="font-bold">
        Estat actual:{' '}
        <span className={fbStatus === 'synced' ? theme.incomeText : theme.amberText}>
          {fbStatus === 'synced'
            ? `Connectat al projecte "${fbConfig?.projectId}"`
            : fbStatus === 'connecting'
            ? 'Connectant...'
            : 'Mode local / pendent de connectar'}
        </span>
      </div>
      {fbErrorMsg && <div className={`font-semibold ${theme.expenseText}`}>{fbErrorMsg}</div>}
      <p className={theme.muted}>
        Tots els dispositius (ordinador i mòbils de la Junta) comparteixen automàticament moviments, tiquets i llistes.
      </p>
    </div>

    <form onSubmit={onSaveCustomConfig} className="space-y-3 text-xs">
      <label htmlFor="fb-config-input" className="block font-bold">
        Enganxa aquí el bloc <code className={theme.accentText}>firebaseConfig</code> del teu projecte Firebase:
      </label>
      <textarea
        id="fb-config-input"
        rows={5}
        value={rawFbConfigText}
        onChange={(e) => onChangeRawConfig(e.target.value)}
        placeholder={`apiKey: "AIzaSy...",\nauthDomain: "el-tresor-del-drac.firebaseapp.com",\nprojectId: "el-tresor-del-drac",\nstorageBucket: "...",\nmessagingSenderId: "...",\nappId: "..."`}
        className={`w-full p-3 rounded-xl border font-mono text-[11px] outline-none ${theme.input}`}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onSyncOfficialData}
            className={`px-3.5 py-2 rounded-xl font-extrabold cursor-pointer ${theme.warningBtn}`}
          >
            Carregar 83 oficials
          </button>
          {hasCustomConfig && (
            <button
              type="button"
              onClick={onResetCustomConfig}
              className={`px-3 py-2 rounded-xl border font-bold cursor-pointer ${theme.pill}`}
            >
              Usar config per defecte
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl border font-bold cursor-pointer ${theme.pill}`}
          >
            Tancar
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#091107] font-extrabold cursor-pointer"
          >
            Connectar Núvol
          </button>
        </div>
      </div>
    </form>
  </Modal>
);

export const CaptureReceiptModal: React.FC<{
  open: boolean;
  loading: boolean;
  theme: ThemeClasses;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onClose: () => void;
}> = ({ open, loading, theme, onFileUpload, onClose }) => (
  <Modal open={open} onClose={onClose} title="Capturar Foto de Tiquet" maxWidthClass="max-w-md" theme={theme}>
    <div className={`p-6 rounded-2xl border-2 border-dashed border-yellow-400/40 space-y-3 text-center ${theme.subCard}`}>
      <Camera className="w-10 h-10 text-yellow-500 mx-auto" />
      <div className="font-bold text-sm">Fes una foto o selecciona un tiquet</div>
      <p className={`text-xs ${theme.muted}`}>
        Comprimim automàticament la imatge (~120 KB) i obrim el formulari del nou moviment amb el justificant ja adjuntat.
      </p>
      <label className="inline-block px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs cursor-pointer">
        {loading ? 'Optimitzant imatge...' : 'Seleccionar o fer foto'}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void onFileUpload(e)}
          className="hidden"
        />
      </label>
    </div>
  </Modal>
);

export const InstallPwaModal: React.FC<{
  open: boolean;
  theme: ThemeClasses;
  onClose: () => void;
}> = ({ open, theme, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Instal·lar El Tresor del Drac al Mòbil"
    maxWidthClass="max-w-md"
    theme={theme}
  >
    <div className="space-y-3 text-xs leading-relaxed">
      <div className={`p-3.5 rounded-2xl border ${theme.subCard}`}>
        <div className={`font-extrabold mb-1 ${theme.accentText}`}>📱 iPhone (Safari):</div>
        <p>
          Prem la icona de <strong>Compartir</strong> (quadrat amb fletxa cap amunt a baix) i selecciona{' '}
          <strong>«Afegir a la pantalla d’inici»</strong>.
        </p>
      </div>
      <div className={`p-3.5 rounded-2xl border ${theme.subCard}`}>
        <div className={`font-extrabold mb-1 ${theme.emeraldText}`}>🤖 Android (Chrome):</div>
        <p>
          Prem el menú <strong>⋮</strong> de dalt a la dreta i toca <strong>«Instal·lar aplicació»</strong> o{' '}
          <strong>«Afegir a la pantalla d’inici»</strong>.
        </p>
      </div>
    </div>
    <button
      type="button"
      onClick={onClose}
      className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#14200f] font-extrabold text-xs cursor-pointer"
    >
      Entesos!
    </button>
  </Modal>
);

export const ReceiptPreviewModal: React.FC<{
  preview: Partial<Movement> | null;
  theme: ThemeClasses;
  onClose: () => void;
}> = ({ preview, theme, onClose }) => {
  if (!preview) return null;
  return (
    <Modal
      open={Boolean(preview)}
      onClose={onClose}
      title={preview.concept || 'Tiquet adjunt'}
      maxWidthClass="max-w-lg"
      theme={theme}
    >
      {isValidReceiptSrc(preview.receiptImage) ? (
        <img
          src={preview.receiptImage}
          alt={`Tiquet de ${preview.concept || 'moviment'}`}
          className="w-full max-h-[70dvh] object-contain rounded-2xl bg-black"
        />
      ) : (
        <div className={`p-6 rounded-2xl border border-dashed text-center text-xs ${theme.subCard}`}>
          <div className="font-bold">Sense tiquet adjunt</div>
        </div>
      )}
    </Modal>
  );
};
