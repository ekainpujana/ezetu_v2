import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Mountain, CornerDownLeft, User, MapPinPlus, Sparkles } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { useSpots, fetchAllPhotographers, type SpotWithRelations } from '@/lib/data';
import { localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { getSpotScore } from '@/lib/scoring';
import { socialText } from '@/lib/translations';
import { Ikurrina } from './Ikurrina';
import { CategoryIcon } from './CategoryIcon';
import type { Category } from '@/lib/types';

type AreaBounds = [[number, number], [number, number]];
interface SpotResult {
  type: 'spot';
  id: string;
  name: string;
  category: Category;
  country_code: string;
  euskal_herria: string | null;
  score: number | null;
}
interface AreaResult {
  type: 'area';
  name: string;
  bounds: AreaBounds;
  aliases?: string[];
}
interface AuthorResult {
  type: 'author';
  name: string;
}
type SearchResult = SpotResult | AreaResult | AuthorResult;

function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

const BROAD_AREAS: Omit<AreaResult, 'type'>[] = [
  { name: 'Costa Amalfitana', aliases: ['Amalfi Coast', 'Costiera Amalfitana'], bounds: [[40.58, 14.42], [40.72, 14.70]] },
  { name: 'Dolomiti', aliases: ['Dolomitas', 'Dolomites', 'Dolomiten'], bounds: [[46.2, 11.5], [46.9, 12.6]] },
  { name: 'Pirineos', aliases: ['Pyrenees', 'Pirinioak', 'Pirénées'], bounds: [[42.4, -0.8], [43.1, 0.7]] },
  { name: 'Toscana', aliases: ['Tuscany', 'Toskana'], bounds: [[42.8, 10.5], [44.0, 12.0]] },
  { name: 'Selva Negra', aliases: ['Schwarzwald', 'Black Forest'], bounds: [[47.55, 7.45], [48.65, 8.55]] },
  { name: 'Gorbeia', aliases: ['Gorbea'], bounds: [[42.98, -2.86], [43.15, -2.65]] },
  { name: "Val d'Orcia", bounds: [[42.9, 11.3], [43.2, 11.9]] },
  { name: 'Euskal Herria', bounds: [[42.8, -2.0], [43.5, -0.5]] },
  { name: 'Alps', aliases: ['Alpes'], bounds: [[45.5, 6.0], [47.5, 12.5]] },
  { name: 'Patagonia', bounds: [[-52.0, -74.0], [-49.0, -71.0]] },
  { name: 'Andalucía', aliases: ['Andalucia', 'Andalusia'], bounds: [[36.0, -6.5], [38.5, -1.5]] },
  { name: 'Cabo de Gata', aliases: ['Parque Natural Cabo de Gata', 'Cabo de Gata-Níjar'], bounds: [[36.70, -2.22], [36.97, -1.88]] },
];

function searchAreas(query: string): AreaResult[] {
  const q = norm(query);
  if (!q) return [];
  return BROAD_AREAS
    .filter((a) => norm(a.name).includes(q) || (a.aliases ?? []).some((alias) => norm(alias).includes(q)))
    .slice(0, 4)
    .map((a) => ({ ...a, type: 'area' as const }));
}

function searchAuthorsList(authors: string[], query: string): AuthorResult[] {
  const q = norm(query);
  if (!q) return [];
  return authors
    .filter((name) => norm(name).includes(q))
    .slice(0, 4)
    .map((name) => ({ type: 'author' as const, name }));
}

function searchSpotsList(spots: SpotWithRelations[], query: string, lang: string): SpotResult[] {
  const q = norm(query);
  if (!q) return [];
  return spots
    .filter((s) => {
      const displayName = lang === 'EUS' && s.euskal_herria ? basqueName(s.id, s.name) : s.name;
      const eusAlt = s.euskal_herria ? basqueName(s.id, s.name) : '';
      return (
        norm(displayName).includes(q) ||
        norm(s.name).includes(q) ||
        (eusAlt ? norm(eusAlt).includes(q) : false) ||
        (s.province ? norm(s.province).includes(q) : false) ||
        (s.region ? norm(s.region).includes(q) : false) ||
        (s.country ? norm(s.country).includes(q) : false)
      );
    })
    .slice(0, 8)
    .map((s) => ({
      type: 'spot' as const,
      id: s.id,
      name: lang === 'EUS' && s.euskal_herria ? basqueName(s.id, s.name) : s.name,
      category: s.category,
      country_code: s.country_code,
      euskal_herria: s.euskal_herria,
      score: getSpotScore(s).displayScore,
    }));
}

function getPioneerCopy(lang: string, rawQuery: string) {
  const q = rawQuery.trim();
  switch (lang) {
    case 'EUS':
      return {
        notFoundTitle: `«${q}» ez dago oraindik Ezetun`,
        notFoundSub: 'Hemen izan zara? Izan zaitez lehena mapan desblokeatzen eta puntuak irabazten.',
        registerBtn: `Erregistratu «${q}»`,
        footerHint: `«${q}» izeneko beste leku baten bila?`,
        footerBtn: 'Erregistratu',
      };
    case 'EN':
      return {
        notFoundTitle: `“${q}” isn’t on Ezetu yet`,
        notFoundSub: 'Been here? Be the pioneer to unlock it on the map and earn Passport points.',
        registerBtn: `Register “${q}”`,
        footerHint: `Looking for another place called “${q}”?`,
        footerBtn: 'Register it',
      };
    case 'FR':
      return {
        notFoundTitle: `« ${q} » n’est pas encore sur Ezetu`,
        notFoundSub: 'Vous y êtes allé ? Soyez le premier à le débloquer sur la carte.',
        registerBtn: `Enregistrer « ${q} »`,
        footerHint: `Vous cherchez un autre lieu nommé « ${q} » ?`,
        footerBtn: 'L’enregistrer',
      };
    case 'IT':
      return {
        notFoundTitle: `«${q}» non è ancora su Ezetu`,
        notFoundSub: 'Ci sei stato? Sii il primo a sbloccarlo sulla mappa.',
        registerBtn: `Registra «${q}»`,
        footerHint: `Cerchi un altro luogo chiamato «${q}»?`,
        footerBtn: 'Registralo',
      };
    case 'DE':
      return {
        notFoundTitle: `„${q}“ ist noch nicht auf Ezetu`,
        notFoundSub: 'Schon dort gewesen? Schalte den Ort als Erster auf der Karte frei.',
        registerBtn: `„${q}“ registrieren`,
        footerHint: `Einen anderen Ort namens „${q}“ gemeint?`,
        footerBtn: 'Registrieren',
      };
    case 'PT':
      return {
        notFoundTitle: `«${q}» ainda não está na Ezetu`,
        notFoundSub: 'Já estiveste aqui? Sê o primeiro a desbloqueá-lo no mapa.',
        registerBtn: `Registar «${q}»`,
        footerHint: `Procuras outro local chamado «${q}»?`,
        footerBtn: 'Regista-o',
      };
    default:
      return {
        notFoundTitle: `«${q}» aún no está en Ezetu`,
        notFoundSub: '¿Has estado aquí? Sé el primero en desbloquearlo en el mapa y sumar puntos.',
        registerBtn: `Registrar «${q}»`,
        footerHint: `¿Buscas otro lugar llamado «${q}»?`,
        footerBtn: 'Regístralo',
      };
  }
}

export function UniversalSearch() {
  const {
    lang, setTab, setFocusedSpotId, setFocusedAreaBounds, setPhotographerOpen,
    spotsRefreshKey, isAuthenticated, setAuthOpen, setAddPlaceOpen, setPrefilledPlaceQuery,
  } = useApp();
  const { spots } = useSpots(spotsRefreshKey);
  const social = socialText(lang);
  const [authors, setAuthors] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetchAllPhotographers()
      .then((list) => { if (alive) setAuthors(list.map((a) => a.author)); })
      .catch(() => { if (alive) setAuthors([]); });
    return () => { alive = false; };
  }, [spotsRefreshKey]);

  const results = useMemo<SearchResult[]>(() => {
    if (query.trim().length < 2) return [];
    return [...searchAreas(query), ...searchAuthorsList(authors, query), ...searchSpotsList(spots, query, lang)];
  }, [spots, authors, query, lang]);

  const hasExactSpotOrAreaMatch = useMemo(() => {
    const q = norm(query);
    if (!q) return false;
    return results.some((r) => {
      if (r.type === 'spot') return norm(r.name) === q;
      if (r.type === 'area') {
        return norm(r.name) === q || (r.aliases ?? []).some((a) => norm(a) === q);
      }
      return false;
    });
  }, [results, query]);

  useEffect(() => { setHighlighted(0); }, [query]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (window.innerWidth >= 1024) {
          inputRef.current?.focus();
          setOpen(true);
        } else {
          setMobileOpen(true);
          setOpen(true);
        }
      }
      if (e.key === 'Escape') {
        inputRef.current?.blur();
        mobileInputRef.current?.blur();
        setOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (mobileOpen) setTimeout(() => mobileInputRef.current?.focus(), 40);
  }, [mobileOpen]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const selectResult = (result: SearchResult) => {
    setOpen(false);
    setMobileOpen(false);
    setQuery('');
    if (result.type === 'author') {
      setPhotographerOpen(result.name);
      return;
    }
    setTab('map');
    if (result.type === 'spot') {
      setFocusedAreaBounds(null);
      setFocusedSpotId(result.id);
    } else {
      setFocusedSpotId(null);
      setFocusedAreaBounds(result.bounds);
    }
  };

  const handleRegisterPlace = () => {
    const cleanQuery = query.trim();
    setOpen(false);
    setMobileOpen(false);
    setQuery('');
    if (!isAuthenticated) {
      setAuthOpen(true);
      return;
    }
    setPrefilledPlaceQuery(cleanQuery || null);
    setAddPlaceOpen(true);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlighted((h) => Math.min(h + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlighted((h) => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[highlighted]) selectResult(results[highlighted]);
    }
  };

  const placeholder =
    lang === 'EUS' ? 'Bilatu tokia, erabiltzailea...' :
    lang === 'EN' ? 'Search place, user...' :
    lang === 'FR' ? 'Rechercher un lieu, utilisateur...' :
    lang === 'IT' ? 'Cerca un luogo, utente...' :
    lang === 'DE' ? 'Suche Ort, Nutzer...' :
    lang === 'PT' ? 'Pesquisar local, utilizador...' :
    'Busca un lugar, usuario...';

  const isMac = typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac');
  const shortcut = isMac ? '⌘K' : 'Ctrl K';

  const areaLabel = lang === 'EUS' ? 'Zonalde handiak' : lang === 'EN' ? 'Broad areas' : lang === 'PT' ? 'Grandes áreas' : lang === 'FR' ? 'Grandes zones' : lang === 'IT' ? 'Grandi aree' : lang === 'DE' ? 'Große Regionen' : 'Grandes zonas';
  const spotLabel = lang === 'EUS' ? 'Leku zehatzak' : lang === 'EN' ? 'Specific places' : lang === 'PT' ? 'Locais específicos' : lang === 'FR' ? 'Lieux précis' : lang === 'IT' ? 'Luoghi specifici' : lang === 'DE' ? 'Bestimmte Orte' : 'Lugares específicos';
  const viewAreaLabel = lang === 'EUS' ? 'Ikusi area mapan' : lang === 'EN' ? 'View area on map' : lang === 'PT' ? 'Ver área no mapa' : lang === 'FR' ? 'Voir la zone sur la carte' : lang === 'IT' ? 'Vedi area sulla mappa' : lang === 'DE' ? 'Gebiet auf Karte ansehen' : 'Ver área en el mapa';

  const pioneer = getPioneerCopy(lang, query);

  const dropdownContent = open && query.trim().length >= 2 && (
    <div className="mt-1.5 rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 shadow-lift overflow-hidden z-[2100] animate-popIn origin-top max-h-[65vh] overflow-y-auto no-scrollbar">
      {results.length === 0 ? (
        <div className="p-4 sm:p-5 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-sky-500/10 dark:bg-sky-400/15 text-[#0284C7] dark:text-sky-300 border border-[#0284C7]/20 grid place-items-center mx-auto">
            <MapPinPlus className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-700 text-forest-800 dark:text-sand-100">{pioneer.notFoundTitle}</p>
            <p className="text-xs text-forest-700/65 dark:text-sand-300/65 max-w-xs mx-auto leading-relaxed">
              {pioneer.notFoundSub}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRegisterPlace}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-700 shadow-soft transition-all active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{pioneer.registerBtn}</span>
          </button>
        </div>
      ) : (
        <div className="py-1.5">
          {results.filter((r) => r.type === 'area').length > 0 && (
            <div className="px-3 pb-1 pt-1.5">
              <span className="text-[10px] uppercase tracking-wider font-700 text-forest-600/50 dark:text-sand-400/50">🏞️ {areaLabel}</span>
            </div>
          )}
          {results.map((r, idx) => {
            const isArea = r.type === 'area';
            const isAuthor = r.type === 'author';
            const isSpot = r.type === 'spot';
            const prevIsSpot = idx > 0 ? results[idx - 1].type === 'spot' : false;
            const showSpotHeader = isSpot && (idx === 0 || !prevIsSpot);
            const showAuthorHeader = isAuthor && (idx === 0 || results[idx - 1].type !== 'author');
            const isActive = idx === highlighted;
            const spotR = isSpot ? (r as SpotResult) : null;
            const areaR = isArea ? (r as AreaResult) : null;
            const authorR = isAuthor ? (r as AuthorResult) : null;
            return (
              <div key={idx}>
                {showAuthorHeader && (
                  <div className="px-3 pb-1 pt-2">
                    <span className="text-[10px] uppercase tracking-wider font-700 text-forest-600/50 dark:text-sand-400/50">{social.searchAuthorsHeader}</span>
                  </div>
                )}
                {showSpotHeader && (
                  <div className="px-3 pb-1 pt-2">
                    <span className="text-[10px] uppercase tracking-wider font-700 text-forest-600/50 dark:text-sand-400/50">{spotLabel}</span>
                  </div>
                )}
                <button
                  onMouseEnter={() => setHighlighted(idx)}
                  onClick={() => selectResult(r)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                    isActive ? 'bg-forest-50 dark:bg-slate2-800' : 'hover:bg-forest-50/60 dark:hover:bg-slate2-800/60'
                  }`}
                >
                  <div className={`grid place-items-center w-9 h-9 rounded-xl shrink-0 ${
                    isArea ? 'bg-terracotta-100 dark:bg-terracotta-900/30 text-terracotta-600 dark:text-terracotta-300' :
                    isAuthor ? 'bg-forest-100 dark:bg-slate2-800 text-forest-700 dark:text-sand-200' :
                    spotR!.category === 'city' ? 'bg-slate-500/15' :
                    spotR!.category === 'village' ? 'bg-amber-500/15' :
                    spotR!.category === 'heritage' ? 'bg-indigo-500/15' :
                    'bg-emerald-500/15'
                  }`}>
                    {isArea ? (
                      <Mountain className="w-4 h-4" />
                    ) : isAuthor ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <CategoryIcon category={spotR!.category} className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-600 text-forest-800 dark:text-sand-100 truncate">
                        {areaR?.name ?? authorR?.name ?? spotR!.name}
                      </span>
                      {spotR && lang === 'EUS' && spotR.euskal_herria && <Ikurrina className="w-3.5 h-2 shrink-0" />}
                    </div>
                    <div className="text-[11px] text-forest-700/50 dark:text-sand-300/50 truncate">
                      {isArea
                        ? viewAreaLabel
                        : isAuthor
                          ? `@${authorR!.name.toLowerCase().replace(/\s+/g, '_')}`
                          : `${getLocalizedCountry({ country_code: spotR!.country_code, country: '', euskal_herria: spotR!.euskal_herria }, lang).name}${spotR!.euskal_herria ? ' · ' + spotR!.euskal_herria : ''}`}
                    </div>
                  </div>
                  {spotR && spotR.score !== null && (
                    <span className="px-1.5 py-0.5 rounded-md bg-terracotta-500/10 dark:bg-terracotta-400/15 text-[10px] font-700 text-terracotta-700 dark:text-terracotta-300 shrink-0">
                      {spotR.score}<span className="opacity-60">/100</span>
                    </span>
                  )}
                  {isActive && <CornerDownLeft className="w-3.5 h-3.5 text-forest-400 dark:text-sand-300/40 shrink-0" />}
                </button>
              </div>
            );
          })}

          {!hasExactSpotOrAreaMatch && (
            <button
              type="button"
              onClick={handleRegisterPlace}
              className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 mt-1 border-t border-forest-100/80 dark:border-slate2-800 text-left hover:bg-forest-50 dark:hover:bg-slate2-800/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 text-xs text-forest-700/70 dark:text-sand-300/70 truncate">
                <MapPinPlus className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400 shrink-0" />
                <span className="truncate">{pioneer.footerHint}</span>
              </span>
              <span className="text-xs font-700 text-forest-600 dark:text-sky-400 shrink-0">
                + {pioneer.footerBtn}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div ref={containerRef} className="relative flex items-center lg:flex-1 lg:min-w-[160px] lg:max-w-xs xl:max-w-md shrink-0 lg:shrink">
      {/* Desktop inline bar (>= 1024px) */}
      <div className="hidden lg:block w-full relative">
        <div className={`flex items-center gap-2 px-3 h-9 rounded-xl border bg-white dark:bg-slate2-900 transition-colors ${
          open ? 'border-forest-400 dark:border-slate2-600 ring-2 ring-forest-400/15 dark:ring-slate2-600/20' : 'border-forest-100 dark:border-slate2-800 hover:border-forest-300 dark:hover:border-slate2-700'
        }`}>
          <Search className="w-4 h-4 text-forest-700/50 dark:text-sand-300/50 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="flex-1 bg-transparent text-sm text-forest-800 dark:text-sand-100 outline-none placeholder:text-forest-700/40 dark:placeholder:text-sand-300/40 min-w-0"
          />
          {query ? (
            <button onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="shrink-0 text-forest-700/40 dark:text-sand-300/40 hover:text-forest-700/70 dark:hover:text-sand-300/70">
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden xl:flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-forest-50 dark:bg-slate2-800 border border-forest-100 dark:border-slate2-700 text-[10px] font-600 text-forest-700/50 dark:text-sand-300/50 shrink-0">
              {shortcut}
            </kbd>
          )}
        </div>
        <div className="absolute top-full left-0 right-0">{dropdownContent}</div>
      </div>

      {/* Tablet & Mobile compact magnifying glass button (< 1024px) */}
      <button
        type="button"
        onClick={() => { setMobileOpen((v) => !v); setOpen(true); }}
        aria-label={placeholder}
        title={placeholder}
        className={`lg:hidden grid place-items-center w-9 h-9 rounded-lg border transition-colors ${
          mobileOpen
            ? 'border-forest-400 bg-forest-50 dark:bg-slate2-800 text-forest-800 dark:text-sand-100'
            : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 text-forest-700 dark:text-sand-200 hover:border-forest-300'
        }`}
      >
        {mobileOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
      </button>

      {/* Expandable search overlay below header on < 1024px */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-x-0 top-14 z-[2100] px-3 py-3 bg-white/95 dark:bg-slate2-900/95 backdrop-blur-xl border-b border-forest-100 dark:border-slate2-800 shadow-lift animate-popIn">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-2 px-3 h-11 rounded-xl border border-forest-300 dark:border-slate2-700 bg-white dark:bg-slate2-950">
              <Search className="w-4 h-4 text-forest-700/50 dark:text-sand-300/50 shrink-0" />
              <input
                ref={mobileInputRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
                placeholder={placeholder}
                className="flex-1 bg-transparent text-sm text-forest-800 dark:text-sand-100 outline-none placeholder:text-forest-700/40 dark:placeholder:text-sand-300/40 min-w-0"
              />
              {query && (
                <button onClick={() => { setQuery(''); mobileInputRef.current?.focus(); }} className="shrink-0 p-1 text-forest-700/50 dark:text-sand-300/50">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {dropdownContent}
          </div>
        </div>
      )}
    </div>
  );
}