import { useEffect, useMemo, useState } from 'react';
import { Heart, Star, Camera } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { useSpots, fetchPhotos, fetchPhotosByAuthor, fetchMyPhotos, fetchMyPioneerSpotIds, fetchMyTips, fetchPhotoAwards, fetchSpotGalleryPhotos } from '@/lib/data';
import { supabase, hasSupabase } from '@/lib/supabase';
import { geoLabel, spotProvinceLabel } from '@/lib/geo';
import { getSpotScore } from '@/lib/scoring';
import { getOverride, computeWeightedVote } from '@/lib/rating-overrides';
import { localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { computeXp, levelProgress, mergeEarnedTiers, type RetoId } from '@/lib/passport-progress';
import { buildConquest } from '@/lib/passport-conquest';
import { createPassportT, toPassportLang } from '@/lib/passport-strings';
import { loadPioneerSpotIds } from '@/lib/pioneer-spots';
import type { Photo, PhotoAward, Spot, Tip } from '@/lib/types';
import { PassportMapPanel } from './PassportMapPanel';
import { QuickRateModal } from './QuickRateModal';
import { IdentityBlock } from './passport/IdentityBlock';
import { ConquestBlock } from './passport/ConquestBlock';
import { RetoBadgesBlock } from './passport/RetoBadgesBlock';
import { PortfolioBlock } from './passport/PortfolioBlock';
import { VisitedRankingBlock, type RankedSpotItem } from './passport/VisitedRankingBlock';

type OwnedPhoto = Photo & { spot?: Spot };

const ACTIVITY_I18N = {
  tabs: {
    photos: { es: 'Mis Fotos', eu: 'Nire Argazkiak', en: 'My Photos', pt: 'As Minhas Fotos', fr: 'Mes Photos', de: 'Meine Fotos', it: 'Le Mie Foto' },
    likes: { es: 'Mis Likes', eu: 'Nire Gustukoak', en: 'My Likes', pt: 'Os Meus Gostos', fr: 'Mes Likes', de: 'Meine Likes', it: 'I Miei Like' },
    reviews: { es: 'Mis Valoraciones', eu: 'Nire Balorazioak', en: 'My Reviews', pt: 'As Minhas Avaliações', fr: 'Mes Avis', de: 'Meine Bewertungen', it: 'Le Mie Valutazioni' },
  },
  empty: {
    photos: {
      es: 'Aún no has subido ninguna foto. Pulsa "+ Aportar" para compartir tu primera captura.',
      eu: 'Oraindik ez duzu argazkirik igo. Egin klik "+ Gehitu" botoian zure lehen argazkia partekatzeko.',
      en: "You haven't uploaded any photos yet. Click '+ Add' to share your first shot.",
      pt: 'Ainda não carregaste nenhuma foto. Clica em "+ Adicionar" para partilhar a tua primeira captura.',
      fr: 'Tu n’as encore publié aucune photo. Appuie sur « + Ajouter » pour partager ta première prise.',
      de: 'Du hast noch keine Fotos hochgeladen. Tippe auf „+ Hinzufügen“, um dein erstes Foto zu teilen.',
      it: 'Non hai ancora caricato nessuna foto. Tocca "+ Aggiungi" per condividere il tuo primo scatto.',
    },
    likes: {
      es: 'Aún no has dado like a ninguna foto. Explora la galería y guarda tus favoritas pulsando en el corazón ❤️.',
      eu: 'Oraindik ez diozu like eman inongo argazkiri. Arakatu galeria eta gorde zure gogokoenak bihotzean klik eginez ❤️.',
      en: "You haven't liked any photos yet. Explore the gallery and save your favorites by clicking the heart ❤️.",
      pt: 'Ainda não deste gosto a nenhuma foto. Explora a galeria e guarda as tuas favoritas clicando no coração ❤️.',
      fr: 'Tu n’as encore aimé aucune photo. Explore la galerie et enregistre tes favorites en cliquant sur le cœur ❤️.',
      de: 'Dir gefällt noch kein Foto. Entdecke die Galerie und speichere deine Favoriten mit einem Klick auf das Herz ❤️.',
      it: 'Non hai ancora messo mi piace a nessuna foto. Esplora la galleria e salva le tue preferite toccando il cuore ❤️.',
    },
    reviews: {
      es: 'Aún no has valorado ningún lugar. Explora el mapa para puntuar un rincón y dejar tu consejo.',
      eu: 'Oraindik ez duzu lekurik baloratu. Arakatu mapa toki bat baloratu eta zure aholkua uzteko.',
      en: "You haven't reviewed any spots yet. Explore the map to rate a place and leave your tip.",
      pt: 'Ainda não avaliaste nenhum local. Explora o mapa para avaliar um recanto e deixar a tua dica.',
      fr: 'Tu n’as encore évalué aucun lieu. Explore la carte pour noter un endroit et laisser ton conseil.',
      de: 'Du hast noch keinen Ort bewertet. Entdecke die Karte, um einen Ort zu bewerten und einen Tipp zu hinterlassen.',
      it: 'Non hai ancora valutato nessun luogo. Esplora la mappa per dare un voto e lasciare un consiglio.',
    },
  },
  viewOnMap: { es: 'Ver en el mapa', eu: 'Ikusi mapan', en: 'View on map', pt: 'Ver no mapa', fr: 'Voir sur la carte', de: 'Auf der Karte sehen', it: 'Vedi sulla mappa' },
  rerate: { es: 'Revalorar', eu: 'Berriro baloratu', en: 'Re-rate', pt: 'Reavaliar', fr: 'Réévaluer', de: 'Neu bewerten', it: 'Rivaluta' },
  unlike: { es: 'Quitar me gusta', eu: 'Kendu gustukoa', en: 'Remove like', pt: 'Remover gosto', fr: 'Retirer le j’aime', de: 'Gefällt mir entfernen', it: 'Rimuovi mi piace' },
  noTip: { es: 'Sin consejo escrito', eu: 'Aholkurik gabe', en: 'No tip written', pt: 'Sem dica escrita', fr: 'Aucun conseil écrit', de: 'Kein Tipp geschrieben', it: 'Nessun consiglio scritto' },
  viewPlacePhotos: { es: 'Ver fotos del lugar', eu: 'Ikusi tokiko argazkiak', en: 'View place photos', pt: 'Ver fotos do local', fr: 'Voir les photos du lieu', de: 'Fotos des Ortes ansehen', it: 'Vedi le foto del luogo' },
} as const;

type ActivityTab = 'photos' | 'likes' | 'reviews';
type ActivityLang = keyof (typeof ACTIVITY_I18N)['tabs']['photos'];

interface ReviewedSpot {
  spotId: string;
  spotName: string;
  province: string;
  image?: string;
  overall: number;
  photogenic?: number;
  tranquility?: number;
  accessibility?: number;
  weightedScore?: number;
  tip?: string;
  date: string;
}

export function PassportView({ refreshKey }: { refreshKey?: number }) {
  const {
    lang, setTab, setFocusedSpotId, setMapLayer, visitedSpotIds, openLightbox, setPhotographerOpen,
    likedPhotoIds, toggleLikedPhoto, userReviews, userPhotos: ctxUserPhotos, userTips, user, spotsRefreshKey,
    deletedPhotoIds, deletedTipIds, xp: ctxXp, xpProgress: ctxProgress, pioneerSpotIds: ctxPioneerIds,
  } = useApp();
  const effectiveRefresh = refreshKey ?? spotsRefreshKey;
  const [ratingSpot, setRatingSpot] = useState<Spot | null>(null);
  const { spots, loading: spotsLoading } = useSpots(effectiveRefresh);
  const passLang = toPassportLang(lang);
  const t = useMemo(() => createPassportT(passLang), [passLang]);
  const actLang: ActivityLang =
    lang === 'EUS' ? 'eu' :
    lang === 'EN' ? 'en' :
    lang === 'PT' ? 'pt' :
    lang === 'FR' ? 'fr' :
    lang === 'DE' ? 'de' :
    lang === 'IT' ? 'it' : 'es';

  const [fetchedPhotos, setFetchedPhotos] = useState<OwnedPhoto[]>([]);
  const [fetchedLoaded, setFetchedLoaded] = useState(false);
  const [fetchedTips, setFetchedTips] = useState<Tip[]>([]);
  const [allPhotos, setAllPhotos] = useState<Photo[]>([]);
  const [awards, setAwards] = useState<PhotoAward[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [remoteLikedPhotos, setRemoteLikedPhotos] = useState<OwnedPhoto[]>([]);
  const [pioneerIds, setPioneerIds] = useState<string[]>(() => loadPioneerSpotIds());
  const [activityTab, setActivityTab] = useState<ActivityTab>('photos');
  const [visibleCount, setVisibleCount] = useState(12);
  const [loadingPhotosId, setLoadingPhotosId] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    fetchMyPioneerSpotIds()
      .then((remoteIds) => {
        if (cancelled) return;
        if (hasSupabase) setPioneerIds(remoteIds);
        else setPioneerIds((prev) => Array.from(new Set([...prev, ...remoteIds])));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user?.id, effectiveRefresh]);

  useEffect(() => {
    let cancelled = false;
    const ownerName = user?.name?.trim() || user?.email?.split('@')[0];
    if (!ownerName) {
      setFetchedPhotos([]);
      setFetchedTips([]);
      setFetchedLoaded(false);
      setAwards([]);
      fetchPhotos()
        .then((everyPhoto) => { if (!cancelled) setAllPhotos(everyPhoto); })
        .catch(() => { if (!cancelled) setLoadError(true); });
      return () => { cancelled = true; };
    }
    Promise.all([fetchMyPhotos(), fetchPhotosByAuthor(ownerName), fetchPhotoAwards(), fetchPhotos(), fetchMyTips()])
      .then(([byUid, byAuthor, allAwards, everyPhoto, myTips]) => {
        if (cancelled) return;
        const seen = new Set(byUid.map((p) => p.id));
        setFetchedPhotos([...byUid, ...byAuthor.filter((p) => !seen.has(p.id))]);
        setFetchedTips(myTips);
        setFetchedLoaded(true);
        setAllPhotos(everyPhoto);
        const owner = ownerName.toLowerCase();
        setAwards(allAwards.filter((a) => a.authorId.toLowerCase() === owner));
      })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, [user?.id, user?.name, user?.email, effectiveRefresh]);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setRemoteLikedPhotos([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const likesRes = await supabase.from('photo_likes').select('photos(*)').eq('user_id', user.id);
        if (cancelled) return;
        const liked = (likesRes.data ?? []).flatMap((r) => {
          const p = (r as { photos: Photo | Photo[] | null }).photos;
          return p ? [Array.isArray(p) ? p[0] : p] : [];
        }).filter(Boolean) as Photo[];
        setRemoteLikedPhotos(liked);
      } catch { /* offline — local state still shows */ }
    })();
    return () => { cancelled = true; };
  }, [effectiveRefresh, user?.id]);

  const activeSpotIds = useMemo(() => new Set(spots.map((s) => s.id)), [spots]);
  const filterByActiveSpots = !spotsLoading;

  const ownPhotos = useMemo<OwnedPhoto[]>(() => {
    const deletedSet = new Set(deletedPhotoIds);
    const remoteMapped = fetchedPhotos.map((p) => ({ ...p, spot: p.spot ?? spots.find((s) => s.id === p.spot_id) }));
    const combined = hasSupabase && fetchedLoaded
      ? remoteMapped
      : (() => {
          const local = ctxUserPhotos.map((p) => ({ ...p, spot: spots.find((s) => s.id === p.spot_id) }));
          const seen = new Set(local.map((p) => p.id));
          return [...local, ...remoteMapped.filter((p) => !seen.has(p.id))];
        })();

    return combined.filter((p) =>
      !deletedSet.has(p.id)
      && (!filterByActiveSpots || activeSpotIds.has(p.spot_id)),
    );
  }, [ctxUserPhotos, fetchedPhotos, fetchedLoaded, spots, deletedPhotoIds, filterByActiveSpots, activeSpotIds]);

  const likedPhotos = useMemo<OwnedPhoto[]>(() => {
    const deletedSet = new Set(deletedPhotoIds);
    const pool = [...allPhotos, ...remoteLikedPhotos];
    const seen = new Set<string>();
    const result: OwnedPhoto[] = [];
    for (const id of likedPhotoIds.map(String)) {
      const p = pool.find((cand) => String(cand.id) === id);
      if (p && !seen.has(String(p.id)) && !deletedSet.has(p.id)) {
        seen.add(String(p.id));
        result.push({ ...p, spot: spots.find((s) => s.id === p.spot_id) });
      }
    }
    for (const p of remoteLikedPhotos) {
      if (!seen.has(String(p.id)) && !deletedSet.has(p.id)) {
        seen.add(String(p.id));
        result.push({ ...p, spot: spots.find((s) => s.id === p.spot_id) });
      }
    }
    return result;
  }, [likedPhotoIds, remoteLikedPhotos, allPhotos, spots, deletedPhotoIds]);

  const visitedIds = visitedSpotIds;

  const rankedSpots = useMemo(
    () => [...spots].sort((a, b) => getSpotScore(b).sortScore - getSpotScore(a).sortScore),
    [spots],
  );

  const ranked: RankedSpotItem[] = useMemo(() => rankedSpots
    .map((spot, i) => ({ spot, rank: i + 1 }))
    .filter(({ spot }) => visitedIds.has(spot.id))
    .map(({ spot, rank }) => ({
      spot,
      rank,
      name: localizedSpotName(spot, lang),
      place: spotProvinceLabel(spot, lang) || getLocalizedCountry(spot, lang).name,
    })), [rankedSpots, visitedIds, lang]);

  const visitedSpots = useMemo(() => ranked.map((r) => r.spot), [ranked]);

  const conquest = useMemo(() => buildConquest(passLang, visitedSpots), [passLang, visitedSpots]);

  const villagesVisited = visitedSpots.filter((s) => s.category === 'village').length;
  const citiesVisited = visitedSpots.filter((s) => s.category === 'city').length;
  const natureVisited = visitedSpots.filter((s) => s.category === 'nature').length;
  const heritageVisited = visitedSpots.filter((s) => s.category === 'heritage').length;

  const validPioneerIds = useMemo(
    () => pioneerIds.filter((id) => !filterByActiveSpots || activeSpotIds.has(id)),
    [pioneerIds, filterByActiveSpots, activeSpotIds],
  );
  const pioneerCount = validPioneerIds.length;

  const totalLikes = useMemo(
    () => ownPhotos.reduce((sum, p) => sum + (Number(p.likes) || 0), 0),
    [ownPhotos],
  );

  const validTips = useMemo(() => {
    const deletedSet = new Set(deletedTipIds);
    const seen = new Set<string>();
    const combined: Tip[] = [];
    for (const tip of [...fetchedTips, ...userTips]) {
      if (seen.has(tip.id) || deletedSet.has(tip.id)) continue;
      if (filterByActiveSpots && !activeSpotIds.has(tip.spot_id)) continue;
      seen.add(tip.id);
      combined.push(tip);
    }
    return combined;
  }, [fetchedTips, userTips, deletedTipIds, filterByActiveSpots, activeSpotIds]);

  const likedWithSpots = likedPhotos;

  const reviewedSpots = useMemo<ReviewedSpot[]>(() => Object.values(userReviews)
    .filter((r) => !filterByActiveSpots || activeSpotIds.has(r.spotId))
    .map((r) => {
      const sp = spots.find((s) => s.id === r.spotId);
      const writtenTip = validTips.find((tip) => tip.spot_id === r.spotId)?.content;
      return {
        ...r,
        spotName: sp ? localizedSpotName(sp, lang) : r.spotName,
        province: sp ? (spotProvinceLabel(sp, lang) || getLocalizedCountry(sp, lang).name) : geoLabel(r.province, lang),
        tip: writtenTip ?? r.tip,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date)), [userReviews, validTips, spots, lang, filterByActiveSpots, activeSpotIds]);

  const xp = ctxXp;
  const progress = ctxProgress;

  const retoValues: Record<RetoId, number> = {
    alma: villagesVisited,
    hiritarra: citiesVisited,
    naturazalea: natureVisited,
    ondarezalea: heritageVisited,
    kartografoa: pioneerCount,
    ojo: ownPhotos.length,
    guia: reviewedSpots.length,
  };
  const retoTiers = mergeEarnedTiers(retoValues);

  const viewOnMap = (spot: Spot) => {
    setMapLayer('visited');
    setFocusedSpotId(spot.id);
    setTab('map');
  };

  const exploreMap = () => {
    setMapLayer('all');
    setFocusedSpotId(null);
    setTab('map');
  };

  const openPhoto = (photos: OwnedPhoto[], index: number) => {
    const photoSpots = Object.fromEntries(photos.flatMap((p): [string, Spot][] => (p.spot ? [[p.spot_id, p.spot]] : [])));
    const current = photos[index];
    openLightbox(photos, current?.spot ?? null, index, {
      photoSpots,
      onViewSpot: viewOnMap,
    });
  };

  const openSpotPhotos = async (spotId: string) => {
    const spot = spots.find((s) => s.id === spotId);
    if (!spot) return;
    setLoadingPhotosId(spotId);
    try {
      const photos = await fetchSpotGalleryPhotos(spot);
      const list = photos.length > 0 ? photos : allPhotos.filter((p) => p.spot_id === spotId);
      if (list.length > 0) {
        openLightbox(list, spot, 0, { onViewSpot: viewOnMap });
      } else {
        viewOnMap(spot);
      }
    } finally {
      setLoadingPhotosId((cur) => (cur === spotId ? null : cur));
    }
  };

  const handleUnlike = async (e: React.MouseEvent, photo: OwnedPhoto) => {
    e.stopPropagation();
    const isInCtx = likedPhotoIds.map(String).includes(String(photo.id));
    if (isInCtx) {
      toggleLikedPhoto(photo.id);
    } else if (supabase && user?.id) {
      try {
        await supabase.from('photo_likes').delete().eq('user_id', user.id).eq('photo_id', photo.id);
      } catch { /* ignore */ }
    }
    setRemoteLikedPhotos((prev) => prev.filter((item) => String(item.id) !== String(photo.id)));
  };

  if (loadError) {
    return <div className="max-w-[1600px] mx-auto px-4 py-16 text-center text-sm text-forest-700/70 dark:text-sand-300/70">{t('loadError')}</div>;
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      <div className="mt-6 mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-700 text-forest-800 dark:text-sand-100">{t('passportTitle')}</h1>
        <p className="text-forest-700/60 dark:text-sand-300/60 text-sm mt-1">{t('passportSubtitle')}</p>
      </div>

      {spotsLoading ? (
        <div className="grid place-items-center h-96">
          <div className="w-10 h-10 rounded-full border-2 border-forest-300 border-t-forest-600 animate-spin" />
        </div>
      ) : (
        <>
          <IdentityBlock
            t={t}
            lang={passLang}
            xp={xp}
            progress={progress}
            onViewProfile={setPhotographerOpen}
          />

          <ConquestBlock t={t} lang={passLang} snapshot={conquest} totalLikes={totalLikes} onExplore={exploreMap} />
          <PassportMapPanel key={lang} t={t} lang={lang} visitedSpots={visitedSpots} />

          <div className="mt-8" />
          <RetoBadgesBlock
            t={t}
            values={retoValues}
            tiers={retoTiers}
          />

          <section className="mt-10">
            <h2 className="font-display text-xl sm:text-2xl font-700 text-forest-800 dark:text-sand-100 mb-4">{ACTIVITY_I18N.tabs[activityTab][actLang]}</h2>
            <div className="flex flex-wrap gap-2 mb-5">
              {([
                ['photos', ownPhotos.length],
                ['likes', likedWithSpots.length],
                ['reviews', reviewedSpots.length],
              ] as const).map(([id, count]) => {
                const active = activityTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => { setActivityTab(id); setVisibleCount(12); }}
                    className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-600 transition-colors ${active
                      ? 'bg-forest-700 text-white'
                      : 'bg-forest-50 dark:bg-slate2-900 text-forest-800 dark:text-sand-100 hover:bg-forest-100 dark:hover:bg-slate2-800'}`}
                  >
                    {id === 'photos' && (
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-teal-600 dark:text-teal-400'}`}>
                        <path d="M3 8.5a2 2 0 0 1 2-2h2.5l1.3-2h6.4l1.3 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                        <circle cx="12" cy="13" r="3.8" stroke="currentColor" strokeWidth="1.8" />
                        <circle cx="12" cy="13" r="1.4" fill="currentColor" />
                        <circle cx="17.5" cy="9.5" r="0.9" fill="currentColor" />
                      </svg>
                    )}
                    {id === 'likes' && (
                      <Heart className={`w-4 h-4 shrink-0 ${active ? 'fill-terracotta-400 text-terracotta-400' : 'fill-terracotta-500 text-terracotta-500'}`} />
                    )}
                    {id === 'reviews' && <span>⭐</span>}
                    <span>{ACTIVITY_I18N.tabs[id][actLang]} ({count})</span>
                  </button>
                );
              })}
            </div>

            {activityTab === 'photos' && (
              <PortfolioBlock t={t} lang={passLang} photos={ownPhotos} awards={awards} onOpenPhoto={openPhoto} visibleCount={visibleCount} onLoadMore={() => setVisibleCount((p) => p + 12)} />
            )}

            {activityTab === 'likes' && (likedWithSpots.length === 0 ? (
              <EmptyHint text={ACTIVITY_I18N.empty.likes[actLang]} />
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {likedWithSpots.slice(0, visibleCount).map((p, i) => (
                    <div
                      key={p.id}
                      className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-forest-50 dark:bg-slate2-900"
                    >
                      <button
                        type="button"
                        onClick={() => openPhoto(likedWithSpots, i)}
                        className="block w-full h-full text-left cursor-pointer"
                      >
                        <img
                          src={p.image_url}
                          alt={p.spot ? localizedSpotName(p.spot, lang) : ''}
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          loading="lazy"
                        />
                        {p.spot && (
                          <span className="absolute inset-x-0 bottom-0 px-3 py-2 text-left text-xs font-600 text-white bg-gradient-to-t from-black/70 to-transparent">
                            {localizedSpotName(p.spot, lang)}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleUnlike(e, p)}
                        title={ACTIVITY_I18N.unlike[actLang]}
                        aria-label={ACTIVITY_I18N.unlike[actLang]}
                        className="absolute top-2.5 right-2.5 z-10 grid place-items-center w-8 h-8 rounded-full bg-white/85 dark:bg-slate2-900/85 backdrop-blur shadow-soft hover:scale-110 active:scale-95 transition-transform"
                      >
                        <Heart className="w-4 h-4 text-terracotta-500 fill-terracotta-500" />
                      </button>
                    </div>
                  ))}
                </div>
                {likedWithSpots.length > visibleCount && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((p) => p + 12)}
                      className="px-6 py-3 my-6 mx-auto rounded-full bg-sky-500/10 hover:bg-sky-500/20 text-[#0284C7] dark:text-sky-300 border border-[#0284C7]/30 dark:border-sky-400/30 text-sm font-semibold shadow-soft flex items-center gap-2 transition-all active:scale-95"
                    >
                      ▾ {t('loadMore')} (+12) · {visibleCount} / {likedWithSpots.length}
                    </button>
                  </div>
                )}
              </>
            ))}

            {activityTab === 'reviews' && (reviewedSpots.length === 0 ? (
              <EmptyHint text={ACTIVITY_I18N.empty.reviews[actLang]} />
            ) : (
              <>
                <ul className="flex flex-col gap-3">
                  {reviewedSpots.slice(0, visibleCount).map((r) => {
                    const spot = spots.find((s) => s.id === r.spotId);
                    return (
                      <li
                        key={r.spotId}
                        className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800"
                      >
                        {r.image && (
                          <button
                            type="button"
                            onClick={() => openSpotPhotos(r.spotId)}
                            title={ACTIVITY_I18N.viewPlacePhotos[actLang]}
                            className="group/thumb relative w-full sm:w-20 h-36 sm:h-20 rounded-xl overflow-hidden shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest-500"
                          >
                            <img src={r.image} alt={r.spotName} className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-110" loading="lazy" />
                            <span className="absolute bottom-1.5 right-1.5 z-10 grid place-items-center w-5 h-5 rounded-md bg-black/55 backdrop-blur-sm text-white/95 opacity-85 group-hover/thumb:opacity-100 group-hover/thumb:bg-forest-600 transition-all">
                              {loadingPhotosId === r.spotId ? (
                                <span className="w-2.5 h-2.5 rounded-full border border-white/40 border-t-white animate-spin" />
                              ) : (
                                <Camera className="w-3 h-3" />
                              )}
                            </span>
                          </button>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-700 text-forest-800 dark:text-sand-100">{r.spotName}</p>
                          <p className="text-xs text-forest-700/60 dark:text-sand-300/60 mt-0.5">{r.province}</p>
                          <p className="text-sm text-amber-600 dark:text-amber-400 mt-1.5 font-700">
                            ⭐ {r.weightedScore ?? Math.round(
                              computeWeightedVote(
                                r.overall,
                                r.photogenic ?? getOverride(r.spotId)?.userVote?.photogenic ?? r.overall,
                                r.tranquility ?? getOverride(r.spotId)?.userVote?.tranquility ?? r.overall,
                                r.accessibility ?? getOverride(r.spotId)?.userVote?.accessibility ?? r.overall,
                              ) * 20,
                            )} / 100
                          </p>
                          {r.tip && <p className="text-sm text-forest-700/80 dark:text-sand-300/80 mt-2">“{r.tip}”</p>}
                        </div>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 sm:self-center">
                          {spot && (
                            <button
                              type="button"
                              onClick={() => setRatingSpot(spot)}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-sm font-600 transition-colors text-center"
                            >
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                              {ACTIVITY_I18N.rerate[actLang]}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => { if (spot) viewOnMap(spot); }}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-forest-600 text-white text-sm font-600 hover:bg-forest-700 transition-colors text-center"
                          >
                            🗺️ {ACTIVITY_I18N.viewOnMap[actLang]}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {reviewedSpots.length > visibleCount && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((p) => p + 12)}
                      className="px-6 py-3 my-6 mx-auto rounded-full bg-sky-500/10 hover:bg-sky-500/20 text-[#0284C7] dark:text-sky-300 border border-[#0284C7]/30 dark:border-sky-400/30 text-sm font-semibold shadow-soft flex items-center gap-2 transition-all active:scale-95"
                    >
                      ▾ {t('loadMore')} (+12) · {visibleCount} / {reviewedSpots.length}
                    </button>
                  </div>
                )}
              </>
            ))}
          </section>

          <VisitedRankingBlock t={t} items={ranked} onViewOnMap={viewOnMap} />

          {ratingSpot && (
            <QuickRateModal spot={ratingSpot} onClose={() => setRatingSpot(null)} />
          )}
        </>
      )}
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <p className="text-sm text-center text-forest-700/60 dark:text-sand-300/60 py-10 px-6 max-w-md mx-auto">
      {text}
    </p>
  );
}