import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, MapPin, MapPinPlus, Sparkles, Camera, Check, Navigation, ArrowLeft, AlertTriangle, LifeBuoy } from 'lucide-react';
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
import { localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { supabase, hasSupabase } from '@/lib/supabase';
import { FlagIcon } from './FlagIcon';
import { CategoryIcon } from './CategoryIcon';
import { ContactAdminModal } from './ContactAdminModal';
import type { Photo } from '@/lib/types';

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

type UnifiedResult =
  | { kind: 'existing'; spot: SpotWithRelations; aliasHint?: string }
  | { kind: 'new'; place: AutocompletePlace; nearbySpot?: SpotWithRelations; nearbyMeters?: number };

const SHARE_UI: Record<string, {
  title: string;
  gpsDetected: string;
  nearGps: string;
  choose: string;
  registerBtn: string;
  unlockSpot: (n: string) => string;
  publishExisting: string;
  publishedToast: string;
  alreadyInEzetu: string;
  newSpotTag: string;
  searching: string;
  noResults: string;
  contactAdmin: string;
  missingQueryBtn: (n: string) => string;
  nearbyConfirmTitle: (distText: string, existingName: string) => string;
  nearbyUseExisting: (existingName: string) => string;
  nearbyKeepNew: (newName: string) => string;
}> = {
  ES: {
    title: '¿Dónde has sacado esta foto?',
    gpsDetected: 'GPS detectado',
    nearGps: 'Cerca del GPS de tu foto',
    choose: 'Elegir',
    registerBtn: '+ Estrenar',
    unlockSpot: (n) => `¿Estrenar «${n}» (+100 pts)?`,
    publishExisting: 'Publicar foto en este lugar',
    publishedToast: '¡Foto publicada! +30 puntos sumados a tu Pasaporte',
    alreadyInEzetu: 'Ya en Ezetuz · +30 pts',
    newSpotTag: 'Estrenar · +100 pts',
    searching: 'Buscando lugares...',
    noResults: 'No encontramos ese lugar en el buscador.',
    contactAdmin: '¿No encuentras el lugar? Escríbenos y lo añadimos',
    missingQueryBtn: (n) => `¿No aparece «${n}»? Escríbenos y lo añadimos`,
    nearbyConfirmTitle: (d, n) => `A ${d} ya existe «${n}» en Ezetuz. ¿Es el mismo lugar?`,
    nearbyUseExisting: (n) => `Sí, subir foto a «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `No, son distintos: estrenar «${n}» (+100 pts)`,
  },
  EUS: {
    title: 'Non atera duzu argazki hau?',
    gpsDetected: 'GPSa detektatuta',
    nearGps: 'Zure argazkiaren GPS kokapenetik gertu',
    choose: 'Hemen da',
    registerBtn: '+ Estreinatu',
    unlockSpot: (n) => `«${n}» estreinatu (+100 pts)?`,
    publishExisting: 'Argazkia argitaratu (+30 pts)',
    publishedToast: 'Argazkia argitaratuta! +30 puntu',
    alreadyInEzetu: 'Ezetuzen dago · +30 pts',
    newSpotTag: 'Estreinatu · +100 pts',
    searching: 'Lekuak bilatzen...',
    noResults: 'Ez dugu leku hori bilatzailean aurkitu.',
    contactAdmin: 'Ez duzu lekua aurkitzen? Idatzi eta gehituko dugu',
    missingQueryBtn: (n) => `Ez da «${n}» agertzen? Idatzi eta gehituko dugu`,
    nearbyConfirmTitle: (d, n) => `${d}-(e)ra «${n}» badago Ezetuzen. Leku bera da?`,
    nearbyUseExisting: (n) => `Bai, igo argazkia «${n}» lekuan (+30 pts)`,
    nearbyKeepNew: (n) => `Ez, desberdinak dira: estreinatu «${n}» (+100 pts)`,
  },
  EN: {
    title: 'Where did you take this photo?',
    gpsDetected: 'GPS detected',
    nearGps: 'Near your photo’s GPS',
    choose: 'Select',
    registerBtn: '+ Unlock',
    unlockSpot: (n) => `Be first to add «${n}» (+100 pts)?`,
    publishExisting: 'Publish photo to this place',
    publishedToast: 'Photo published! +30 points added to your Passport',
    alreadyInEzetu: 'On Ezetuz · +30 pts',
    newSpotTag: 'Unlock new · +100 pts',
    searching: 'Searching places...',
    noResults: 'We couldn’t find that place in the search.',
    contactAdmin: "Can't find the place? Write to us and we'll add it",
    missingQueryBtn: (n) => `“${n}” not listed? Write to us and we'll add it`,
    nearbyConfirmTitle: (d, n) => `«${n}» is already on Ezetuz ${d} away. Is it the same place?`,
    nearbyUseExisting: (n) => `Yes, upload to «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `No, different place: register «${n}» (+100 pts)`,
  },
  PT: {
    title: 'Onde tiraste esta foto?',
    gpsDetected: 'GPS detetado',
    nearGps: 'Perto do GPS da tua foto',
    choose: 'Escolher',
    registerBtn: '+ Estrear',
    unlockSpot: (n) => `Estrear «${n}» (+100 pts)?`,
    publishExisting: 'Publicar foto neste local',
    publishedToast: 'Foto publicada! +30 pontos adicionados ao teu Passaporte',
    alreadyInEzetu: 'Já no Ezetuz · +30 pts',
    newSpotTag: 'Estrear · +100 pts',
    searching: 'A pesquisar locais...',
    noResults: 'Não encontrámos esse local na pesquisa.',
    contactAdmin: 'Não encontras o local? Escreve-nos e nós adicionamos',
    missingQueryBtn: (n) => `«${n}» não aparece? Escreve-nos e nós adicionamos`,
    nearbyConfirmTitle: (d, n) => `A ${d} já existe «${n}» no Ezetuz. É o mesmo local?`,
    nearbyUseExisting: (n) => `Sim, carregar foto em «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `Não, são diferentes: estrear «${n}» (+100 pts)`,
  },
  FR: {
    title: 'Où as-tu pris cette photo ?',
    gpsDetected: 'GPS détecté',
    nearGps: 'Près du GPS de ta photo',
    choose: 'Choisir',
    registerBtn: '+ Inaugurer',
    unlockSpot: (n) => `Inaugurer «${n}» (+100 pts) ?`,
    publishExisting: 'Publier la photo sur ce lieu',
    publishedToast: 'Photo publiée ! +30 points ajoutés à ton Passeport',
    alreadyInEzetu: 'Déjà sur Ezetuz · +30 pts',
    newSpotTag: 'Inaugurer · +100 pts',
    searching: 'Recherche de lieux...',
    noResults: 'Nous n’avons pas trouvé ce lieu dans la recherche.',
    contactAdmin: 'Lieu introuvable ? Écris-nous et nous l’ajouterons',
    missingQueryBtn: (n) => `« ${n} » n’apparaît pas ? Écris-nous et nous l’ajouterons`,
    nearbyConfirmTitle: (d, n) => `«${n}» existe déjà sur Ezetuz à ${d}. Est-ce le même lieu ?`,
    nearbyUseExisting: (n) => `Oui, publier dans «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `Non, différent : inaugurer «${n}» (+100 pts)`,
  },
  DE: {
    title: 'Wo hast du dieses Foto aufgenommen?',
    gpsDetected: 'GPS erkannt',
    nearGps: 'In der Nähe des Foto-GPS',
    choose: 'Wählen',
    registerBtn: '+ Freischalten',
    unlockSpot: (n) => `„${n}“ als Erster hinzufügen (+100 pts)?`,
    publishExisting: 'Foto an diesem Ort veröffentlichen',
    publishedToast: 'Foto veröffentlicht! +30 Punkte für deinen Reisepass',
    alreadyInEzetu: 'Auf Ezetuz · +30 pts',
    newSpotTag: 'Neu · +100 pts',
    searching: 'Orte werden gesucht...',
    noResults: 'Wir konnten diesen Ort in der Suche nicht finden.',
    contactAdmin: 'Ort nicht gefunden? Schreib uns, wir fügen ihn hinzu',
    missingQueryBtn: (n) => `„${n}“ fehlt? Schreib uns, wir fügen ihn hinzu`,
    nearbyConfirmTitle: (d, n) => `„${n}“ gibt es schon ${d} entfernt auf Ezetuz. Ist es derselbe Ort?`,
    nearbyUseExisting: (n) => `Ja, Foto bei „${n}“ hochladen (+30 pts)`,
    nearbyKeepNew: (n) => `Nein, anderer Ort: „${n}“ anlegen (+100 pts)`,
  },
  IT: {
    title: 'Dove hai scattato questa foto?',
    gpsDetected: 'GPS rilevato',
    nearGps: 'Vicino al GPS della tua foto',
    choose: 'Scegli',
    registerBtn: '+ Inaugura',
    unlockSpot: (n) => `Inaugurare «${n}» (+100 pts)?`,
    publishExisting: 'Pubblica foto in questo luogo',
    publishedToast: 'Foto pubblicata! +30 punti aggiunti al tuo Passaporto',
    alreadyInEzetu: 'Già su Ezetuz · +30 pts',
    newSpotTag: 'Nuovo · +100 pts',
    searching: 'Ricerca luoghi...',
    noResults: 'Non abbiamo trovato questo luogo nella ricerca.',
    contactAdmin: 'Non trovi il luogo? Scrivici e lo aggiungiamo',
    missingQueryBtn: (n) => `«${n}» non compare? Scrivici e lo aggiungiamo`,
    nearbyConfirmTitle: (d, n) => `A ${d} esiste già «${n}» su Ezetuz. È lo stesso luogo?`,
    nearbyUseExisting: (n) => `Sì, carica la foto su «${n}» (+30 pts)`,
    nearbyKeepNew: (n) => `No, diverso: inaugura «${n}» (+100 pts)`,
  },
};

export function ShareTargetModal({ file, onClose }: { file: File; onClose: () => void }) {
  const {
    t, lang, user, spotsRefreshKey, bumpSpotsRefresh,
    addUserPhoto, ensureVisited, showToast,
    setSharedPhotoFile, setPrefilledPlaceQuery, setPrefilledPlace, setAddPlaceWithPhotoOpen,
  } = useApp();
  const { spots } = useSpots(spotsRefreshKey);
  const ui = SHARE_UI[lang] ?? SHARE_UI.ES;

  const [previewUrl, setPreviewUrl] = useState('');
  const [meta, setMeta] = useState<ExtractedPhotoMeta>({});
  const [reversePlace, setReversePlace] = useState<AutocompletePlace | null>(null);
  const [query, setQuery] = useState('');
  const [worldResults, setWorldResults] = useState<AutocompletePlace[]>([]);
  const [searchingWorld, setSearchingWorld] = useState(false);
  const [pendingNearby, setPendingNearby] = useState<{
    place: AutocompletePlace;
    spot: SpotWithRelations;
    meters: number;
  } | null>(null);
  const [selectedSpot, setSelectedSpot] = useState<SpotWithRelations | null>(null);
  const [pledge, setPledge] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoHash, setPhotoHash] = useState<string | null>(null);
  const [photoDhash, setPhotoDhash] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setIsDuplicate(false);
    setError(null);
    extractPhotoMeta(file).then(setMeta);
    let alive = true;
   setCheckingDup(true);
    (async () => {
      try {
        const guard = await checkPhotoContent(file, lang);
        if (!alive) return;
        if (!guard.ok) {
          setIsDuplicate(true);
          setError(guard.reason ?? 'Foto no permitida');
          return;
        }
        const { fileHash, dhash } = await computePhotoFingerprints(file);
        if (!alive) return;
        setPhotoHash(fileHash);
        setPhotoDhash(dhash);
        const authorName = user?.name?.trim() || user?.email?.split('@')[0] || 'Viajero';
        const dup = await checkDuplicatePhoto(fileHash, dhash, authorName);
        if (!alive) return;
        if (dup.isDuplicate) {
          setIsDuplicate(true);
          setError(
            dup.sameUser
              ? (lang === 'EUS' ? 'Argazki hau lehendik argitaratu duzu.' : 'Ya has publicado esta misma foto anteriormente.')
              : (lang === 'EUS'
                ? `Argazki hau @${dup.author ?? ''} erabiltzaileak argitaratu du lehendik.`
                : `Esta foto ya fue publicada en Ezetuz por @${dup.author ?? 'otro usuario'}.`),
          );
        }
      } catch { /* ignorar */ } finally {
        if (alive) setCheckingDup(false);
      }
    })();
    return () => { alive = false; URL.revokeObjectURL(url); };
  }, [file, user?.name, user?.email, lang]);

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
    if (meta.lat === undefined || meta.lng === undefined) return;
    if (nearbySpots.some((n) => n.km <= 5)) return;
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
    if (selectedSpot || q.length < 3) {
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
  }, [query, lang, selectedSpot]);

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
  }, [spots, query, worldResults, lang]);

  const handlePublishExisting = async () => {
    if (!selectedSpot || !pledge || isDuplicate || checkingDup) return;
    setSubmitting(true);
    setError(null);
    try {
      const { publicUrl, width, height } = await compressAndUploadPhoto(file);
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
        spot_id: selectedSpot.id,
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
        iso: meta.iso ?? null, file_hash: photoHash ?? null, dhash: photoDhash ?? null,
      };

      if (hasSupabase) {
        const { data: inserted, error: insErr } = await supabase
          .from('photos')
          .insert({
            ...(uid ? { user_id: uid } : {}),
            spot_id: selectedSpot.id,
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
            iso: meta.iso ?? null, file_hash: photoHash ?? null, dhash: photoDhash ?? null,
          })
          .select('*')
          .single();
        if (insErr) throw insErr;
        if (inserted) createdPhoto = inserted as Photo;
      }

      addUserPhoto(createdPhoto);
      ensureVisited(selectedSpot.id);
      bumpSpotsRefresh();
      setDone(true);
      showToast(ui.publishedToast, '📸');
      setTimeout(onClose, 1000);
    } catch (e) {
      setError((e as Error).message || 'Error al subir la foto');
    } finally {
      setSubmitting(false);
    }
  };

  const proceedToCreateNew = (place: AutocompletePlace) => { if (isDuplicate || checkingDup) return;
    setSharedPhotoFile(file);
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

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => !submitting && onClose()} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-sand-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 shadow-2xl animate-popIn">
        <div className="sticky top-0 z-10 flex items-center justify-between p-5 border-b border-forest-100 dark:border-slate2-800 bg-sand-50 dark:bg-slate2-900">
          <h2 className="font-display text-lg sm:text-xl font-700 text-forest-800 dark:text-sand-100 flex items-center gap-2">
            <Camera className="w-5 h-5 text-terracotta-500" />
            <span>{ui.title}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="grid place-items-center w-8 h-8 rounded-full hover:bg-forest-100 dark:hover:bg-slate2-800 text-forest-700 dark:text-sand-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {done ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-forest-100 dark:bg-forest-900 grid place-items-center mx-auto">
              <Check className="w-7 h-7 text-forest-600 dark:text-forest-300" />
            </div>
            <p className="font-700 text-forest-800 dark:text-sand-100">{t('save')} ✓</p>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            {previewUrl && (
              <div className="relative rounded-2xl overflow-hidden border border-forest-100 dark:border-slate2-800 bg-slate-900">
                <img src={previewUrl} alt="Shared preview" className="w-full max-h-52 object-cover" />
                <div className="absolute bottom-2 left-2 flex flex-wrap gap-1.5">
                  {meta.camera_model && (
                    <span className="px-2 py-0.5 rounded-lg bg-black/70 text-white text-[10px] font-600 backdrop-blur-sm flex items-center gap-1">
                      <Camera className="w-3 h-3" /> {meta.camera_model}
                    </span>
                  )}
                  {meta.lat !== undefined && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-600/85 text-white text-[10px] font-600 backdrop-blur-sm flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> {ui.gpsDetected}
                    </span>
                  )}
                </div>
              </div>
            )}

           {checkingDup && (
              <p className="text-xs font-600 text-sky-600 dark:text-sky-400 animate-pulse">
                {lang === 'EUS' ? 'Argazkia aztertzen...' : lang === 'EN' ? 'Checking photo...' : 'Comprobando foto...'}
              </p>
            )}

            {isDuplicate && error ? (
              <div className="space-y-3">
                <p className="text-xs font-600 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl p-3">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-sm font-600 transition-colors"
                >
                  {t('close')}
                </button>
              </div>
            ) : selectedSpot ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-forest-50 dark:bg-slate2-850 border border-forest-200 dark:border-slate2-700">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CategoryIcon category={selectedSpot.category} className="w-5 h-5" />
                    <div className="min-w-0">
                      <p className="text-sm font-700 text-forest-800 dark:text-sand-100 truncate">
                        {localizedSpotName(selectedSpot, lang)}
                      </p>
                      <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60 truncate">
                        {getLocalizedCountry(selectedSpot, lang).name}
                        {spotProvinceLabel(selectedSpot, lang) ? ` · ${spotProvinceLabel(selectedSpot, lang)}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSpot(null)}
                    className="inline-flex items-center gap-1 text-xs font-600 text-terracotta-600 dark:text-terracotta-300 shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {t('back')}
                  </button>
                </div>

                <div className="p-3 rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 text-xs leading-relaxed">
                  <p className="font-700 text-amber-900 dark:text-amber-200">{t('noPeopleRuleTitle')}</p>
                  <p className="text-amber-900/80 dark:text-amber-100/80 mt-0.5">{t('noPeopleRuleDesc')}</p>
                </div>

                <label className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-colors ${pledge ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850'}`}>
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

                {error && <p className="text-xs font-600 text-red-600 dark:text-red-400">{error}</p>}

                <button
                  type="button"
                  disabled={!pledge || submitting || isDuplicate || checkingDup}
                  onClick={handlePublishExisting}
                  className="w-full py-3 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-40 text-white font-700 text-sm shadow-soft transition-colors"
                >
                  {submitting ? '...' : ui.publishExisting}
                </button>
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
                    onClick={() => { setSelectedSpot(pendingNearby.spot); setPendingNearby(null); setQuery(''); }}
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
              <div className="space-y-3">
                {nearbySpots.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-700 uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      📍 {ui.nearGps}
                    </p>
                    {nearbySpots.map(({ spot, km }) => (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => setSelectedSpot(spot)}
                        className="w-full flex items-center justify-between gap-2 p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-left hover:border-emerald-400 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FlagIcon code={spot.country_code} isEH={lang === 'EUS' && !!spot.euskal_herria} className="w-5 h-3.5" />
                          <div className="min-w-0">
                            <p className="text-sm font-700 text-forest-800 dark:text-sand-100 truncate">
                              {localizedSpotName(spot, lang)}
                            </p>
                            <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60">
                              {km === 0 ? '< 1 km' : `${km} km`} · {getLocalizedCountry(spot, lang).name}
                            </p>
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
                    className="w-full flex items-center justify-between gap-2 p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 text-left hover:border-sky-400 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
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
                    <span className="px-2.5 py-1 rounded-lg bg-[#0284C7] text-white text-xs font-700 shrink-0">
                      {ui.registerBtn}
                    </span>
                  </button>
                )}

                <div>
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-2xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-850 focus-within:border-forest-500">
                    <Search className="w-4 h-4 text-forest-700/50 dark:text-sand-300/50 shrink-0" />
                    <input
                      autoFocus
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('searchPlace')}
                      className="flex-1 bg-transparent text-sm text-forest-800 dark:text-sand-100 outline-none placeholder:text-forest-700/40 dark:placeholder:text-sand-300/40"
                    />
                  </div>
                </div>

                {query.trim().length >= 2 && (
                  <div className="rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 overflow-hidden max-h-60 overflow-y-auto">
                   {unifiedResults.map((item, idx) => {
                      if (item.kind === 'existing') {
                        const s = item.spot;
                        return (
                          <button
                            key={`ex-${s.id}`}
                            type="button"
                            onClick={() => setSelectedSpot(s)}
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
                        {ui.searching}
                      </div>
                    )}

                    {!searchingWorld && unifiedResults.length === 0 && (
                      <div className="p-3 space-y-2 text-center">
                        <p className="text-xs text-forest-700/65 dark:text-sand-300/65">
                          {ui.noResults}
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
              </div>
            )}
          </div>
        )}
      </div>

      {contactOpen && (
        <ContactAdminModal
          initialTopic={query.trim() && !selectedSpot ? 'missing_place' : 'upload_issue'}
          initialPlaceQuery={query || selectedSpot?.name || ''}
          contextInfo="ShareTargetModal"
          onClose={() => setContactOpen(false)}
        />
      )}
    </div>,
    document.body,
  );
}