// Prepares an uploaded photo for storage: fixes phone rotation (EXIF), caps the size and re-encodes it.
// Falls back to the original bytes if sharp is unavailable or cannot read the file, so an upload never fails because of this step.
export async function optimizeImage(buffer, detected, { maxSide = 2400, quality = 86 } = {}) {
  try {
    const sharp = (await import('sharp')).default;
    const img = sharp(buffer, { failOn: 'none' }).rotate();
    const meta = await img.metadata();
    const needsResize = Math.max(meta.width || 0, meta.height || 0) > maxSide;
    if (detected.mime === 'image/png' && !needsResize && buffer.length < 1.5 * 1024 * 1024) return { buffer, ...detected };
    const resized = img.resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true });
    if (detected.mime === 'image/png' && meta.hasAlpha) {
      return { buffer: await resized.png({ compressionLevel: 9 }).toBuffer(), mime: 'image/png', ext: 'png' };
    }
    return { buffer: await resized.jpeg({ quality, mozjpeg: true }).toBuffer(), mime: 'image/jpeg', ext: 'jpg' };
  } catch (e) {
    console.warn('image optimisation skipped:', e.message);
    return { buffer, ...detected };
  }
}
