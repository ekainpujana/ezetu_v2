import { FilesetResolver, FaceDetector, ObjectDetector } from '@mediapipe/tasks-vision';
import type { LangCode } from './types';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const OBJECT_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite';

// Objetos típicos del interior de una vivienda privada (dejamos fuera sillas/mesas por las terrazas)
const HOME_INDOOR_LABELS = new Set([
  'couch',
  'bed',
  'tv',
  'toilet',
  'refrigerator',
  'microwave',
  'oven',
  'sink',
  'hair drier',
  'toothbrush',
]);

type ReasonKey = 'face' | 'foregroundPerson' | 'indoorHome';

const MESSAGES: Record<string, Record<ReasonKey, string>> = {
  ES: {
    face: 'No se permiten selfies ni retratos. Sube fotos de paisajes, pueblos o monumentos (solo se permiten personas pequeñas en segundo plano).',
    foregroundPerson: 'Hay personas en primer plano tapando el lugar. Sube una foto centrada en el paisaje o monumento (se permite gente pequeña a lo lejos).',
    indoorHome: 'Parece el interior de una vivienda u objeto doméstico. Sube fotos reales de paisajes, pueblos o patrimonio.',
  },
  EUS: {
    face: 'Ez dira selfierik edo erretraturik onartzen. Paisaia, herri eta monumentuen argazkiak igo (atzealdeko pertsona txikiak bai onartzen dira).',
    foregroundPerson: 'Lehen planoan pertsonak ageri dira lekua estaltzen. Igo paisaian edo monumentuan zentratutako argazki bat.',
    indoorHome: 'Etxe barruko argazkia dirudi. Igo paisaien, herrien edo ondarearen benetako argazkiak.',
  },
  EN: {
    face: 'Selfies and portraits are not allowed. Please upload landscapes, villages or landmarks (small distant people in the background are fine).',
    foregroundPerson: 'People in the foreground are blocking the view. Please upload a photo focused on the place itself.',
    indoorHome: 'This looks like a home interior. Please upload real landscapes, villages or heritage sites.',
  },
  PT: {
    face: 'Não são permitidas selfies nem retratos. Carrega fotos de paisagens, aldeias ou monumentos (pessoas pequenas ao fundo são permitidas).',
    foregroundPerson: 'Há pessoas em primeiro plano a tapar o local. Carrega uma foto focada na paisagem ou monumento.',
    indoorHome: 'Parece o interior de uma casa. Carrega fotos reais de paisagens, aldeias ou património.',
  },
  FR: {
    face: 'Les selfies et portraits ne sont pas autorisés. Publie des paysages, villages ou monuments (les personnes éloignées à l’arrière-plan sont acceptées).',
    foregroundPerson: 'Des personnes au premier plan masquent le lieu. Publie une photo centrée sur le paysage ou le monument.',
    indoorHome: 'Cela ressemble à l’intérieur d’une maison. Publie de vraies photos de paysages, villages ou patrimoine.',
  },
  DE: {
    face: 'Selfies und Porträts sind nicht erlaubt. Bitte lade Landschaften, Dörfer oder Sehenswürdigkeiten hoch (kleine Personen im Hintergrund sind okay).',
    foregroundPerson: 'Personen im Vordergrund verdecken den Ort. Bitte lade ein Foto mit Fokus auf Landschaft oder Bauwerk hoch.',
    indoorHome: 'Das sieht nach einer Privatwohnung aus. Bitte lade echte Fotos von Landschaften, Dörfern oder Kulturerbe hoch.',
  },
  IT: {
    face: 'Non sono ammessi selfie o ritratti. Carica foto di paesaggi, borghi o monumenti (sono ammesse persone piccole sullo sfondo).',
    foregroundPerson: 'Ci sono persone in primo piano che coprono il luogo. Carica una foto centrata sul paesaggio o monumento.',
    indoorHome: 'Sembra l’interno di un’abitazione. Carica foto reali di paesaggi, borghi o patrimonio.',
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
          minDetectionConfidence: 0.48,
        }),
        ObjectDetector.createFromOptions(vision, {
          baseOptions: { modelAssetPath: OBJECT_MODEL_URL, delegate: 'CPU' },
          runningMode: 'IMAGE',
          scoreThreshold: 0.45,
          maxResults: 12,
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

    // 1. Revisar caras (selfies, retratos o gente posando mirando a cámara)
    const faceRes = detectors.face.detect(canvas);
    let hasSmallFace = false;
    for (const det of faceRes.detections) {
      const box = det.boundingBox;
      if (!box || box.width <= 0 || box.height <= 0) continue;
      const wRatio = box.width / width;
      const hRatio = box.height / height;
      const areaRatio = (box.width * box.height) / imgArea;
      if (areaRatio >= 0.0009 || wRatio >= 0.025 || hRatio >= 0.032) {
        return { ok: false, reason: msgs.face };
      }
      hasSmallFace = true;
    }

    // 2. Revisar personas en primer plano (incluso de espaldas) y objetos de casa
    const objRes = detectors.object.detect(canvas);
    let totalPeopleArea = 0;
    let peopleCount = 0;
    let maxPersonHeight = 0;

    for (const det of objRes.detections) {
      const cat = det.categories[0];
      const label = cat?.categoryName?.toLowerCase() ?? '';
      const score = cat?.score ?? 0;
      const box = det.boundingBox;

      if (HOME_INDOOR_LABELS.has(label) && score >= 0.52) {
        return { ok: false, reason: msgs.indoorHome };
      }

      if (label === 'person' && box && box.width > 0 && box.height > 0) {
        const areaRatio = (box.width * box.height) / imgArea;
        const heightRatio = box.height / height;
        const bottomRatio = (box.originY + box.height) / height;
        const centerX = (box.originX + box.width / 2) / width;
        const isCenteredSubject = centerX >= 0.28 && centerX <= 0.72 && heightRatio >= 0.21;

        if (
          areaRatio >= 0.075 ||
          heightRatio >= 0.33 ||
          (heightRatio >= 0.24 && bottomRatio >= 0.90) ||
          (hasSmallFace && heightRatio >= 0.22) ||
          isCenteredSubject
        ) {
          return { ok: false, reason: msgs.foregroundPerson };
        }
        totalPeopleArea += areaRatio;
        peopleCount += 1;
        if (heightRatio > maxPersonHeight) maxPersonHeight = heightRatio;
      }
    }

    if (peopleCount >= 2 && totalPeopleArea >= 0.12 && maxPersonHeight >= 0.22) {
      return { ok: false, reason: msgs.foregroundPerson };
    }

    return { ok: true };
  } catch {
    // Si no hay conexión para descargar el modelo, no bloqueamos al usuario
    return { ok: true };
  }
}