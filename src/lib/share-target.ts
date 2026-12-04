const SHARE_DB_NAME = 'ezetu-share-db';
const SHARE_STORE_NAME = 'shared-files';
const SHARE_KEY = 'pending-photo';

export interface ExtractedPhotoMeta {
  camera_model?: string;
  lens?: string;
  aperture?: string;
  shutter_speed?: string;
  iso?: number;
  lat?: number;
  lng?: number;
}

export function consumePendingSharedPhoto(): Promise<File | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(SHARE_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
          db.createObjectStore(SHARE_STORE_NAME);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction(SHARE_STORE_NAME, 'readwrite');
          const store = tx.objectStore(SHARE_STORE_NAME);
          const getReq = store.get(SHARE_KEY);
          getReq.onsuccess = () => {
            const val = getReq.result;
            store.delete(SHARE_KEY);
            tx.oncomplete = () => {
              db.close();
              resolve(val instanceof File ? val : null);
            };
          };
          getReq.onerror = () => {
            db.close();
            resolve(null);
          };
          tx.onerror = () => {
            db.close();
            resolve(null);
          };
        } catch {
          db.close();
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function extractPhotoMeta(file: File): Promise<ExtractedPhotoMeta> {
  const out: ExtractedPhotoMeta = {};
  try {
    const buf = await file.slice(0, 131072).arrayBuffer();
    const view = new DataView(buf);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return out;

    let offset = 2;
    while (offset + 4 <= view.byteLength) {
      const marker = view.getUint16(offset);
      if ((marker & 0xff00) !== 0xff00) break;
      if (marker === 0xffda || marker === 0xffd9) break;
      const segLen = view.getUint16(offset + 2);
      if (segLen < 2) break;

      if (
        marker === 0xffe1 &&
        offset + 18 <= view.byteLength &&
        view.getUint32(offset + 4) === 0x45786966 &&
        view.getUint16(offset + 8) === 0x0000
      ) {
        const tiff = offset + 10;
        const endianTag = view.getUint16(tiff);
        if (endianTag !== 0x4d4d && endianTag !== 0x4949) break;
        const le = endianTag === 0x4949;

        const r16 = (o: number) => (o + 2 <= view.byteLength ? view.getUint16(o, le) : 0);
        const r32 = (o: number) => (o + 4 <= view.byteLength ? view.getUint32(o, le) : 0);
        const rAscii = (pos: number, count: number): string => {
          let s = '';
          const max = Math.min(count, view.byteLength - pos);
          for (let i = 0; i < max; i++) {
            const c = view.getUint8(pos + i);
            if (c === 0) break;
            s += String.fromCharCode(c);
          }
          return s.trim();
        };
        const rRational = (pos: number): number | null => {
          if (pos + 8 > view.byteLength) return null;
          const num = r32(pos);
          const den = r32(pos + 4);
          return den > 0 ? num / den : null;
        };

        const valPtr = (entryOffset: number, byteSize: number) =>
          byteSize <= 4 ? entryOffset + 8 : tiff + r32(entryOffset + 8);

        const ifd0 = tiff + r32(tiff + 4);
        const entries0 = r16(ifd0);
        let make = '';
        let model = '';
        let exifIfd = 0;
        let gpsIfd = 0;

        for (let i = 0; i < entries0; i++) {
          const e = ifd0 + 2 + i * 12;
          if (e + 12 > view.byteLength) break;
          const tag = r16(e);
          const count = r32(e + 4);
          if (tag === 0x010f) make = rAscii(valPtr(e, count), count);
          else if (tag === 0x0110) model = rAscii(valPtr(e, count), count);
          else if (tag === 0x8769) exifIfd = tiff + r32(e + 8);
          else if (tag === 0x8825) gpsIfd = tiff + r32(e + 8);
        }

        if (make || model) {
          out.camera_model =
            make && model && !model.toLowerCase().startsWith(make.toLowerCase())
              ? `${make} ${model}`
              : model || make;
        }

        if (exifIfd > tiff && exifIfd + 2 <= view.byteLength) {
          const nExif = r16(exifIfd);
          for (let i = 0; i < nExif; i++) {
            const e = exifIfd + 2 + i * 12;
            if (e + 12 > view.byteLength) break;
            const tag = r16(e);
            const count = r32(e + 4);
            if (tag === 0x829a) {
              const pos = valPtr(e, 8);
              const num = r32(pos);
              const den = r32(pos + 4);
              if (num > 0 && den > 0) {
                out.shutter_speed = num < den ? `1/${Math.round(den / num)}s` : `${(num / den).toFixed(1).replace(/\.0$/, '')}s`;
              }
            } else if (tag === 0x829d) {
              const f = rRational(valPtr(e, 8));
              if (f && f > 0) out.aperture = `f/${f.toFixed(1).replace(/\.0$/, '')}`;
            } else if (tag === 0x8827) {
              const iso = r16(e + 8);
              if (iso > 0) out.iso = iso;
            } else if (tag === 0xa434) {
              const lens = rAscii(valPtr(e, count), count);
              if (lens) out.lens = lens;
            }
          }
        }

        if (gpsIfd > tiff && gpsIfd + 2 <= view.byteLength) {
          const nGps = r16(gpsIfd);
          let latRef = 'N';
          let lngRef = 'E';
          let latVal: number | null = null;
          let lngVal: number | null = null;

          const readDms = (pos: number): number | null => {
            const d = rRational(pos);
            const m = rRational(pos + 8);
            const s = rRational(pos + 16);
            if (d === null || m === null || s === null) return null;
            return d + m / 60 + s / 3600;
          };

          for (let i = 0; i < nGps; i++) {
            const e = gpsIfd + 2 + i * 12;
            if (e + 12 > view.byteLength) break;
            const tag = r16(e);
            const count = r32(e + 4);
            if (tag === 0x0001) latRef = rAscii(valPtr(e, count), count) || 'N';
            else if (tag === 0x0002) latVal = readDms(valPtr(e, 24));
            else if (tag === 0x0003) lngRef = rAscii(valPtr(e, count), count) || 'E';
            else if (tag === 0x0004) lngVal = readDms(valPtr(e, 24));
          }

          if (latVal !== null && lngVal !== null) {
            const lat = latRef.toUpperCase() === 'S' ? -latVal : latVal;
            const lng = lngRef.toUpperCase() === 'W' ? -lngVal : lngVal;
            if (
              Number.isFinite(lat) &&
              Number.isFinite(lng) &&
              (lat !== 0 || lng !== 0) &&
              lat >= -90 && lat <= 90 &&
              lng >= -180 && lng <= 180
            ) {
              out.lat = lat;
              out.lng = lng;
            }
          }
        }
        break;
      }

      offset += 2 + segLen;
    }
  } catch { /* ignore malformed exif */ }
  return out;
}