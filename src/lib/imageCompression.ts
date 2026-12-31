async function resizeToWebP(file: File, maxWidth: number, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image compression failed'))),
      'image/webp',
      quality
    );
  });
}

export async function prepareCardImages(file: File) {
  const [fullBlob, thumbBlob] = await Promise.all([
    resizeToWebP(file, 1200, 0.82),
    resizeToWebP(file, 400, 0.78),
  ]);
  return { fullBlob, thumbBlob };
}