import { supabase, hasSupabase } from './supabase';

/**
 * Calcula huella exacta SHA-256 + huella visual perceptual dHash (64 bits en '0'/'1')
 * sin necesidad de librerías externas.
 */
export async function computePhotoFingerprints(file: File): Promise<{ fileHash: string; dhash: string }> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const fileHash = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const dhash = await new Promise<string>((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const c1 = document.createElement('canvas');
        c1.width = 128;
        c1.height = 128;
        const ctx1 = c1.getContext('2d');
        if (!ctx1) { resolve(''); return; }
        ctx1.imageSmoothingEnabled = true;
        ctx1.imageSmoothingQuality = 'high';
        ctx1.drawImage(img, 0, 0, 128, 128);

        const c2 = document.createElement('canvas');
        c2.width = 32;
        c2.height = 32;
        const ctx2 = c2.getContext('2d');
        if (!ctx2) { resolve(''); return; }
        ctx2.imageSmoothingEnabled = true;
        ctx2.imageSmoothingQuality = 'high';
        ctx2.drawImage(c1, 0, 0, 32, 32);

        const c3 = document.createElement('canvas');
        c3.width = 9;
        c3.height = 8;
        const ctx3 = c3.getContext('2d');
        if (!ctx3) { resolve(''); return; }
        ctx3.imageSmoothingEnabled = true;
        ctx3.imageSmoothingQuality = 'high';
        ctx3.drawImage(c2, 0, 0, 9, 8);

        const data = ctx3.getImageData(0, 0, 9, 8).data;
        let bits = '';
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const i1 = (y * 9 + x) * 4;
            const i2 = (y * 9 + x + 1) * 4;
            const l1 = data[i1] * 0.299 + data[i1 + 1] * 0.587 + data[i1 + 2] * 0.114;
            const l2 = data[i2] * 0.299 + data[i2 + 1] * 0.587 + data[i2 + 2] * 0.114;
            bits += l1 > l2 ? '1' : '0';
          }
        }
        resolve(bits);
      } catch {
        resolve('');
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });

  return { fileHash, dhash };
}

/**
 * Comprime la imagen en el navegador a WebP ligero (con fallback a JPEG).
 * Reduce fotos de 8-12 MB a ~60-110 KB manteniendo buena nitidez.
 */
export async function compressImage(
  file: File,
  maxWidth = 1280,
  maxHeight = 1280,
  quality = 0.72,
): Promise<{ blob: Blob; width: number; height: number; ext: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('No se pudo inicializar el compresor de imagen'));

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.type === 'image/webp') {
              return resolve({ blob: webpBlob, width, height, ext: 'webp', mimeType: 'image/webp' });
            }
            canvas.toBlob(
              (jpegBlob) => {
                if (!jpegBlob) return reject(new Error('Fallo al comprimir la foto'));
                resolve({ blob: jpegBlob, width, height, ext: 'jpg', mimeType: 'image/jpeg' });
              },
              'image/jpeg',
              0.75,
            );
          },
          'image/webp',
          quality,
        );
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

/**
 * Comprime la foto y la sube al bucket 'photos' de Supabase Storage.
 * Devuelve la URL pública corta y las dimensiones reales.
 */
export async function compressAndUploadPhoto(
  file: File,
): Promise<{ publicUrl: string; width: number; height: number }> {
  const { blob, width, height, ext, mimeType } = await compressImage(file);

  if (!hasSupabase) {
    const base64Url = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.readAsDataURL(blob);
    });
    return { publicUrl: base64Url, width, height };
  }

  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('photos')
    .upload(fileName, blob, {
      contentType: mimeType,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    console.error('[Storage Upload Error]:', uploadError);
    throw new Error('Error al subir la imagen al almacén: ' + uploadError.message);
  }

  const { data } = supabase.storage.from('photos').getPublicUrl(fileName);
  return { publicUrl: data.publicUrl, width, height };
}