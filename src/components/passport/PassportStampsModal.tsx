import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Stamp, MapPin } from 'lucide-react';
import type { LangCode, Spot } from '@/lib/types';
import type { ConquestRow, ConquestSnapshot } from '@/lib/passport-conquest';
import type { ContinentId } from '@/lib/world-countries';
import { useApp } from '@/lib/app-context';
import { supabase } from '@/lib/supabase';
import { FlagIcon } from '../FlagIcon';
import { Ikurrina } from '../Ikurrina';
import { AlbumBookPager } from './AlbumBookPager';

interface PassportStampsModalProps {
  lang: LangCode;
  snapshot: ConquestSnapshot;
  visitedSpots: Spot[];
  onExplore: () => void;
  onClose: () => void;
}

const EH_TERRITORIES = ['Bizkaia', 'Gipuzkoa', 'Araba', 'Nafarroa', 'Lapurdi', 'Behe Nafarroa', 'Zuberoa'];

const CONTINENT_IDS: ContinentId[] = ['europe', 'americas', 'asia', 'africa', 'oceania', 'antarctica'];

const STAMP_EXTS = ['webp', 'jpg'] as const;
const SUPABASE_STAMPS_PUBLIC_URL = 'https://rbleiikyergtuxqldxfh.supabase.co/storage/v1/object/public/stamps';

const COPY: Record<LangCode, {
  title: string;
  worldScope: string;
  scopeProgress: (scope: string, got: number, total: number) => string;
  tabStamped: string;
  tabAll: string;
  emptyStamped: string;
  emptyFiltered: string;
  exploreBtn: string;
  ehTitle: string;
  allContinents: string;
  continents: Record<ContinentId, string>;
}> = {
  ES: {
    title: 'Libreta de Sellos',
    worldScope: 'Todo el mundo',
    scopeProgress: (scope, g, t) => `${scope}: ${g} de ${t} países sellados`,
    tabStamped: 'Sellados',
    tabAll: 'Todos',
    emptyStamped: 'Visita tu primer lugar en el mapa para conseguir tu primer sello oficial.',
    emptyFiltered: 'No hay países en este filtro todavía.',
    exploreBtn: 'Explorar el mapa',
    ehTitle: 'Territorios de Euskal Herria',
    allContinents: 'Todos',
    continents: { europe: 'Europa', americas: 'América', asia: 'Asia', africa: 'África', oceania: 'Oceanía', antarctica: 'Antártida' },
  },
  EUS: {
    title: 'Zigilu Liburuxka',
    worldScope: 'Mundu osoa',
    scopeProgress: (scope, g, t) => `${scope}: ${t} herrialdetatik ${g} zigilatuta`,
    tabStamped: 'Zigilatuak',
    tabAll: 'Guztiak',
    emptyStamped: 'Markatu zure lehen lekua mapan pasaporteko lehen zigilua lortzeko.',
    emptyFiltered: 'Ez dago herrialderik iragazki honetan oraindik.',
    exploreBtn: 'Mapa esploratu',
    ehTitle: 'Euskal Herriko lurraldeak',
    allContinents: 'Guztiak',
    continents: { europe: 'Europa', americas: 'Amerika', asia: 'Asia', africa: 'Afrika', oceania: 'Ozeania', antarctica: 'Antartika' },
  },
  EN: {
    title: 'Passport Stamps',
    worldScope: 'Worldwide',
    scopeProgress: (scope, g, t) => `${scope}: ${g} of ${t} countries stamped`,
    tabStamped: 'Stamped',
    tabAll: 'All',
    emptyStamped: 'Visit your first spot on the map to earn your first passport stamp.',
    emptyFiltered: 'No countries match this filter yet.',
    exploreBtn: 'Explore the map',
    ehTitle: 'Territories of Euskal Herria',
    allContinents: 'All',
    continents: { europe: 'Europe', americas: 'Americas', asia: 'Asia', africa: 'Africa', oceania: 'Oceania', antarctica: 'Antarctica' },
  },
  PT: {
    title: 'Caderneta de Carimbos',
    worldScope: 'Todo o mundo',
    scopeProgress: (scope, g, t) => `${scope}: ${g} de ${t} países carimbados`,
    tabStamped: 'Carimbados',
    tabAll: 'Todos',
    emptyStamped: 'Visita o teu primeiro local no mapa para ganhar o primeiro carimbo.',
    emptyFiltered: 'Ainda não há países neste filtro.',
    exploreBtn: 'Explorar o mapa',
    ehTitle: 'Territórios de Euskal Herria',
    allContinents: 'Todos',
    continents: { europe: 'Europa', americas: 'América', asia: 'Ásia', africa: 'África', oceania: 'Oceânia', antarctica: 'Antártida' },
  },
  FR: {
    title: 'Carnet de Tampons',
    worldScope: 'Monde entier',
    scopeProgress: (scope, g, t) => `${scope} : ${g} pays tamponnés sur ${t}`,
    tabStamped: 'Tamponnés',
    tabAll: 'Tous',
    emptyStamped: 'Visite ton premier lieu sur la carte pour obtenir ton premier tampon.',
    emptyFiltered: 'Aucun pays dans ce filtre pour le moment.',
    exploreBtn: 'Explorer la carte',
    ehTitle: 'Territoires d’Euskal Herria',
    allContinents: 'Tous',
    continents: { europe: 'Europe', americas: 'Amériques', asia: 'Asie', africa: 'Afrique', oceania: 'Océanie', antarctica: 'Antarctique' },
  },
  DE: {
    title: 'Stempelheft',
    worldScope: 'Weltweit',
    scopeProgress: (scope, g, t) => `${scope}: ${g} von ${t} Ländern abgestempelt`,
    tabStamped: 'Gestempelt',
    tabAll: 'Alle',
    emptyStamped: 'Besuche deinen ersten Ort auf der Karte, um den ersten Stempel zu erhalten.',
    emptyFiltered: 'Noch keine Länder in diesem Filter.',
    exploreBtn: 'Karte entdecken',
    ehTitle: 'Gebiete von Euskal Herria',
    allContinents: 'Alle',
    continents: { europe: 'Europa', americas: 'Amerika', asia: 'Asien', africa: 'Afrika', oceania: 'Ozeanien', antarctica: 'Antarktis' },
  },
  IT: {
    title: 'Libretto dei Timbri',
    worldScope: 'Tutto il mondo',
    scopeProgress: (scope, g, t) => `${scope}: ${g} su ${t} paesi timbrati`,
    tabStamped: 'Timbrati',
    tabAll: 'Tutti',
    emptyStamped: 'Visita il tuo primo luogo sulla mappa per ottenere il primo timbro.',
    emptyFiltered: 'Nessun paese in questo filtro al momento.',
    exploreBtn: 'Esplora la mappa',
    ehTitle: 'Territori di Euskal Herria',
    allContinents: 'Tutti',
    continents: { europe: 'Europa', americas: 'Americhe', asia: 'Asia', africa: 'Africa', oceania: 'Oceania', antarctica: 'Antartide' },
  },
};

const FALLBACK_INK: Record<ContinentId, { fill: string; accent: string }> = {
  europe: { fill: 'text-sky-100 dark:text-sky-950/70', accent: 'text-sky-700 dark:text-sky-300' },
  americas: { fill: 'text-rose-100 dark:text-rose-950/70', accent: 'text-rose-700 dark:text-rose-300' },
  oceania: { fill: 'text-teal-100 dark:text-teal-950/70', accent: 'text-teal-700 dark:text-teal-300' },
  asia: { fill: 'text-amber-100 dark:text-amber-950/70', accent: 'text-amber-800 dark:text-amber-300' },
  africa: { fill: 'text-emerald-100 dark:text-emerald-950/70', accent: 'text-emerald-700 dark:text-emerald-300' },
  antarctica: { fill: 'text-indigo-100 dark:text-indigo-950/70', accent: 'text-indigo-700 dark:text-indigo-300' },
};

const STAMP_SILHOUETTE_PATH = (() => {
  const parts: string[] = ['M 0 0'];
  for (let x = 0; x < 120; x += 12) {
    parts.push(`L ${x + 3} 0 A 3 3 0 0 0 ${x + 9} 0 L ${x + 12} 0`);
  }
  for (let y = 0; y < 180; y += 12) {
    parts.push(`L 120 ${y + 3} A 3 3 0 0 0 120 ${y + 9} L 120 ${y + 12}`);
  }
  for (let x = 120; x > 0; x -= 12) {
    parts.push(`L ${x - 3} 180 A 3 3 0 0 0 ${x - 9} 180 L ${x - 12} 180`);
  }
  for (let y = 180; y > 0; y -= 12) {
    parts.push(`L 0 ${y - 3} A 3 3 0 0 0 0 ${y - 9} L 0 ${y - 12}`);
  }
  parts.push('Z');
  return parts.join(' ');
})();

function StampSilhouetteSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 180"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={className}
    >
      <path d={STAMP_SILHOUETTE_PATH} fill="currentColor" />
    </svg>
  );
}

interface StampAlbumItemProps {
  row: ConquestRow;
  onClick: () => void;
}

function StampAlbumItem({ row, onClick }: StampAlbumItemProps) {
  const [extIndex, setExtIndex] = useState(0);
  const [ghostLoaded, setGhostLoaded] = useState(false);

  useEffect(() => {
    setExtIndex(0);
    setGhostLoaded(false);
  }, [row.id]);

  if (!row.visited) {
    const ghostFile = `${row.id.toLowerCase()}.webp`;
    const ghostSrc = supabase
      ? supabase.storage.from('stamps').getPublicUrl(ghostFile).data.publicUrl
      : `${SUPABASE_STAMPS_PUBLIC_URL}/${ghostFile}`;

    return (
      <button
        type="button"
        onClick={onClick}
        className="group flex flex-col items-center text-center select-none cursor-pointer transition-transform hover:scale-[1.03] active:scale-95"
      >
        <div className="relative w-32 sm:w-36 aspect-[2/3] p-[3px]">
          <StampSilhouetteSvg className="w-full h-full text-[#d6d8de]/75 dark:text-slate-300/20 drop-shadow-sm" />
          <img
            src={ghostSrc}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            onLoad={() => setGhostLoaded(true)}
            onError={() => setGhostLoaded(false)}
            className={`pointer-events-none absolute inset-0 w-full h-full object-contain grayscale contrast-75 blur-[2px] transition-opacity duration-300 ${
              ghostLoaded ? 'opacity-25 group-hover:opacity-35' : 'opacity-0'
            }`}
          />
        </div>
        <div className="mt-2 flex items-center justify-center gap-1.5 max-w-full px-1 opacity-60 group-hover:opacity-90 transition-opacity">
          <FlagIcon code={row.id} isEH={row.ikurrina} className="w-4 h-3 shrink-0 grayscale" />
          <span className="text-xs font-600 text-forest-800 dark:text-sand-300 truncate">
            {row.name}
          </span>
        </div>
      </button>
    );
  }

  const showFallback = extIndex >= STAMP_EXTS.length;
  const fileName = !showFallback ? `${row.id.toLowerCase()}.${STAMP_EXTS[extIndex]}` : '';
  const stampSrc = !showFallback
    ? (supabase
        ? supabase.storage.from('stamps').getPublicUrl(fileName).data.publicUrl
        : `${SUPABASE_STAMPS_PUBLIC_URL}/${fileName}`)
    : '';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center text-center select-none cursor-pointer transition-transform hover:scale-105 hover:-translate-y-0.5 active:scale-95"
    >
      <div className="relative w-32 sm:w-36 aspect-[2/3]">
        {!showFallback ? (
          <img
            src={stampSrc}
            alt={row.name}
            loading="lazy"
            onError={() => setExtIndex((prev) => prev + 1)}
            className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)]"
          />
        ) : (
          <div className="relative w-full h-full p-[3px] flex items-center justify-center">
            <StampSilhouetteSvg
              className={`w-full h-full ${FALLBACK_INK[row.continent].fill} drop-shadow-[0_4px_10px_rgba(0,0,0,0.2)]`}
            />
            <div className={`absolute inset-3.5 border border-dashed border-current/35 flex flex-col items-center justify-center gap-1.5 ${FALLBACK_INK[row.continent].accent}`}>
              <span className="text-[8px] font-800 tracking-[0.2em] uppercase opacity-70">
                EZETUZ
              </span>
              <FlagIcon code={row.id} isEH={row.ikurrina} className="w-7 h-5 shadow-sm" />
              <span className="font-mono text-lg font-800 tracking-wider leading-none">
                {row.id}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-2 flex items-center justify-center gap-1.5 max-w-full px-1">
        <FlagIcon code={row.id} isEH={row.ikurrina} className="w-4 h-3 shrink-0 shadow-sm" />
        <span className="text-xs sm:text-[13px] font-700 text-forest-900 dark:text-sand-100 truncate">
          {row.name}
        </span>
      </div>
    </button>
  );
}

export function PassportStampsModal({ lang, snapshot, visitedSpots, onExplore, onClose }: PassportStampsModalProps) {
  const c = COPY[lang] ?? COPY.ES;
  const { navigateToRankings } = useApp();
  const [tab, setTab] = useState<'stamped' | 'all'>('stamped');
  const [continentFilter, setContinentFilter] = useState<'all' | ContinentId>('all');

  const openCountryInRankings = (row: ConquestRow) => {
    onClose();
    navigateToRankings({
      continent: row.continent,
      country: row.id === 'EH' ? 'EUS' : row.id,
      province: 'all',
    });
  };

  const openEhProvinceInRankings = (prov: string) => {
    onClose();
    navigateToRankings({
      continent: 'europe',
      country: 'EUS',
      province: prov,
    });
  };

  const availableContinents = useMemo(
    () => CONTINENT_IDS.filter((cid) => snapshot.countries.some((r) => r.continent === cid)),
    [snapshot.countries],
  );

  const bookScopes = useMemo<('all' | ContinentId)[]>(
    () => ['all', ...availableContinents],
    [availableContinents],
  );

  const bookPage = Math.max(0, bookScopes.indexOf(continentFilter));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') {
        const nextIdx = Math.min(bookScopes.length - 1, bookPage + 1);
        setContinentFilter(bookScopes[nextIdx] ?? 'all');
      } else if (e.key === 'ArrowLeft') {
        const prevIdx = Math.max(0, bookPage - 1);
        setContinentFilter(bookScopes[prevIdx] ?? 'all');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, bookPage, bookScopes]);

  const visitedEHSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of visitedSpots) {
      if (s.euskal_herria) set.add(s.euskal_herria.toLowerCase());
    }
    return set;
  }, [visitedSpots]);

  const continentCountries = useMemo(
    () => (continentFilter === 'all'
      ? snapshot.countries
      : snapshot.countries.filter((r) => r.continent === continentFilter)),
    [snapshot.countries, continentFilter],
  );

  const continentVisitedCount = useMemo(
    () => continentCountries.filter((r) => r.visited).length,
    [continentCountries],
  );

  const activeTotal = continentCountries.length;
  const activePct = activeTotal > 0 ? ((continentVisitedCount / activeTotal) * 100).toFixed(1) : '0.0';
  const activePctLabel = lang === 'EUS' ? `% ${activePct}` : `${activePct}%`;
  const activeScopeName = continentFilter === 'all' ? c.worldScope : c.continents[continentFilter];

  const rows = useMemo<ConquestRow[]>(() => {
    if (tab === 'stamped') return continentCountries.filter((r) => r.visited);
    return continentCountries;
  }, [continentCountries, tab]);

  const ehRow = snapshot.countries.find((r) => r.id === 'EH');

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] grid place-items-center p-3 sm:p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={c.title}
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-[#fbf7ec] dark:bg-slate2-900 border-2 border-amber-200/80 dark:border-slate2-700 shadow-2xl overflow-hidden animate-popIn"
      >
        <div className="shrink-0 bg-gradient-to-r from-[#0f2942] via-[#133b5c] to-[#0284C7] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-white/15 border border-white/25 shrink-0">
              <Stamp className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-700 leading-tight truncate">{c.title}</h2>
              <p className="text-xs text-white/85 truncate">{c.scopeProgress(activeScopeName, continentVisitedCount, activeTotal)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3 py-1 rounded-xl bg-white/15 border border-white/25 backdrop-blur-sm text-center">
              <span className="font-display text-base sm:text-lg font-800 tracking-tight leading-none">
                {activePctLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid place-items-center w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="shrink-0 px-5 pt-3 pb-2.5 border-b border-amber-200/60 dark:border-slate2-800 space-y-2.5 bg-[#f7f1e1] dark:bg-slate2-950/50">
          <div className="p-2.5 rounded-2xl bg-white/80 dark:bg-slate2-900/90 border border-amber-200/70 dark:border-slate2-800">
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              <span className="font-700 text-forest-800 dark:text-sand-100 truncate">
                {activeScopeName} · <span className="font-600 text-forest-700/70 dark:text-sand-300/70">{continentVisitedCount} / {activeTotal}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#0284C7]/15 text-[#0284C7] dark:text-sky-300 font-800 text-[11px] shrink-0">
                {activePctLabel}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-amber-100 dark:bg-slate2-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0f2942] via-[#0284C7] to-emerald-500 transition-all duration-500"
                style={{ width: `${continentVisitedCount === 0 ? 0 : Math.min(100, Math.max(2, Number(activePct)))}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['stamped', `${c.tabStamped} (${continentVisitedCount})`],
              ['all', `${c.tabAll} (${activeTotal})`],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-full text-xs font-700 transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-[#0f2942] dark:bg-[#0284C7] text-white shadow-sm'
                    : 'text-forest-800/70 dark:text-sand-300/70 hover:bg-amber-200/40 dark:hover:bg-slate2-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setContinentFilter('all')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-600 whitespace-nowrap transition-colors cursor-pointer border ${
                continentFilter === 'all'
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200'
                  : 'bg-white/60 dark:bg-slate2-900 border-amber-200/70 dark:border-slate2-700 text-forest-800/70 dark:text-sand-300/70 hover:bg-white'
              }`}
            >
              {c.allContinents}
            </button>
            {availableContinents.map((cid) => {
              const totalInCont = snapshot.countries.filter((r) => r.continent === cid).length;
              const gotInCont = snapshot.countries.filter((r) => r.continent === cid && r.visited).length;
              const active = continentFilter === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setContinentFilter(cid)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-600 whitespace-nowrap transition-colors cursor-pointer border ${
                    active
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200'
                      : 'bg-white/60 dark:bg-slate2-900 border-amber-200/70 dark:border-slate2-700 text-forest-800/70 dark:text-sand-300/70 hover:bg-white'
                  }`}
                >
                  {c.continents[cid]} ({gotInCont}/{totalInCont})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {ehRow && ehRow.visited && (continentFilter === 'all' || continentFilter === 'europe') && (
            <div className="p-3 rounded-2xl bg-white/85 dark:bg-slate2-850 border border-emerald-300/80 dark:border-emerald-800/50">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-xs font-700 text-forest-800 dark:text-sand-100">
                  <Ikurrina className="w-5 h-3.5" />
                  <span>{c.ehTitle}</span>
                </div>
                <span className="text-[11px] font-700 text-emerald-700 dark:text-emerald-300">
                  {visitedEHSet.size} / 7
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EH_TERRITORIES.map((prov) => {
                  const ok = visitedEHSet.has(prov.toLowerCase());
                  return (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => openEhProvinceInRankings(prov)}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-600 border transition-transform hover:scale-105 cursor-pointer ${
                        ok
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate2-800 border-slate-200 dark:border-slate2-700 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      {ok ? '✓ ' : ''}{prov}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <AlbumBookPager
            page={bookPage}
            totalPages={bookScopes.length}
            pageLabel={continentFilter === 'all' ? c.allContinents : c.continents[continentFilter]}
            onPageChange={(idx) => setContinentFilter(bookScopes[idx] ?? 'all')}
            lang={lang}
          >
            {rows.length === 0 ? (
              <div className="py-10 text-center space-y-4">
                <p className="text-sm text-forest-800/70 dark:text-sand-300/70 max-w-xs mx-auto leading-relaxed">
                  {snapshot.countriesVisited === 0 ? c.emptyStamped : c.emptyFiltered}
                </p>
                <button
                  type="button"
                  onClick={() => { onClose(); onExplore(); }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0284C7] text-white text-sm font-700 shadow-soft hover:bg-sky-700 transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{c.exploreBtn}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-6">
                {rows.map((row) => (
                  <StampAlbumItem
                    key={row.id}
                    row={row}
                    onClick={() => openCountryInRankings(row)}
                  />
                ))}
              </div>
            )}
          </AlbumBookPager>
        </div>
      </div>
    </div>,
    document.body,
  );
}