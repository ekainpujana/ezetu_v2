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
        const canvas = document.createElement('canvas');
        canvas.width = 9;
        canvas.height = 8;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(''); return; }
        ctx.drawImage(img, 0, 0, 9, 8);
        const data = ctx.getImageData(0, 0, 9, 8).data;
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
 * Comprime la imagen en el navegador en milisegundos mediante un lienzo HTML5 Canvas.
 * Reduce fotos de 8-12 MB a ~150 KB manteniendo una nitidez fotográfica impecable.
 */
export async function compressImage(
  file: File,
  maxWidth = 1600,
  maxHeight = 1600,
  quality = 0.82,
): Promise<{ blob: Blob; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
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
          (blob) => {
            if (!blob) return reject(new Error('Fallo al comprimir la foto'));
            resolve({ blob, width, height });
          },
          'image/jpeg',
          quality,
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

/**
 * Comprime la foto y la sube al bucket 'photos' de Supabase Storage.
 * Devuelve la URL pública corta y las dimensiones reales.
 */
export async function compressAndUploadPhoto(
  file: File,
): Promise<{ publicUrl: string; width: number; height: number }> {
  const { blob, width, height } = await compressImage(file);

  if (!hasSupabase) {
    const base64Url = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.readAsDataURL(blob);
    });
    return { publicUrl: base64Url, width, height };
  }

  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('photos')
    .upload(fileName, blob, {
      contentType: 'image/jpeg',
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