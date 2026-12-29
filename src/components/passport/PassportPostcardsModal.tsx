import { useEffect, useMemo, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { X, Landmark, MapPin, RotateCw, ChevronRight } from 'lucide-react';
import type { LangCode } from '@/lib/types';
import type { ConquestRow, ConquestSnapshot } from '@/lib/passport-conquest';
import type { ContinentId } from '@/lib/world-countries';
import { useApp } from '@/lib/app-context';
import { supabase } from '@/lib/supabase';
import { FlagIcon } from '../FlagIcon';
import { AlbumBookPager } from './AlbumBookPager';

const POSTCARDS_PER_PAGE = 4;

interface PassportPostcardsModalProps {
  lang: LangCode;
  snapshot: ConquestSnapshot;
  onExplore: () => void;
  onClose: () => void;
}

const CONTINENT_IDS: ContinentId[] = ['europe', 'americas', 'asia', 'africa', 'oceania', 'antarctica'];
const POSTCARD_EXTS = ['webp', 'jpg'] as const;
const SUPABASE_POSTCARDS_PUBLIC_URL = 'https://rbleiikyergtuxqldxfh.supabase.co/storage/v1/object/public/postcards';

const COPY: Record<LangCode, {
  title: string;
  worldScope: string;
  scopeProgress: (scope: string, got: number, total: number) => string;
  tabLit: string;
  tabAll: string;
  emptyLit: string;
  emptyFiltered: string;
  exploreBtn: string;
  allContinents: string;
  flipBtn: string;
  flipHint: string;
  backHeader: string;
  backStamped: string;
  viewCountryBtn: string;
  continents: Record<ContinentId, string>;
}> = {
  ES: {
    title: 'Álbum de Postales',
    worldScope: 'Todo el mundo',
    scopeProgress: (scope, g, t) => `${scope}: ${g} de ${t} capitales iluminadas`,
    tabLit: 'Iluminadas',
    tabAll: 'Todas',
    emptyLit: 'Visita tu primera capital en el mapa para iluminar tu primera postal.',
    emptyFiltered: 'No hay capitales en este filtro todavía.',
    exploreBtn: 'Explorar el mapa',
    allContinents: 'Todas',
    flipBtn: 'Girar postal',
    flipHint: 'Toca la postal o mueve el dedo ✨',
    backHeader: 'CORREO DE EXPLORADOR',
    backStamped: 'CAPITAL ILUMINADA',
    viewCountryBtn: 'Ver lugares en este país',
    continents: { europe: 'Europa', americas: 'América', asia: 'Asia', africa: 'África', oceania: 'Oceanía', antarctica: 'Antártida' },
  },
  EUS: {
    title: 'Postal Albuma',
    worldScope: 'Mundu osoa',
    scopeProgress: (scope, g, t) => `${scope}: ${t} hiriburutatik ${g} argituta`,
    tabLit: 'Argituak',
    tabAll: 'Guztiak',
    emptyLit: 'Bisitatu zure lehen hiriburua mapan zure lehen postala argitzeko.',
    emptyFiltered: 'Ez dago hiribururik iragazki honetan oraindik.',
    exploreBtn: 'Mapa esploratu',
    allContinents: 'Guztiak',
    flipBtn: 'Postala biratu',
    flipHint: 'Sakatu postala edo mugitu hatza ✨',
    backHeader: 'ESPLORATZAILE POSTA',
    backStamped: 'HIRIBURU ARGITUA',
    viewCountryBtn: 'Ikusi herrialdeko lekuak',
    continents: { europe: 'Europa', americas: 'Amerika', asia: 'Asia', africa: 'Afrika', oceania: 'Ozeania', antarctica: 'Antartika' },
  },
  EN: {
    title: 'Postcard Album',
    worldScope: 'Worldwide',
    scopeProgress: (scope, g, t) => `${scope}: ${g} of ${t} capitals illuminated`,
    tabLit: 'Illuminated',
    tabAll: 'All',
    emptyLit: 'Visit your first capital on the map to illuminate your first postcard.',
    emptyFiltered: 'No capitals match this filter yet.',
    exploreBtn: 'Explore the map',
    allContinents: 'All',
    flipBtn: 'Flip postcard',
    flipHint: 'Tap the postcard or drag across it ✨',
    backHeader: 'EXPLORER AIRMAIL',
    backStamped: 'ILLUMINATED CAPITAL',
    viewCountryBtn: 'Explore spots in this country',
    continents: { europe: 'Europe', americas: 'Americas', asia: 'Asia', africa: 'Africa', oceania: 'Oceania', antarctica: 'Antarctica' },
  },
  PT: {
    title: 'Álbum de Postais',
    worldScope: 'Todo o mundo',
    scopeProgress: (scope, g, t) => `${scope}: ${g} de ${t} capitais iluminadas`,
    tabLit: 'Iluminadas',
    tabAll: 'Todas',
    emptyLit: 'Visita a tua primeira capital no mapa para iluminar o teu primeiro postal.',
    emptyFiltered: 'Ainda não há capitais neste filtro.',
    exploreBtn: 'Explorar o mapa',
    allContinents: 'Todas',
    flipBtn: 'Virar postal',
    flipHint: 'Toca no postal ou passa o dedo ✨',
    backHeader: 'CORREIO EXPLORADOR',
    backStamped: 'CAPITAL ILUMINADA',
    viewCountryBtn: 'Ver locais neste país',
    continents: { europe: 'Europa', americas: 'América', asia: 'Ásia', africa: 'África', oceania: 'Oceânia', antarctica: 'Antártida' },
  },
  FR: {
    title: 'Album de Cartes Postales',
    worldScope: 'Monde entier',
    scopeProgress: (scope, g, t) => `${scope} : ${g} capitales illuminées sur ${t}`,
    tabLit: 'Illuminées',
    tabAll: 'Toutes',
    emptyLit: 'Visite ta première capitale sur la carte pour illuminer ta première carte postale.',
    emptyFiltered: 'Aucune capitale dans ce filtre pour le moment.',
    exploreBtn: 'Explorer la carte',
    allContinents: 'Toutes',
    flipBtn: 'Retourner la carte',
    flipHint: 'Touche la carte ou glisse dessus ✨',
    backHeader: 'POSTE EXPLORATEUR',
    backStamped: 'CAPITALE ILLUMINÉE',
    viewCountryBtn: 'Voir les lieux de ce pays',
    continents: { europe: 'Europe', americas: 'Amériques', asia: 'Asie', africa: 'Afrique', oceania: 'Océanie', antarctica: 'Antarctique' },
  },
  DE: {
    title: 'Postkarten-Album',
    worldScope: 'Weltweit',
    scopeProgress: (scope, g, t) => `${scope}: ${g} von ${t} Hauptstädten erleuchtet`,
    tabLit: 'Erleuchtet',
    tabAll: 'Alle',
    emptyLit: 'Besuche deine erste Hauptstadt auf der Karte, um deine erste Postkarte zu erleuchten.',
    emptyFiltered: 'Noch keine Hauptstädte in diesem Filter.',
    exploreBtn: 'Karte entdecken',
    allContinents: 'Alle',
    flipBtn: 'Karte drehen',
    flipHint: 'Tippe auf die Karte oder streiche darüber ✨',
    backHeader: 'ENTDECKERPOST',
    backStamped: 'ERLEUCHTETE HAUPTSTADT',
    viewCountryBtn: 'Orte in diesem Land ansehen',
    continents: { europe: 'Europa', americas: 'Amerika', asia: 'Asien', africa: 'Afrika', oceania: 'Ozeanien', antarctica: 'Antarktis' },
  },
  IT: {
    title: 'Album delle Cartoline',
    worldScope: 'Tutto il mondo',
    scopeProgress: (scope, g, t) => `${scope}: ${g} su ${t} capitali illuminate`,
    tabLit: 'Illuminate',
    tabAll: 'Tutte',
    emptyLit: 'Visita la tua prima capitale sulla mappa per illuminare la tua prima cartolina.',
    emptyFiltered: 'Nessuna capitale in questo filtro al momento.',
    exploreBtn: 'Esplora la mappa',
    allContinents: 'Tutte',
    flipBtn: 'Gira cartolina',
    flipHint: 'Tocca la cartolina o muovi il dito ✨',
    backHeader: 'POSTA ESPLORATORE',
    backStamped: 'CAPITALE ILLUMINATA',
    viewCountryBtn: 'Vedi luoghi in questo paese',
    continents: { europe: 'Europa', americas: 'Americhe', asia: 'Asia', africa: 'Africa', oceania: 'Oceania', antarctica: 'Antartide' },
  },
};

function getPostcardUrl(code: string, ext: (typeof POSTCARD_EXTS)[number]): string {
  const fileName = `${code.toLowerCase()}.${ext}`;
  return supabase
    ? supabase.storage.from('postcards').getPublicUrl(fileName).data.publicUrl
    : `${SUPABASE_POSTCARDS_PUBLIC_URL}/${fileName}`;
}

interface PostcardBaseArtProps {
  row: ConquestRow;
  compact?: boolean;
}

function PostcardBaseArt({ row, compact = false }: PostcardBaseArtProps) {
  return (
    <div className={`w-full h-full bg-gradient-to-br from-[#1b3a5c] via-[#8c3d1e] to-[#f59e0b] flex flex-col justify-between relative ${compact ? 'p-3' : 'p-5'}`}>
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45"
        style={{
          background: 'radial-gradient(circle at 75% 25%, rgba(253,224,71,0.75), transparent 55%)',
        }}
      />
      <div className="relative flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/35 backdrop-blur-sm font-700 tracking-wider uppercase text-amber-100 truncate ${compact ? 'text-[9px]' : 'text-[11px]'}`}>
          <FlagIcon code={row.id} isEH={row.ikurrina} className="w-3.5 h-2.5 shrink-0" />
          <span className="truncate">{row.sub}</span>
        </span>
        <span className={`font-mono font-800 px-1.5 py-0.5 rounded border border-white/40 text-white/90 shrink-0 ${compact ? 'text-[10px]' : 'text-xs'}`}>
          {row.id}
        </span>
      </div>
      <div className="relative text-left">
        <div className={`font-display font-800 text-white drop-shadow-md leading-tight truncate ${compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'}`}>
          {row.name}
        </div>
      </div>
    </div>
  );
}

interface PostcardAlbumItemProps {
  row: ConquestRow;
  onClick: () => void;
}

function PostcardAlbumItem({ row, onClick }: PostcardAlbumItemProps) {
  const [extIndex, setExtIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    setExtIndex(0);
    setImgLoaded(false);
  }, [row.id]);

  if (!row.visited) {
    const ghostSrc = getPostcardUrl(row.id, 'webp');
    return (
      <button
        type="button"
        onClick={onClick}
        className="group flex flex-col items-center text-center select-none cursor-pointer transition-transform hover:scale-[1.02] active:scale-95"
      >
        <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden bg-[#d6d8de]/75 dark:bg-slate-300/20 shadow-sm">
          <img
            src={ghostSrc}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgLoaded(false)}
            className={`pointer-events-none absolute inset-0 w-full h-full object-cover scale-[1.03] grayscale contrast-75 blur-[2.5px] transition-opacity duration-300 ${
              imgLoaded ? 'opacity-25 group-hover:opacity-35' : 'opacity-0'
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

  const showFallback = extIndex >= POSTCARD_EXTS.length;
  const src = !showFallback ? getPostcardUrl(row.id, POSTCARD_EXTS[extIndex]) : '';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center text-center select-none cursor-pointer transition-transform hover:scale-[1.03] hover:-translate-y-0.5 active:scale-95"
    >
      <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden shadow-[0_8px_20px_rgba(0,0,0,0.28)] ring-1 ring-amber-300/60 dark:ring-amber-300/35 bg-[#0f2942]">
        <PostcardBaseArt row={row} compact />
        {!showFallback && (
          <img
            src={src}
            alt={row.name}
            loading="lazy"
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              setImgLoaded(false);
              setExtIndex((prev) => prev + 1);
            }}
            className={`absolute inset-0 w-full h-full object-cover scale-[1.03] transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
          />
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

interface PostcardLightbox3DProps {
  row: ConquestRow;
  copy: (typeof COPY)[LangCode];
  onViewCountry: () => void;
  onClose: () => void;
}

function PostcardLightbox3D({ row, copy, onViewCountry, onClose }: PostcardLightbox3DProps) {
  const [extIndex, setExtIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  useEffect(() => {
    setExtIndex(0);
    setImgLoaded(false);
    setFlipped(false);
  }, [row.id]);

  const showFallback = extIndex >= POSTCARD_EXTS.length;
  const src = !showFallback ? getPostcardUrl(row.id, POSTCARD_EXTS[extIndex]) : '';

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setTilt({
      rx: (0.5 - py) * 16,
      ry: (px - 0.5) * 16,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div className="fixed inset-0 z-[100001] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-[#040b14]/85 backdrop-blur-md" onClick={onClose} />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[460px] h-[360px] rounded-full opacity-90 blur-2xl"
        style={{
          background: 'radial-gradient(circle, rgba(251,191,36,0.38) 0%, rgba(2,132,199,0.2) 50%, transparent 72%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-4 animate-popIn">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="self-end grid place-items-center w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Postal interactiva 3D */}
        <div
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          onClick={() => setFlipped((f) => !f)}
          className="w-full cursor-pointer"
          style={{ perspective: '1100px' }}
        >
          <div
            className="relative w-full aspect-[3/2] transition-transform duration-500 ease-out"
            style={{
              transform: `rotateX(${tilt.rx * 0.7}deg) rotateY(${flipped ? 180 + tilt.ry * 0.7 : tilt.ry * 0.7}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Cara Frontal */}
            <div
              className="absolute inset-0 rounded-2xl overflow-hidden border-2 border-amber-200/75 shadow-[0_22px_55px_rgba(0,0,0,0.7)] bg-[#0f2942]"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <PostcardBaseArt row={row} />
              {!showFallback && (
                <img
                  src={src}
                  alt={row.name}
                  decoding="async"
                  onLoad={() => setImgLoaded(true)}
                  onError={() => {
                    setImgLoaded(false);
                    setExtIndex((prev) => prev + 1);
                  }}
                  className={`absolute inset-0 w-full h-full object-cover scale-[1.03] transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                />
              )}

              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {tilt.active && (
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.28), transparent 60%)`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Reverso de la Postal */}
            <div
              className="absolute inset-0 rounded-2xl bg-[#fbf5e6] text-[#1c2b3a] border-2 border-amber-300/85 p-5 shadow-[0_22px_55px_rgba(0,0,0,0.7)] flex flex-col justify-between"
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-left">
                  <span className="text-[10px] font-800 tracking-[0.22em] text-sky-800/70 uppercase">
                    {copy.backHeader}
                  </span>
                  <div className="font-display text-2xl font-800 text-[#0f2942] leading-tight mt-1">
                    {row.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-600 text-slate-600 mt-1">
                    <FlagIcon code={row.id} isEH={row.ikurrina} className="w-4 h-3" />
                    <span>{row.sub}</span>
                  </div>
                </div>

                <div className="w-14 h-16 border-2 border-dashed border-sky-700/45 rounded-lg grid place-items-center bg-sky-50/70 shrink-0">
                  <span className="font-mono text-base font-800 text-sky-900">{row.id}</span>
                </div>
              </div>

              <div className="border-t border-amber-900/15 pt-3 flex items-center justify-between text-[11px] font-700 text-amber-900/80">
                <span>★ {copy.backStamped}</span>
                <span className="font-mono">{row.id}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white">
            <FlagIcon code={row.id} isEH={row.ikurrina} className="w-4 h-3" />
            <span className="font-display text-base font-700">{row.name}</span>
            <span className="text-xs text-white/65">· {row.sub}</span>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex items-center gap-1.5 text-xs font-600 text-amber-200 hover:text-amber-100 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{copy.flipBtn} · {copy.flipHint}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onViewCountry}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0284C7] to-emerald-500 text-white text-sm font-700 shadow-lg hover:brightness-110 transition-all cursor-pointer"
        >
          <span>{copy.viewCountryBtn}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function PassportPostcardsModal({ lang, snapshot, onExplore, onClose }: PassportPostcardsModalProps) {
  const c = COPY[lang] ?? COPY.ES;
  const { navigateToRankings } = useApp();
  const [tab, setTab] = useState<'lit' | 'all'>('lit');
  const [continentFilter, setContinentFilter] = useState<'all' | ContinentId>('all');
  const [bookPage, setBookPage] = useState(0);
  const [zoomedRow, setZoomedRow] = useState<ConquestRow | null>(null);

  useEffect(() => {
    setBookPage(0);
  }, [tab, continentFilter]);

  const openCountryInRankings = (row: ConquestRow) => {
    setZoomedRow(null);
    onClose();
    navigateToRankings({
      continent: row.continent,
      country: row.id === 'EH' ? 'EUS' : row.id,
      province: 'all',
    });
  };

  const continentCapitals = useMemo(
    () => (continentFilter === 'all'
      ? snapshot.capitals
      : snapshot.capitals.filter((r) => r.continent === continentFilter)),
    [snapshot.capitals, continentFilter],
  );

  const continentLitCount = useMemo(
    () => continentCapitals.filter((r) => r.visited).length,
    [continentCapitals],
  );

  const totalLitWorld = useMemo(
    () => snapshot.capitals.filter((r) => r.visited).length,
    [snapshot.capitals],
  );

  const activeTotal = continentCapitals.length;
  const activePct = activeTotal > 0 ? ((continentLitCount / activeTotal) * 100).toFixed(1) : '0.0';
  const activePctLabel = lang === 'EUS' ? `% ${activePct}` : `${activePct}%`;
  const activeScopeName = continentFilter === 'all' ? c.worldScope : c.continents[continentFilter];

  const rows = useMemo<ConquestRow[]>(() => {
    if (tab === 'lit') return continentCapitals.filter((r) => r.visited);
    return continentCapitals;
  }, [continentCapitals, tab]);

  const totalBookPages = Math.max(1, Math.ceil(rows.length / POSTCARDS_PER_PAGE));
  const safeBookPage = Math.min(bookPage, totalBookPages - 1);
  const pageRows = rows.slice(safeBookPage * POSTCARDS_PER_PAGE, (safeBookPage + 1) * POSTCARDS_PER_PAGE);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomedRow) setZoomedRow(null);
        else onClose();
      } else if (!zoomedRow && e.key === 'ArrowRight') {
        setBookPage((p) => Math.min(totalBookPages - 1, p + 1));
      } else if (!zoomedRow && e.key === 'ArrowLeft') {
        setBookPage((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, zoomedRow, totalBookPages]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[99999] grid place-items-center p-3 sm:p-4 animate-fadeIn">
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={c.title}
          className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#fbf7ec] dark:bg-slate2-900 border-2 border-amber-200/80 dark:border-slate2-700 shadow-2xl overflow-hidden animate-popIn"
        >
          <div className="shrink-0 bg-gradient-to-r from-[#0f2942] via-[#133b5c] to-[#0284C7] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-white/15 border border-white/25 shrink-0">
                <Landmark className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-700 leading-tight truncate">{c.title}</h2>
                <p className="text-xs text-white/85 truncate">{c.scopeProgress(activeScopeName, continentLitCount, activeTotal)}</p>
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
                  {activeScopeName} · <span className="font-600 text-forest-700/70 dark:text-sand-300/70">{continentLitCount} / {activeTotal}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#0284C7]/15 text-[#0284C7] dark:text-sky-300 font-800 text-[11px] shrink-0">
                  {activePctLabel}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-amber-100 dark:bg-slate2-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0f2942] via-[#0284C7] to-amber-500 transition-all duration-500"
                  style={{ width: `${continentLitCount === 0 ? 0 : Math.min(100, Math.max(2, Number(activePct)))}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {([
                ['lit', `${c.tabLit} (${continentLitCount})`],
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
              {CONTINENT_IDS.map((cid) => {
                const totalInCont = snapshot.capitals.filter((r) => r.continent === cid).length;
                if (totalInCont === 0) return null;
                const gotInCont = snapshot.capitals.filter((r) => r.continent === cid && r.visited).length;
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

          <div className="flex-1 overflow-y-auto p-5">
            {rows.length === 0 ? (
              <div className="py-12 text-center space-y-4">
                <p className="text-sm text-forest-800/70 dark:text-sand-300/70 max-w-xs mx-auto leading-relaxed">
                  {totalLitWorld === 0 ? c.emptyLit : c.emptyFiltered}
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
              <AlbumBookPager
                page={safeBookPage}
                totalPages={totalBookPages}
                onPageChange={setBookPage}
                lang={lang}
              >
                <div className="grid grid-cols-2 gap-3.5 sm:gap-5">
                  {pageRows.map((row) => (
                    <PostcardAlbumItem
                      key={row.id}
                      row={row}
                      onClick={() => {
                        if (row.visited) setZoomedRow(row);
                        else openCountryInRankings(row);
                      }}
                    />
                  ))}
                </div>
              </AlbumBookPager>
            )}
          </div>
        </div>
      </div>

      {zoomedRow && (
        <PostcardLightbox3D
          row={zoomedRow}
          copy={c}
          onViewCountry={() => openCountryInRankings(zoomedRow)}
          onClose={() => setZoomedRow(null)}
        />
      )}
    </>,
    document.body,
  );
}