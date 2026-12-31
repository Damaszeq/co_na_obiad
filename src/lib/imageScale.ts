export const MEAL_PHOTO_SIZE = 800;
export const MEAL_PHOTO_QUALITY = 0.82;

async function loadImageSource(
  file: File
): Promise<{ draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; width: number; height: number; cleanup: () => void }> {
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
 * Skaluje i kadruje zdjęcie do kwadratu (cover, wyśrodkowane)
 * oraz kompresuje je do JPEG, aby wszystkie pliki miały stały rozmiar.
 */
export async function scaleImageToSquare(
  file: File,
  size: number = MEAL_PHOTO_SIZE,
  quality: number = MEAL_PHOTO_QUALITY
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Wybrany plik nie jest obrazem.');
  }

  const source = await loadImageSource(file);

  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Brak kontekstu 2D dla skalowania zdjęcia.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Wypełnienie tła (np. dla PNG z przezroczystością)
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, size, size);

    const scale = Math.max(size / source.width, size / source.height);
    const scaledW = source.width * scale;
    const scaledH = source.height * scale;
    const offsetX = (size - scaledW) / 2;
    const offsetY = (size - scaledH) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    source.draw(ctx, scaledW, scaledH);
    ctx.restore();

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