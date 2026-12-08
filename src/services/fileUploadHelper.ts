// Utilitaire de téléversement, aperçu et téléchargement de pièces jointes (GP7 Web - UEH)
import { AssignmentFileAttachment } from '../types/academic';

export const ACCEPTED_ASSIGNMENT_EXTENSIONS =
  '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,.json,.png,.jpg,.jpeg,.webp,.zip';

export const MAX_FILE_SIZE_MB = 2.5;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
}

export function inferMimeFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.txt') || lower.endsWith('.md')) return 'text/plain';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.doc') || lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lower.endsWith('.xls') || lower.endsWith('.xlsx')) {
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  }
  if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) {
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  }
  if (lower.endsWith('.zip')) return 'application/zip';
  return 'application/octet-stream';
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Format de lecture invalide.'));
      }
    };
    reader.onerror = () => reject(new Error(`Impossible de lire le fichier ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

export async function readFilesAsAttachments(
  files: FileList | File[],
  maxMb: number = MAX_FILE_SIZE_MB
): Promise<{ attachments: AssignmentFileAttachment[]; errors: string[] }> {
  const list = Array.from(files);
  const effectiveMaxMb = Math.min(Math.max(0.5, maxMb), 3);
  const maxBytes = effectiveMaxMb * 1024 * 1024;
  const attachments: AssignmentFileAttachment[] = [];
  const errors: string[] = [];

  for (const file of list) {
    if (file.size > maxBytes) {
      errors.push(
        `« ${file.name} » (${formatFileSize(file.size)}) dépasse la limite de ${effectiveMaxMb.toString().replace('.', ',')} Mo pour l’espace navigateur.`
      );
      continue;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      attachments.push({
        id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nom: file.name,
        tailleOctets: file.size,
        typeMime: file.type || inferMimeFromName(file.name),
        dataUrl,
        ajouteLe: new Date().toISOString().slice(0, 16).replace('T', ' '),
      });
    } catch {
      errors.push(`Échec de lecture du fichier « ${file.name} ».`);
    }
  }

  return { attachments, errors };
}

export function getPreviewKind(
  file: AssignmentFileAttachment
): 'link' | 'image' | 'pdf' | 'text' | 'binary' {
  if (file.lienExterne && !file.dataUrl) return 'link';
  const mime = (file.typeMime || inferMimeFromName(file.nom)).toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf' || file.nom.toLowerCase().endsWith('.pdf')) return 'pdf';
  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    /\.(txt|csv|md|json)$/i.test(file.nom)
  ) {
    return 'text';
  }
  return 'binary';
}

export function decodeTextDataUrl(dataUrl?: string): string | null {
  if (!dataUrl || !dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  try {
    if (meta.includes(';base64')) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder('utf-8').decode(bytes);
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

export function buildFallbackContentDataUrl(
  file: AssignmentFileAttachment,
  contextLabel?: string
): string {
  const header = [
    '====================================================================',
    'UNIVERSITE D’ETAT D’HAITI (UEH) — GP7 WEB',
    'DOCUMENT PÉDAGOGIQUE / PIÈCE JOINTE DE DEVOIR',
    '====================================================================',
    `Nom du document : ${file.nom}`,
    `Type MIME       : ${file.typeMime || inferMimeFromName(file.nom)}`,
    `Date d’ajout    : ${file.ajouteLe}`,
    contextLabel ? `Contexte        : ${contextLabel}` : '',
    '--------------------------------------------------------------------',
    '',
    'Ceci est le document de référence généré pour la démonstration.',
    'Vous pouvez également téléverser vos propres fichiers PDF, Word,',
    'Excel, PowerPoint, images ou archives ZIP directement depuis votre',
    'poste grâce à la zone de dépôt intégrée.',
    '',
  ]
    .filter(Boolean)
    .join('\n');

  const encoded = encodeURIComponent(header);
  return `data:text/plain;charset=utf-8,${encoded}`;
}

export function downloadAttachment(
  file: AssignmentFileAttachment,
  contextLabel?: string
): void {
  if (file.lienExterne && !file.dataUrl) {
    const a = document.createElement('a');
    a.href = file.lienExterne;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const url = file.dataUrl || buildFallbackContentDataUrl(file, contextLabel);
  const downloadName = file.dataUrl
    ? file.nom
    : file.nom.endsWith('.txt')
      ? file.nom
      : `${file.nom}.txt`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = downloadName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
