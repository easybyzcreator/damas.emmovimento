/**
 * Compresses and center-crops any uploaded image file into a crisp 1080x1080 WebP Data URL.
 * Adaptive quality targeting ensures every photo stays lightweight (~50KB-105KB binary)
 * so up to 5 daily showcase images fit comfortably inside a single free-tier Firestore document
 * without requiring Firebase Storage billing.
 */

const TARGET_SIZE = 1080;
const MAX_DATA_URL_CHARS = 152_000; // ~112KB binary; 5 images <= 760KB (< 1MiB Firestore limit)

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Não foi possível ler a imagem selecionada.'));
    };
    img.src = objectUrl;
  });
}

export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

export async function compressToSquareWebP1080(
  file: File,
  maxDataUrlChars: number = MAX_DATA_URL_CHARS
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Por favor, selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('A imagem é muito grande (limite de 20 MB).');
  }

  const img = await loadImageFromFile(file);

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Seu navegador não suporta processamento de imagem.');
  }

  // Center-crop square (cover fit) preserving aspect ratio
  const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = Math.floor(((img.naturalWidth || img.width) - minSide) / 2);
  const sy = Math.floor(((img.naturalHeight || img.height) - minSide) / 2);

  // Fill subtle neutral backdrop in case image has transparency
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, TARGET_SIZE, TARGET_SIZE);

  // Try progressive WebP quality steps while preserving 1080x1080 resolution
  const qualitySteps = [0.76, 0.68, 0.60, 0.52, 0.44, 0.36, 0.28];
  let bestDataUrl = '';

  for (const quality of qualitySteps) {
    const candidate = canvas.toDataURL('image/webp', quality);
    bestDataUrl = candidate;
    if (candidate.startsWith('data:image/webp') && candidate.length <= maxDataUrlChars) {
      break;
    }
  }

  // Fallback for very rare browsers without WebP canvas encoding (e.g. very old Safari)
  if (!bestDataUrl.startsWith('data:image/webp')) {
    for (const quality of [0.68, 0.56, 0.44, 0.34]) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      bestDataUrl = candidate;
      if (candidate.length <= maxDataUrlChars) break;
    }
  }

  const approxBinaryBytes = Math.round((bestDataUrl.length * 3) / 4);
  return {
    dataUrl: bestDataUrl,
    sizeKb: Math.max(1, Math.round(approxBinaryBytes / 1024)),
    width: TARGET_SIZE,
    height: TARGET_SIZE,
  };
}

export async function compressToWebPFit(
  file: File,
  maxWidth: number = 1280,
  maxHeight: number = 1440,
  maxDataUrlChars: number = 200_000
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Por favor, selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('A imagem é muito grande (limite de 20 MB).');
  }

  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;
  const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Seu navegador não suporta processamento de imagem.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const qualitySteps = [0.78, 0.68, 0.58, 0.48, 0.38, 0.28];
  let bestDataUrl = '';
  for (const quality of qualitySteps) {
    const candidate = canvas.toDataURL('image/webp', quality);
    bestDataUrl = candidate;
    if (candidate.startsWith('data:image/webp') && candidate.length <= maxDataUrlChars) {
      break;
    }
  }

  if (!bestDataUrl.startsWith('data:image/webp')) {
    for (const quality of [0.68, 0.56, 0.44, 0.34]) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      bestDataUrl = candidate;
      if (candidate.length <= maxDataUrlChars) break;
    }
  }

  const approxBinaryBytes = Math.round((bestDataUrl.length * 3) / 4);
  return {
    dataUrl: bestDataUrl,
    sizeKb: Math.max(1, Math.round(approxBinaryBytes / 1024)),
    width: targetW,
    height: targetH,
  };
}

