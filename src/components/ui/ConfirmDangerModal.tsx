// Modal structurée et institutionnelle de confirmation pour toute action critique ou irréversible
import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckSquare, ShieldAlert, X } from 'lucide-react';

export interface ConfirmDangerModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  severity?: 'CRITIQUE' | 'SENSIBLE';
  targetSummary?: string;
  impacts?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  requirePhrase?: string;
  requireCheckbox?: string;
}

export const ConfirmDangerModal: React.FC<ConfirmDangerModalProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  severity = 'CRITIQUE',
  targetSummary,
  impacts = [],
  confirmLabel = 'Confirmer l’action',
  cancelLabel = 'Annuler',
  requirePhrase,
  requireCheckbox,
}) => {
  const [typedPhrase, setTypedPhrase] = useState('');
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!open) {
      setTypedPhrase('');
      setChecked(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isCritical = severity === 'CRITIQUE';
  const phraseOk =
    !requirePhrase ||
    typedPhrase.trim().toUpperCase() === requirePhrase.trim().toUpperCase();
  const checkboxOk = !requireCheckbox || checked;
  const canSubmit = phraseOk && checkboxOk;

  const handleConfirm = () => {
    if (!canSubmit) return;
    onConfirm();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-danger-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[2px] sm:p-4"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#E3E8EF] bg-white shadow-2xl dark:border-slate-700 dark:bg-[#11192C]">
        {/* En-tête de sécurité */}
        <div
          className={`flex items-start justify-between gap-3 border-b px-4 py-4 sm:px-6 ${
            isCritical
              ? 'border-red-200 bg-red-50/70 dark:border-rose-900/60 dark:bg-rose-950/35'
              : 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                isCritical
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-[#D97706] text-white'
              }`}
            >
              {isCritical ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div
                className={`text-[11px] font-semibold tracking-wider uppercase ${
                  isCritical
                    ? 'text-[#C8102E] dark:text-rose-300'
                    : 'text-[#B45309] dark:text-amber-300'
                }`}
              >
                {isCritical
                  ? 'Action irréversible · Confirmation requise'
                  : 'Opération sensible · Vérification requise'}
              </div>
              <h2
                id="confirm-danger-title"
                className="font-display mt-0.5 text-base font-bold text-[#0F172A] sm:text-lg dark:text-white"
              >
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de confirmation"
            className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-white/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Corps structuré */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          <p className="text-sm leading-relaxed text-[#334155] dark:text-slate-300">
            {description}
          </p>

          {targetSummary && (
            <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                Élément concerné
              </div>
              <div className="mt-0.5 text-sm font-semibold text-[#0F172A] dark:text-white">
                {targetSummary}
              </div>
            </div>
          )}

          {impacts.length > 0 && (
            <div className="rounded-lg border border-[#E3E8EF] bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
              <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                Conséquences de cette opération :
              </div>
              <ul className="mt-2 space-y-1.5">
                {impacts.map((imp, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-[#475569] dark:text-slate-300"
                  >
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        isCritical ? 'bg-[#C8102E]' : 'bg-[#D97706]'
                      }`}
                    />
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {requireCheckbox && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs text-[#0F172A] dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-200">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#C8102E] focus:ring-[#C8102E]"
              />
              <span className="leading-relaxed font-medium">{requireCheckbox}</span>
            </label>
          )}

          {requirePhrase && (
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                Pour confirmer, saisissez exactement{' '}
                <span className="font-mono-tabular rounded border border-[#E3E8EF] bg-slate-100 px-1.5 py-0.5 text-[#C8102E] dark:border-slate-700 dark:bg-slate-800 dark:text-rose-300">
                  {requirePhrase}
                </span>
              </label>
              <input
                type="text"
                value={typedPhrase}
                onChange={(e) => setTypedPhrase(e.target.value)}
                placeholder={requirePhrase}
                autoFocus
                className="font-mono-tabular mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}
        </div>

        {/* Pied de page avec actions claires */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E3E8EF] bg-[#F8FAFC] px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleConfirm}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 ${
              isCritical
                ? 'bg-[#C8102E] hover:bg-[#A60D26] focus-visible:ring-[#C8102E]'
                : 'bg-[#D97706] hover:bg-[#B45309] focus-visible:ring-[#D97706]'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
