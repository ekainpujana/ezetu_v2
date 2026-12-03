import { supabase, hasSupabase } from './supabase';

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

  // Nombre único para cada imagen
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('photos')
    .upload(fileName, blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000', // Caché ultra rápida de 1 año
      upsert: false,
    });

  if (uploadError) {
    console.error('[Storage Upload Error]:', uploadError);
    throw new Error('Error al subir la imagen al almacén: ' + uploadError.message);
  }

  const { data } = supabase.storage.from('photos').getPublicUrl(fileName);
  return { publicUrl: data.publicUrl, width, height };
}