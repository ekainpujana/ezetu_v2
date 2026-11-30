import { useMemo, useRef, useState, useEffect } from 'react';
import { Star, MapPin, Navigation, Map as MapIcon, ChevronDown, Check, Lock, Camera } from 'lucide-react';
import { RankingNavIcon } from './NavIcons';
import { LANG_KEY, type Spot, type Category } from '@/lib/types';
import { useApp } from '@/lib/app-context';
import { useSpots, fetchSpotGalleryPhotos, type SpotWithRelations } from '@/lib/data';
import { geoLabel } from '@/lib/geo';
import { categoryColor, localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { getSpotScore } from '@/lib/scoring';
import { Ikurrina } from './Ikurrina';
import { ProtectedPhoto } from './ProtectedPhoto';
import { PlaceBreadcrumb } from './PlaceBreadcrumb';
import { CategoryIcon } from './CategoryIcon';
import { ConqueredBadge, ConqueredIcon } from './ConqueredBadge';
import { WishlistIcon } from './WishlistBadge';
import { QuickRateModal } from './QuickRateModal';

function norm(s: string): string {
  return s.trim().toLowerCase();
}

type ContinentLocale = 'es' | 'eu' | 'en' | 'fr' | 'de' | 'it' | 'pt';

const CONTINENTS_LIST: { id: string; name: Record<ContinentLocale, string> }[] = [
  { id: 'all', name: { es: 'Todos los continentes', eu: 'Kontinente guztiak', en: 'All continents', fr: 'Tous les continents', de: 'Alle Kontinente', it: 'Tutti i continenti', pt: 'Todos os continentes' } },
  { id: 'africa', name: { es: 'África', eu: 'Afrika', en: 'Africa', fr: 'Afrique', de: 'Afrika', it: 'Africa', pt: 'África' } },
  { id: 'americas', name: { es: 'América', eu: 'Amerika', en: 'Americas', fr: 'Amériques', de: 'Amerika', it: 'Americhe', pt: 'América' } },
  { id: 'antarctica', name: { es: 'Antártida', eu: 'Antartika', en: 'Antarctica', fr: 'Antarctique', de: 'Antarktis', it: 'Antartide', pt: 'Antártida' } },
  { id: 'asia', name: { es: 'Asia', eu: 'Asia', en: 'Asia', fr: 'Asie', de: 'Asien', it: 'Asia', pt: 'Ásia' } },
  { id: 'europe', name: { es: 'Europa', eu: 'Europa', en: 'Europe', fr: 'Europe', de: 'Europa', it: 'Europa', pt: 'Europa' } },
  { id: 'oceania', name: { es: 'Oceanía', eu: 'Ozeania', en: 'Oceania', fr: 'Océanie', de: 'Ozeanien', it: 'Oceania', pt: 'Oceânia' } },
];

type ContinentId = 'africa' | 'americas' | 'antarctica' | 'asia' | 'europe' | 'oceania';

const CONTINENT_COUNTRIES: Record<ContinentId, string[]> = {
  europe: ['AL','AD','AT','AX','BY','BE','BA','BG','HR','CY','CZ','DK','EE','FO','FI','FR','DE','GI','GR','GG','HU','IS','IE','IM','IT','JE','LV','LI','LT','LU','MT','MD','MC','ME','NL','MK','NO','PL','PT','RO','RU','SM','RS','SK','SI','ES','SJ','SE','CH','UA','GB','VA','XK'],
  africa: ['DZ','AO','BJ','BW','BF','BI','CM','CV','CF','TD','KM','CD','CG','CI','DJ','EG','GQ','ER','SZ','ET','GA','GM','GH','GN','GW','KE','LS','LR','LY','MG','MW','ML','MR','MU','MA','MZ','NA','NE','NG','RE','RW','SH','ST','SN','SC','SL','SO','ZA','SS','SD','TZ','TG','TN','UG','EH','ZM','ZW','YT'],
  americas: ['AI','AG','AR','AW','BS','BB','BZ','BM','BO','BQ','BR','VG','CA','KY','CL','CO','CR','CU','CW','DM','DO','EC','SV','FK','GF','GL','GD','GP','GT','GY','HT','HN','JM','MQ','MX','MS','NI','PA','PY','PE','PR','BL','KN','LC','MF','PM','VC','SR','TT','TC','US','UY','VI'],
  asia: ['AF','AM','AZ','BH','BD','BT','BN','KH','CN','GE','HK','IN','ID','IR','IQ','IL','JP','JO','KZ','KW','KG','LA','LB','MO','MY','MV','MN','MM','NP','KP','OM','PK','PS','PH','QA','SA','SG','KR','LK','SY','TW','TJ','TH','TL','TR','TM','AE','UZ','VN','YE'],
  oceania: ['AS','AU','CK','FJ','PF','GU','KI','MH','FM','NR','NC','NZ','NU','NF','MP','PW','PG','PN','WS','SB','TK','TO','TV','VU','WF'],
  antarctica: ['AQ','BV','GS','TF','HM'],
};

const CONTINENT_BY_COUNTRY: Record<string, ContinentId> = {};
(Object.entries(CONTINENT_COUNTRIES) as [ContinentId, string[]][]).forEach(([cont, codes]) => {
  codes.forEach((c) => { CONTINENT_BY_COUNTRY[c] = cont; });
});

function spotContinent(s: Spot): string {
  if (s.euskal_herria) return 'europe';
  return CONTINENT_BY_COUNTRY[s.country_code] ?? '';
}

function continentName(id: string, locale: ContinentLocale): string {
  const c = CONTINENTS_LIST.find((x) => x.id === id);
  return c ? (c.name[locale] ?? c.name.en) : id;
}

function rankBadgeClass(rank: number): string {
  if (rank === 1) return 'bg-gradient-to-br from-amber-400 to-amber-600 text-white';
  if (rank === 2) return 'bg-gradient-to-br from-slate-300 to-slate-500 text-white';
  if (rank === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-white';
  return 'bg-forest-100 dark:bg-slate2-800 text-forest-700 dark:text-sand-300';
}

export function RankingsView({ refreshKey }: { refreshKey?: number }) {
  const { t, lang, setTab, setFocusedSpotId, setFocusedAreaBounds, rankingsFilter, clearRankingsFilter, isAuthenticated, setAuthOpen, spotsRefreshKey, visitedSpotIds, savedSpotIds, toggleVisited, toggleSaved, userReviews, openLightbox } = useApp();
  const { spots, loading } = useSpots(refreshKey ?? spotsRefreshKey);
  const [ratingSpot, setRatingSpot] = useState<Spot | null>(null);
  const [loadingPhotosId, setLoadingPhotosId] = useState<string | null>(null);

  const visitedIds = visitedSpotIds;
  const savedIds = useMemo(() => new Set(savedSpotIds), [savedSpotIds]);

  const isEus = lang === 'EUS';
  const locale = (LANG_KEY[lang] ?? 'en') as ContinentLocale;

  const [continent, setContinent] = useState<string>('all');
  const [country, setCountry] = useState<string>('all');
  const [province, setProvince] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Category>('all');
  const [visibleCount, setVisibleCount] = useState(15);
  const listTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rankingsFilter) return;
    const rawC = (rankingsFilter as { continent?: string }).continent?.trim().toLowerCase();
    if (!rawC) {
      setContinent('all');
    } else if (rawC === 'north america' || rawC === 'south america') {
      setContinent('americas');
    } else {
      setContinent(rawC);
    }
    setCountry(rankingsFilter.country || 'all');
    setProvince(rankingsFilter.province || 'all');
    clearRankingsFilter();
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [rankingsFilter, clearRankingsFilter]);

  const availableCountries = useMemo(() => {
    const set = new Map<string, string>();
    spots.forEach((s) => {
      if (continent !== 'all' && spotContinent(s) !== continent) return;
      if (isEus && s.euskal_herria) return;
      set.set(s.country_code, s.country);
    });
    const arr = Array.from(set, ([code, name]) => ({ code, name }));
    arr.sort((a, b) => a.name.localeCompare(b.name));
    return arr;
  }, [spots, continent, isEus]);

  const availableProvinces = useMemo(() => {
    if (country === 'all') return [];
    const set = new Set<string>();
    spots.forEach((s) => {
      if (continent !== 'all' && spotContinent(s) !== continent) return;
      const matchesCountry = country === 'all'
        || (country === 'EUS' && s.euskal_herria)
        || (s.country_code === country && !(isEus && s.euskal_herria));
      if (!matchesCountry) return;
      const provs = s.provinces && s.provinces.length > 0
        ? s.provinces
        : (s.province ? [s.province] : []);
      provs.forEach((p) => set.add(p));
    });
    return Array.from(set).sort();
  }, [spots, country, continent, isEus]);

  const rankedSpots = useMemo(() => {
    const byContinent = (s: Spot) => continent === 'all' || spotContinent(s) === continent;
    const byCat = (s: Spot) => categoryFilter === 'all' || s.category === categoryFilter;
    const byCountry = (s: Spot) => {
      if (country === 'all') return true;
      if (country === 'EUS') return !!s.euskal_herria;
      return s.country_code === country && !(isEus && s.euskal_herria);
    };
    const byProvince = (s: Spot) => {
      if (province === 'all') return true;
      const provs = s.provinces && s.provinces.length > 0
        ? s.provinces
        : (s.province ? [s.province] : []);
      return provs.some((p) => norm(p) === norm(province));
    };
    return spots
      .filter((s) => byContinent(s) && byCat(s) && byCountry(s) && byProvince(s))
      .sort((a, b) => getSpotScore(b).sortScore - getSpotScore(a).sortScore);
  }, [spots, continent, country, province, categoryFilter, isEus, spotsRefreshKey]);

  useEffect(() => {
    setVisibleCount(15);
  }, [continent, country, province, categoryFilter]);

  const handleViewOnMap = () => {
    if (rankedSpots.length === 0) return;
    if (rankedSpots.length === 1) {
      setFocusedAreaBounds(null);
      setFocusedSpotId(rankedSpots[0].id);
    } else {
      const lats = rankedSpots.map((s) => s.latitude).filter(Number.isFinite);
      const lngs = rankedSpots.map((s) => s.longitude).filter(Number.isFinite);
      if (lats.length > 0 && lngs.length > 0) {
        setFocusedSpotId(null);
        setFocusedAreaBounds([
          [Math.min(...lats), Math.min(...lngs)],
          [Math.max(...lats), Math.max(...lngs)],
        ]);
      } else {
        setFocusedSpotId(rankedSpots[0].id);
      }
    }
    setTab('map');
  };

  const handleSpotClick = (spot: Spot) => {
    setFocusedSpotId(spot.id);
    setTab('map');
  };

  const openSpotPhotos = async (spot: SpotWithRelations) => {
    setLoadingPhotosId(spot.id);
    try {
      const photos = await fetchSpotGalleryPhotos(spot);
      if (photos.length > 0) {
        openLightbox(photos, spot, 0, { onViewSpot: handleSpotClick });
      } else {
        handleSpotClick(spot);
      }
    } finally {
      setLoadingPhotosId((cur) => (cur === spot.id ? null : cur));
    }
  };

 const LOCK_TEXT: Record<string, string> = {
    ES: 'Regístrate gratis para ver el Top completo y descubrir todos los rincones',
    EUS: 'Erregistratu doan sailkapen osoa ikusteko eta txoko guztiak ezagutzeko',
    EN: 'Sign up free to unlock the full ranking and discover all spots',
    FR: 'Inscrivez-vous gratuitement pour débloquer le classement complet',
    IT: 'Registrati gratis per sbloccare la classifica completa',
    DE: 'Kostenlos registrieren, um die gesamte Rangliste freizuschalten',
    PT: 'Regista-te grátis para veres o Top completo e descobrires todos os recantos',
  };

  const onContinentChange = (c: string) => { setContinent(c); setCountry('all'); setProvince('all'); };
  const onCountryChange = (c: string) => { setCountry(c); setProvince('all'); };

  const countryOptions = useMemo(() => {
    const base = availableCountries.map((c) => ({
      value: c.code,
      label: getLocalizedCountry({ country_code: c.code, country: c.name, euskal_herria: null } as Spot, lang).name,
    }));
    const options = isEus && (continent === 'all' || continent === 'europe')
      ? [{ value: 'EUS', label: t('euskalHerria') }, ...base]
      : base;
    return options.sort((a, b) => a.label.localeCompare(b.label, LANG_KEY[lang]));
  }, [availableCountries, isEus, lang, t, continent]);

  const showProvince = country !== 'all' && availableProvinces.length > 0;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
     <section className="mt-2.5 mb-2 sm:mt-6 sm:mb-5 animate-fadeIn">
        <h1 className="font-display text-2xl sm:text-4xl font-700 tracking-tight text-forest-800 dark:text-sand-100 flex items-center gap-2">
          <RankingNavIcon className="w-6 h-6 sm:w-7 sm:h-7 text-terracotta-500 shrink-0" />
          {t('rankings')}
        </h1>
        <p className="hidden sm:block mt-2 text-sm text-forest-700/70 dark:text-sand-300/70 max-w-2xl">{t('rankingsSubtitle')}</p>
      </section>

      {/* Mode switcher + filters */}
      <div className="sticky top-14 z-40 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 sm:py-3 mb-2.5 sm:mb-5 bg-sand-50/90 dark:bg-slate2-950/90 backdrop-blur-xl rounded-b-2xl border-b border-forest-100/60 dark:border-slate2-800/60">
        <div className="flex flex-col gap-2 sm:gap-2.5">
          <div className={`grid grid-cols-2 ${showProvince ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-1.5 sm:gap-2.5`}>
            <Dropdown
              label={isEus ? 'Kontinentea' : lang === 'EN' || lang === 'FR' ? 'Continent' : lang === 'DE' ? 'Kontinent' : 'Continente'}
              value={continent}
              allLabel={continentName('all', locale)}
              options={CONTINENTS_LIST.filter((c) => c.id !== 'all').map((c) => ({ value: c.id, label: continentName(c.id, locale) }))}
              onChange={onContinentChange}
            />
            <Dropdown
              label={t('country')}
              value={country}
              allLabel={t('countryAll')}
              options={countryOptions}
              onChange={onCountryChange}
            />
            {showProvince && (
              <Dropdown
                label={t('province')}
                value={province}
                allLabel={t('provinceAll')}
                options={availableProvinces.map((p) => ({ value: p, label: geoLabel(p, lang) }))}
                onChange={setProvince}
                className="col-span-2 sm:col-span-1"
              />
            )}
          </div>

          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
              {(['all', 'city', 'village', 'nature', 'heritage'] as const).map((c) => {
                const active = categoryFilter === c;
                return (
                  <button
                    key={c}
                    onClick={() => setCategoryFilter(c)}
                    className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-600 whitespace-nowrap shrink-0 transition-all ${
                      active
                        ? 'bg-forest-600 text-white shadow-soft'
                        : 'bg-white dark:bg-slate2-900 text-forest-700/70 dark:text-sand-300/70 border border-forest-100 dark:border-slate2-800 hover:border-terracotta-300'
                    }`}
                  >
                    <CategoryIcon category={c} variant={active ? 'mono' : 'duotone'} className="w-3.5 h-3.5" />
                    <span>{c === 'all' ? t('all') : c === 'city' ? t('cities') : c === 'village' ? t('villages') : c === 'heritage' ? t('heritage') : t('nature')}</span>
                  </button>
                );
              })}
            </div>
        </div>
      </div>

      <div ref={listTopRef} className="scroll-mt-44 flex items-center justify-between mb-2.5 sm:mb-4">
        <p className="text-xs sm:text-sm text-forest-700/70 dark:text-sand-300/70">
         {rankedSpots.length} {
            isEus ? 'leku' :
            lang === 'EN' ? 'places' :
            lang === 'FR' ? 'lieux' :
            lang === 'IT' ? 'luoghi' :
            lang === 'DE' ? 'Orte' :
            lang === 'PT' ? 'locais' :
            'lugares'
          }
        </p>
        <button
          onClick={handleViewOnMap}
          disabled={rankedSpots.length === 0}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl sm:rounded-2xl bg-forest-600 text-white text-xs sm:text-sm font-600 shadow-soft hover:bg-forest-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <MapIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          {t('viewOnMapShort')}
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 shimmer-bg animate-shimmer" />
          ))}
        </div>
      ) : rankedSpots.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <Navigation className="w-12 h-12 text-forest-300 dark:text-slate2-700 mb-3" />
          <p className="text-sm text-forest-700/60 dark:text-sand-300/60 max-w-md">{t('noRankedSpots')}</p>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rankedSpots.slice(0, visibleCount).map((s, idx) => {
            const cc = categoryColor(s.category);
            const spotIsEus = lang === 'EUS' && s.euskal_herria;
            const isVisited = visitedIds.has(s.id);
            const isSaved = savedIds.has(s.id);
            const rank = idx + 1;
            const spotScore = getSpotScore(s);
const starBreakdown = Math.round(spotScore.bayesianStars);
            const isLocked = !isAuthenticated && idx >= 3;
            return (
              <div
                key={s.id}
                onClick={() => isLocked ? setAuthOpen(true) : handleSpotClick(s)}
                className={`group relative flex gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate2-850 border cursor-pointer transition-all hover:shadow-soft overflow-visible ${
  isVisited
    ? 'border-[#0284C7]/50 dark:border-sky-400/40 ring-1 ring-[#0284C7]/25 dark:ring-sky-400/20 shadow-sm'
    : 'border-forest-100 dark:border-slate2-800 hover:border-forest-300 dark:hover:border-slate2-700'
}`}
              >
                <div className={`absolute -top-2.5 -left-2.5 z-20 grid place-items-center w-7 h-7 rounded-full text-xs font-bold shadow-md ring-2 ring-slate-900 ${rankBadgeClass(rank)}`}>
                  {rank === 1 ? '★' : `#${rank}`}
                </div>

                {/* Acciones rápidas (Quiero ir + Sello de visita) */}
                {!isLocked && (
                  <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm p-0.5 rounded-full border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                    {/* Botón rápido: Quiero ir */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isAuthenticated) { setAuthOpen(true); return; }
                        toggleSaved(s.id);
                      }}
                      title={isSaved ? (lang === 'EUS' ? 'Gordeetatik kendu' : 'Quitar de Quiero ir') : (lang === 'EUS' ? 'Joan nahi dut' : 'Quiero ir')}
                      className={`p-1 rounded-full transition-all ${
                        isSaved
                          ? 'hover:scale-110'
                          : 'opacity-70 hover:opacity-100 hover:scale-110'
                      }`}
                    >
                      <WishlistIcon className="w-4 h-4" checked={isSaved} />
                    </button>

                   {/* Botón rápido: He estado aquí (Sello oficial azul) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isAuthenticated) { setAuthOpen(true); return; }
                        const wasVisited = isVisited;
                        toggleVisited(s.id);
                        if (!wasVisited && !userReviews[s.id]) {
                          setRatingSpot(s);
                        }
                      }}
                      title={isVisited ? (lang === 'EUS' ? 'Hemen izan naiz (Markatuta)' : 'He estado aquí (Visitado)') : (lang === 'EUS' ? 'Hemen izan naiz' : 'He estado aquí')}
                      className={`p-1 rounded-full transition-all ${
                        isVisited
                          ? 'hover:scale-110'
                          : 'opacity-50 hover:opacity-100 hover:scale-110'
                      }`}
                    >
                      <ConqueredIcon className="w-4 h-4" checked={isVisited} />
                    </button>

                    {/* Botón rápido: Valorar / Re-valorar */}
                    {(() => {
                      const isReviewed = Boolean(userReviews[s.id]);
                      return (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isAuthenticated) { setAuthOpen(true); return; }
                            setRatingSpot(s);
                          }}
                          title={
                            isReviewed
                              ? (lang === 'EUS' ? 'Lekua baloratuta (aldatu)' : lang === 'PT' ? 'Local avaliado (alterar)' : 'Lugar valorado (modificar)')
                              : (lang === 'EUS' ? 'Baloratu leku hau' : lang === 'PT' ? 'Avaliar este local' : 'Valorar este lugar')
                          }
                          className={`p-1 rounded-full transition-all ${
                            isReviewed
                              ? 'text-amber-400 hover:scale-110 hover:bg-amber-400/10'
                              : 'text-slate-400 hover:text-amber-400 hover:bg-amber-400/10 opacity-50 hover:opacity-100 hover:scale-110'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${isReviewed ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                      );
                    })()}
                  </div>
                )}

                {s.cover_photo && !isLocked ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openSpotPhotos(s);
                    }}
                    title={lang === 'EUS' ? 'Ikusi tokiko argazkiak' : lang === 'EN' ? 'View place photos' : lang === 'PT' ? 'Ver fotos do local' : 'Ver fotos del lugar'}
                    className="group/thumb relative w-[72px] h-[72px] sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden bg-forest-100 dark:bg-slate2-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest-500"
                  >
                    <ProtectedPhoto src={s.cover_photo.image_url} alt={s.name} loading="lazy" className="object-cover transition-transform duration-300 group-hover/thumb:scale-110" />
                    <span className="absolute bottom-1.5 right-1.5 z-10 grid place-items-center w-5 h-5 rounded-md bg-black/55 backdrop-blur-sm text-white/95 opacity-85 group-hover/thumb:opacity-100 group-hover/thumb:bg-forest-600 transition-all">
                      {loadingPhotosId === s.id ? (
                        <span className="w-2.5 h-2.5 rounded-full border border-white/40 border-t-white animate-spin" />
                      ) : (
                        <Camera className="w-3 h-3" />
                      )}
                    </span>
                  </button>
                ) : (
                  <div className={`relative w-[72px] h-[72px] sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden bg-forest-100 dark:bg-slate2-800 ${isLocked ? 'filter blur-[3px] opacity-50 select-none pointer-events-none' : ''}`}>
                    {s.cover_photo ? (
                      <ProtectedPhoto src={s.cover_photo.image_url} alt={s.name} loading="lazy" className="object-cover" />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-forest-300">
                        <MapPin className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                )}

                <div className={`flex-1 min-w-0 ${isLocked ? 'filter blur-[3px] opacity-50 select-none pointer-events-none' : ''}`}>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-600 ${cc.bg} ${cc.text} ring-1 ${cc.ring}`}>
                      <CategoryIcon category={s.category} className="w-3 h-3" />
                      <span>{t(s.category === 'city' ? 'cities' : s.category === 'village' ? 'villages' : s.category === 'heritage' ? 'heritage' : 'nature')}</span>
                    </span>
                  </div>

                  <h3 className="font-600 text-sm text-forest-800 dark:text-sand-100 truncate mt-1">
                    {spotIsEus ? basqueName(s.id, s.name) : s.name}
                  </h3>

                  <div className="mt-0.5">
                    <PlaceBreadcrumb spot={s} />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${n <= starBreakdown ? 'fill-terracotta-500 text-terracotta-500' : 'text-forest-200 dark:text-slate2-700'}`}
                        />
                      ))}
                    </div>
                   <span className="inline-flex items-baseline gap-0.5 px-1.5 py-0.5 rounded-md bg-terracotta-500/10 dark:bg-terracotta-400/15 text-[11px] font-700 text-terracotta-700 dark:text-terracotta-300">
  {spotScore.displayScore !== null ? (
    <>
      <span>{spotScore.displayScore}</span>
      <span className="text-[9px] font-600 opacity-65">/100</span>
    </>
  ) : (
    <span>—</span>
  )}
</span>
<span className="text-[11px] text-forest-700/40 dark:text-sand-300/40">· {spotScore.reviewsCount} {
                      isEus ? 'balorazio' :
                      lang === 'EN' ? 'ratings' :
                      lang === 'FR' ? 'évaluations' :
                      lang === 'IT' ? 'valutazioni' :
                      lang === 'DE' ? 'Bewertungen' :
                      lang === 'PT' ? 'avaliações' :
                      'valoraciones'
                    }</span>
                  </div>
                </div>

                {isLocked && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[2px] text-center">
                    <Lock className="w-7 h-7 text-amber-400 mb-2" />
                    <p className="text-xs font-600 text-white leading-snug max-w-[16rem]">{LOCK_TEXT[lang] ?? LOCK_TEXT.ES}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {rankedSpots.length > visibleCount && (
      <div className="flex justify-center">
        <button
          onClick={() => setVisibleCount((c) => c + 15)}
          className="px-6 py-3 my-8 mx-auto rounded-full bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-sm font-semibold shadow-lg flex items-center gap-2 transition-all"
        >
          ▾ {t('loadMore')} ({visibleCount} / {rankedSpots.length})
        </button>
      </div>
    )}
    </>
  )}

  {/* Modal de valoración rápida sin entrar a la ficha */}
  {ratingSpot && (
    <QuickRateModal spot={ratingSpot} onClose={() => setRatingSpot(null)} />
  )}
</div>
);
}

// ---------------------------------------------------------------------------
// Dropdown
// ---------------------------------------------------------------------------
interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  label: string;
  value: string;
  allLabel: string;
  options: DropdownOption[];
  onChange: (v: string) => void;
  className?: string;
}

function Dropdown({ label, value, allLabel, options, onChange, className = '' }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = value === 'all' ? null : options.find((o) => o.value === value) ?? null;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const select = (v: string) => { onChange(v); setOpen(false); };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <span className="hidden sm:inline text-[10px] uppercase tracking-wider font-600 text-forest-700/60 dark:text-sand-300/60">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 sm:mt-1 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 text-xs sm:text-sm text-forest-800 dark:text-sand-100 font-600 focus:outline-none focus:border-forest-400 cursor-pointer hover:border-forest-300 transition-colors"
      >
        <span className="truncate">{current ? current.label : allLabel}</span>
        <ChevronDown className={`w-4 h-4 text-forest-600/60 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 mt-1 z-50 max-h-64 overflow-y-auto rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 shadow-lift animate-popIn origin-top">
          <button
            onClick={() => select('all')}
            className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors ${
              value === 'all' ? 'bg-forest-50 dark:bg-slate2-800 text-forest-800 dark:text-sand-100 font-600' : 'text-forest-700/80 dark:text-sand-300/80 hover:bg-forest-50/60 dark:hover:bg-slate2-800/60'
            }`}
          >
            <span className="flex-1 truncate">{allLabel}</span>
            {value === 'all' && <Check className="w-3.5 h-3.5 text-forest-600 shrink-0" />}
          </button>
          {options.map((o) => (
            <button
              key={o.value}
              onClick={() => select(o.value)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors ${
                value === o.value ? 'bg-forest-50 dark:bg-slate2-800 text-forest-800 dark:text-sand-100 font-600' : 'text-forest-700/80 dark:text-sand-300/80 hover:bg-forest-50/60 dark:hover:bg-slate2-800/60'
              }`}
            >
              <span className="flex-1 truncate">{o.label}</span>
              {value === o.value && <Check className="w-3.5 h-3.5 text-forest-600 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
