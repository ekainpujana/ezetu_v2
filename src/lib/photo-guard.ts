import { FilesetResolver, FaceDetector, ObjectDetector } from '@mediapipe/tasks-vision';
import type { LangCode } from './types';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const OBJECT_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite';

type ReasonKey = 'face' | 'foregroundPerson';

const MESSAGES: Record<string, Record<ReasonKey, string>> = {
  ES: {
    face: 'No se permiten selfies ni retratos en primer plano. Sube fotos de paisajes, pueblos o monumentos.',
    foregroundPerson: 'Hay una persona muy grande en primer plano tapando el lugar. Sube una foto centrada en el paisaje o monumento.',
  },
  EUS: {
    face: 'Ez dira selfierik edo lehen planoko erretraturik onartzen. Paisaia, herri eta monumentuen argazkiak igo.',
    foregroundPerson: 'Lehen planoan pertsona bat dago lekua estaltzen. Igo paisaian edo monumentuan zentratutako argazki bat.',
  },
  EN: {
    face: 'Selfies and close-up portraits are not allowed. Please upload landscapes, villages or landmarks.',
    foregroundPerson: 'A large person in the foreground is blocking the view. Please upload a photo focused on the place itself.',
  },
  PT: {
    face: 'Não são permitidas selfies nem retratos em primeiro plano. Carrega fotos de paisagens, aldeias ou monumentos.',
    foregroundPerson: 'Há uma pessoa em primeiro plano a tapar o local. Carrega uma foto focada na paisagem ou monumento.',
  },
  FR: {
    face: 'Les selfies et portraits en gros plan ne sont pas autorisés. Publie des paysages, villages ou monuments.',
    foregroundPerson: 'Une personne au premier plan masque le lieu. Publie une photo centrée sur le paysage ou le monument.',
  },
  DE: {
    face: 'Selfies und Nahaufnahmen von Porträts sind nicht erlaubt. Bitte lade Landschaften, Dörfer oder Sehenswürdigkeiten hoch.',
    foregroundPerson: 'Eine Person im Vordergrund verdeckt den Ort. Bitte lade ein Foto mit Fokus auf Landschaft oder Bauwerk hoch.',
  },
  IT: {
    face: 'Non sono ammessi selfie o ritratti in primo piano. Carica foto di paesaggi, borghi o monumenti.',
    foregroundPerson: 'Una persona in primo piano copre il luogo. Carica una foto centrata sul paesaggio o monumento.',
  },
};

let detectorsPromise: Promise<{ face: FaceDetector; object: ObjectDetector }> | null = null;

async function getDetectors(): Promise<{ face: FaceDetector; object: ObjectDetector }> {
  if (!detectorsPromise) {
    detectorsPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      const [face, object] = await Promise.all([
        FaceDetector.createFromOptions(vision, {
          baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: 'CPU' },
          runningMode: 'IMAGE',
          minDetectionConfidence: 0.72,
        }),
        ObjectDetector.createFromOptions(vision, {
          baseOptions: { modelAssetPath: OBJECT_MODEL_URL, delegate: 'CPU' },
          runningMode: 'IMAGE',
          scoreThreshold: 0.72,
          maxResults: 6,
        }),
      ]);
      return { face, object };
    })().catch((err) => {
      detectorsPromise = null;
      throw err;
    });
  }
  return detectorsPromise;
}

async function renderSmallCanvas(file: File): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('No se pudo leer la imagen'));
    });

    const maxSide = 640;
    let width = img.naturalWidth || img.width || 640;
    let height = img.naturalHeight || img.height || 640;
    if (width > maxSide || height > maxSide) {
      if (width >= height) {
        height = Math.max(1, Math.round((height * maxSide) / width));
        width = maxSide;
      } else {
        width = Math.max(1, Math.round((width * maxSide) / height));
        height = maxSide;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible');
    ctx.drawImage(img, 0, 0, width, height);
    return { canvas, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface PhotoGuardResult {
  ok: boolean;
  reason?: string;
}

export async function checkPhotoContent(file: File, lang: LangCode): Promise<PhotoGuardResult> {
  const msgs = MESSAGES[lang] ?? MESSAGES.ES;

  try {
    const [{ canvas, width, height }, detectors] = await Promise.all([
      renderSmallCanvas(file),
      Promise.race([
        getDetectors(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 9000)),
      ]),
    ]);

    const imgArea = width * height;

    // 1. Solo bloquea si está muy seguro de que es un selfie o retrato cercano
    const faceRes = detectors.face.detect(canvas);
    for (const det of faceRes.detections) {
      const box = det.boundingBox;
      if (!box || box.width <= 0 || box.height <= 0) continue;
      const wRatio = box.width / width;
      const hRatio = box.height / height;
      const areaRatio = (box.width * box.height) / imgArea;
      if (areaRatio >= 0.01 || wRatio >= 0.09 || hRatio >= 0.11) {
        return { ok: false, reason: msgs.face };
      }
    }

    // 2. Solo bloquea si está muy seguro de que una persona tapa gran parte del primer plano
    const objRes = detectors.object.detect(canvas);
    for (const det of objRes.detections) {
      const cat = det.categories[0];
      const label = cat?.categoryName?.toLowerCase() ?? '';
      const box = det.boundingBox;
      if (label === 'person' && box && box.width > 0 && box.height > 0) {
        const areaRatio = (box.width * box.height) / imgArea;
        const heightRatio = box.height / height;
        if (areaRatio >= 0.22 || heightRatio >= 0.62) {
          return { ok: false, reason: msgs.foregroundPerson };
        }
      }
    }

    return { ok: true };
  } catch {
    return { ok: true };
  }
}