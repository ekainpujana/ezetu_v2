import { supabase, hasSupabase } from './supabase';

const MAX_DIMENSION = 1600;

export interface UploadedImageResult {
  publicUrl: string;
  width: number;
  height: number;
}

function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

export async function compressAndUploadPhoto(file: File): Promise<UploadedImageResult> {
  const { img, objectUrl } = await loadImageFromFile(file);

  try {
    const origW = img.naturalWidth || 1200;
    const origH = img.naturalHeight || 800;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(origW, origH));
    const width = Math.max(1, Math.round(origW * scale));
    const height = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo procesar la imagen');
    ctx.drawImage(img, 0, 0, width, height);

    let mime = 'image/webp';
    let ext = 'webp';
    let blob = await canvasToBlob(canvas, 'image/webp', 0.82);
    if (!blob) {
      mime = 'image/jpeg';
      ext = 'jpg';
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.84);
    }
    if (!blob) throw new Error('No se pudo comprimir la imagen');

    if (!hasSupabase) {
      return {
        publicUrl: canvas.toDataURL('image/jpeg', 0.8),
        width,
        height,
      };
    }

    let uid = 'anon';
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user?.id) uid = data.session.user.id;
    } catch { /* ignore */ }

    const filePath = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('photos')
      .upload(filePath, blob, { contentType: mime, cacheControl: '31536000', upsert: false });
    if (uploadErr) throw uploadErr;

    const { data: urlData } = supabase.storage.from('photos').getPublicUrl(filePath);
    return {
      publicUrl: urlData.publicUrl,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}