import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Search, MapPin, MapPinPlus, Sparkles, Camera, Check, Navigation, ArrowLeft } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { useSpots, reverseGeocodePlace, deviceId, type AutocompletePlace, type SpotWithRelations } from '@/lib/data';
import { compressAndUploadPhoto } from '@/lib/image-upload';
import { extractPhotoMeta, type ExtractedPhotoMeta } from '@/lib/share-target';
import { getDistanceKm, geoLabel } from '@/lib/geo';
import { localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { supabase, hasSupabase } from '@/lib/supabase';
import { FlagIcon } from './FlagIcon';
import { CategoryIcon } from './CategoryIcon';
import type { Photo, Spot } from '@/lib/types';

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function ShareTargetModal({ file, onClose }: { file: File; onClose: () => void }) {
  const {
    t, lang, user, spotsRefreshKey, bumpSpotsRefresh,
    addUserPhoto, ensureVisited, showToast,
    setSharedPhotoFile, setPrefilledPlaceQuery, setAddPlaceWithPhotoOpen,
  } = useApp();
  const { spots } = useSpots(spotsRefreshKey);

  const [previewUrl, setPreviewUrl] = useState('');
  const [meta, setMeta] = useState<ExtractedPhotoMeta>({});
  const [reversePlace, setReversePlace] = useState<AutocompletePlace | null>(null);
  const [query, setQuery] = useState('');
  const [selectedSpot, setSelectedSpot] = useState<SpotWithRelations | null>(null);
  const [pledge, setPledge] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    extractPhotoMeta(file).then(setMeta);
    return () => URL.revokeObjectURL(url);
  }, [file]);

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
      if (alive && place) setReversePlace(place);
    });
    return () => { alive = false; };
  }, [meta.lat, meta.lng, nearbySpots, lang]);

  const searchResults = useMemo(() => {
    const q = norm(query);
    if (!q) return [];
    return spots
      .filter((s) => {
        const dName = localizedSpotName(s, lang);
        const esName = localizedSpotName(s, 'ES');
        const euName = localizedSpotName(s, 'EUS');
        return (
          norm(dName).includes(q) ||
          norm(s.name).includes(q) ||
          norm(esName).includes(q) ||
          norm(euName).includes(q) ||
          (s.province ? norm(s.province).includes(q) : false)
        );
      })
      .slice(0, 8);
  }, [spots, query, lang]);

  const handlePublishExisting = async () => {
    if (!selectedSpot || !pledge) return;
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
        iso: meta.iso ?? null,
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
            iso: meta.iso ?? null,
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
      showToast(
        lang === 'EUS' ? 'Argazkia argitaratuta! +30 puntu' : '¡Foto publicada! +30 puntos sumados a tu Pasaporte',
        '📸',
      );
      setTimeout(onClose, 1000);
    } catch (e) {
      setError((e as Error).message || 'Error al subir la foto');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterNew = (initialName: string) => {
    setSharedPhotoFile(file);
    setPrefilledPlaceQuery(initialName.trim() || null);
    setAddPlaceWithPhotoOpen(true);
    onClose();
  };

  if (typeof document === 'undefined') return null;

  const titleText =
    lang === 'EUS' ? 'Non atera duzu argazki hau?' :
    lang === 'EN' ? 'Where did you take this photo?' :
    lang === 'PT' ? 'Onde tiraste esta foto?' :
    '¿Dónde has sacado esta foto?';

  return createPortal(
    <div className="fixed inset-0 z-[99999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => !submitting && onClose()} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-sand-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 shadow-2xl animate-popIn">
        <div className="sticky top-0 z-10 flex items-center justify-between p-5 border-b border-forest-100 dark:border-slate2-800 bg-sand-50 dark:bg-slate2-900">
          <h2 className="font-display text-lg sm:text-xl font-700 text-forest-800 dark:text-sand-100 flex items-center gap-2">
            <Camera className="w-5 h-5 text-terracotta-500" />
            <span>{titleText}</span>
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
            {/* Miniatura de la foto compartida + EXIF/GPS */}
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
                      <Navigation className="w-3 h-3" /> GPS detectado
                    </span>
                  )}
                </div>
              </div>
            )}

            {selectedSpot ? (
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
                        {selectedSpot.province ? ` · ${geoLabel(selectedSpot.province, lang, selectedSpot.translations)}` : ''}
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

                <label className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-colors ${pledge ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850'}`}>
                  <input
                    type="checkbox"
                    checked={pledge}
                    onChange={(e) => setPledge(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded accent-emerald-600 shrink-0"
                  />
                  <span className="text-xs font-500 text-forest-800 dark:text-sand-100 leading-snug">
                    ✓ {t('antiAiPledge')}
                  </span>
                </label>

                {error && <p className="text-xs font-600 text-red-600 dark:text-red-400">{error}</p>}

                <button
                  type="button"
                  disabled={!pledge || submitting}
                  onClick={handlePublishExisting}
                  className="w-full py-3 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-40 text-white font-700 text-sm shadow-soft transition-colors"
                >
                  {submitting ? '...' : (lang === 'EUS' ? 'Argazkia argitaratu (+30 pts)' : 'Publicar foto en este lugar')}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Sugerencia automática por GPS si hay lugares cercanos */}
                {nearbySpots.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-700 uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      📍 {lang === 'EUS' ? 'Zure argazkiaren GPS kokapenetik gertu' : 'Cerca del GPS de tu foto'}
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
                          {lang === 'EUS' ? 'Hemen da' : 'Elegir'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Sugerencia GPS si no existe aún en Ezetu */}
                {nearbySpots.length === 0 && reversePlace && (
                  <button
                    type="button"
                    onClick={() => handleRegisterNew(reversePlace.name)}
                    className="w-full flex items-center justify-between gap-2 p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 text-left hover:border-sky-400 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Sparkles className="w-4 h-4 text-[#0284C7] dark:text-sky-300 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-700 text-forest-800 dark:text-sand-100 truncate">
                          {lang === 'EUS' ? `«${reversePlace.name}» estreinatu?` : `¿Estrenar «${reversePlace.name}» (+100 pts)?`}
                        </p>
                        <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60 truncate">
                          {reversePlace.region}, {reversePlace.country}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#0284C7] text-white text-xs font-700 shrink-0">
                      + Registrar
                    </span>
                  </button>
                )}

                {/* Buscador unificado */}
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

                {/* Resultados existentes */}
                {query.trim().length > 0 && (
                  <div className="rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 overflow-hidden max-h-60 overflow-y-auto">
                    {searchResults.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSpot(s)}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-forest-50 dark:hover:bg-slate2-800 transition-colors border-b border-forest-50 dark:border-slate2-800/50 last:border-0"
                      >
                        <FlagIcon code={s.country_code} isEH={lang === 'EUS' && !!s.euskal_herria} className="w-5 h-3.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-600 text-forest-800 dark:text-sand-100 truncate">
                            {localizedSpotName(s, lang)}
                          </div>
                          <div className="text-[11px] text-forest-700/50 dark:text-sand-300/50 truncate">
                            {getLocalizedCountry(s, lang).name}
                            {s.province ? ` · ${geoLabel(s.province, lang, s.translations)}` : ''}
                          </div>
                        </div>
                        <MapPin className="w-4 h-4 text-forest-400 shrink-0" />
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => handleRegisterNew(query)}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-3 bg-terracotta-50/70 dark:bg-terracotta-950/25 hover:bg-terracotta-100/70 dark:hover:bg-terracotta-900/35 text-left transition-colors"
                    >
                      <span className="flex items-center gap-2 text-xs font-700 text-terracotta-700 dark:text-terracotta-300">
                        <MapPinPlus className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'EUS'
                            ? `Erregistratu «${query.trim()}» leku berri gisa (+100 pts)`
                            : `Registrar «${query.trim()}» como nuevo rincón (+100 pts)`}
                        </span>
                      </span>
                    </button>
                  </div>
                )}

                {query.trim().length === 0 && (
                  <button
                    type="button"
                    onClick={() => handleRegisterNew(reversePlace?.name ?? '')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-dashed border-terracotta-300 dark:border-terracotta-700/60 text-terracotta-600 dark:text-terracotta-300 text-xs font-700 hover:bg-terracotta-50 dark:hover:bg-terracotta-950/20 transition-colors"
                  >
                    <MapPinPlus className="w-4 h-4" />
                    <span>{lang === 'EUS' ? 'Ez dago? Erregistratu leku berria (+100 pts)' : '¿Es un sitio nuevo? Regístralo (+100 pts)'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}