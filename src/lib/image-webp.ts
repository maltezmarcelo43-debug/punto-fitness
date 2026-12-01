// Decodifica y vuelve a codificar una imagen como WebP en el navegador.
// Así un archivo subido nunca puede ser un SVG/HTML disfrazado de imagen,
// y el canal de transparencia (alfa) se conserva.
export async function toWebp(source: Blob, maxSide = 2400, quality = 0.9): Promise<Blob> {
  const bitmap = await createImageBitmap(source);
  if (bitmap.width > 12000 || bitmap.height > 12000) {
    bitmap.close();
    throw new Error('La imagen es demasiado grande.');
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('No se pudo preparar la imagen.');
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo preparar la imagen.'))), 'image/webp', quality),
  );
}

// Algunos navegadores (Safari) no pueden codificar WebP y devuelven PNG.
export function imageExtension(blob: Blob): 'webp' | 'png' {
  return blob.type === 'image/png' ? 'png' : 'webp';
}

// true si la imagen ya tiene píxeles transparentes (por ejemplo, fondo ya quitado).
export async function hasTransparency(source: Blob): Promise<boolean> {
  const bitmap = await createImageBitmap(source);
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    return false;
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 255) < 250) transparent++;
  return transparent > 40;
}
