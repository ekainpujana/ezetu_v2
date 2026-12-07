import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Search, Camera, Upload, MapPin, Check, MapPinPlus, LifeBuoy, Navigation, Sparkles } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { useSpots, reverseGeocodePlace, deviceId, type AutocompletePlace, type SpotWithRelations } from '@/lib/data';
import { compressAndUploadPhoto } from '@/lib/image-upload';
import { extractPhotoMeta, type ExtractedPhotoMeta } from '@/lib/share-target';
import { getDistanceKm, geoLabel } from '@/lib/geo';
import { supabase, hasSupabase } from '@/lib/supabase';
import { localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { FlagIcon } from './FlagIcon';
import { ContactAdminModal } from './ContactAdminModal';
import type { Photo } from '@/lib/types';

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

interface UploadUiStrings {
  onlyImages: string;
  published: string;
  dragHint: string;
  nearGps: string;
  choose: string;
  registerBtn: string;
  contactAdmin: string;
  notInEzetu: string;
  unlockSpot: (name: string) => string;
  notListed: (name: string) => string;
}

const UI_TEXT: Record<string, UploadUiStrings> = {
  ES: {
    onlyImages: 'Solo archivos de imagen',
    published: '¡Foto publicada!',
    dragHint: 'Drag & drop o clic para subir',
    nearGps: 'Cerca del GPS de tu foto',
    choose: 'Elegir',
    registerBtn: '+ Registrar',
    contactAdmin: '¿No encuentras el lugar o falla al subir? Avísanos',
    notInEzetu: '¿No está en Ezetu? Regístralo como lugar nuevo (+100 pts)',
    unlockSpot: (n) => `¿Estrenar «${n}» (+100 pts)?`,
    notListed: (n) => `¿No aparece? Registrar «${n}» como nuevo rincón (+100 pts)`,
  },
  EUS: {
    onlyImages: 'Irudi-fitxategiak bakarrik',
    published: 'Argazkia argitaratuta!',
    dragHint: 'Arrastatu edo egin klik igotzeko',
    nearGps: 'Zure argazkiaren GPS kokapenetik gertu',
    choose: 'Hemen da',
    registerBtn: '+ Erregistratu',
    contactAdmin: 'Ez duzu lekua aurkitzen edo arazorik dago? Abisatu administratzaileari',
    notInEzetu: 'Ez dago Ezetun? Erregistratu leku berria (+100 pts)',
    unlockSpot: (n) => `«${n}» estreinatu?`,
    notListed: (n) => `Ez da agertzen? Erregistratu «${n}» leku berri gisa (+100 pts)`,
  },
  EN: {
    onlyImages: 'Only image files',
    published: 'Photo published!',
    dragHint: 'Drag & drop or click to upload',
    nearGps: 'Near your photo’s GPS',
    choose: 'Select',
    registerBtn: '+ Register',
    contactAdmin: "Can't find the place or upload issue? Contact admin",
    notInEzetu: 'Not on Ezetu yet? Register it as a new spot (+100 pts)',
    unlockSpot: (n) => `Be first to add «${n}» (+100 pts)?`,
    notListed: (n) => `Not listed? Register «${n}» as a new spot (+100 pts)`,
  },
  PT: {
    onlyImages: 'Apenas ficheiros de imagem',
    published: 'Foto publicada!',
    dragHint: 'Arrasta ou clica para carregar',
    nearGps: 'Perto do GPS da tua foto',
    choose: 'Escolher',
    registerBtn: '+ Registar',
    contactAdmin: 'Não encontras o local ou há algum erro? Avisa-nos',
    notInEzetu: 'Não está no Ezetu? Regista-o como novo local (+100 pts)',
    unlockSpot: (n) => `Estrear «${n}» (+100 pts)?`,
    notListed: (n) => `Não aparece? Registar «${n}» como novo recanto (+100 pts)`,
  },
  FR: {
    onlyImages: 'Fichiers image uniquement',
    published: 'Photo publiée !',
    dragHint: 'Glisse ou clique pour téléverser',
    nearGps: 'Près du GPS de ta photo',
    choose: 'Choisir',
    registerBtn: '+ Ajouter',
    contactAdmin: 'Lieu introuvable ou problème d’envoi ? Contacte-nous',
    notInEzetu: 'Absent d’Ezetu ? Enregistre-le comme nouveau lieu (+100 pts)',
    unlockSpot: (n) => `Inaugurer «${n}» (+100 pts) ?`,
    notListed: (n) => `Introuvable ? Enregistrer «${n}» comme nouveau lieu (+100 pts)`,
  },
  DE: {
    onlyImages: 'Nur Bilddateien',
    published: 'Foto veröffentlicht!',
    dragHint: 'Ziehen & ablegen oder klicken',
    nearGps: 'In der Nähe des Foto-GPS',
    choose: 'Wählen',
    registerBtn: '+ Registrieren',
    contactAdmin: 'Ort nicht gefunden oder Upload-Problem? Kontaktiere uns',
    notInEzetu: 'Nicht auf Ezetu? Als neuen Ort registrieren (+100 pts)',
    unlockSpot: (n) => `«${n}» als Erster hinzufügen (+100 pts)?`,
    notListed: (n) => `Nicht gefunden? «${n}» als neuen Ort registrieren (+100 pts)`,
  },
  IT: {
    onlyImages: 'Solo file immagine',
    published: 'Foto pubblicata!',
    dragHint: 'Trascina o clicca per caricare',
    nearGps: 'Vicino al GPS della tua foto',
    choose: 'Scegli',
    registerBtn: '+ Registra',
    contactAdmin: 'Non trovi il luogo o hai problemi? Contattaci',
    notInEzetu: 'Non è su Ezetu? Registralo come nuovo luogo (+100 pts)',
    unlockSpot: (n) => `Inaugurare «${n}» (+100 pts)?`,
    notListed: (n) => `Non trovato? Registra «${n}» come nuovo luogo (+100 pts)`,
  },
};

export function UploadModal({ onClose, onUploaded }: { onClose: () => void; onUploaded: () => void }) {
  const {
    t, lang, user, spotsRefreshKey, bumpSpotsRefresh,
    addUserPhoto, ensureVisited, showToast,
    setSharedPhotoFile, setPrefilledPlaceQuery, setAddPlaceWithPhotoOpen,
  } = useApp();
  const { spots } = useSpots(spotsRefreshKey);
  const ui = UI_TEXT[lang] ?? UI_TEXT.ES;

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<SpotWithRelations | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [meta, setMeta] = useState<ExtractedPhotoMeta>({});
  const [reversePlace, setReversePlace] = useState<AutocompletePlace | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pledge, setPledge] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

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

  const onFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError(ui.onlyImages);
      return;
    }
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    extractPhotoMeta(file).then(setMeta).catch(() => setMeta({}));
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setMeta({});
    setReversePlace(null);
  };

  const handleRegisterNew = (initialName: string) => {
    setSharedPhotoFile(selectedFile);
    setPrefilledPlaceQuery(initialName.trim() || null);
    setAddPlaceWithPhotoOpen(true);
    onClose();
  };

  const submit = async () => {
    if (!selected || !selectedFile || !pledge) return;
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
      showToast(ui.published, '📸');
      setTimeout(() => { onUploaded(); onClose(); }, 1000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[9999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm pointer-events-auto" onClick={() => !submitting && onClose()} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-sand-50 dark:bg-slate2-900 shadow-lift animate-popIn">
        <div className="sticky top-0 flex items-center justify-between p-5 border-b border-forest-100 dark:border-slate2-800 bg-sand-50 dark:bg-slate2-900 z-10">
          <h2 className="font-display text-xl font-700 text-forest-800 dark:text-sand-100 flex items-center gap-2">
            <Camera className="w-5 h-5 text-terracotta-500" />
            {t('uploadPhotoTitle')}
          </h2>
          <button onClick={onClose} disabled={submitting} className="grid place-items-center w-8 h-8 rounded-full hover:bg-forest-100 dark:hover:bg-slate2-800 text-forest-700 dark:text-sand-300">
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

            {/* 2. Lugar */}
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
                      onClick={() => handleRegisterNew(reversePlace.name)}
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

                  {query.trim().length > 0 && (
                    <div className="rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 overflow-hidden max-h-56 overflow-y-auto">
                      {searchResults.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => { setSelected(s); setQuery(''); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-forest-50 dark:hover:bg-slate2-800 transition-colors border-b border-forest-50 dark:border-slate2-800/50 last:border-0"
                        >
                          <FlagIcon code={s.country_code} isEH={lang === 'EUS' && !!s.euskal_herria} className="w-5 h-3.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-600 text-forest-800 dark:text-sand-100 truncate">{localizedSpotName(s, lang)}</div>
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
                        className="w-full flex items-center gap-2 px-3.5 py-3 bg-terracotta-50/70 dark:bg-terracotta-950/25 hover:bg-terracotta-100/70 dark:hover:bg-terracotta-900/35 text-left transition-colors"
                      >
                        <MapPinPlus className="w-4 h-4 text-terracotta-600 dark:text-terracotta-300 shrink-0" />
                        <span className="text-xs font-700 text-terracotta-700 dark:text-terracotta-300">
                          {ui.notListed(query.trim())}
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
                      <span>{ui.notInEzetu}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-600 text-[#0284C7] dark:text-sky-400 hover:underline"
                  >
                    <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                    <span>{ui.contactAdmin}</span>
                  </button>
                </>
              )}
            </div>

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

            <label className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-colors ${pledge ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 hover:border-forest-300'}`}>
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

            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="py-2.5 px-4 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-850 transition-colors">
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={!selected || !selectedFile || !pledge || submitting}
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
          initialTopic="upload_issue"
          initialPlaceQuery={query || selected?.name || ''}
          contextInfo="UploadModal"
          onClose={() => setContactOpen(false)}
        />
      )}
    </div>
  );
}