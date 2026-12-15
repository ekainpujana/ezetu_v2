import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Search, Camera, Upload, MapPin, Check, MapPinPlus, LifeBuoy, Navigation, Sparkles, AlertTriangle } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import {
  useSpots, reverseGeocodePlace, searchPlacesWorldwide, findDuplicateSpot,
  checkDuplicatePhoto,
  deviceId, type AutocompletePlace, type SpotWithRelations,
} from '@/lib/data';
import { compressAndUploadPhoto, computePhotoFingerprints } from '@/lib/image-upload';
import { checkPhotoContent } from '@/lib/photo-guard';
import { extractPhotoMeta, type ExtractedPhotoMeta } from '@/lib/share-target';
import { getDistanceKm, spotProvinceLabel } from '@/lib/geo';
import { supabase, hasSupabase } from '@/lib/supabase';
import { localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { FlagIcon } from './FlagIcon';
import { ContactAdminModal } from './ContactAdminModal';
import type { Photo } from '@/lib/types';

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

type UnifiedResult =
  | { kind: 'existing'; spot: SpotWithRelations; aliasHint?: string }
  | { kind: 'new'; place: AutocompletePlace; nearbySpot?: SpotWithRelations; nearbyMeters?: number };

interface UiStrings {
  onlyImages: string;
  published: string;
  dragHint: string;
  nearGps: string;
  choose: string;
  registerBtn: string;
  contactAdmin: string;
  missingQueryBtn: (n: string) => string;
  alreadyInEzetu: string;
  newSpotTag: string;
  searchingWorld: string;
  noWorldResults: string;
  nearbyConfirmTitle: (distText: string, existingName: string) => string;
  nearbyUseExisting: (existingName: string) => string;
  nearbyKeepNew: (newName: string) => string;
  photoMissingHint: string;
  unlockSpot: (n: string) => string;
  dupSameUser: (spotName: string) => string;
  dupOtherUser: (author: string) => string;
}

const UI_TEXT: Record<string, UiStrings> = {
  ES: {
    onlyImages: 'Solo archivos de imagen',
    published: '¡Foto publicada!',
    dragHint: 'Drag & drop o clic para subir',
    nearGps: 'Cerca del GPS de tu foto',
    choose: 'Elegir',
    registerBtn: '+ Estrenar',
    contactAdmin: '¿No encuentras el lugar? Escríbenos y lo añadimos',
    missingQueryBtn: (n) => `¿No aparece «${n}»? Escríbenos y lo añadimos`,
    alreadyInEzetu: 'Ya en Ezetuz · +30 pts',
    newSpotTag: 'Estrenar · +100 pts',
    searchingWorld: 'Buscando lugares...',
    noWorldResults: 'No encontramos ese lugar en el buscador.',
    nearbyConfirmTitle: (d, n) => `A ${d} ya existe «${n}» en Ezetuz. ¿Es el mismo lugar?`,
    nearbyUseExisting: (n) => `Sí, subir foto a «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `No, son distintos: estrenar «${n}» (+100 pts)`,
    photoMissingHint: 'Primero sube una foto arriba para continuar.',
    unlockSpot: (n) => `¿Estrenar «${n}» (+100 pts)?`,
    dupSameUser: (n) => `Ya has publicado esta misma foto anteriormente${n ? ` en «${n}»` : ''}.`,
    dupOtherUser: (a) => `Esta foto ya fue publicada en Ezetuz por @${a}. Para mantener la autenticidad, cada explorador debe subir sus propias fotos originales.`,
  },
  EUS: {
    onlyImages: 'Irudi-fitxategiak bakarrik',
    published: 'Argazkia argitaratuta!',
    dragHint: 'Arrastatu edo egin klik igotzeko',
    nearGps: 'Zure argazkiaren GPS kokapenetik gertu',
    choose: 'Hemen da',
    registerBtn: '+ Estreinatu',
    contactAdmin: 'Ez duzu lekua aurkitzen? Idatzi eta gehituko dugu',
    missingQueryBtn: (n) => `Ez da «${n}» agertzen? Idatzi eta gehituko dugu`,
    alreadyInEzetu: 'Ezetuzen dago · +30 pts',
    newSpotTag: 'Estreinatu · +100 pts',
    searchingWorld: 'Lekuak bilatzen...',
    noWorldResults: 'Ez dugu leku hori bilatzailean aurkitu.',
    nearbyConfirmTitle: (d, n) => `${d}-(e)ra «${n}» badago Ezetuzen. Leku bera da?`,
    nearbyUseExisting: (n) => `Bai, igo argazkia «${n}» lekuan (+30 pts)`,
    nearbyKeepNew: (n) => `Ez, desberdinak dira: estreinatu «${n}» (+100 pts)`,
    photoMissingHint: 'Lehenengo igo argazki bat goian jarraitzeko.',
    unlockSpot: (n) => `«${n}» estreinatu (+100 pts)?`,
    dupSameUser: (n) => `Argazki hau lehendik argitaratu duzu${n ? ` «${n}» lekuan` : ''}.`,
    dupOtherUser: (a) => `Argazki hau @${a} erabiltzaileak argitaratu du lehendik. Benetakotasuna zaintzeko, bakoitzak bere jatorrizko argazkiak igo behar ditu.`,
  },
  EN: {
    onlyImages: 'Only image files',
    published: 'Photo published!',
    dragHint: 'Drag & drop or click to upload',
    nearGps: 'Near your photo’s GPS',
    choose: 'Select',
    registerBtn: '+ Unlock',
    contactAdmin: "Can't find the place? Write to us and we'll add it",
    missingQueryBtn: (n) => `“${n}” not listed? Write to us and we'll add it`,
    alreadyInEzetu: 'On Ezetuz · +30 pts',
    newSpotTag: 'Unlock new · +100 pts',
    searchingWorld: 'Searching places...',
    noWorldResults: 'We couldn’t find that place in the search.',
    nearbyConfirmTitle: (d, n) => `«${n}» is already on Ezetuz ${d} away. Is it the same place?`,
    nearbyUseExisting: (n) => `Yes, upload to «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `No, different place: register «${n}» (+100 pts)`,
    photoMissingHint: 'Upload a photo above first to continue.',
    unlockSpot: (n) => `Be first to add «${n}» (+100 pts)?`,
    dupSameUser: (n) => `You have already uploaded this exact photo${n ? ` at “${n}”` : ''}.`,
    dupOtherUser: (a) => `This photo was already uploaded on Ezetuz by @${a}. To maintain authenticity, each explorer must upload their own original photos.`,
  },
  PT: {
    onlyImages: 'Apenas ficheiros de imagem',
    published: 'Foto publicada!',
    dragHint: 'Arrasta ou clica para carregar',
    nearGps: 'Perto do GPS da tua foto',
    choose: 'Escolher',
    registerBtn: '+ Estrear',
    contactAdmin: 'Não encontras o local? Escreve-nos e nós adicionamos',
    missingQueryBtn: (n) => `«${n}» não aparece? Escreve-nos e nós adicionamos`,
    alreadyInEzetu: 'Já no Ezetuz · +30 pts',
    newSpotTag: 'Estrear · +100 pts',
    searchingWorld: 'A pesquisar locais...',
    noWorldResults: 'Não encontrámos esse local na pesquisa.',
    nearbyConfirmTitle: (d, n) => `A ${d} já existe «${n}» no Ezetuz. É o mesmo local?`,
    nearbyUseExisting: (n) => `Sim, carregar foto em «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `Não, são diferentes: estrear «${n}» (+100 pts)`,
    photoMissingHint: 'Carrega primeiro uma foto acima para continuar.',
    unlockSpot: (n) => `Estrear «${n}» (+100 pts)?`,
    dupSameUser: (n) => `Já publicaste esta mesma foto anteriormente${n ? ` em «${n}»` : ''}.`,
    dupOtherUser: (a) => `Esta foto já foi publicada no Ezetuz por @${a}. Para manter a autenticidade, cada explorador deve carregar as suas próprias fotos originais.`,
  },
  FR: {
    onlyImages: 'Fichiers image uniquement',
    published: 'Photo publiée !',
    dragHint: 'Glisse ou clique pour téléverser',
    nearGps: 'Près du GPS de ta photo',
    choose: 'Choisir',
    registerBtn: '+ Inaugurer',
    contactAdmin: 'Lieu introuvable ? Écris-nous et nous l’ajouterons',
    missingQueryBtn: (n) => `« ${n} » n’apparaît pas ? Écris-nous et nous l’ajouterons`,
    alreadyInEzetu: 'Déjà sur Ezetuz · +30 pts',
    newSpotTag: 'Inaugurer · +100 pts',
    searchingWorld: 'Recherche de lieux...',
    noWorldResults: 'Nous n’avons pas trouvé ce lieu dans la recherche.',
    nearbyConfirmTitle: (d, n) => `«${n}» existe déjà sur Ezetuz à ${d}. Est-ce le même lieu ?`,
    nearbyUseExisting: (n) => `Oui, publier dans «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `Non, différent : inaugurer «${n}» (+100 pts)`,
    photoMissingHint: 'Ajoute d’abord une photo ci-dessus pour continuer.',
    unlockSpot: (n) => `Inaugurer «${n}» (+100 pts) ?`,
    dupSameUser: (n) => `Tu as déjà publié cette même photo${n ? ` à « ${n} »` : ''}.`,
    dupOtherUser: (a) => `Cette photo a déjà été publiée sur Ezetuz par @${a}. Pour préserver l’authenticité, chaque explorateur doit publier ses propres photos originales.`,
  },
  DE: {
    onlyImages: 'Nur Bilddateien',
    published: 'Foto veröffentlicht!',
    dragHint: 'Ziehen & ablegen oder klicken',
    nearGps: 'In der Nähe des Foto-GPS',
    choose: 'Wählen',
    registerBtn: '+ Freischalten',
    contactAdmin: 'Ort nicht gefunden? Schreib uns, wir fügen ihn hinzu',
    missingQueryBtn: (n) => `„${n}“ fehlt? Schreib uns, wir fügen ihn hinzu`,
    alreadyInEzetu: 'Auf Ezetuz · +30 pts',
    newSpotTag: 'Neu · +100 pts',
    searchingWorld: 'Orte werden gesucht...',
    noWorldResults: 'Wir konnten diesen Ort in der Suche nicht finden.',
    nearbyConfirmTitle: (d, n) => `„${n}“ gibt es schon ${d} entfernt auf Ezetuz. Ist es derselbe Ort?`,
    nearbyUseExisting: (n) => `Ja, Foto bei „${n}“ hochladen (+30 pts)`,
    nearbyKeepNew: (n) => `Nein, anderer Ort: „${n}“ anlegen (+100 pts)`,
    photoMissingHint: 'Lade zuerst oben ein Foto hoch, um fortzufahren.',
    unlockSpot: (n) => `„${n}“ als Erster hinzufügen (+100 pts)?`,
    dupSameUser: (n) => `Du hast dieses Foto bereits veröffentlicht${n ? ` bei „${n}“` : ''}.`,
    dupOtherUser: (a) => `Dieses Foto wurde bereits von @${a} auf Ezetuz geteilt. Um die Authentizität zu wahren, sollte jeder Entdecker eigene Originalfotos hochladen.`,
  },
  IT: {
    onlyImages: 'Solo file immagine',
    published: 'Foto pubblicata!',
    dragHint: 'Trascina o clicca per caricare',
    nearGps: 'Vicino al GPS della tua foto',
    choose: 'Scegli',
    registerBtn: '+ Inaugura',
    contactAdmin: 'Non trovi il luogo? Scrivici e lo aggiungiamo',
    missingQueryBtn: (n) => `«${n}» non compare? Scrivici e lo aggiungiamo`,
    alreadyInEzetu: 'Già su Ezetuz · +30 pts',
    newSpotTag: 'Nuovo · +100 pts',
    searchingWorld: 'Ricerca luoghi...',
    noWorldResults: 'Non abbiamo trovato questo luogo nella ricerca.',
    nearbyConfirmTitle: (d, n) => `A ${d} esiste già «${n}» su Ezetuz. È lo stesso luogo?`,
    nearbyUseExisting: (n) => `Sì, carica la foto su «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `No, diverso: inaugura «${n}» (+100 pts)`,
    photoMissingHint: 'Carica prima una foto qui sopra per continuare.',
    unlockSpot: (n) => `Inaugurare «${n}» (+100 pts)?`,
    dupSameUser: (n) => `Hai già pubblicato questa stessa foto in precedenza${n ? ` a «${n}»` : ''}.`,
    dupOtherUser: (a) => `Questa foto è già stata pubblicata su Ezetuz da @${a}. Per preservare l’autenticità, ogni esploratore deve caricare i propri scatti originali.`,
  },
};

export function UploadModal({ onClose, onUploaded }: { onClose: () => void; onUploaded: () => void }) {
  const {
    t, lang, user, spotsRefreshKey, bumpSpotsRefresh,
    addUserPhoto, ensureVisited, showToast,
    prefilledPlaceQuery, setPrefilledPlaceQuery,
    setSharedPhotoFile, setPrefilledPlace, setAddPlaceWithPhotoOpen,
  } = useApp();
  const { spots } = useSpots(spotsRefreshKey);
  const ui = UI_TEXT[lang] ?? UI_TEXT.ES;

  const [query, setQuery] = useState(() => prefilledPlaceQuery ?? '');
  const [selected, setSelected] = useState<SpotWithRelations | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [meta, setMeta] = useState<ExtractedPhotoMeta>({});
  const [reversePlace, setReversePlace] = useState<AutocompletePlace | null>(null);
  const [worldResults, setWorldResults] = useState<AutocompletePlace[]>([]);
  const [searchingWorld, setSearchingWorld] = useState(false);
  const [pendingNearby, setPendingNearby] = useState<{
    place: AutocompletePlace;
    spot: SpotWithRelations;
    meters: number;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoHash, setPhotoHash] = useState<string | null>(null);
  const [photoDhash, setPhotoDhash] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  const [pledge, setPledge] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const handleClose = () => {
    setPrefilledPlaceQuery(null);
    onClose();
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const nearbySpots = useMemo(() => {
    if (meta.lat === undefined || meta.lng === undefined) return [];
    return spots
      .filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude))
      .map((spot) => ({ spot, km: getDistanceKm(meta.lat!, meta.lng!, spot.latitude, spot.longitude) }))
      .filter((item) => item.km <= 10)
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);
  }, [meta.lat, meta.lng, spots]);

  useEffect(() => {
    if (meta.lat === undefined || meta.lng === undefined) {
      setReversePlace(null);
      return;
    }
    if (nearbySpots.some((n) => n.km <= 5)) {
      setReversePlace(null);
      return;
    }
    let alive = true;
    reverseGeocodePlace(meta.lat, meta.lng, lang).then((place) => {
      if (!alive || !place) return;
      const dup = findDuplicateSpot(place, spots);
      if (dup?.confidence === 'exact') {
        setReversePlace(null);
      } else {
        setReversePlace(place);
      }
    });
    return () => { alive = false; };
  }, [meta.lat, meta.lng, nearbySpots, lang, spots]);

  useEffect(() => {
    const q = query.trim();
    if (selected || q.length < 3) {
      setWorldResults([]);
      setSearchingWorld(false);
      return;
    }
    const ctrl = new AbortController();
    setSearchingWorld(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchPlacesWorldwide(q, lang, ctrl.signal);
        if (!ctrl.signal.aborted) {
          setWorldResults(res.places);
          setSearchingWorld(false);
        }
      } catch {
        if (!ctrl.signal.aborted) setSearchingWorld(false);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, lang, selected]);

  const unifiedResults = useMemo<UnifiedResult[]>(() => {
    const q = norm(query);
    if (q.length < 2) return [];
    const out: UnifiedResult[] = [];
    const seenSpotIds = new Set<string>();

    for (const s of spots) {
      const dName = localizedSpotName(s, lang);
      const esName = localizedSpotName(s, 'ES');
      const euName = localizedSpotName(s, 'EUS');
      if (
        norm(dName).includes(q) ||
        norm(s.name).includes(q) ||
        norm(esName).includes(q) ||
        norm(euName).includes(q) ||
        (s.province ? norm(s.province).includes(q) : false)
      ) {
        seenSpotIds.add(s.id);
        out.push({ kind: 'existing', spot: s });
      }
      if (out.length >= 6) break;
    }

    for (const wp of worldResults) {
      const dup = findDuplicateSpot(wp, spots);
      if (dup?.confidence === 'exact') {
        if (!seenSpotIds.has(dup.spot.id)) {
          seenSpotIds.add(dup.spot.id);
          const display = localizedSpotName(dup.spot, lang);
          out.push({
            kind: 'existing',
            spot: dup.spot,
            aliasHint: norm(display) !== norm(wp.name) ? wp.name : undefined,
          });
        }
      } else if (dup?.confidence === 'nearby') {
        out.push({
          kind: 'new',
          place: wp,
          nearbySpot: dup.spot,
          nearbyMeters: dup.distanceMeters,
        });
      } else {
        out.push({ kind: 'new', place: wp });
      }
    }

   out.sort((a, b) => {
      const aName = norm(a.kind === 'existing' ? localizedSpotName(a.spot, lang) : a.place.name);
      const bName = norm(b.kind === 'existing' ? localizedSpotName(b.spot, lang) : b.place.name);
      const aCustom = a.kind === 'new' && a.place.is_custom ? 0 : 1;
      const bCustom = b.kind === 'new' && b.place.is_custom ? 0 : 1;
      if (aCustom !== bCustom) return aCustom - bCustom;
      const aRank = aName === q ? 0 : aName.startsWith(q) ? 1 : 2;
      const bRank = bName === q ? 0 : bName.startsWith(q) ? 1 : 2;
      return aRank - bRank;
    });

    return out.slice(0, 14);
  }, [query, spots, worldResults, lang]);

  const onFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError(ui.onlyImages);
      return;
    }
    setError(null);
    setIsDuplicate(false);
    setPhotoHash(null);
    setPhotoDhash(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    extractPhotoMeta(file).then(setMeta).catch(() => setMeta({}));

    setCheckingDup(true);
    try {
      const guard = await checkPhotoContent(file, lang);
      if (!guard.ok) {
        setIsDuplicate(true);
        setError(guard.reason ?? ui.onlyImages);
        return;
      }
      const { fileHash, dhash } = await computePhotoFingerprints(file);
      setPhotoHash(fileHash);
      setPhotoDhash(dhash);
      const authorName = user?.name?.trim() || user?.email?.split('@')[0] || 'Viajero';
      const dup = await checkDuplicatePhoto(fileHash, dhash, authorName);
      if (dup.isDuplicate) {
        setIsDuplicate(true);
        if (dup.sameUser) {
          setError(ui.dupSameUser(dup.spotName ?? ''));
        } else {
          setError(ui.dupOtherUser(dup.author ?? 'otro usuario'));
        }
      }
    } catch { /* si falla el cálculo, continúa */ } finally {
      setCheckingDup(false);
    }
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setMeta({});
    setPhotoHash(null);
    setPhotoDhash(null);
    setIsDuplicate(false);
    setCheckingDup(false);
    setError(null);
    setReversePlace(null);
  };

  const proceedToCreateNew = (place: AutocompletePlace) => {
    if (isDuplicate || checkingDup) return;
    setSharedPhotoFile(selectedFile);
    setPrefilledPlace(place);
    setPrefilledPlaceQuery(null);
    setAddPlaceWithPhotoOpen(true);
    onClose();
  };

  const handlePickWorldPlace = (item: Extract<UnifiedResult, { kind: 'new' }>) => {
    if (item.nearbySpot && item.nearbyMeters !== undefined) {
      setPendingNearby({
        place: item.place,
        spot: item.nearbySpot,
        meters: item.nearbyMeters,
      });
      return;
    }
    proceedToCreateNew(item.place);
  };

  const submit = async () => {
    if (!selected || !selectedFile || !pledge || isDuplicate || checkingDup) return;
    setSubmitting(true);
    setError(null);
    try {
      const { publicUrl, width, height } = await compressAndUploadPhoto(selectedFile);
      const finalAuthor = user?.name?.trim() || user?.email?.split('@')[0] || 'Viajero';

      let uid: string | null = user?.id ?? null;
      if (!uid && hasSupabase) {
        try {
          const { data } = await supabase.auth.getSession();
          uid = data.session?.user?.id ?? null;
        } catch { /* ignore */ }
      }

      let createdPhoto: Photo = {
        id: `local-${Date.now()}`,
        spot_id: selected.id,
        image_url: publicUrl,
        width,
        height,
        author: finalAuthor,
        device_id: deviceId,
        season: 'summer',
        likes: 0,
        trend_score: 50,
        is_hero: false,
        created_at: new Date().toISOString(),
        camera_model: meta.camera_model ?? null,
        lens: meta.lens ?? null,
        aperture: meta.aperture ?? null,
        shutter_speed: meta.shutter_speed ?? null,
        iso: meta.iso ?? null,
      };

      if (hasSupabase) {
        const { data: inserted, error: insErr } = await supabase
          .from('photos')
          .insert({
            ...(uid ? { user_id: uid } : {}),
            spot_id: selected.id,
            image_url: publicUrl,
            width,
            height,
            author: finalAuthor,
            device_id: deviceId,
            season: 'summer',
            likes: 0,
            trend_score: 50,
            is_hero: false,
            camera_model: meta.camera_model ?? null,
            lens: meta.lens ?? null,
            aperture: meta.aperture ?? null,
            shutter_speed: meta.shutter_speed ?? null,
            iso: meta.iso ?? null,
           file_hash: photoHash ?? null,
            dhash: photoDhash ?? null,
          })
          .select('*')
          .single();
        if (insErr) throw insErr;
        if (inserted) createdPhoto = inserted as Photo;
      }

      addUserPhoto(createdPhoto);
      ensureVisited(selected.id);
      bumpSpotsRefresh();
      setDone(true);
      setPrefilledPlaceQuery(null);
      showToast(ui.published, '📸');
      setTimeout(() => { onUploaded(); onClose(); }, 1000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 z-[9999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm pointer-events-auto" onClick={() => !submitting && handleClose()} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-sand-50 dark:bg-slate2-900 shadow-lift animate-popIn">
        <div className="sticky top-0 flex items-center justify-between p-5 border-b border-forest-100 dark:border-slate2-800 bg-sand-50 dark:bg-slate2-900 z-10">
          <h2 className="font-display text-xl font-700 text-forest-800 dark:text-sand-100 flex items-center gap-2.5">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-white border border-forest-100 dark:border-slate2-700 shadow-sm p-1 shrink-0">
              <img src="/favicon.svg" alt="Ezetuz" className="w-full h-full object-contain" />
            </span>
            <span>{t('uploadPhotoTitle').replace(/^📸\s*/, '')}</span>
          </h2>
          <button onClick={handleClose} disabled={submitting} className="grid place-items-center w-8 h-8 rounded-full hover:bg-forest-100 dark:hover:bg-slate2-800 text-forest-700 dark:text-sand-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {done ? (
          <div className="p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-forest-100 dark:bg-forest-900 grid place-items-center mx-auto mb-3">
              <Check className="w-7 h-7 text-forest-600 dark:text-forest-300" />
            </div>
            <p className="font-600 text-forest-800 dark:text-sand-100">{t('save')} ✓</p>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            {/* 1. Foto */}
            <div>
              <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 uppercase tracking-wider">{t('uploadPhoto')}</label>
              <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
              {previewUrl ? (
                <div className="mt-2 relative rounded-2xl overflow-hidden border border-forest-100 dark:border-slate2-800 bg-slate-900">
                  <img src={previewUrl} alt="preview" className="w-full max-h-56 object-cover" />
                  <button type="button" onClick={clearSelectedFile} className="absolute top-2 right-2 grid place-items-center w-8 h-8 rounded-full bg-black/60 text-white">
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-2 left-2 flex flex-wrap gap-1.5">
                    {meta.camera_model && (
                      <span className="px-2 py-0.5 rounded-lg bg-black/70 text-white text-[10px] font-600 flex items-center gap-1 backdrop-blur-sm">
                        <Camera className="w-3 h-3" /> {meta.camera_model}
                      </span>
                    )}
                    {meta.lat !== undefined && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-600/85 text-white text-[10px] font-600 backdrop-blur-sm flex items-center gap-1">
                        <Navigation className="w-3 h-3" /> GPS
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) onFile(f); }}
                  onClick={() => fileInput.current?.click()}
                  className={`mt-2 w-full py-8 rounded-2xl border-2 border-dashed cursor-pointer transition-all flex flex-col items-center gap-2 ${
                    dragOver
                      ? 'border-terracotta-400 bg-terracotta-50 dark:bg-terracotta-900/20 scale-[1.01]'
                      : 'border-forest-200 dark:border-slate2-700 hover:border-forest-400 dark:hover:border-forest-500'
                  } text-forest-700/60 dark:text-sand-300/60`}
                >
                  <Upload className="w-7 h-7" />
                  <span className="text-sm font-600">{t('upload')}</span>
                  <span className="text-[11px] text-forest-700/40 dark:text-sand-300/40">{ui.dragHint}</span>
                </div>
              )}
            </div>

            {/* 2. Buscador único inteligente */}
            <div className="space-y-2.5">
              <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 uppercase tracking-wider">{t('searchPlace')}</label>

              {selected ? (
                <div className="flex items-center justify-between p-3 rounded-2xl bg-forest-50 dark:bg-slate2-850 border border-forest-200 dark:border-slate2-700">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-4 h-4 text-forest-600 dark:text-forest-300 shrink-0" />
                    <span className="text-sm font-600 text-forest-800 dark:text-sand-100 truncate">{localizedSpotName(selected, lang)}</span>
                    <FlagIcon code={selected.country_code} isEH={lang === 'EUS' && !!selected.euskal_herria} className="w-4 h-3" />
                  </div>
                  <button type="button" onClick={() => setSelected(null)} className="text-xs text-terracotta-600 dark:text-terracotta-300 font-600 shrink-0">{t('cancel')}</button>
                </div>
              ) : pendingNearby ? (
                <div className="p-4 rounded-2xl border-2 border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/25 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs font-700 text-forest-900 dark:text-sand-100 leading-snug">
                      {ui.nearbyConfirmTitle(
                        pendingNearby.meters < 1000 ? `${pendingNearby.meters} m` : `${(pendingNearby.meters / 1000).toFixed(1)} km`,
                        localizedSpotName(pendingNearby.spot, lang),
                      )}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => { setSelected(pendingNearby.spot); setPendingNearby(null); setQuery(''); }}
                      className="w-full py-2.5 px-3 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-700 text-center transition-colors"
                    >
                      {ui.nearbyUseExisting(localizedSpotName(pendingNearby.spot, lang))}
                    </button>
                    <button
                      type="button"
                      onClick={() => { const p = pendingNearby.place; setPendingNearby(null); proceedToCreateNew(p); }}
                      className="w-full py-2 px-3 rounded-xl border border-amber-300 dark:border-amber-700/70 text-amber-900 dark:text-amber-200 text-xs font-600 hover:bg-amber-100/60 dark:hover:bg-amber-900/20 transition-colors"
                    >
                      {ui.nearbyKeepNew(pendingNearby.place.name)}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {nearbySpots.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-700 uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        📍 {ui.nearGps}
                      </p>
                      {nearbySpots.map(({ spot, km }) => (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => setSelected(spot)}
                          className="w-full flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-left hover:border-emerald-400 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FlagIcon code={spot.country_code} isEH={lang === 'EUS' && !!spot.euskal_herria} className="w-4 h-3" />
                            <div className="min-w-0">
                              <p className="text-sm font-700 text-forest-800 dark:text-sand-100 truncate">{localizedSpotName(spot, lang)}</p>
                              <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60">{km === 0 ? '< 1 km' : `${km} km`}</p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-700 shrink-0">
                            {ui.choose}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {nearbySpots.length === 0 && reversePlace && (
                    <button
                      type="button"
                      onClick={() => proceedToCreateNew(reversePlace)}
                      className="w-full flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 text-left hover:border-sky-400 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="w-4 h-4 text-[#0284C7] dark:text-sky-300 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-700 text-forest-800 dark:text-sand-100 truncate">
                            {ui.unlockSpot(reversePlace.name)}
                          </p>
                          <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60 truncate">
                            {reversePlace.region}, {reversePlace.country}
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#0284C7] text-white text-xs font-700 shrink-0">{ui.registerBtn}</span>
                    </button>
                  )}

                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-2xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-850 focus-within:border-forest-500">
                    <Search className="w-4 h-4 text-forest-700/50 dark:text-sand-300/50 shrink-0" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('searchPlace')}
                      className="flex-1 bg-transparent text-sm text-forest-800 dark:text-sand-100 outline-none placeholder:text-forest-700/40 dark:placeholder:text-sand-300/40"
                    />
                  </div>

                  {query.trim().length >= 2 && (
                    <div className="rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 shadow-lift overflow-hidden max-h-64 overflow-y-auto">
                      {unifiedResults.map((item, idx) => {
                        if (item.kind === 'existing') {
                          const s = item.spot;
                          return (
                            <button
                              key={`ex-${s.id}`}
                              type="button"
                              onClick={() => { setSelected(s); setQuery(''); }}
                              className="w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-forest-50 dark:hover:bg-slate2-800 transition-colors border-b border-forest-50 dark:border-slate2-800/50 last:border-0"
                            >
                              <FlagIcon code={s.country_code} isEH={lang === 'EUS' && !!s.euskal_herria} className="w-5 h-3.5 shrink-0 mt-1" />
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-600 text-forest-800 dark:text-sand-100 leading-snug break-words">
                                  {localizedSpotName(s, lang)}
                                  {item.aliasHint && (
                                    <span className="ml-1.5 text-[11px] font-500 text-forest-700/60 dark:text-sand-300/60">
                                      ({item.aliasHint})
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-[11px] text-forest-700/55 dark:text-sand-300/55 truncate min-w-0">
                                    {getLocalizedCountry(s, lang).name}
                                    {spotProvinceLabel(s, lang) ? ` · ${spotProvinceLabel(s, lang)}` : ''}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-700 shrink-0">
                                    {ui.alreadyInEzetu}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        }
                        const p = item.place;
                        return (
                          <button
                            key={`new-${idx}-${p.name}`}
                            type="button"
                            onClick={() => handlePickWorldPlace(item)}
                            className="w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-sky-50/70 dark:hover:bg-sky-950/25 transition-colors border-b border-forest-50 dark:border-slate2-800/50 last:border-0"
                          >
                            <FlagIcon code={p.country_code} isEH={getLocalizedCountry(p, lang).isEH} className="w-5 h-3.5 shrink-0 mt-1" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-600 text-forest-800 dark:text-sand-100 leading-snug break-words">
                                {p.name}
                              </div>
                              <div className="mt-1 flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-[11px] text-forest-700/55 dark:text-sand-300/55 truncate min-w-0">
                                  {getLocalizedCountry(p, lang).name}{p.region ? ` · ${p.region}` : ''}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 text-[#0284C7] dark:text-sky-300 text-[10px] font-700 shrink-0">
                                  <MapPinPlus className="w-3 h-3" />
                                  {ui.newSpotTag}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      {searchingWorld && (
                        <div className="px-3 py-2.5 text-xs text-forest-700/60 dark:text-sand-300/60">
                          {ui.searchingWorld}
                        </div>
                      )}

                      {!searchingWorld && unifiedResults.length === 0 && (
                        <div className="p-3 space-y-2 text-center">
                          <p className="text-xs text-forest-700/65 dark:text-sand-300/65">
                            {ui.noWorldResults}
                          </p>
                          <button
                            type="button"
                            onClick={() => setContactOpen(true)}
                            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-[#0284C7] dark:text-sky-300 text-xs font-700 transition-colors"
                          >
                            <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                            <span>{ui.missingQueryBtn(query.trim())}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-dashed border-sky-300/80 dark:border-sky-700/60 bg-sky-50/60 dark:bg-sky-950/20 text-[#0284C7] dark:text-sky-300 text-xs font-600 hover:bg-sky-100/70 dark:hover:bg-sky-950/40 transition-colors"
                  >
                    <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                    <span>{ui.contactAdmin}</span>
                  </button>
                </>
              )}
            </div>

            {checkingDup && (
              <p className="text-xs font-600 text-sky-600 dark:text-sky-400 animate-pulse">
                {lang === 'EUS' ? 'Argazkia aztertzen...' : lang === 'EN' ? 'Checking photo...' : 'Comprobando foto...'}
              </p>
            )}
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

            <div className="p-3 rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 text-xs leading-relaxed">
              <p className="font-700 text-amber-900 dark:text-amber-200">{t('noPeopleRuleTitle')}</p>
              <p className="text-amber-900/80 dark:text-amber-100/80 mt-0.5">{t('noPeopleRuleDesc')}</p>
            </div>

            <label className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-colors ${pledge ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 hover:border-forest-300'}`}>
              <input
                <input
                type="checkbox"
                checked={pledge}
                onChange={(e) => setPledge(e.target.checked)}
                className="sr-only"
              />
              <span className={`mt-0.5 w-5 h-5 rounded-md border-2 grid place-items-center shrink-0 transition-colors ${pledge ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white dark:bg-slate2-900 border-forest-300 dark:border-slate2-600'}`}>
                {pledge && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
              <span className="text-xs font-500 text-forest-800 dark:text-sand-100 leading-snug">
                ✓ {t('antiAiPledge')}
              </span>
            </label>

            <div className="flex gap-2">
              <button type="button" onClick={handleClose} className="py-2.5 px-4 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-850 transition-colors">
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={!selected || !selectedFile || !pledge || submitting || isDuplicate || checkingDup}
                className="flex-1 py-2.5 rounded-xl bg-terracotta-500 text-white font-600 text-sm disabled:opacity-40 hover:bg-terracotta-600 transition-colors"
              >
                {submitting ? '...' : t('save')}
              </button>
            </div>
          </div>
        )}
      </div>

      {contactOpen && (
        <ContactAdminModal
          initialTopic={query.trim() && !selected ? 'missing_place' : 'upload_issue'}
          initialPlaceQuery={query || selected?.name || ''}
          contextInfo="UploadModal"
          onClose={() => setContactOpen(false)}
        />
      )}
    </div>
  );
}