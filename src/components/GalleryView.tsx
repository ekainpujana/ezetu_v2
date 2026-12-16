import { useEffect, useMemo, useState } from 'react';
import { Heart, MapPin, Camera, Flame, Sparkles, CalendarDays, History, Users } from 'lucide-react';
import { WishlistIcon } from './WishlistBadge';
import { useApp } from '@/lib/app-context';
import { fetchPhotosPage, fetchHeroPhoto } from '@/lib/data';
import { useFollowedUsers } from '@/lib/followed-users';
import { formatLikes, categoryColor, localizedSpotName } from '@/lib/utils';
import { useAutoTranslatedText } from '@/lib/auto-translate';
import { LANG_KEY } from '@/lib/types';
import type { Photo, Spot } from '@/lib/types';
import { PhotoCard } from './PhotoCard';
import { TheBestView } from './TheBestView';
import { ProtectedPhoto } from './ProtectedPhoto';
import { PlaceBreadcrumb } from './PlaceBreadcrumb';
import { FeedPhotoNavIcon, TrophyAwardsNavIcon } from './NavIcons';
import { CategoryIcon, type EzetuCategory } from './CategoryIcon';
import { ConqueredIcon } from './ConqueredBadge';
import { QuickRateModal } from './QuickRateModal';

type FilterId = 'trending' | 'new' | 'month' | 'historic' | 'following';

const FILTERS: { id: FilterId; icon: typeof Flame }[] = [
  { id: 'trending', icon: Flame },
  { id: 'new', icon: Sparkles },
  { id: 'month', icon: CalendarDays },
  { id: 'historic', icon: History },
  { id: 'following', icon: Users },
];

const FILTER_LABELS: Record<FilterId, Record<string, string>> = {
  trending: { ES: 'Tendencias', EUS: 'Joerak', EN: 'Trending', FR: 'Tendances', IT: 'Tendenze', DE: 'Trends', PT: 'Tendências' },
  new: { ES: 'Nuevas', EUS: 'Berriak', EN: 'Newest', FR: 'Nouvelles', IT: 'Nuove', DE: 'Neu', PT: 'Novas' },
  month: { ES: 'Este mes', EUS: 'Hilabete honetan', EN: 'This Month', FR: 'Ce mois', IT: 'Questo mese', DE: 'Dieser Monat', PT: 'Este Mês' },
  historic: { ES: 'Histórico', EUS: 'Historikoa', EN: 'All-Time', FR: 'Historique', IT: 'Storico', DE: 'Historisch', PT: 'Histórico' },
  following: { ES: 'Siguiendo', EUS: 'Jarraitzen', EN: 'Following', FR: 'Abonnements', IT: 'Seguiti', DE: 'Folge ich', PT: 'A seguir' },
};

const FOLLOWING_EMPTY: Record<string, string> = {
  ES: 'Aún no sigues a ningún fotógrafo. Explora la galería y sigue a tus creadores favoritos.',
  EUS: 'Oraindik ez duzu argazkilaririk jarraitzen. Arakatu galeria eta jarraitu zure gogoko sortzaileei.',
  EN: "You're not following any photographers yet. Explore the gallery and follow your favorite creators.",
  FR: "Vous ne suivez encore aucun photographe. Explorez la galerie et suivez vos créateurs préférés.",
  IT: 'Non segui ancora nessun fotografo. Esplora la galleria e segui i tuoi creatori preferiti.',
  DE: 'Du folgst noch keinem Fotografen. Entdecke die Galerie und folge deinen Lieblingsfotografen.',
  PT: 'Ainda não segues nenhum fotógrafo. Explora a galeria e segue os teus criadores favoritos.',
};

const MANIFESTO_TEXT: Record<string, string> = {
  EUS: 'Ezagutu mundua, den bezalakoa',
  ES: 'Conoce el mundo tal como es',
  EN: 'Discover the world as it is',
  FR: "Découvrez le monde tel qu'il est",
  IT: "Scopri il mondo così com'è",
  DE: 'Entdecke die Welt, wie sie ist',
  PT: 'Conhece o mundo tal como é',
};

const CATEGORIES: EzetuCategory[] = ['all', 'city', 'village', 'nature', 'heritage'];

function getTrendingScore(p: Photo & { spot?: Spot }): number {
  const hours = Math.max(0, (Date.now() - new Date(p.created_at || p.device_id || Date.now()).getTime()) / 3600000);
  return ((p.likes || 0) + 1) / Math.pow(hours + 2, 1.5);
}

export function GalleryView(_: { refreshKey?: number }) {
  const { t, lang, setTab, galleryMode, setGalleryMode, setFocusedSpotId, setPhotographerOpen, openLightbox, closeLightbox,
    deletedPhotoIds, bannedUsers, likedPhotoIds, toggleLikedPhoto,
    isAuthenticated, setAuthOpen, visitedSpotIds, toggleVisited, isSaved, toggleSaved, userReviews, user, spotsRefreshKey } = useApp();
  const [heroRatingOpen, setHeroRatingOpen] = useState(false);
  const [filter, setFilter] = useState<FilterId>('trending');
  const [category, setCategory] = useState('all');
  const [visiblePhotosCount, setVisiblePhotosCount] = useState(12);
  const [photos, setPhotos] = useState<(Photo & { spot?: Spot })[]>([]);
  const [totalPhotos, setTotalPhotos] = useState(0);
  const [hasMorePhotos, setHasMorePhotos] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hero, setHero] = useState<(Photo & { spot?: Spot }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [heroLoading, setHeroLoading] = useState(true);

  const followedUsers = useFollowedUsers();
  const followedNames = useMemo(() => followedUsers.map((u) => u.name), [followedUsers]);
  const followedKey = filter === 'following' ? followedNames.join('|') : '';

  useEffect(() => {
    (async () => {
      setHeroLoading(true);
      try { setHero(await fetchHeroPhoto()); } catch { /* ignore */ }
      setHeroLoading(false);
    })();
  }, [spotsRefreshKey]);

  useEffect(() => {
    let alive = true;
    setVisiblePhotosCount(12);
    setLoading(true);
    fetchPhotosPage({
      category,
      time: filter,
      authors: filter === 'following' ? followedNames : undefined,
      offset: 0,
      limit: 24,
    })
      .then((res) => {
        if (!alive) return;
        setPhotos(res.photos);
        setTotalPhotos(res.total);
        setHasMorePhotos(res.hasMore);
      })
      .catch(() => {
        if (!alive) return;
        setPhotos([]);
        setTotalPhotos(0);
        setHasMorePhotos(false);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, filter, spotsRefreshKey, followedKey]);

  const filtered = useMemo(() => {
    const deleted = new Set(deletedPhotoIds);
    const banned = new Set(bannedUsers.map((b) => b.replace(/^@/, '').toLowerCase()));
    let base = photos.filter((p) => !deleted.has(p.id) && !banned.has(p.author.replace(/^@/, '').toLowerCase()));
    if (category !== 'all') base = base.filter((p) => p.spot?.category === category);
    if (filter === 'following') {
      base = base.filter((p) => followedNames.includes(p.author));
    } else if (filter === 'month') {
      const cutoff = Date.now() - 30 * 86400000;
      base = base.filter((p) => new Date(p.created_at).getTime() >= cutoff);
    }
    const sorted = [...base];
    if (filter === 'trending') sorted.sort((a, b) => getTrendingScore(b) - getTrendingScore(a));
    else if (filter === 'new') sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    else sorted.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    return sorted;
  }, [photos, category, filter, deletedPhotoIds, bannedUsers, followedNames]);

  // Número de columnas dinámico exactamente alineado con la pantalla
  const [colCount, setColCount] = useState(4);
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w < 640) setColCount(1);
      else if (w < 1024) setColCount(2);
      else if (w < 1280) setColCount(3);
      else setColCount(4);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Reparto inteligente en la columna más corta para evitar huecos
  const masonryColumns = useMemo(() => {
    const visible = filtered.slice(0, visiblePhotosCount);
    const targetCols = Math.min(colCount, Math.max(1, visible.length));
    const cols: (Photo & { spot?: Spot })[][] = Array.from({ length: targetCols }, () => []);
    const heights = Array.from({ length: targetCols }, () => 0);

    for (const p of visible) {
      let minIdx = 0;
      for (let i = 1; i < targetCols; i++) {
        if (heights[i] < heights[minIdx]) minIdx = i;
      }
      cols[minIdx].push(p);
      const ratio = p.width > 0 && p.height > 0 ? p.height / p.width : 0.75;
      const clampedRatio = Math.min(2, Math.max(0.45, ratio));
      heights[minIdx] += clampedRatio + 0.05;
    }
    return cols;
  }, [filtered, visiblePhotosCount, colCount]);

  const heroVisible = hero && !deletedPhotoIds.includes(hero.id)
    && !bannedUsers.some((b) => b.replace(/^@/, '').toLowerCase() === hero.author.replace(/^@/, '').toLowerCase())
    ? hero : null;
  const heroVisibleSpot = heroVisible?.spot;
  const heroIsVisited = heroVisibleSpot ? visitedSpotIds.has(heroVisibleSpot.id) : false;
  const heroIsSaved = heroVisibleSpot ? isSaved(heroVisibleSpot.id) : false;
  const heroPhotoUid = (heroVisible as (Photo & { user_id?: string | null }) | null)?.user_id;
  const heroIsOwnPhoto = Boolean(
    heroVisible && user && (
      heroPhotoUid
        ? heroPhotoUid === user.id
        : (user.name && heroVisible.author?.trim().toLowerCase() === user.name.trim().toLowerCase())
    ),
  );

  const heroLiked = heroVisible ? likedPhotoIds.includes(heroVisible.id) : false;
  const [heroLikeCount, setHeroLikeCount] = useState(heroVisible?.likes ?? 0);
  const [heroHeart, setHeroHeart] = useState(false);
  useEffect(() => {
    setHeroLikeCount(heroVisible?.likes ?? 0);
  }, [heroVisible?.id, heroVisible?.likes]);

  const onHeroLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      setAuthOpen(true);
      return;
    }
    if (!heroVisible || heroIsOwnPhoto) return;
    const next = !heroLiked;
    toggleLikedPhoto(heroVisible.id);
    setHeroLikeCount((c) => Math.max(0, c + (next ? 1 : -1)));
    setHeroHeart(true);
    setTimeout(() => setHeroHeart(false), 450);
  };

 const heroSpot = hero?.spot;
  const heroIsWide = Boolean(heroVisible && heroVisible.width > heroVisible.height * 1.12);
  const heroIsPortrait = Boolean(heroVisible && heroVisible.height > heroVisible.width * 1.05);
  const heroDescription = useAutoTranslatedText('spots', heroSpot?.id, heroSpot?.translations, LANG_KEY[lang], heroSpot?.description);

  const openInMap = (spotId: string) => {
    setFocusedSpotId(spotId);
    setTab('map');
  };

  const handleViewSpot = (s: Spot) => {
    closeLightbox();
    setFocusedSpotId(s.id);
    setTab('map');
  };

  const openHeroLightbox = () => {
    if (!heroVisible) return;
    openLightbox([heroVisible], heroVisibleSpot ?? null, 0, { photoSpots: heroVisibleSpot ? { [heroVisible.id]: heroVisibleSpot } : undefined, onViewSpot: handleViewSpot });
  };

  const handleLoadMore = async () => {
    const nextVisible = visiblePhotosCount + 12;
    setVisiblePhotosCount(nextVisible);
    if (hasMorePhotos && nextVisible > photos.length - 12 && !loadingMore) {
      setLoadingMore(true);
      try {
        const res = await fetchPhotosPage({
          category,
          time: filter,
          authors: filter === 'following' ? followedNames : undefined,
          offset: photos.length,
          limit: 24,
        });
        setPhotos((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...res.photos.filter((p) => !seen.has(p.id))];
        });
        setTotalPhotos(res.total);
        setHasMorePhotos(res.hasMore);
      } catch {
        /* ignore */
      } finally {
        setLoadingMore(false);
      }
    }
  };

  const filterLabel = (id: FilterId) => FILTER_LABELS[id][lang] ?? FILTER_LABELS[id].ES;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      {/* Sub-nav: Titular a la izquierda + Selector a la derecha en una sola fila */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 mb-3">
        <h2 className="font-display text-lg sm:text-2xl font-700 tracking-tight text-forest-900 dark:text-sand-100">
          {MANIFESTO_TEXT[lang] ?? MANIFESTO_TEXT.ES}
        </h2>

        <div className="flex gap-0.5 p-1 rounded-2xl bg-forest-50 dark:bg-slate2-900/60 border border-forest-100 dark:border-slate2-800 shrink-0 self-start sm:self-auto">
          <button
            onClick={() => setGalleryMode('feed')}
            className={`flex items-center gap-2 px-4 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-600 whitespace-nowrap transition-all ${
              galleryMode === 'feed'
                ? 'bg-forest-600 text-white shadow-soft'
                : 'text-forest-700/70 dark:text-sand-300/70 hover:text-forest-800 dark:hover:text-sand-100'
            }`}
          >
            <FeedPhotoNavIcon className="w-4 h-4 shrink-0" />
            <span>{t('exploreFeed')}</span>
          </button>
          <button
            onClick={() => setGalleryMode('best')}
            className={`flex items-center gap-2 px-4 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-600 whitespace-nowrap transition-all ${
              galleryMode === 'best'
                ? 'bg-forest-600 text-white shadow-soft'
                : 'text-forest-700/70 dark:text-sand-300/70 hover:text-forest-800 dark:hover:text-sand-100'
            }`}
          >
            <TrophyAwardsNavIcon className="w-4 h-4 shrink-0" />
            <span>{t('theBest')}</span>
          </button>
        </div>
      </div>

      {galleryMode === 'best' && <TheBestView />}

      {galleryMode === 'feed' && (
      <>
      {/* Hero */}
      <section className="mt-2 mb-4 lg:mb-5 animate-fadeIn">
        <div className="relative rounded-3xl overflow-hidden shadow-lift bg-slate-900">
          {heroVisible ? (
            <div
              className="relative cursor-pointer group overflow-hidden lg:grid lg:grid-cols-12 lg:h-[360px] xl:h-[395px]"
              onClick={openHeroLightbox}
            >
              {/* Foto: ocupa todo en móvil/tablet y mitad izquierda limpia en ordenador */}
              <div
                className={`relative w-full overflow-hidden lg:col-span-6 lg:h-full ${
                  heroIsWide
                    ? 'aspect-[4/3] min-h-[270px] sm:aspect-auto sm:h-[380px] lg:h-full'
                    : 'h-[370px] max-h-[60vh] sm:h-[380px] sm:max-h-none lg:h-full'
                }`}
              >
                {heroIsPortrait && (
                  <img
                    src={heroVisible.image_url}
                    alt=""
                    aria-hidden="true"
                    className="hidden sm:block absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-60 pointer-events-none select-none"
                  />
                )}
                <div className="absolute inset-0 z-[1]">
                  <ProtectedPhoto
                    src={heroVisible.image_url}
                    alt={heroSpot?.name ?? ''}
                    className={`${
                      heroIsPortrait ? 'object-cover sm:object-contain' : 'object-cover'
                    } transition-transform duration-700 group-hover:scale-105`}
                  />
                </div>
                <div className="lg:hidden absolute inset-0 z-[2] bg-gradient-to-t from-black/85 via-black/30 to-black/15" />
              </div>

              {/* Contenido: sobre la foto en móvil/tablet, panel derecho limpio en ordenador */}
              <div className="absolute inset-0 z-[3] flex flex-col justify-between p-3.5 sm:p-6 lg:static lg:col-span-6 lg:h-full lg:p-7 xl:p-8 lg:relative lg:overflow-hidden text-white">
                <img
                  src={heroVisible.image_url}
                  alt=""
                  aria-hidden="true"
                  className="hidden lg:block absolute inset-0 w-full h-full object-cover blur-3xl scale-125 opacity-25 pointer-events-none select-none"
                />

                {/* Top bar: [Foto del día] | [Quiero ir | He estado | Me gusta] */}
                <div className="relative z-10 flex items-start justify-between gap-2 pointer-events-none lg:pointer-events-auto">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span className="px-2.5 py-1 rounded-full bg-terracotta-500 text-white text-[10px] sm:text-[11px] font-700 uppercase tracking-wider shadow-sm">
                      {t('photoOfDay')}
                    </span>
                  </div>

                  {(heroVisibleSpot || !heroIsOwnPhoto) && (
                    <div className="pointer-events-auto shrink-0 flex items-center gap-0.5 px-1.5 h-8 sm:h-9 rounded-full bg-white/85 dark:bg-slate2-900/85 backdrop-blur shadow-md">
                      {heroVisibleSpot && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isAuthenticated) { setAuthOpen(true); return; }
                              toggleSaved(heroVisibleSpot.id);
                            }}
                            title={heroIsSaved ? (lang === 'EUS' ? 'Gordeetatik kendu' : 'Quitar de Quiero ir') : (lang === 'EUS' ? 'Joan nahi dut' : 'Quiero ir')}
                            className={`p-1 rounded-full transition-all ${
                              heroIsSaved ? 'hover:scale-110' : 'opacity-70 hover:opacity-100 hover:scale-110'
                            }`}
                          >
                            <WishlistIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" checked={heroIsSaved} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isAuthenticated) { setAuthOpen(true); return; }
                              const wasVisited = heroIsVisited;
                              toggleVisited(heroVisibleSpot.id);
                              if (!wasVisited && !userReviews[heroVisibleSpot.id]) {
                                setHeroRatingOpen(true);
                              }
                            }}
                            title={heroIsVisited ? (lang === 'EUS' ? 'Hemen izan naiz (Markatuta)' : 'He estado aquí (Visitado)') : (lang === 'EUS' ? 'Hemen izan naiz' : 'He estado aquí')}
                            className={`p-1 rounded-full transition-all ${
                              heroIsVisited ? 'hover:scale-110' : 'opacity-65 hover:opacity-100 hover:scale-110'
                            }`}
                          >
                            <ConqueredIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" checked={heroIsVisited} />
                          </button>

                          {!heroIsOwnPhoto && (
                            <span className="w-px h-3.5 bg-slate-300/80 dark:bg-slate-600/80 mx-0.5" aria-hidden="true" />
                          )}
                        </>
                      )}

                      {!heroIsOwnPhoto && (
                        <button
                          type="button"
                          onClick={onHeroLike}
                          aria-label={t('likes')}
                          className="p-1 sm:p-1.5 rounded-full hover:scale-110 active:scale-95 transition-transform"
                        >
                          <Heart
                            className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${heroLiked ? 'fill-red-500 text-red-500' : 'text-forest-800 dark:text-sand-100'} ${heroHeart ? 'animate-heartbeat' : ''}`}
                          />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Info inferior del lugar */}
                <div className="relative z-10 mt-auto">
                  <h1 className="font-display text-2xl sm:text-4xl xl:text-5xl font-700 tracking-tight drop-shadow-lg leading-tight">
                    {heroSpot ? localizedSpotName(heroSpot, lang) : 'Ezetuz'}
                  </h1>
                  {heroSpot && <PlaceBreadcrumb spot={heroSpot} tone="onDark" className="mt-1 sm:mt-2.5" />}
                  {heroDescription && (
                    <p className="mt-1 sm:mt-2 text-white/90 text-xs sm:text-sm max-w-xl leading-snug sm:leading-relaxed line-clamp-2 lg:line-clamp-3">
                      {heroDescription}
                    </p>
                  )}

                  {/* Photographer attribution */}
                  <button
                    onClick={(e) => { e.stopPropagation(); setPhotographerOpen(heroVisible.author); }}
                    className="mt-1.5 sm:mt-3 inline-flex items-center gap-2 text-white/85 text-xs sm:text-sm hover:text-terracotta-300 transition-colors w-fit"
                  >
                    <span className="grid place-items-center w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/15 backdrop-blur text-[11px] sm:text-xs font-700 shrink-0">
                      {heroVisible.author.charAt(0).toUpperCase()}
                    </span>
                    <span className="font-600">{t('photoBy')}: {heroVisible.author}</span>
                  </button>

                  <div className="mt-2 sm:mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
                    {heroVisibleSpot && (
                      <button
                        onClick={(e) => { e.stopPropagation(); openInMap(heroVisibleSpot.id); }}
                        className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-2xl bg-white text-forest-800 text-xs sm:text-sm font-600 hover:bg-sand-100 transition-colors shadow-soft"
                      >
                        <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        {t('viewOnMap')}
                      </button>
                    )}
                    <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-white/15 backdrop-blur text-white text-xs sm:text-sm font-600">
                      <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${heroLiked ? 'fill-red-500 text-red-500' : 'fill-terracotta-400 text-terracotta-400'}`} />
                      {formatLikes(heroLikeCount)} {t('likes')}
                    </div>
                    <div className="hidden sm:inline-flex items-center gap-1.5 text-white/85 text-xs">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{t('viewSpotCard')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : heroLoading ? (
            <div className="h-[50vh] min-h-[380px] grid place-items-center">
              <div className="w-10 h-10 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            </div>
          ) : (
            <div className="h-[40vh] grid place-items-center text-white/80 p-8">
              <p className="text-center">{t('empty')}</p>
            </div>
          )}
        </div>
      </section>

      {/* Filters */}
      <div className="sticky top-14 z-30 -mx-4 px-4 sm:mx-0 sm:px-0 py-2.5 mb-5 bg-sand-50/90 dark:bg-slate2-950/90 backdrop-blur-xl rounded-b-2xl border-b border-forest-100/60 dark:border-slate2-800/60">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-4">
          {/* Feed filters */}
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => {
              const Icon = f.icon;
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-600 whitespace-nowrap transition-all ${
                    active
                      ? 'bg-forest-600 text-white shadow-soft'
                      : 'bg-white dark:bg-slate2-900 text-forest-700/70 dark:text-sand-300/70 hover:bg-forest-50 dark:hover:bg-slate2-800 border border-forest-100 dark:border-slate2-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  {filterLabel(f.id)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 items-center">
            {/* Category */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {CATEGORIES.map((c) => {
                const active = category === c;
                const cc = c !== 'all' ? categoryColor(c) : null;
                return (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-600 transition-all ${
                      active
                        ? 'bg-forest-700 text-white'
                        : 'bg-white dark:bg-slate2-900 text-forest-700/70 dark:text-sand-300/70 border border-forest-100 dark:border-slate2-800 hover:border-forest-300'
                    }`}
                  >
                    <CategoryIcon category={c} variant={active ? 'mono' : 'duotone'} className="w-3.5 h-3.5" />
                    <span>{c === 'all' ? t('all') : c === 'city' ? t('cities') : c === 'village' ? t('villages') : c === 'heritage' ? t('heritage') : t('nature')}</span>
                    {cc && null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Masonry */}
      {loading ? (
        <div className="masonry">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-forest-50 dark:bg-slate2-850 overflow-hidden" style={{ aspectRatio: 0.7 + (i % 3) * 0.25 }}>
              <div className="w-full h-full shimmer-bg animate-shimmer bg-forest-100/40 dark:bg-slate2-800/40" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-24 text-center text-forest-700/60 dark:text-sand-300/60">
          {filter === 'following' ? (FOLLOWING_EMPTY[lang] ?? FOLLOWING_EMPTY.ES) : t('empty')}
        </div>
      ) : (
        <>
        <div
          className="grid gap-4 items-start"
          style={{ gridTemplateColumns: `repeat(${masonryColumns.length}, minmax(0, 1fr))` }}
        >
          {masonryColumns.map((colPhotos, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-4">
              {colPhotos.map((p) => {
                const originalIndex = filtered.findIndex((x) => x.id === p.id);
                return (
                  <PhotoCard
                    key={p.id}
                    photo={p}
                    spot={p.spot}
                    onSpotClick={openInMap}
                    allPhotos={filtered}
                    photoIndex={originalIndex >= 0 ? originalIndex : 0}
                  />
                );
              })}
            </div>
          ))}
        </div>
        {(filtered.length > visiblePhotosCount || hasMorePhotos) && (
          <div className="flex justify-center">
            {isAuthenticated ? (
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="px-6 py-3 my-8 mx-auto rounded-full bg-sky-500/10 hover:bg-sky-500/20 text-[#0284C7] dark:text-sky-300 border border-[#0284C7]/30 dark:border-sky-400/30 text-sm font-semibold shadow-soft flex items-center gap-2 transition-all active:scale-95 disabled:opacity-60"
              >
                ▾ {loadingMore ? '...' : t('loadMore')} (+12) · {Math.min(visiblePhotosCount, filtered.length)} / {Math.max(totalPhotos, filtered.length)}
              </button>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="px-6 py-3 my-8 mx-auto rounded-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-sm font-semibold shadow-lg flex items-center gap-2 transition-all active:scale-95"
              >
                🔒 {lang === 'EUS' ? 'Erregistratu doan argazki guztiak ikusteko' : lang === 'ES' ? 'Regístrate gratis para ver todas las fotos' : lang === 'PT' ? 'Regista-te grátis para ver todas as fotos' : 'Sign up free to see all photos'}
              </button>
            )}
          </div>
        )}
        </>
      )}
      </>
      )}

      {heroRatingOpen && heroVisibleSpot && (
        <QuickRateModal spot={heroVisibleSpot} onClose={() => setHeroRatingOpen(false)} />
      )}
    </div>
  );
}