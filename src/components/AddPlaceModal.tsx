import { useEffect, useRef, useState } from 'react';
import { X, Search, MapPin, Star, MapPinPlus, ArrowRight, ArrowLeft, Sparkles, Footprints, Upload, Camera, Check, LifeBuoy } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import {
  searchAutocomplete, searchBroadRegions, searchPlacesWorldwide, insertSpot, insertSpotWithPhoto, findDuplicateSpot, useSpots,
  checkDuplicatePhoto,
  type AutocompletePlace, type BroadRegion,
} from '@/lib/data';
import { compressAndUploadPhoto, computePhotoFingerprints } from '@/lib/image-upload';
import { checkPhotoContent } from '@/lib/photo-guard';
import { getLocalizedCountry, localizedSpotName } from '@/lib/utils';
import { saveRatingOverride, computeWeightedVote } from '@/lib/rating-overrides';
import { addPioneerSpotId } from '@/lib/pioneer-spots';
import { FlagIcon } from './FlagIcon';
import { CategoryIcon } from './CategoryIcon';
import { ContactAdminModal } from './ContactAdminModal';
import type { Category, LangCode } from '@/lib/types';
import { criterionName, criterionTooltip, generalQuestion, type CriterionIndex } from '@/lib/ratings-i18n';

const CATEGORY_HELP: Record<Category, { hint: Record<LangCode, string>; desc: Record<LangCode, string> }> = {
  city: {
    hint: {
      EUS: 'Hiri handiak',
      ES: 'Grandes urbes',
      EN: 'Major cities',
      PT: 'Grandes cidades',
      FR: 'Grandes villes',
      IT: 'Grandi città',
      DE: 'Großstädte',
    },
    desc: {
      EUS: 'Hiri handiak eta beraien barnean dauden monumentuak (adib. Erroma, Paris, Tokio).',
      ES: 'Grandes ciudades y los monumentos dentro de ellas (ej. Roma, París, Tokio).',
      EN: 'Major cities and the monuments inside them (e.g. Rome, Paris, Tokyo).',
      PT: 'Grandes cidades e os monumentos dentro delas (ex. Roma, Paris, Tóquio).',
      FR: 'Grandes villes et les monuments qui s’y trouvent (ex. Rome, Paris, Tokyo).',
      IT: 'Grandi città e i monumenti al loro interno (es. Roma, Parigi, Tokyo).',
      DE: 'Großstädte und die Monumente darin (z. B. Rom, Paris, Tokio).',
    },
  },
  village: {
    hint: {
      EUS: 'Herriak',
      ES: 'Pueblos y aldeas',
      EN: 'Towns & villages',
      PT: 'Vilas e aldeias',
      FR: 'Villages et bourgs',
      IT: 'Borghi e paesi',
      DE: 'Dörfer & Kleinstädte',
    },
    desc: {
      EUS: 'Herri eta herrixkak (adib. Hallstatt, Colmar, Chefchaouen).',
      ES: 'Pueblos y aldeas con encanto (ej. Hallstatt, Colmar, Chefchaouen).',
      EN: 'Towns and villages with charm (e.g. Hallstatt, Colmar, Chefchaouen).',
      PT: 'Vilas e aldeias com encanto (ex. Hallstatt, Colmar, Chefchaouen).',
      FR: 'Villages et bourgs de charme (ex. Hallstatt, Colmar, Chefchaouen).',
      IT: 'Borghi e paesi caratteristici (es. Hallstatt, Colmar, Chefchaouen).',
      DE: 'Dörfer und Kleinstädte mit Charme (z. B. Hallstatt, Colmar, Chefchaouen).',
    },
  },
  nature: {
    hint: {
      EUS: 'Mendiak, hondartzak...',
      ES: 'Montañas, playas...',
      EN: 'Mountains, beaches...',
      PT: 'Montanhas, praias...',
      FR: 'Montagnes, plages...',
      IT: 'Montagne, spiagge...',
      DE: 'Berge, Strände...',
    },
    desc: {
      EUS: 'Paisaia naturalak: mendiak, basoak, hondartzak, aintzirak, itsaslabarrak edo itsasargiak (adib. Matterhorn, Horseshoe Bend, Lago di Braies).',
      ES: 'Paisajes naturales: montañas, bosques, playas, lagos, acantilados o faros (ej. Matterhorn, Horseshoe Bend, Lago di Braies).',
      EN: 'Natural landscapes: mountains, forests, beaches, lakes, cliffs or lighthouses (e.g. Matterhorn, Horseshoe Bend, Lake Braies).',
      PT: 'Paisagens naturais: montanhas, matas, praias, lagos, falésias ou faróis (ex. Matterhorn, Horseshoe Bend, Lago di Braies).',
      FR: 'Paysages naturels : montagnes, forêts, plages, lacs, falaises ou phares (ex. Cervin, Horseshoe Bend, Lac de Braies).',
      IT: 'Paesaggi naturali: montagne, boschi, spiagge, laghi, scogliere o fari (es. Cervino, Horseshoe Bend, Lago di Braies).',
      DE: 'Naturlandschaften: Berge, Wälder, Strände, Seen, Klippen oder Leuchttürme (z. B. Matterhorn, Horseshoe Bend, Pragser Wildsee).',
    },
  },
  heritage: {
    hint: {
      EUS: 'Gazteluak, aztarnategiak...',
      ES: 'Castillos, yacimientos...',
      EN: 'Castles, historic sites...',
      PT: 'Castelos, sítios históricos...',
      FR: 'Châteaux, sites historiques...',
      IT: 'Castelli, siti storici...',
      DE: 'Burgen, historische Stätten...',
    },
    desc: {
      EUS: 'Hiritik kanpoko monumentuak, gazteluak, monastegiak eta aztarnategi historikoak (adib. Ponpeia, Petra, Machu Picchu, Meteora).',
      ES: 'Monumentos, castillos, monasterios y yacimientos históricos fuera de ciudades (ej. Pompeya, Petra, Machu Picchu, Meteora).',
      EN: 'Monuments, castles, monasteries and historic sites outside cities (e.g. Pompeii, Petra, Machu Picchu, Meteora).',
      PT: 'Monumentos, castelos, mosteiros e sítios históricos fora das cidades (ex. Pompeia, Petra, Machu Picchu, Meteora).',
      FR: 'Monuments, châteaux, monastères et sites historiques hors des villes (ex. Pompéi, Pétra, Machu Picchu, Météores).',
      IT: 'Monumenti, castelli, monasteri e siti storici fuori dalle città (es. Pompei, Petra, Machu Picchu, Meteora).',
      DE: 'Monumente, Burgen, Klöster und historische Stätten außerhalb von Städten (z. B. Pompeji, Petra, Machu Picchu, Meteora).',
    },
  },
};

export function AddPlaceModal({ onClose, onCreated, withPhoto = false }: { onClose: () => void; onCreated: () => void; withPhoto?: boolean }) {
  const {
    t, lang, prefilledComarca, sharedPhotoFile, setSharedPhotoFile, prefilledPlaceQuery, setPrefilledPlaceQuery,
    prefilledPlace, setPrefilledPlace, setUploadOpen, spotsRefreshKey,
    saveUserReview, visitedSpotIds, toggleVisited, addUserPhoto, bumpSpotsRefresh, user,
  } = useApp();
  const { spots } = useSpots(spotsRefreshKey);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(() => (prefilledPlace ? 2 : 1));
  const initialQuery = prefilledPlaceQuery?.trim() ?? '';
  const [query, setQuery] = useState(() => prefilledPlaceQuery ?? '');
  const [results, setResults] = useState<AutocompletePlace[]>(() =>
    initialQuery.length > 0 && initialQuery.length < 3 ? searchAutocomplete(initialQuery) : [],
  );
  const [broadResults, setBroadResults] = useState<BroadRegion[]>(() =>
    initialQuery ? searchBroadRegions(initialQuery) : [],
  );
  const [selected, setSelected] = useState<AutocompletePlace | null>(() => prefilledPlace ?? null);
  const [selectedBroad, setSelectedBroad] = useState<BroadRegion | null>(null);
  const [category, setCategory] = useState<Category>(() => prefilledPlace?.category_hint ?? 'village');
  const [ratings, setRatings] = useState({ photogenic: 0, tranquility: 0, accessibility: 0 });
  const [overallRating, setOverallRating] = useState(0);
  const [hoverOverall, setHoverOverall] = useState(0);
  const [tip, setTip] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [photoHash, setPhotoHash] = useState<string | null>(null);
  const [photoDhash, setPhotoDhash] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  useEffect(() => {
  if (!sharedPhotoFile || !withPhoto) return;
  onFile(sharedPhotoFile);
}, []);
  const [exifData, setExifData] = useState<{ camera_model?: string; lens?: string; aperture?: string; shutter_speed?: string; iso?: number } | null>(null);
  const [pledge, setPledge] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [blockedBroad, setBlockedBroad] = useState(false);
  const [blockedUrban, setBlockedUrban] = useState<{ name: string; city: string } | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const onQueryChange = (q: string) => {
    setQuery(q);
    setBroadResults(searchBroadRegions(q));
    setSelectedBroad(null);
    setBlockedBroad(false);
    setBlockedUrban(null);
    if (q.trim().length < 3) {
      setResults(searchAutocomplete(q));
      setSearching(false);
    } else {
      setSearching(true);
    }
  };

  useEffect(() => {
    const q = query.trim();
    if (step !== 1 || q.length < 3) return;
    const ctrl = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchPlacesWorldwide(q, lang, ctrl.signal);
        if (!ctrl.signal.aborted) {
          setResults(res.places);
          setBlockedBroad(res.blockedBroadArea);
          setBlockedUrban(res.blockedUrban);
          setSearching(false);
        }
      } catch {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, lang, step]);

  const selectPlace = (p: AutocompletePlace) => {
    const dup = findDuplicateSpot(p, spots);
    if (dup?.confidence === 'exact') {
      setPrefilledPlace(null);
      setPrefilledPlaceQuery(localizedSpotName(dup.spot, lang));
      setUploadOpen(true);
      onClose();
      return;
    }
    setSelected(p);
    setSelectedBroad(null);
    setCategory(p.category_hint);
    setQuery('');
    setResults([]);
    setBroadResults([]);
    setStep(2);
  };

  const selectBroadRegion = (region: BroadRegion) => {
    setSelectedBroad(region);
    setSelected(null);
    setQuery(region.name);
    setResults([]);
    setBroadResults([]);
  };

  const selectSubSpot = (subSpot: BroadRegion['sub_spots'][number]) => {
    selectPlace({
      name: subSpot.name,
      country: selectedBroad?.country ?? '',
      country_code: selectedBroad?.country_code ?? '',
      region: subSpot.province ?? selectedBroad?.name ?? '',
      euskal_herria: null,
      latitude: subSpot.coordinates[0],
      longitude: subSpot.coordinates[1],
      category_hint: subSpot.category_hint,
    });
  };

  const canSubmit = withPhoto
    ? overallRating >= 1 && ratings.photogenic >= 1 && ratings.tranquility >= 1 && ratings.accessibility >= 1 && !!imageUrl && pledge && !isDuplicate && !checkingDup
    : overallRating >= 1 && ratings.photogenic >= 1 && ratings.tranquility >= 1 && ratings.accessibility >= 1;

  const readExif = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const buf = reader.result as ArrayBuffer;
      const view = new DataView(buf);
      if (view.getUint16(0) !== 0xFFD8) { setExifData(null); return; }
      let offset = 2;
      const exif: { camera_model?: string; lens?: string; aperture?: string; shutter_speed?: string; iso?: number } = {};
      while (offset < view.byteLength) {
        if (view.getUint16(offset) !== 0xFFE1) { offset += 2; continue; }
        const tiffOffset = offset + 8;
        const bigEndian = view.getUint16(tiffOffset) === 0x4D4D;
        const read16 = (o: number) => bigEndian ? view.getUint16(o) : view.getUint16(o, true);
        const read32 = (o: number) => bigEndian ? view.getUint32(o) : view.getUint32(o, true);
        const ifd0 = tiffOffset + 6;
        const numEntries = read16(ifd0);
        for (let i = 0; i < numEntries; i++) {
          const entry = ifd0 + 2 + i * 12;
          const tag = read16(entry);
          const type = read16(entry + 2);
          const count = read32(entry + 4);
          const valOffset = entry + 8;
          if (tag === 0x010F && type === 2) {
            let s = '';
            for (let j = 0; j < count - 1; j++) { const c = view.getUint8(valOffset + j); if (c === 0) break; s += String.fromCharCode(c); }
            if (s) exif.camera_model = s;
          }
          if (tag === 0x0110 && type === 2) {
            let s = '';
            for (let j = 0; j < count - 1; j++) { const c = view.getUint8(valOffset + j); if (c === 0) break; s += String.fromCharCode(c); }
            if (s) exif.camera_model = exif.camera_model ? `${exif.camera_model} ${s}` : s;
          }
        }
        break;
      }
      setExifData(Object.keys(exif).length > 0 ? exif : null);
    };
    reader.readAsArrayBuffer(file.slice(0, 65536));
  };

  const onFile = async (file: File) => {
    if (!file.type.startsWith('image/')) { setError(lang === 'EUS' ? 'Irudi-fitxategiak bakarrik' : lang === 'PT' ? 'Apenas ficheiros de imagem' : lang === 'ES' ? 'Solo archivos de imagen' : 'Only image files'); return; }
    setError(null);
    setIsDuplicate(false);
    setPhotoHash(null);
    setPhotoDhash(null);
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => setImageUrl(reader.result as string);
    reader.readAsDataURL(file);
    readExif(file);

    setCheckingDup(true);
    try {
      const guard = await checkPhotoContent(file, lang);
      if (!guard.ok) {
        setIsDuplicate(true);
        setError(guard.reason ?? 'Foto no permitida');
        return;
      }
      const { fileHash, dhash } = await computePhotoFingerprints(file);
      setPhotoHash(fileHash);
      setPhotoDhash(dhash);
      const authorName = user?.name?.trim() || user?.email?.split('@')[0] || 'Explorador';
      const dup = await checkDuplicatePhoto(fileHash, dhash, authorName);
      if (dup.isDuplicate) {
        setIsDuplicate(true);
        if (dup.sameUser) {
          setError(
            lang === 'EUS'
              ? `Argazki hau lehendik argitaratu duzu${dup.spotName ? ` «${dup.spotName}» lekuan` : ''}.`
              : lang === 'EN'
              ? `You have already uploaded this photo${dup.spotName ? ` at “${dup.spotName}”` : ''}.`
              : `Ya has publicado esta misma foto anteriormente${dup.spotName ? ` en «${dup.spotName}»` : ''}.`
          );
        } else {
          setError(
            lang === 'EUS'
              ? `Argazki hau @${dup.author} erabiltzaileak argitaratu du lehendik. Bakoitzak bere argazkiak igo behar ditu.`
              : lang === 'EN'
              ? `This photo was already published on Ezetuz by @${dup.author}. Please upload your own original shot.`
              : `Esta foto ya fue publicada en Ezetuz por @${dup.author}. Cada explorador debe subir sus propias capturas originales.`
          );
        }
      }
    } catch { /* continuar */ } finally {
      setCheckingDup(false);
    }
  };

  useEffect(() => {
    if (sharedPhotoFile) {
      onFile(sharedPhotoFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async () => {
    if (!selected || !canSubmit) return;
    setSubmitting(true);
    setError(null);
    const authorName = user?.name?.trim() || user?.email?.split('@')[0] || 'Explorador';
    try {
      let created: Awaited<ReturnType<typeof insertSpot>> = null;
      if (withPhoto && (selectedFile || imageUrl)) {
        let finalUrl = imageUrl;
        let w = 1200;
        let h = 800;

        if (selectedFile) {
          const uploaded = await compressAndUploadPhoto(selectedFile);
          finalUrl = uploaded.publicUrl;
          w = uploaded.width;
          h = uploaded.height;
        }

        created = await insertSpotWithPhoto(
          selected, category, { ...ratings, overall: overallRating }, tip.trim() || null, authorName,
          { imageUrl: finalUrl, width: w, height: h, author: authorName, fileHash: photoHash, dhash: photoDhash, exif: exifData ?? undefined },
          lang,
        );
      } else {
        created = await insertSpot(selected, category, { ...ratings, overall: overallRating }, tip.trim() || null, authorName, lang);
      }
      if (created) {
        addPioneerSpotId(created.id);
        if (created.cover_photo) {
          addUserPhoto(created.cover_photo);
        }
        // Marca como visitado de verdad si no lo estaba
        if (!visitedSpotIds.has(created.id)) {
          toggleVisited(created.id);
        }
        const weightedScore = computeWeightedVote(
          overallRating,
          ratings.photogenic,
          ratings.tranquility,
          ratings.accessibility,
        );
        saveRatingOverride({
          spotId: created.id,
          baseRating: weightedScore,
          baseCount: 1,
          basePhotogenic: ratings.photogenic,
          baseTranquility: ratings.tranquility,
          baseAccessibility: ratings.accessibility,
          overall: overallRating,
          photogenic: ratings.photogenic,
          tranquility: ratings.tranquility,
          accessibility: ratings.accessibility,
          isFirstVote: false,
        });
        saveUserReview({
          spotId: created.id,
          spotName: created.name,
          province: created.province ?? selected.region ?? selected.country,
          image: withPhoto && imageUrl ? imageUrl : created.cover_photo?.image_url,
          overall: overallRating,
          photogenic: ratings.photogenic,
          tranquility: ratings.tranquility,
          accessibility: ratings.accessibility,
          weightedScore: Math.round(weightedScore * 20),
          tip: tip.trim() || undefined,
          date: new Date().toISOString(),
        });
        bumpSpotsRefresh();
      }
      setStep(5);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    setSharedPhotoFile(null);
    setPrefilledPlaceQuery(null);
    setPrefilledPlace(null);
    if (step === 5) onCreated();
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const stepLabels = withPhoto ? [1, 2, 3, 4] : [1, 2, 3];

  return (
    <div className="fixed inset-0 z-[9999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm pointer-events-auto" onClick={close} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-sand-50 dark:bg-slate2-900 shadow-lift animate-popIn">
        <div className="sticky top-0 flex items-center justify-between p-5 border-b border-forest-100 dark:border-slate2-800 bg-sand-50 dark:bg-slate2-900 z-10">
          <h2 className="font-display text-xl font-700 text-forest-800 dark:text-sand-100 flex items-center gap-2">
            <MapPinPlus className="w-5 h-5 text-terracotta-500" />
            {withPhoto ? t('uploadNewPlaceCard') : t('addPlaceTitle')}
          </h2>
          <button onClick={close} className="grid place-items-center w-8 h-8 rounded-full hover:bg-forest-100 dark:hover:bg-slate2-800 text-forest-700 dark:text-sand-300"><X className="w-5 h-5" /></button>
        </div>

        {step < 5 && (
          <div className="flex items-center gap-1.5 px-5 py-2.5 bg-forest-50/50 dark:bg-slate2-850/50">
            {stepLabels.map((s) => (
              <div key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${step >= s ? 'bg-terracotta-500' : 'bg-forest-100 dark:bg-slate2-800'}`} />
            ))}
          </div>
        )}

        <div className="p-5 space-y-5">
          {/* STEP 1: Search place */}
          {step === 1 && (
            <div className="space-y-3">
              {/* Tarjeta de Filosofía Ezetuz */}
              <div className="p-3.5 rounded-2xl bg-sky-500/10 dark:bg-sky-500/15 border border-[#0284C7]/25 dark:border-sky-400/25">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0284C7] dark:text-sky-300 mb-1">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('spotPhilosophyTitle')}</span>
                </div>
                <p className="text-xs text-forest-700/80 dark:text-sand-300/80 leading-relaxed">
                  {t('spotPhilosophyDesc')}
                </p>
                <div className="mt-2 text-[11px] font-semibold text-forest-800 dark:text-sand-200">
                  {t('spotPhilosophyExample')}
                </div>
              </div>

              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 uppercase tracking-wider">{t('searchWorldwide')}</label>
                <div className="flex items-center gap-2 px-3 py-2.5 mt-2 rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 focus-within:border-forest-400 transition-colors">
                  <Search className="w-4 h-4 text-forest-700/50 dark:text-sand-300/50" />
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder={t('searchWorldwide')}
                    className="flex-1 bg-transparent text-sm text-forest-800 dark:text-sand-100 outline-none placeholder:text-forest-700/40 dark:placeholder:text-sand-300/40"
                  />
                </div>
              </div>

              {broadResults.length > 0 && (
                <div className="rounded-2xl border border-terracotta-200 dark:border-terracotta-800/60 bg-terracotta-50/70 dark:bg-terracotta-950/20 overflow-hidden">
                  <div className="px-3 py-2 text-[10px] uppercase tracking-wider font-700 text-terracotta-700 dark:text-terracotta-300">🏞️ {lang === 'EUS' ? 'Eremu zabalak' : lang === 'PT' ? 'Grandes áreas' : lang === 'EN' ? 'Broad areas' : 'Zonas amplias'}</div>
                  {broadResults.map((region) => (
                    <button key={region.id} onClick={() => selectBroadRegion(region)} className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left border-t border-terracotta-200/70 dark:border-terracotta-800/50 hover:bg-terracotta-100/70 dark:hover:bg-terracotta-900/30 transition-colors">
                      <MapPin className="w-4 h-4 text-terracotta-600 dark:text-terracotta-300 shrink-0" />
                      <span className="flex-1 text-sm font-600 text-forest-800 dark:text-sand-100">{region.name}</span>
                      <ArrowRight className="w-4 h-4 text-terracotta-500 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {selectedBroad && (
                <div className="space-y-3 rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/20 p-3.5">
                  <p className="text-sm leading-relaxed text-amber-950 dark:text-amber-100">{t('broadAreaWarning')}</p>
                  <p className="text-[11px] font-700 uppercase tracking-wider text-amber-800/70 dark:text-amber-200/70">{t('broadAreaPickOne')}</p>
                  <div className="space-y-1.5">
                    {selectedBroad.sub_spots.map((subSpot) => (
                      <button key={subSpot.name} onClick={() => selectSubSpot(subSpot)} className="w-full flex items-center gap-2.5 rounded-xl bg-white/80 dark:bg-slate2-900/70 border border-amber-200 dark:border-amber-800/60 px-3 py-2.5 text-left hover:border-terracotta-400 hover:shadow-soft transition-all">
                        <CategoryIcon category={subSpot.category_hint} className="w-4 h-4" />
                        <span className="flex-1 min-w-0"><span className="block text-sm font-600 text-forest-800 dark:text-sand-100 truncate">{subSpot.name}</span><span className="block text-[11px] text-forest-700/60 dark:text-sand-300/60 truncate">{subSpot.description}</span></span>
                        <ArrowRight className="w-3.5 h-3.5 text-terracotta-500 shrink-0" />
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-amber-900/60 dark:text-amber-200/60">{t('broadAreaOther')}</p>
                </div>
              )}

              {prefilledComarca && !query && !selectedBroad && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-forest-50 dark:bg-slate2-850 border border-forest-200 dark:border-slate2-700">
                  <MapPin className="w-4 h-4 text-forest-600 dark:text-forest-300 shrink-0" />
                  <span className="text-xs text-forest-700/70 dark:text-sand-300/70">
                    {t('comarca')}: <strong>{prefilledComarca}</strong>
                  </span>
                </div>
              )}

              {results.length > 0 && (
                <div className="rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 overflow-hidden max-h-72 overflow-y-auto">
                  {results.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => selectPlace(p)}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-forest-50 dark:hover:bg-slate2-800 transition-colors border-b border-forest-50 dark:border-slate2-800/50 last:border-0"
                    >
                      <FlagIcon code={p.country_code} isEH={getLocalizedCountry(p, lang).isEH} className="w-4 h-3" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-600 text-forest-800 dark:text-sand-100 truncate">{p.name}</div>
                        <div className="text-[11px] text-forest-700/50 dark:text-sand-300/50 truncate">
                          {getLocalizedCountry(p, lang).name} · {p.region}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-forest-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {searching && (
                <p className="text-xs text-forest-700/60 dark:text-sand-300/60">
                  {lang === 'EUS' ? 'Munduan bilatzen...' : lang === 'EN' ? 'Searching worldwide...' : 'Buscando en todo el mundo...'}
                </p>
              )}

              {!searching && query && results.length === 0 && broadResults.length === 0 && !selectedBroad && (
                blockedUrban ? (
                  <div className="text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 rounded-2xl p-3.5 leading-relaxed space-y-1.5">
                    <p className="font-700">
                      🏛️ {lang === 'EUS'
                        ? `"${blockedUrban.name}" ${blockedUrban.city} barruan dago`
                        : lang === 'EN'
                        ? `"${blockedUrban.name}" is inside ${blockedUrban.city}`
                        : lang === 'PT'
                        ? `"${blockedUrban.name}" fica dentro de ${blockedUrban.city}`
                        : `"${blockedUrban.name}" está dentro de ${blockedUrban.city}`}
                    </p>
                    <p>
                      {lang === 'EUS'
                        ? `Ezetuzen hirietako monumentuak ez dira aparte erregistratzen (${blockedUrban.city} barruan sartzen dira). Bilatu "${blockedUrban.city}" edo igo argazkia hiri horretara.`
                        : lang === 'EN'
                        ? `In Ezetuz, monuments inside cities don't get separate pins (they belong to ${blockedUrban.city}). Search "${blockedUrban.city}" or upload your photo directly to that city.`
                        : lang === 'PT'
                        ? `No Ezetuz, monumentos dentro de cidades não têm marcador próprio (pertencem a ${blockedUrban.city}). Pesquisa "${blockedUrban.city}" ou carrega a foto nessa cidade.`
                        : `En Ezetuz los monumentos dentro de ciudades no llevan chincheta aparte (van dentro de ${blockedUrban.city}). Busca "${blockedUrban.city}" o sube tu foto directamente a esa ciudad.`}
                    </p>
                  </div>
                ) : blockedBroad ? (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3 leading-relaxed">
                    {t('broadAreaWarning')}
                  </p>
               ) : (
                  <p className="text-xs text-forest-700/50 dark:text-sand-300/50">{t('noResults')}</p>
                )
              )}

              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-dashed border-sky-300/70 dark:border-sky-700/60 bg-sky-50/50 dark:bg-sky-950/20 text-[#0284C7] dark:text-sky-300 text-xs font-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors"
              >
                <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'EUS'
                    ? 'Ez duzu lekua aurkitzen edo arazorik dago? Abisatu administratzaileari'
                    : lang === 'EN'
                      ? "Can't find the place or having trouble? Notify the admin"
                      : '¿No encuentras el lugar o tienes algún problema? Avísanos'}
                </span>
              </button>
            </div>
          )}

          {/* STEP 2: Confirm category */}
          {step === 2 && selected && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-forest-50 dark:bg-slate2-850 border border-forest-200 dark:border-slate2-700">
                <MapPin className="w-4 h-4 text-forest-600 dark:text-forest-300 shrink-0" />
                <span className="text-sm font-600 text-forest-800 dark:text-sand-100">{selected.name}</span>
                <FlagIcon code={selected.country_code} isEH={getLocalizedCountry(selected, lang).isEH} className="w-4 h-3" />
                <div className="ml-auto text-right text-[10px] text-forest-700/60 dark:text-sand-300/60">
                  <div>{selected.country}</div>
                  <div>{selected.region}</div>
                  <div>{selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}</div>
                </div>
              </div>

              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 uppercase tracking-wider">{t('selectCategory')}</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                  {([
                    { id: 'city', label: t('cities') },
                    { id: 'village', label: t('villages') },
                    { id: 'nature', label: t('nature') },
                    { id: 'heritage', label: t('heritage') },
                  ] as const).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-2xl border-2 transition-all cursor-pointer ${
                        category === c.id
                          ? c.id === 'heritage'
                            ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 shadow-sm'
                            : 'border-terracotta-400 bg-terracotta-50 dark:bg-terracotta-900/20 text-terracotta-700 dark:text-terracotta-300 shadow-sm'
                          : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-forest-700/70 dark:text-sand-300/70 hover:border-forest-300'
                      }`}
                    >
                      <CategoryIcon category={c.id} className="w-6 h-6" />
                      <span className="text-xs font-600 text-center leading-tight">{c.label}</span>
                      <span className="text-[10px] opacity-70 text-center leading-tight">{CATEGORY_HELP[c.id].hint[lang] ?? CATEGORY_HELP[c.id].hint.EN}</span>
                    </button>
                  ))}
                </div>

                <div className={`mt-2.5 flex items-start gap-2 px-3 py-2.5 rounded-xl border text-xs leading-snug ${
                  category === 'heritage'
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-800/50 text-indigo-900 dark:text-indigo-100'
                    : 'bg-forest-50/70 dark:bg-slate2-850 border-forest-100 dark:border-slate2-800 text-forest-800 dark:text-sand-200'
                }`}>
                  <CategoryIcon category={category} className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{CATEGORY_HELP[category].desc[lang] ?? CATEGORY_HELP[category].desc.EN}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button onClick={() => setStep(1)} className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-850 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> {t('back')}
                </button>
                <button onClick={() => setStep(3)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-forest-600 text-white font-600 text-sm hover:bg-forest-700 transition-colors">
                  {t('next')} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Photo upload (only in withPhoto mode) OR ratings (photo-less mode) */}
          {step === 3 && withPhoto && selected && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 uppercase tracking-wider">{t('photoRequired')}</label>
                <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
                {imageUrl ? (
                  <div className="mt-2 relative rounded-2xl overflow-hidden border border-forest-100 dark:border-slate2-800">
                    <img src={imageUrl} alt="preview" className="w-full max-h-64 object-cover" />
                    <button onClick={() => { setSelectedFile(null); setImageUrl(''); setExifData(null); setPhotoHash(null); setPhotoDhash(null); setIsDuplicate(false); setError(null); }} className="absolute top-2 right-2 grid place-items-center w-8 h-8 rounded-full bg-black/60 text-white"><X className="w-4 h-4" /></button>
                    {exifData && (
                      <div className="absolute bottom-2 left-2 flex flex-wrap gap-1.5">
                        {exifData.camera_model && (
                          <span className="px-2 py-1 rounded-lg bg-black/70 text-white text-[10px] font-600 flex items-center gap-1 backdrop-blur-sm">
                            <Camera className="w-3 h-3" /> {exifData.camera_model}
                          </span>
                        )}
                        {exifData.aperture && (
                          <span className="px-2 py-1 rounded-lg bg-black/70 text-white text-[10px] font-600 backdrop-blur-sm">f/{exifData.aperture}</span>
                        )}
                        {exifData.iso != null && (
                          <span className="px-2 py-1 rounded-lg bg-black/70 text-white text-[10px] font-600 backdrop-blur-sm">ISO {exifData.iso}</span>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) onFile(f); }}
                    onClick={() => fileInput.current?.click()}
                    className={`mt-2 w-full py-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all flex flex-col items-center gap-2 ${
                      dragOver
                        ? 'border-terracotta-400 bg-terracotta-50 dark:bg-terracotta-900/20 scale-[1.01]'
                        : 'border-forest-200 dark:border-slate2-700 hover:border-forest-400 dark:hover:border-forest-500'
                    } text-forest-700/60 dark:text-sand-300/60`}
                  >
                    <Upload className="w-7 h-7" />
                    <span className="text-sm font-600">{t('upload')}</span>
                    <span className="text-[11px] text-forest-700/40 dark:text-sand-300/40">{lang === 'EUS' ? 'Arrastatu edo egin klik igotzeko' : lang === 'PT' ? 'Arrasta ou clica para carregar' : lang === 'EN' ? 'Drag & drop or click to upload' : 'Drag & drop o clic para subir'}</span>
                  </div>
                )}
              </div>

             <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-forest-50/70 dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800">
                <span className="grid place-items-center w-7 h-7 rounded-full bg-forest-600 text-white font-bold text-xs shrink-0">
                  {(user?.name || user?.email || 'E').charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase font-bold text-forest-700/60 dark:text-sand-300/60">{t('authorName')}</p>
                  <p className="text-xs font-semibold text-forest-800 dark:text-sand-100 truncate">@{user?.name || user?.email?.split('@')[0] || 'Explorador'}</p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-amber-50/85 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 text-xs leading-relaxed">
                <p className="font-700 text-amber-900 dark:text-amber-200">{t('noPeopleRuleTitle')}</p>
                <p className="text-amber-900/80 dark:text-amber-100/80 mt-0.5">{t('noPeopleRuleDesc')}</p>
              </div>

              {/* Anti-AI pledge */}
              <label className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-colors ${pledge ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 hover:border-forest-300'}`}>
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
                  ✓ {t('antiAiPledge')}<br />
                  <span className="text-forest-700/50 dark:text-sand-300/50">{t('antiAiPledgeEu')}</span>
                </span>
              </label>

              {checkingDup && (
                <p className="text-xs font-600 text-sky-600 dark:text-sky-400 animate-pulse">
                  {lang === 'EUS' ? 'Argazkia aztertzen...' : lang === 'EN' ? 'Checking photo...' : 'Comprobando foto...'}
                </p>
              )}
              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

              <div className="flex gap-2">
                <button onClick={() => setStep(2)} className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-850 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> {t('back')}
                </button>
                <button
                  onClick={() => setStep(4)}
                  disabled={!imageUrl || !pledge || isDuplicate || checkingDup}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-forest-600 text-white font-600 text-sm disabled:opacity-40 hover:bg-forest-700 transition-colors"
                >
                  {t('next')} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 (photo-less) or STEP 4 (withPhoto): Ratings + tip */}
          {((step === 3 && !withPhoto) || (step === 4 && withPhoto)) && selected && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 p-4">
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 uppercase tracking-wider">{t('yourReview')}</label>
                <p className="text-xs text-forest-700/60 dark:text-sand-300/60 mt-1 mb-3">{generalQuestion(category, lang)}</p>

                {/* Valoración general obligatoria */}
                <div className="mb-4 p-3 rounded-2xl bg-forest-50/70 dark:bg-slate2-900/60 border border-forest-100 dark:border-slate2-700/60">
                  <p className="text-xs font-700 text-forest-800 dark:text-sand-100 mb-2">⭐ {t('overallRating')}</p>
                  <div className="flex gap-1.5" onMouseLeave={() => setHoverOverall(0)}>
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = n <= (hoverOverall || overallRating);
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setOverallRating(n)}
                          onMouseEnter={() => setHoverOverall(n)}
                          className="p-0.5 transition-transform hover:scale-110 active:scale-95"
                        >
                          <Star className={`w-7 h-7 transition-colors ${active ? 'fill-amber-400 text-amber-400' : 'text-forest-300 dark:text-slate2-600'}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {([0, 1, 2] as CriterionIndex[]).map((idx) => {
                    const k = (['photogenic', 'tranquility', 'accessibility'] as const)[idx];
                    const tipText = criterionTooltip(category, idx, lang);
                    return (
                      <div key={k} className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 w-28 shrink-0">
                          <span className="text-sm text-forest-700/80 dark:text-sand-300/80">{criterionName(category, idx, lang)}</span>
                          <button type="button" className="group/tt relative w-3.5 h-3.5 rounded-full bg-slate-200 dark:bg-slate2-700 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white text-[10px] font-bold flex items-center justify-center transition-colors shrink-0">
                            ⓘ
                            <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-52 z-50 rounded-xl bg-forest-800 dark:bg-slate2-700 text-white text-[11px] font-400 leading-relaxed p-2.5 opacity-0 group-hover/tt:opacity-100 transition-opacity shadow-lift whitespace-normal">
                              {tipText}
                            </span>
                          </button>
                        </div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} onClick={() => setRatings((p) => ({ ...p, [k]: n }))} className="p-0.5">
                              <Star className={`w-5 h-5 transition-colors ${n <= ratings[k] ? 'fill-terracotta-500 text-terracotta-500' : 'text-forest-300 dark:text-slate2-700'}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 uppercase tracking-wider">{t('optionalTip')}</label>
                <input
                  value={tip}
                  onChange={(e) => setTip(e.target.value.slice(0, 140))}
                  className="mt-2 w-full px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-sm text-forest-800 dark:text-sand-100 outline-none focus:border-forest-400"
                />
                <p className="text-[11px] text-forest-700/40 dark:text-sand-300/40 text-right mt-0.5">{tip.length}/140</p>
              </div>

              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

              <div className="flex gap-2">
                <button onClick={() => setStep(withPhoto ? 3 : 2)} className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-850 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> {t('back')}
                </button>
                <button
                  onClick={submit}
                  disabled={!canSubmit || submitting}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-terracotta-500 text-white font-600 text-sm disabled:opacity-40 hover:bg-terracotta-600 transition-colors"
                >
                  {submitting ? '...' : <><Sparkles className="w-4 h-4" /> {withPhoto ? t('publishSpotAndPhoto') : t('unlockOnMap')}</>}
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Success */}
          {step === 5 && (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-forest-100 dark:bg-forest-900 grid place-items-center mx-auto animate-popIn">
                {withPhoto ? <Check className="w-8 h-8 text-forest-600 dark:text-forest-300" /> : <Footprints className="w-8 h-8 text-forest-600 dark:text-forest-300" />}
              </div>
              <p className="font-600 text-forest-800 dark:text-sand-100 text-sm max-w-xs mx-auto leading-relaxed">
                {withPhoto ? t('placeAndPhotoUnlocked') : t('placeUnlocked')}
              </p>
              <button onClick={close} className="px-6 py-2.5 rounded-xl bg-forest-600 text-white font-600 text-sm hover:bg-forest-700 transition-colors">
                {t('close')}
              </button>
            </div>
          )}
        </div>
      </div>

      {contactOpen && (
        <ContactAdminModal
          initialTopic="missing_place"
          initialPlaceQuery={query}
          contextInfo={`AddPlaceModal (${withPhoto ? 'con foto' : 'sin foto'})`}
          onClose={() => setContactOpen(false)}
        />
      )}
    </div>
  );
}