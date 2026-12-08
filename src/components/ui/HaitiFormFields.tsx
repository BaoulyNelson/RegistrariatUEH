// Champs spécialisés Haïti / UEH : téléphone (+509 figé) et exclusivité NIF / CIN
import React, { useEffect, useRef, useState } from 'react';
import {
  buildHaitiFullPhone,
  extractHaitiLocalDigits,
  formatHaitiNifLive,
  formatHaitiPhoneLocal,
} from '../../services/validationHelper';

export interface HaitiPhoneInputProps {
  value: string;
  onChange: (fullPhone: string) => void;
  required?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}

/**
 * Champ téléphone avec préfixe "+509" automatiquement figé (non modifiable, non supprimable)
 * et formatage automatique XXXX-XXXX des 8 chiffres locaux.
 */
export const HaitiPhoneInput: React.FC<HaitiPhoneInputProps> = ({
  value,
  onChange,
  required = false,
  placeholder = '3710-2410',
  className = '',
  inputClassName = '',
}) => {
  const [localDisplay, setLocalDisplay] = useState<string>(() => {
    const d = extractHaitiLocalDigits(value);
    return d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4, 8)}` : d;
  });

  useEffect(() => {
    const propDigits = extractHaitiLocalDigits(value);
    const localDigits = localDisplay.replace(/\D/g, '');
    if (propDigits !== localDigits) {
      setLocalDisplay(
        propDigits.length > 4
          ? `${propDigits.slice(0, 4)}-${propDigits.slice(4, 8)}`
          : propDigits
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextLocal = formatHaitiPhoneLocal(e.target.value, localDisplay);
    setLocalDisplay(nextLocal);
    onChange(buildHaitiFullPhone(nextLocal));
  };

  return (
    <div
      className={`flex w-full items-center overflow-hidden rounded-lg border border-[#E3E8EF] bg-white focus-within:border-[#14307A] dark:border-slate-700 dark:bg-slate-900 ${className}`}
    >
      <span
        aria-hidden="true"
        className="font-mono-tabular shrink-0 select-none border-r border-[#E3E8EF] bg-[#F8FAFC] px-2.5 py-2 font-semibold text-[#14307A] dark:border-slate-700 dark:bg-slate-800/80 dark:text-blue-300"
      >
        +509
      </span>
      <input
        type="tel"
        inputMode="numeric"
        required={required}
        value={localDisplay}
        onChange={handleChange}
        maxLength={9}
        placeholder={placeholder}
        aria-label="Numéro de téléphone Haïti (+509)"
        className={`font-mono-tabular min-w-0 flex-1 bg-transparent px-3 py-2 text-[#0F172A] focus:outline-none dark:text-white ${inputClassName}`}
      />
    </div>
  );
};

export interface ExclusiveNifCinFieldsProps {
  nif: string;
  ninu: string;
  onChange: (next: { nif: string; ninu: string }) => void;
  nifLabel?: string;
  nifPlaceholder?: string;
  cinLabel?: string;
  cinPlaceholder?: string;
  hintText?: string;
  switchToCinLabel?: string;
  switchToNifLabel?: string;
  onActiveFieldChange?: (field: 'nif' | 'ninu' | null) => void;
}

/**
 * Saisie exclusive NIF OU CIN/NINU :
 * dès que le candidat est dans l'un des deux champs ou y a saisi une valeur,
 * l'autre champ disparaît automatiquement. Le NIF ajoute ses tirets en temps réel.
 */
export const ExclusiveNifCinFields: React.FC<ExclusiveNifCinFieldsProps> = ({
  nif,
  ninu,
  onChange,
  nifLabel = 'NIF (10 chiffres)',
  nifPlaceholder = '123-456-789-0',
  cinLabel = 'CIN / NINU',
  cinPlaceholder = 'Numéro CIN ou NINU (10 à 17 chiffres)',
  hintText = 'Renseignez soit le NIF, soit le CIN / NINU (pas les deux).',
  switchToCinLabel = 'Utiliser plutôt le CIN / NINU',
  switchToNifLabel = 'Utiliser plutôt le NIF',
  onActiveFieldChange,
}) => {
  const [focusedField, setFocusedField] = useState<'nif' | 'ninu' | null>(null);
  const nifInputRef = useRef<HTMLInputElement | null>(null);
  const cinInputRef = useRef<HTMLInputElement | null>(null);

  const hasNif = Boolean(nif && nif.trim());
  const hasNinu = Boolean(ninu && ninu.trim());

  const showNif =
    focusedField === 'nif' ||
    (focusedField !== 'ninu' && (hasNif || !hasNinu));
  const showNinu =
    focusedField === 'ninu' ||
    (focusedField !== 'nif' && (hasNinu || !hasNif));

  const singleMode = showNif !== showNinu;

  useEffect(() => {
    if (focusedField) {
      onActiveFieldChange?.(focusedField);
    } else if (hasNif && !hasNinu) {
      onActiveFieldChange?.('nif');
    } else if (hasNinu && !hasNif) {
      onActiveFieldChange?.('ninu');
    } else {
      onActiveFieldChange?.(null);
    }
  }, [focusedField, hasNif, hasNinu, onActiveFieldChange]);

  const handleSwitchTo = (target: 'nif' | 'ninu') => {
    setFocusedField(target);
    if (target === 'nif') {
      onChange({ nif: nif || '', ninu: '' });
      setTimeout(() => nifInputRef.current?.focus(), 0);
    } else {
      onChange({ nif: '', ninu: ninu || '' });
      setTimeout(() => cinInputRef.current?.focus(), 0);
    }
  };

  return (
    <>
      {showNif && (
        <div className={singleMode ? 'sm:col-span-2' : ''}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="block font-semibold text-[#334155] dark:text-slate-300">
              {nifLabel}
            </label>
            {singleMode && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSwitchTo('ninu')}
                className="text-[11px] font-semibold text-[#14307A] underline-offset-2 hover:underline dark:text-blue-300"
              >
                {switchToCinLabel}
              </button>
            )}
          </div>
          <input
            ref={nifInputRef}
            type="text"
            inputMode="numeric"
            value={nif || ''}
            maxLength={13}
            onFocus={() => setFocusedField('nif')}
            onBlur={() => setFocusedField((prev) => (prev === 'nif' ? null : prev))}
            onChange={(e) => {
              const formatted = formatHaitiNifLive(e.target.value, nif || '');
              onChange({ nif: formatted, ninu: '' });
            }}
            placeholder={nifPlaceholder}
            className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      )}

      {showNinu && (
        <div className={singleMode ? 'sm:col-span-2' : ''}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="block font-semibold text-[#334155] dark:text-slate-300">
              {cinLabel}
            </label>
            {singleMode && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSwitchTo('nif')}
                className="text-[11px] font-semibold text-[#14307A] underline-offset-2 hover:underline dark:text-blue-300"
              >
                {switchToNifLabel}
              </button>
            )}
          </div>
          <input
            ref={cinInputRef}
            type="text"
            inputMode="numeric"
            value={ninu || ''}
            maxLength={20}
            onFocus={() => setFocusedField('ninu')}
            onBlur={() => setFocusedField((prev) => (prev === 'ninu' ? null : prev))}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^\d-]/g, '').slice(0, 20);
              onChange({ nif: '', ninu: cleaned });
            }}
            placeholder={cinPlaceholder}
            className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      )}

      {!singleMode && (
        <p className="sm:col-span-2 -mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
          {hintText}
        </p>
      )}
    </>
  );
};
