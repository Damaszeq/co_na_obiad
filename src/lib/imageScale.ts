export const MEAL_PHOTO_MAX_SIDE = 1200;
export const MEAL_PHOTO_QUALITY = 0.85;

async function loadImageSource(
  file: File
): Promise<{
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = 'async';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Nie udało się odczytać pliku graficznego.'));
    img.src = objectUrl;
  });

  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(objectUrl),
  };
}

/**
 * Skaluje zdjęcie proporcjonalnie (bez przycinania),
 * tak aby dłuższy bok nie przekraczał maxSide.
 */
export async function scaleImageToSquare(
  file: File,
  maxSide: number = MEAL_PHOTO_MAX_SIDE,
  quality: number = MEAL_PHOTO_QUALITY
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Wybrany plik nie jest obrazem.');
  }

  const source = await loadImageSource(file);

  try {
    const ratio = Math.min(1, maxSide / Math.max(source.width, source.height));
    const targetW = Math.round(source.width * ratio);
    const targetH = Math.round(source.height * ratio);

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Brak kontekstu 2D dla skalowania zdjęcia.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    source.draw(ctx, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    );

    if (!blob) {
      throw new Error('Nie udało się skompresować zdjęcia.');
    }

    return blob;
  } finally {
    source.cleanup();
  }
}