import { useMemo, useState } from 'react';
import { Map as MapIcon, Star, Camera } from 'lucide-react';
import { CategoryIcon } from '../CategoryIcon';
import { useApp } from '@/lib/app-context';
import { fetchSpotGalleryPhotos } from '@/lib/data';
import { type PassportT } from '@/lib/passport-strings';
import { getSpotScore } from '@/lib/scoring';
import { getOverride, computeWeightedVote } from '@/lib/rating-overrides';
import type { Category, Spot, SpotWithPhoto } from '@/lib/types';

export interface RankedSpotItem {
  spot: SpotWithPhoto;
  rank: number;
  name: string;
  place: string;
}

type CatFilter = 'all' | Category;

interface VisitedRankingBlockProps {
  t: PassportT;
  items: RankedSpotItem[];
  onViewOnMap: (spot: Spot) => void;
  onRateSpot: (spot: Spot) => void;
}

const PAGE_SIZE = 15;

const FILTERS: { id: CatFilter; labelKey: 'filterAll' | 'filterCities' | 'filterVillages' | 'filterNature' | 'filterHeritage' }[] = [
  { id: 'all', labelKey: 'filterAll' },
  { id: 'city', labelKey: 'filterCities' },
  { id: 'village', labelKey: 'filterVillages' },
  { id: 'nature', labelKey: 'filterNature' },
  { id: 'heritage', labelKey: 'filterHeritage' },
];

export function VisitedRankingBlock({ t, items, onViewOnMap, onRateSpot }: VisitedRankingBlockProps) {
  const { lang, openLightbox, userReviews } = useApp();
  const [filter, setFilter] = useState<CatFilter>('all');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [loadingPhotosId, setLoadingPhotosId] = useState<string | null>(null);

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.spot.category === filter)),
    [items, filter],
  );

  const shown = useMemo(() => visible.slice(0, limit), [visible, limit]);

  const photoTooltip =
    {
      EUS: 'Ikusi tokiko argazkiak',
      EN: 'View place photos',
      PT: 'Ver fotos do local',
      FR: 'Voir les photos du lieu',
      IT: 'Vedi le foto del luogo',
      DE: 'Fotos des Ortes ansehen',
      ES: 'Ver fotos del lugar',
    }[lang] ?? 'Ver fotos del lugar';

  const rerateLabel =
    {
      EUS: 'Berriro baloratu',
      EN: 'Re-rate',
      PT: 'Reavaliar',
      FR: 'Réévaluer',
      DE: 'Neu bewerten',
      IT: 'Rivaluta',
      ES: 'Revalorar',
    }[lang] ?? 'Revalorar';

  const rateLabel =
    {
      EUS: 'Baloratu',
      EN: 'Rate',
      PT: 'Avaliar',
      FR: 'Noter',
      DE: 'Bewerten',
      IT: 'Valuta',
      ES: 'Valorar',
    }[lang] ?? 'Valorar';

  const myVoteLabel =
    {
      EUS: 'Zure botoa',
      EN: 'Your vote',
      PT: 'O teu voto',
      FR: 'Votre vote',
      DE: 'Deine Stimme',
      IT: 'Il tuo voto',
      ES: 'Tu voto',
    }[lang] ?? 'Tu voto';

  const openSpotPhotos = async (spot: SpotWithPhoto) => {
    setLoadingPhotosId(spot.id);
    try {
      const photos = await fetchSpotGalleryPhotos(spot);
      if (photos.length > 0) {
        openLightbox(photos, spot, 0, { onViewSpot: onViewOnMap });
      } else {
        onViewOnMap(spot);
      }
    } finally {
      setLoadingPhotosId((cur) => (cur === spot.id ? null : cur));
    }
  };

  return (
    <section className="mb-8">
      <h2 className="font-display text-2xl font-700 text-forest-800 dark:text-sand-100 mb-4">{t('rankingTitle')}</h2>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => {
                setFilter(f.id);
                setLimit(PAGE_SIZE);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-600 whitespace-nowrap transition-colors ${
                active
                  ? 'bg-forest-600 text-white shadow-soft'
                  : 'bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-700/70 dark:text-sand-300/70 hover:border-forest-300 dark:hover:border-slate2-700'
              }`}
            >
              <CategoryIcon category={f.id} variant={active ? 'mono' : 'duotone'} className="w-3.5 h-3.5" />
              <span>{t(f.labelKey)}</span>
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-forest-700/60 dark:text-sand-300/60 py-8 text-center">{t('emptySpots')}</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-forest-700/60 dark:text-sand-300/60 py-8 text-center">{t('noMatches')}</p>
      ) : (
        <>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shown.map((item) => {
              const sc = getSpotScore(item.spot);
              const myReview = userReviews[item.spot.id];
              const myScore = myReview
                ? (myReview.weightedScore ??
                    Math.round(
                      computeWeightedVote(
                        myReview.overall,
                        myReview.photogenic ?? getOverride(item.spot.id)?.userVote?.photogenic ?? myReview.overall,
                        myReview.tranquility ?? getOverride(item.spot.id)?.userVote?.tranquility ?? myReview.overall,
                        myReview.accessibility ?? getOverride(item.spot.id)?.userVote?.accessibility ?? myReview.overall,
                      ) * 20,
                    ))
                : null;

              return (
                <li
                  key={item.spot.id}
                  className="flex gap-3 p-3 rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 hover:border-forest-300 dark:hover:border-slate2-700 hover:shadow-soft transition-all"
                >
                  {item.spot.cover_photo ? (
                    <button
                      type="button"
                      onClick={() => openSpotPhotos(item.spot)}
                      title={photoTooltip}
                      className="group/thumb relative w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-forest-100 dark:bg-slate2-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest-500"
                    >
                      <img src={item.spot.cover_photo.image_url} alt={item.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-110" />
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[11px] font-700">#{item.rank}</span>
                      <span className="absolute bottom-1 right-1 z-10 grid place-items-center w-5 h-5 rounded-md bg-black/55 backdrop-blur-sm text-white/95 opacity-85 group-hover/thumb:opacity-100 group-hover/thumb:bg-forest-600 transition-all">
                        {loadingPhotosId === item.spot.id ? (
                          <span className="w-2.5 h-2.5 rounded-full border border-white/40 border-t-white animate-spin" />
                        ) : (
                          <Camera className="w-3 h-3" />
                        )}
                      </span>
                    </button>
                  ) : (
                    <div className="relative w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-forest-100 dark:bg-slate2-800">
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[11px] font-700">#{item.rank}</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0 flex flex-col">
                    <h3 className="font-600 text-sm text-forest-800 dark:text-sand-100 truncate">{item.name}</h3>
                    <p className="text-xs text-forest-700/60 dark:text-sand-300/60 truncate">{item.place}</p>
                    <p className="mt-1 inline-flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs font-700 text-terracotta-600 dark:text-terracotta-300">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {sc.displayScore !== null ? (
                          <span>{sc.displayScore}<span className="text-[10px] font-600 opacity-60">/100</span></span>
                        ) : (
                          <span>—</span>
                        )}
                      </span>
                      {myScore !== null && (
                        <span className="text-[11px] font-600 text-amber-600 dark:text-amber-400">
                          · {myVoteLabel}: {myScore}
                        </span>
                      )}
                    </p>
                    <div className="mt-auto pt-1.5 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewOnMap(item.spot)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-forest-100 dark:bg-slate2-800 text-forest-700 dark:text-sand-200 text-[11px] font-600 hover:bg-forest-200 dark:hover:bg-slate2-700 transition-colors"
                      >
                        <MapIcon className="w-3 h-3" />
                        {t('viewOnMapBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRateSpot(item.spot)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-600 transition-colors"
                      >
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {myReview ? rerateLabel : rateLabel}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {visible.length > limit && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
                className="px-6 py-3 my-6 mx-auto rounded-full bg-sky-500/10 hover:bg-sky-500/20 text-[#0284C7] dark:text-sky-300 border border-[#0284C7]/30 dark:border-sky-400/30 text-sm font-semibold shadow-soft flex items-center gap-2 transition-all active:scale-95"
              >
                ▾ {t('loadMore')} (+{PAGE_SIZE}) · {shown.length} / {visible.length}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}