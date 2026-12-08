// Modale de secours pour l'impression A4 et l'export PDF lorsque l'iframe bloque window.print()
import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Info, Printer, X } from 'lucide-react';
import {
  GP7_PRINT_FALLBACK_EVENT,
  PrintFallbackPayload,
} from '../../services/printHelper';

export const PrintFallbackModal: React.FC = () => {
  const [printJob, setPrintJob] = useState<PrintFallbackPayload | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<PrintFallbackPayload>;
      if (custom.detail) {
        setPrintJob(custom.detail);
      }
    };
    window.addEventListener(GP7_PRINT_FALLBACK_EVENT, handler);
    return () => window.removeEventListener(GP7_PRINT_FALLBACK_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!printJob) {
      setBlobUrl(null);
      return;
    }
    const blob = new Blob([printJob.standaloneHtml], {
      type: 'text/html;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [printJob]);

  useEffect(() => {
    if (!printJob) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrintJob(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [printJob]);

  if (!printJob || !blobUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aperçu et export d’impression A4"
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[1px] sm:p-4"
    >
      <div className="fixed inset-0" onClick={() => setPrintJob(null)} />
      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#E3E8EF] bg-white shadow-2xl dark:border-slate-700 dark:bg-[#11192C]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E3E8EF] px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
              Impression & Export A4 — {printJob.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
              Format officiel A4 prêt pour l’impression ou l’enregistrement en PDF
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPrintJob(null)}
            aria-label="Fermer l’aperçu d’impression"
            className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#14307A]/20 bg-[#E8EEFB]/60 p-3 text-xs text-[#14307A] dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              L’aperçu intégré (iframe sécurisée) bloque la fenêtre d’impression directe du navigateur. Cliquez sur{' '}
              <strong>« Ouvrir pour imprimer / PDF »</strong> pour lancer l’impression dans un onglet dédié, ou{' '}
              <strong>« Télécharger la fiche A4 »</strong> pour l’enregistrer et l’imprimer hors ligne.
            </div>
          </div>

          <iframe
            title={printJob.title}
            srcDoc={printJob.previewHtml}
            className="h-[52vh] w-full rounded-lg border border-[#E3E8EF] bg-white dark:border-slate-700"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E3E8EF] px-4 py-3 sm:px-6 sm:py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setPrintJob(null)}
            className="rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Fermer
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={blobUrl}
              download={printJob.fileName}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Télécharger la fiche A4
            </a>
            <a
              href={blobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ouvrir pour imprimer / PDF
            </a>
            <button
              type="button"
              onClick={() => {
                try {
                  window.print();
                } catch {
                  // Ignoré si bloqué
                }
              }}
              title="Raccourci Ctrl+P / Cmd+P"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#14307A]/25 bg-[#E8EEFB] px-3 py-2 text-xs font-semibold text-[#14307A] hover:bg-[#dce6f9] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
            >
              <Printer className="h-3.5 w-3.5" />
              Ctrl+P
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
