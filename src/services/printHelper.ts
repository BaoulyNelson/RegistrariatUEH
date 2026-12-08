// Utilitaire d'impression A4 et d'export imprimable compatible navigateur & iframe sécurisée
export interface PrintDocumentOptions {
  title?: string;
  fileName?: string;
  targetSelector?: string;
}

export interface PrintFallbackPayload {
  title: string;
  fileName: string;
  standaloneHtml: string;
  previewHtml: string;
}

export const GP7_PRINT_FALLBACK_EVENT = 'gp7:print-fallback';

function collectDocumentStyles(): string {
  const chunks: string[] = [];

  // Reprendre les liens de polices Google Fonts présents dans <head>
  document.querySelectorAll('link[rel="stylesheet"]').forEach((link) => {
    const href = link.getAttribute('href');
    if (href && href.startsWith('http')) {
      chunks.push(`<link rel="stylesheet" href="${href.replace(/"/g, '&quot;')}" />`);
    }
  });

  // Extraire toutes les règles CSS compilées (Tailwind v4 + tokens UEH)
  const cssRules: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        cssRules.push(rule.cssText);
      }
    } catch {
      // Feuille de style cross-origin (ex. Google Fonts déjà incluse via <link>)
    }
  }

  if (cssRules.length > 0) {
    chunks.push(`<style>\n${cssRules.join('\n')}\n</style>`);
  }

  return chunks.join('\n');
}

function resolvePrintSourceElement(targetSelector?: string): HTMLElement | null {
  if (targetSelector) {
    const explicit = document.querySelector<HTMLElement>(targetSelector);
    if (explicit) return explicit;
  }

  // Si une modale est ouverte avec une feuille A4, privilégier cette feuille
  const openModalSheet = document.querySelector<HTMLElement>(
    '[role="dialog"] .print-only-sheet'
  );
  if (openModalSheet) return openModalSheet;

  // Sinon, prendre la feuille A4 visible dans la page principale
  const mainSheet = document.querySelector<HTMLElement>('main .print-only-sheet');
  if (mainSheet) return mainSheet;

  // Sinon, rapport statistique ou contenu principal
  const statsReport = document.querySelector<HTMLElement>('#statistics-print-report');
  if (statsReport) return statsReport;

  return document.querySelector<HTMLElement>('main');
}

function buildClonedHtml(sourceEl: HTMLElement): string {
  const clone = sourceEl.cloneNode(true) as HTMLElement;

  // Retirer les éléments marqués no-print dans le clone
  clone.querySelectorAll('.no-print').forEach((el) => el.remove());

  // Supprimer les classes de thème sombre éventuelles et forcer un rendu clair net
  clone.classList.remove('dark');
  clone.querySelectorAll('.dark').forEach((el) => el.classList.remove('dark'));

  // Fixer la dimension des graphiques SVG pour que les hauteurs restent fidèles hors flex
  clone.querySelectorAll('.recharts-responsive-container').forEach((node) => {
    const el = node as HTMLElement;
    if (!el.style.height) el.style.height = '260px';
    if (!el.style.width) el.style.width = '100%';
  });

  return clone.outerHTML;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtmlDocument(
  bodyHtml: string,
  title: string,
  stylesHtml: string,
  withAutoPrintToolbar: boolean
): string {
  const safeTitle = escapeHtml(title);
  const toolbarHtml = withAutoPrintToolbar
    ? `
      <div class="no-print gp7-toolbar">
        <div class="gp7-toolbar-info">
          <strong>GP7 Web — DReg UEH</strong>
          <span>${safeTitle}</span>
        </div>
        <button type="button" onclick="window.print()" class="gp7-print-btn">
          Imprimer / Enregistrer en PDF
        </button>
      </div>
      <script>
        window.addEventListener('load', function () {
          setTimeout(function () {
            try { window.print(); } catch (e) {}
          }, 250);
        });
      </script>
    `
    : '';

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle} — GP7 Web (DReg UEH)</title>
    ${stylesHtml}
    <style>
      @page {
        size: A4 portrait;
        margin: 12mm;
      }
      html, body {
        background: #F1F5F9 !important;
        color: #0F172A !important;
        margin: 0;
        padding: 0;
      }
      .gp7-page-wrap {
        max-width: 840px;
        margin: 20px auto;
        padding: 0 16px 32px;
      }
      .gp7-toolbar {
        position: sticky;
        top: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        background: #FFFFFF;
        border-bottom: 1px solid #E3E8EF;
        padding: 12px 20px;
        font-family: 'DM Sans', system-ui, sans-serif;
      }
      .gp7-toolbar-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: 12px;
        color: #475569;
      }
      .gp7-toolbar-info strong {
        color: #14307A;
        font-size: 13px;
      }
      .gp7-print-btn {
        background: #14307A;
        color: #FFFFFF;
        border: none;
        border-radius: 8px;
        padding: 9px 16px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .gp7-print-btn:hover {
        background: #0F2561;
      }
      @media print {
        html, body {
          background: #FFFFFF !important;
        }
        .gp7-page-wrap {
          max-width: none !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        .no-print {
          display: none !important;
        }
        .print-only-sheet {
          box-shadow: none !important;
          border: none !important;
          margin: 0 !important;
          padding: 0 !important;
          width: 100% !important;
          max-width: none !important;
        }
      }
    </style>
  </head>
  <body>
    ${toolbarHtml}
    <div class="gp7-page-wrap">
      ${bodyHtml}
    </div>
  </body>
</html>`;
}

export function printDocument(options: PrintDocumentOptions = {}): boolean {
  const title = options.title || 'Document officiel GP7 Web — UEH';
  const fileName =
    options.fileName ||
    `GP7_Document_A4_${new Date().toISOString().slice(0, 10)}.html`;

  const sourceEl = resolvePrintSourceElement(options.targetSelector);
  if (!sourceEl) {
    try {
      window.print();
      return true;
    } catch {
      return false;
    }
  }

  const bodyHtml = buildClonedHtml(sourceEl);
  const stylesHtml = collectDocumentStyles();

  // Isoler uniquement la cible d'impression dans #gp7-print-root pendant l'impression native
  const existingRoot = document.getElementById('gp7-print-root');
  if (existingRoot) existingRoot.remove();

  const printRoot = document.createElement('div');
  printRoot.id = 'gp7-print-root';
  printRoot.innerHTML = bodyHtml;
  document.body.appendChild(printRoot);
  document.body.classList.add('gp7-printing-isolated');

  const cleanupIsolatedRoot = () => {
    document.body.classList.remove('gp7-printing-isolated');
    printRoot.remove();
  };

  let beforePrintFired = false;
  const onBeforePrint = () => {
    beforePrintFired = true;
  };
  const onAfterPrint = () => {
    cleanupIsolatedRoot();
    window.removeEventListener('afterprint', onAfterPrint);
  };

  window.addEventListener('beforeprint', onBeforePrint);
  window.addEventListener('afterprint', onAfterPrint);

  const startedAt = performance.now();
  try {
    window.print();
  } catch {
    // Bloqué par le bac à sable (sandbox iframe sans allow-modals)
  }
  const elapsed = performance.now() - startedAt;
  window.removeEventListener('beforeprint', onBeforePrint);

  const nativePrintTriggered = beforePrintFired || elapsed > 80;

  if (!nativePrintTriggered) {
    // Nettoyage immédiat si l'impression native a été ignorée par le navigateur
    window.removeEventListener('afterprint', onAfterPrint);
    cleanupIsolatedRoot();

    const standaloneHtml = buildHtmlDocument(bodyHtml, title, stylesHtml, true);
    const previewHtml = buildHtmlDocument(bodyHtml, title, stylesHtml, false);

    window.dispatchEvent(
      new CustomEvent<PrintFallbackPayload>(GP7_PRINT_FALLBACK_EVENT, {
        detail: {
          title,
          fileName,
          standaloneHtml,
          previewHtml,
        },
      })
    );
    return false;
  }

  // Sécurité au cas où afterprint ne se déclenche pas sur certains navigateurs mobiles
  setTimeout(() => {
    if (document.body.contains(printRoot)) {
      cleanupIsolatedRoot();
    }
  }, 5000);

  return true;
}
