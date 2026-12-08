// Composants réutilisables du Design System GP7 Web (UEH)
import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileX2,
  Info,
  Lock,
  PauseCircle,
  Award,
  X,
} from 'lucide-react';
import { AcademicDecision, StudentStatus } from '../../types/academic';
import { FR } from '../../i18n/fr';

export const PageHeader: React.FC<{
  title: string;
  description: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="no-print flex flex-col gap-3 border-b border-[#E3E8EF] pb-4 sm:flex-row sm:items-center sm:justify-between sm:pb-5 dark:border-slate-800">
    <div className="min-w-0">
      <h1 className="font-display text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl dark:text-slate-100">
        {title}
      </h1>
      <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
        {description}
      </p>
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {actions}
      </div>
    )}
  </div>
);

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  trend?: { label: string; positive?: boolean };
  icon?: React.ReactNode;
}> = ({ label, value, subtext, trend, icon }) => (
  <div className="rounded-xl border border-[#E3E8EF] bg-white p-4 transition-colors dark:border-slate-800 dark:bg-[#11192C]">
    <div className="flex items-start justify-between gap-3">
      <span className="text-xs font-medium text-[#475569] dark:text-slate-400">
        {label}
      </span>
      {icon && (
        <span className="text-[#14307A] dark:text-blue-400">{icon}</span>
      )}
    </div>
    <div className="mt-2 flex items-baseline justify-between gap-2">
      <span className="font-display text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums dark:text-white">
        {value}
      </span>
      {trend && (
        <span
          className={`text-xs font-medium tabular-nums ${
            trend.positive
              ? 'text-[#0E9F6E] dark:text-emerald-400'
              : 'text-[#C8102E] dark:text-rose-400'
          }`}
        >
          {trend.label}
        </span>
      )}
    </div>
    {subtext && (
      <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">
        {subtext}
      </p>
    )}
  </div>
);

export const StatusBadge: React.FC<{
  status: StudentStatus | AcademicDecision | string;
}> = ({ status }) => {
  const styles: Record<
    string,
    { bg: string; text: string; icon: React.ReactNode; label: string }
  > = {
    EN_COURS: {
      bg: 'bg-[#E8EEFB] dark:bg-blue-950/60',
      text: 'text-[#14307A] dark:text-blue-300',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.EN_COURS,
    },
    DOSSIER_OUVERT: {
      bg: 'bg-sky-50 dark:bg-sky-950/50',
      text: 'text-sky-800 dark:text-sky-300',
      icon: <Info className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.DOSSIER_OUVERT,
    },
    REPRISE: {
      bg: 'bg-amber-50 dark:bg-amber-950/50',
      text: 'text-[#B45309] dark:text-amber-300',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.REPRISE,
    },
    ECHEC: {
      bg: 'bg-red-50 dark:bg-rose-950/50',
      text: 'text-[#C8102E] dark:text-rose-300',
      icon: <FileX2 className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.ECHEC,
    },
    DOSSIER_FERME: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-700 dark:text-slate-300',
      icon: <Lock className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.DOSSIER_FERME,
    },
    ABANDON: {
      bg: 'bg-rose-50 dark:bg-rose-950/50',
      text: 'text-rose-800 dark:text-rose-300',
      icon: <FileX2 className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.ABANDON,
    },
    CONGE: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-700 dark:text-slate-300',
      icon: <PauseCircle className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.CONGE,
    },
    DIPLOME: {
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      text: 'text-[#926B0B] dark:text-amber-300',
      icon: <Award className="h-3.5 w-3.5 shrink-0" />,
      label: FR.statutsEtudiant.DIPLOME,
    },
    SUCCES: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: FR.decisions.SUCCES,
    },
    MEMOIRE_ELIGIBLE: {
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      text: 'text-[#926B0B] dark:text-amber-300',
      icon: <Award className="h-3.5 w-3.5 shrink-0" />,
      label: FR.decisions.MEMOIRE_ELIGIBLE,
    },
    EN_ATTENTE: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-300',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
      label: 'En attente',
    },
    ACQUITTE: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Frais acquittés',
    },
    VALIDE: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Valide',
    },
    PUBLIE: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Publié',
    },
    BROUILLON: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-300',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
      label: 'Brouillon',
    },
    REVOQUE: {
      bg: 'bg-red-50 dark:bg-rose-950/50',
      text: 'text-[#C8102E] dark:text-rose-300',
      icon: <FileX2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Révoqué',
    },
    ACCEPTEE: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Activée',
    },
    REVOQUEE: {
      bg: 'bg-red-50 dark:bg-rose-950/50',
      text: 'text-[#C8102E] dark:text-rose-300',
      icon: <FileX2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Révoquée',
    },
    EXPIREE: {
      bg: 'bg-amber-50 dark:bg-amber-950/50',
      text: 'text-[#B45309] dark:text-amber-300',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
      label: 'Expirée',
    },
    OUVERT: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Ouvert',
    },
    CLOTURE: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-700 dark:text-slate-300',
      icon: <Lock className="h-3.5 w-3.5 shrink-0" />,
      label: 'Clôturé',
    },
    ATTRIBUE: {
      bg: 'bg-amber-50 dark:bg-amber-950/50',
      text: 'text-[#B45309] dark:text-amber-300',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
      label: 'Attribué',
    },
    SOUMIS: {
      bg: 'bg-[#E8EEFB] dark:bg-blue-950/60',
      text: 'text-[#14307A] dark:text-blue-300',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
      label: 'Remis',
    },
    EN_RETARD_REMISE: {
      bg: 'bg-amber-50 dark:bg-amber-950/50',
      text: 'text-[#B45309] dark:text-amber-300',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
      label: 'Remis en retard',
    },
    CORRIGE: {
      bg: 'bg-[#E8EEFB] dark:bg-blue-950/60',
      text: 'text-[#14307A] dark:text-blue-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Noté (brouillon)',
    },
    RENDU_ETUDIANT: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Note rendue',
    },
    EMPRUNTE: {
      bg: 'bg-[#E8EEFB] dark:bg-blue-950/60',
      text: 'text-[#14307A] dark:text-blue-300',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
      label: 'Emprunté',
    },
    RENDU: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      text: 'text-[#0E9F6E] dark:text-emerald-300',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      label: 'Restitué',
    },
    EN_RETARD: {
      bg: 'bg-red-50 dark:bg-rose-950/50',
      text: 'text-[#C8102E] dark:text-rose-300',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
      label: 'En retard',
    },
  };

  const cfg = styles[status] || {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    icon: <Info className="h-3.5 w-3.5 shrink-0" />,
    label: status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.bg} ${cfg.text}`}
    >
      {cfg.icon}
      <span>{cfg.label}</span>
    </span>
  );
};

export const StudentAvatar: React.FC<{
  nom: string;
  prenom: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ nom, prenom, color, size = 'md' }) => {
  const initials = `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-14 w-14 text-lg'
        : 'h-9 w-9 text-xs';
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-display font-bold text-white ${dims}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
};

export const UserAvatar: React.FC<{
  name: string;
  photoDataUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ name, photoDataUrl, size = 'md', className = '' }) => {
  const cleaned = name.replace(/\(.*?\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
      : cleaned.slice(0, 2).toUpperCase() || 'UE';

  const dims =
    size === 'xs'
      ? 'h-7 w-7 text-[11px] rounded-md'
      : size === 'sm'
        ? 'h-8 w-8 text-xs rounded-lg'
        : size === 'lg'
          ? 'h-14 w-14 text-lg rounded-xl'
          : size === 'xl'
            ? 'h-20 w-20 text-2xl rounded-2xl'
            : 'h-9 w-9 text-xs rounded-lg';

  if (photoDataUrl) {
    return (
      <img
        src={photoDataUrl}
        alt={name}
        className={`shrink-0 border border-[#E3E8EF] object-cover dark:border-slate-700 ${dims} ${className}`}
      />
    );
  }

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center bg-[#14307A] font-display font-bold text-white dark:bg-blue-700 ${dims} ${className}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-[#11192C]">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
      {icon || <Info className="h-5 w-5" />}
    </div>
    <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-slate-100">
      {title}
    </h3>
    <p className="mt-1 max-w-md text-sm text-[#475569] dark:text-slate-400">
      {description}
    </p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Stepper: React.FC<{
  steps: Array<{ id: string; label: string; disabled?: boolean }>;
  currentIndex: number;
  onStepClick?: (index: number) => void;
}> = ({ steps, currentIndex, onStepClick }) => (
  <nav aria-label="Étapes" className="w-full overflow-x-auto pb-1">
    <ol className="flex min-w-max items-center gap-2">
      {steps.map((step, idx) => {
        const done = idx < currentIndex;
        const active = idx === currentIndex;
        return (
          <li key={step.id} className="flex items-center gap-2">
            <button
              type="button"
              disabled={step.disabled}
              onClick={() => !step.disabled && onStepClick?.(idx)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#14307A] bg-[#14307A] text-white dark:border-blue-500 dark:bg-blue-600'
                  : done
                    ? 'border-emerald-200 bg-emerald-50 text-[#0E9F6E] dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : step.disabled
                      ? 'cursor-not-allowed border-[#E3E8EF] bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-600'
                      : 'border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 dark:border-slate-800 dark:bg-[#11192C] dark:text-slate-300'
              }`}
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-black/10 text-[11px] font-bold tabular-nums dark:bg-white/10">
                {idx + 1}
              </span>
              <span>{step.label}</span>
            </button>
            {idx < steps.length - 1 && (
              <span className="h-px w-4 bg-[#CBD5E1] dark:bg-slate-700" />
            )}
          </li>
        );
      })}
    </ol>
  </nav>
);

export const Timeline: React.FC<{
  items: Array<{
    id: string;
    date: string;
    title: string;
    detail: string;
    tone?: 'primary' | 'success' | 'warning' | 'danger';
  }>;
}> = ({ items }) => (
  <ol className="relative space-y-4 border-l border-[#E3E8EF] pl-5 dark:border-slate-800">
    {items.map((item) => {
      const dotColor =
        item.tone === 'success'
          ? 'bg-[#0E9F6E]'
          : item.tone === 'warning'
            ? 'bg-[#D97706]'
            : item.tone === 'danger'
              ? 'bg-[#DC2626]'
              : 'bg-[#14307A]';
      return (
        <li key={item.id} className="relative">
          <span
            className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white dark:ring-[#11192C] ${dotColor}`}
          />
          <div className="text-xs text-[#64748B] tabular-nums dark:text-slate-400">
            {item.date}
          </div>
          <div className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">
            {item.title}
          </div>
          <div className="text-xs text-[#475569] dark:text-slate-400">
            {item.detail}
          </div>
        </li>
      );
    })}
  </ol>
);

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, widthClass = 'max-w-2xl', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <aside
        className={`relative z-10 flex h-full w-full flex-col overflow-x-hidden border-l border-[#E3E8EF] bg-white shadow-xl dark:border-slate-800 dark:bg-[#11192C] ${widthClass}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E3E8EF] px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-[#475569] dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
      </aside>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="print-modal-shell fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[1px] sm:p-4"
    >
      <div className="no-print fixed inset-0" onClick={onClose} />
      <div
        className={`print-modal-card relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-xl border border-[#E3E8EF] bg-white shadow-2xl dark:border-slate-800 dark:bg-[#11192C] ${maxWidthClass}`}
      >
        <div className="no-print flex items-start justify-between gap-4 border-b border-[#E3E8EF] px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="print-modal-body flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
        {footer && (
          <div className="no-print flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E3E8EF] px-4 py-3 sm:px-6 sm:py-3.5 dark:border-slate-800">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
