// Utilitaire de lecture, validation et optimisation d'images (photo de profil et logo d'entité)

export interface ImageUploadResult {
  ok: boolean;
  dataUrl?: string;
  error?: string;
}

const ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
];

export async function readAndOptimizeImageFile(
  file: File,
  maxDimension = 320
): Promise<ImageUploadResult> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return {
      ok: false,
      error: 'Format non pris en charge. Utilisez un fichier PNG, JPG, WEBP ou SVG.',
    };
  }

  if (file.size > 5 * 1024 * 1024) {
    return {
      ok: false,
      error: 'Le fichier dépasse la taille maximale autorisée de 5 Mo.',
    };
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Lecture impossible'));
    reader.readAsDataURL(file);
  }).catch(() => '');

  if (!rawDataUrl) {
    return {
      ok: false,
      error: 'Impossible de lire le fichier image sélectionné.',
    };
  }

  if (file.type === 'image/svg+xml') {
    return { ok: true, dataUrl: rawDataUrl };
  }

  try {
    const optimized = await new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.86));
      };
      img.onerror = () => reject(new Error('Image invalide'));
      img.src = rawDataUrl;
    });
    return { ok: true, dataUrl: optimized };
  } catch {
    return { ok: true, dataUrl: rawDataUrl };
  }
}
