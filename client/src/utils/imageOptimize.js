import imageCompression from 'browser-image-compression';

const IMAGE_MIME = /image\/(jpeg|png|webp|heic|heif)/i;
const HEIC_EXT = /\.heic$|\.heif$/i;

async function convertHeicIfNeeded(file) {
  const isHeic =
    /image\/hei(c|f)/i.test(file.type) || HEIC_EXT.test(file.name);
  if (!isHeic) return file;

  const heic2any = (await import('heic2any')).default;
  const blob = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  const out = Array.isArray(blob) ? blob[0] : blob;
  return new File([out], file.name.replace(/\.heic$/i, '.jpg').replace(/\.heif$/i, '.jpg'), {
    type: 'image/jpeg',
  });
}

/**
 * Client-side resize/compress before upload.
 * Caps longest edge ~2000px; targets ~1.2MB while prioritizing legibility.
 */
export async function optimizeReceiptFile(file, onProgress) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    return { file, optimized: false };
  }

  let working = file;
  try {
    working = await convertHeicIfNeeded(file);
  } catch (err) {
    console.warn('HEIC conversion failed, uploading as-is', err);
  }

  if (!IMAGE_MIME.test(working.type) && !/\.(jpe?g|png|webp)$/i.test(working.name)) {
    return { file: working, optimized: false };
  }

  // Skip compression for already-small images
  if (working.size < 400_000) {
    return { file: working, optimized: false };
  }

  const compressed = await imageCompression(working, {
    maxSizeMB: 1.2,
    maxWidthOrHeight: 2000,
    useWebWorker: true,
    fileType: 'image/jpeg',
    initialQuality: 0.82,
    onProgress,
  });

  const named = new File(
    [compressed],
    working.name.replace(/\.\w+$/, '') + '-opt.jpg',
    { type: 'image/jpeg' }
  );
  return { file: named, optimized: true };
}

export function previewUrl(fileOrPath) {
  if (!fileOrPath) return '';
  if (typeof fileOrPath === 'string') return fileOrPath;
  return URL.createObjectURL(fileOrPath);
}
