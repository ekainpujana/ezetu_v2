import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Stamp, MapPin, Lock } from 'lucide-react';
import type { LangCode, Spot } from '@/lib/types';
import type { ConquestRow, ConquestSnapshot } from '@/lib/passport-conquest';
import type { ContinentId } from '@/lib/world-countries';
import { useApp } from '@/lib/app-context';
import { FlagIcon } from '../FlagIcon';
import { Ikurrina } from '../Ikurrina';

interface PassportStampsModalProps {
  lang: LangCode;
  snapshot: ConquestSnapshot;
  visitedSpots: Spot[];
  onExplore: () => void;
  onClose: () => void;
}

const EH_TERRITORIES = ['Bizkaia', 'Gipuzkoa', 'Araba', 'Nafarroa', 'Lapurdi', 'Behe Nafarroa', 'Zuberoa'];

const CONTINENT_IDS: ContinentId[] = ['europe', 'americas', 'asia', 'africa', 'oceania', 'antarctica'];

const COPY: Record<LangCode, {
  title: string;
  worldScope: string;
  scopeProgress: (scope: string, got: number, total: number) => string;
  tabStamped: string;
  tabAll: string;
  tabPending: string;
  placesCount: (n: number) => string;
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
    tabPending: 'Por sellar',
    placesCount: (n) => (n === 1 ? '1 rincón' : `${n} rincones`),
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
    tabPending: 'Falta direnak',
    placesCount: (n) => `${n} leku`,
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
    tabPending: 'Pending',
    placesCount: (n) => (n === 1 ? '1 spot' : `${n} spots`),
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
    tabPending: 'Por carimbar',
    placesCount: (n) => (n === 1 ? '1 recanto' : `${n} recantos`),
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
    tabPending: 'À tamponner',
    placesCount: (n) => (n === 1 ? '1 lieu' : `${n} lieux`),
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
    tabPending: 'Offen',
    placesCount: (n) => (n === 1 ? '1 Ort' : `${n} Orte`),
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
    tabPending: 'Da timbrare',
    placesCount: (n) => (n === 1 ? '1 luogo' : `${n} luoghi`),
    emptyStamped: 'Visita il tuo primo luogo sulla mappa per ottenere il primo timbro.',
    emptyFiltered: 'Nessun paese in questo filtro al momento.',
    exploreBtn: 'Esplora la mappa',
    ehTitle: 'Territori di Euskal Herria',
    allContinents: 'Tutti',
    continents: { europe: 'Europa', americas: 'Americhe', asia: 'Asia', africa: 'Africa', oceania: 'Oceania', antarctica: 'Antartide' },
  },
};

const INK_PALETTE: Record<ContinentId, { border: string; text: string; bg: string; shape: 'rect' | 'circle' | 'hex' }> = {
  europe: {
    border: 'border-[#1d4ed8]/80 dark:border-sky-400/80',
    text: 'text-[#1e40af] dark:text-sky-300',
    bg: 'bg-sky-50/60 dark:bg-sky-950/25',
    shape: 'rect',
  },
  americas: {
    border: 'border-[#b91c1c]/75 dark:border-rose-400/75',
    text: 'text-[#991b1b] dark:text-rose-300',
    bg: 'bg-rose-50/50 dark:bg-rose-950/25',
    shape: 'circle',
  },
  oceania: {
    border: 'border-[#0f766e]/80 dark:border-teal-400/80',
    text: 'text-[#115e59] dark:text-teal-300',
    bg: 'bg-teal-50/50 dark:bg-teal-950/25',
    shape: 'circle',
  },
  asia: {
    border: 'border-[#b45309]/80 dark:border-amber-400/80',
    text: 'text-[#92400e] dark:text-amber-300',
    bg: 'bg-amber-50/50 dark:bg-amber-950/25',
    shape: 'hex',
  },
  africa: {
    border: 'border-[#047857]/80 dark:border-emerald-400/80',
    text: 'text-[#065f46] dark:text-emerald-300',
    bg: 'bg-emerald-50/50 dark:bg-emerald-950/25',
    shape: 'hex',
  },
  antarctica: {
    border: 'border-[#4338ca]/80 dark:border-indigo-400/80',
    text: 'text-[#3730a3] dark:text-indigo-300',
    bg: 'bg-indigo-50/50 dark:bg-indigo-950/25',
    shape: 'circle',
  },
};

const ROTATIONS = ['-rotate-3', 'rotate-2', '-rotate-2', 'rotate-3', '-rotate-1', 'rotate-1'];

function rotationFor(code: string): string {
  const sum = [...code].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return ROTATIONS[sum % ROTATIONS.length];
}

interface StampedAlbumCardProps {
  row: ConquestRow;
  count: number;
  placesLabel: string;
  onClick: () => void;
}

function StampedAlbumCard({ row, count, placesLabel, onClick }: StampedAlbumCardProps) {
  const stampSrc = `/stamps/${row.id.toLowerCase()}.webp`;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [stampSrc]);

  if (!imgError) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group relative flex flex-col items-center justify-between text-center p-2.5 rounded-2xl bg-[#fbf7ec] dark:bg-slate2-850/95 border-2 border-amber-300/75 dark:border-slate2-700 shadow-sm hover:shadow-md transition-all hover:scale-105 active:scale-95 select-none cursor-pointer min-h-[154px]"
      >
        <div className="relative flex-1 w-full grid place-items-center py-1">
          <img
            src={stampSrc}
            alt={row.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className={`w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-sm transition-transform group-hover:scale-105 ${rotationFor(row.id)}`}
          />
        </div>

        <div className="w-full pt-1 border-t border-amber-200/60 dark:border-slate2-700/70">
          <div className="flex items-center justify-center gap-1.5">
            <FlagIcon code={row.id} isEH={row.ikurrina} className="w-4 h-3 shrink-0 shadow-sm" />
            <span className="text-xs font-700 text-forest-900 dark:text-sand-100 truncate">
              {row.name}
            </span>
          </div>
          {count > 0 && (
            <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-500/15 dark:bg-sky-500/15 text-[10px] font-700 text-forest-800 dark:text-sky-300">
              {placesLabel}
            </span>
          )}
        </div>
      </button>
    );
  }

  // Respaldo automático si ese país aún no tiene .webp en public/stamps/
  const ink = INK_PALETTE[row.continent];
  const shapeClass =
    ink.shape === 'circle'
      ? 'rounded-full aspect-square max-w-[144px] mx-auto w-full'
      : ink.shape === 'hex'
        ? 'rounded-3xl min-h-[154px]'
        : 'rounded-xl min-h-[154px]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center text-center p-2.5 border-[2.5px] ${ink.border} ${ink.bg} ${ink.text} ${shapeClass} ${rotationFor(row.id)} shadow-sm transition-transform hover:scale-105 active:scale-95 select-none cursor-pointer`}
    >
      <div className={`w-full h-full flex flex-col items-center justify-center px-1.5 py-2 border border-dashed ${ink.border} ${ink.shape === 'circle' ? 'rounded-full' : ink.shape === 'hex' ? 'rounded-2xl' : 'rounded-lg'}`}>
        <span className="text-[8px] font-800 tracking-[0.22em] uppercase opacity-75">
          ★ EZETUZ ★
        </span>
        <div className="flex items-center gap-1.5 mt-1">
          <FlagIcon code={row.id} isEH={row.ikurrina} className="w-5 h-3.5 shadow-sm" />
          <span className="font-mono text-xl font-800 tracking-wider leading-none">{row.id}</span>
        </div>
        <span className="text-[11px] font-700 leading-tight mt-1.5 line-clamp-2">
          {row.name}
        </span>
        {count > 0 && (
          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-white/75 dark:bg-black/25 text-[9px] font-700">
            {placesLabel}
          </span>
        )}
      </div>
    </button>
  );
}

export function PassportStampsModal({ lang, snapshot, visitedSpots, onExplore, onClose }: PassportStampsModalProps) {
  const c = COPY[lang] ?? COPY.ES;
  const { navigateToRankings } = useApp();
  const [tab, setTab] = useState<'stamped' | 'all' | 'pending'>('stamped');
  const [continentFilter, setContinentFilter] = useState<'all' | ContinentId>('all');

  const openCountryInRankings = (row: ConquestRow) => {
    onClose();
    navigateToRankings({
      continent: row.continent,
      country: row.id === 'EUS' ? 'EUS' : row.id,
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const spotCountByCode = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of visitedSpots) {
      if (s.euskal_herria) {
        map.set('EH', (map.get('EH') ?? 0) + 1);
      }
      if (s.country_code) {
        map.set(s.country_code, (map.get(s.country_code) ?? 0) + 1);
      }
    }
    return map;
  }, [visitedSpots]);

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
    if (tab === 'pending') return continentCountries.filter((r) => !r.visited);
    return [...continentCountries].sort((a, b) => Number(b.visited) - Number(a.visited));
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
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#fbf7ec] dark:bg-slate2-900 border-2 border-amber-200/80 dark:border-slate2-700 shadow-2xl overflow-hidden animate-popIn"
      >
        {/* Cabecera estilo libreta de pasaporte */}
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

        {/* Tarjeta de progreso dinámico del filtro + Pestañas + Continentes */}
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
              ['pending', `${c.tabPending} (${activeTotal - continentVisitedCount})`],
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
            {CONTINENT_IDS.map((cid) => {
              const totalInCont = snapshot.countries.filter((r) => r.continent === cid).length;
              if (totalInCont === 0) return null;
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

        {/* Hojas tipo álbum de cromos */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {ehRow && ehRow.visited && tab !== 'pending' && (continentFilter === 'all' || continentFilter === 'europe') && (
            <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate2-850 border border-emerald-300/80 dark:border-emerald-800/50">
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

          {rows.length === 0 ? (
            <div className="py-12 text-center space-y-4">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
              {rows.map((row) => {
                const count = spotCountByCode.get(row.id) ?? 0;

                if (!row.visited) {
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => openCountryInRankings(row)}
                      className="flex flex-col items-center justify-center text-center p-3 rounded-2xl border-2 border-dashed border-amber-300/70 dark:border-slate2-700 bg-white/40 dark:bg-slate2-850/40 min-h-[154px] opacity-75 hover:opacity-100 hover:border-amber-400 transition-all cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-slate-400 mb-1" />
                      <span className="font-mono text-base font-700 text-slate-400">{row.id}</span>
                      <span className="text-xs font-600 text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{row.name}</span>
                    </button>
                  );
                }

                return (
                  <StampedAlbumCard
                    key={row.id}
                    row={row}
                    count={count}
                    placesLabel={c.placesCount(count)}
                    onClick={() => openCountryInRankings(row)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}