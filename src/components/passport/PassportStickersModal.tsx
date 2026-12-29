import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award, Building2, Camera, Compass, Flame, Flag, Globe2, Heart, Home,
  Landmark, Layers, Lock, Map as MapIcon, MapPin, MessageSquare,
  Sparkles, Star, Trees, Trophy, Users, X,
} from 'lucide-react';
import type { LangCode } from '@/lib/types';
import type { PassportLang } from '@/lib/passport-strings';
import type { StickerItem, StickerPage, StickerRarity } from '@/lib/stickers-catalog';
import { supabase } from '@/lib/supabase';
import { Ikurrina } from '../Ikurrina';
import { AlbumBookPager } from './AlbumBookPager';

interface PassportStickersModalProps {
  lang: LangCode;
  passLang: PassportLang;
  stickers: StickerItem[];
  onClose: () => void;
}

const SUPABASE_STICKERS_PUBLIC_URL = 'https://rbleiikyergtuxqldxfh.supabase.co/storage/v1/object/public/stickers';
const PAGES: StickerPage[] = ['cartografo', 'ojo', 'guia', 'rutas', 'mundo'];
const BOOK_SCOPES: ('all' | StickerPage)[] = ['all', ...PAGES];

const UI: Record<PassportLang, {
  albumTitle: string;
  progressText: (got: number, total: number) => string;
  filterAll: string;
  filterUnlocked: string;
  filterLocked: string;
  allPages: string;
  pages: Record<StickerPage, string>;
  almostTitle: string;
  rarity: Record<StickerRarity, string>;
  unlockedLabel: string;
  lockedLabel: string;
  emptyFilter: string;
}> = {
  es: {
    albumTitle: 'Colección de Pegatinas',
    progressText: (g, t) => `${g} de ${t} pegatinas coleccionadas`,
    filterAll: 'Todas',
    filterUnlocked: 'Conseguidas',
    filterLocked: 'Faltan',
    allPages: 'Todas',
    pages: { cartografo: 'Cartógrafo', ojo: 'Ojo de Viajero', guia: 'Guía Local', rutas: 'Rutas', mundo: 'Mundo' },
    almostTitle: '¡A un paso de conseguir!',
    rarity: { common: 'Común', rare: 'Rara', epic: 'Épica', legend: 'Legendaria' },
    unlockedLabel: 'Conseguida',
    lockedLabel: 'Por desbloquear',
    emptyFilter: 'No hay pegatinas en este filtro todavía.',
  },
  eu: {
    albumTitle: 'Kromoen Bilduma',
    progressText: (g, t) => `${t} kromotik ${g} lortuta`,
    filterAll: 'Guztiak',
    filterUnlocked: 'Lortuak',
    filterLocked: 'Falta direnak',
    allPages: 'Guztiak',
    pages: { cartografo: 'Kartografoa', ojo: 'Argazkiak', guia: 'Gida', rutas: 'Ibilbideak', mundo: 'Mundua' },
    almostTitle: 'Ia lortuta!',
    rarity: { common: 'Arrunta', rare: 'Berezia', epic: 'Epikoa', legend: 'Kondaira' },
    unlockedLabel: 'Lortuta',
    lockedLabel: 'Lortzeko',
    emptyFilter: 'Ez dago kromorik iragazki honetan oraindik.',
  },
  en: {
    albumTitle: 'Sticker Collection',
    progressText: (g, t) => `${g} of ${t} stickers collected`,
    filterAll: 'All',
    filterUnlocked: 'Unlocked',
    filterLocked: 'Locked',
    allPages: 'All',
    pages: { cartografo: 'Cartographer', ojo: 'Traveler Eye', guia: 'Local Guide', rutas: 'Routes', mundo: 'World' },
    almostTitle: 'Almost there!',
    rarity: { common: 'Common', rare: 'Rare', epic: 'Epic', legend: 'Legendary' },
    unlockedLabel: 'Unlocked',
    lockedLabel: 'Locked',
    emptyFilter: 'No stickers match this filter yet.',
  },
  pt: {
    albumTitle: 'Coleção de Cromos',
    progressText: (g, t) => `${g} de ${t} cromos colecionados`,
    filterAll: 'Todos',
    filterUnlocked: 'Conquistados',
    filterLocked: 'Em falta',
    allPages: 'Todos',
    pages: { cartografo: 'Cartógrafo', ojo: 'Olho Viajante', guia: 'Guia Local', rutas: 'Rotas', mundo: 'Mundo' },
    almostTitle: 'Quase lá!',
    rarity: { common: 'Comum', rare: 'Raro', epic: 'Épico', legend: 'Lendário' },
    unlockedLabel: 'Conquistado',
    lockedLabel: 'Por desbloquear',
    emptyFilter: 'Ainda não há cromos neste filtro.',
  },
  fr: {
    albumTitle: 'Collection d’Autocollants',
    progressText: (g, t) => `${g} autocollants sur ${t}`,
    filterAll: 'Tous',
    filterUnlocked: 'Obtenus',
    filterLocked: 'Manquants',
    allPages: 'Tous',
    pages: { cartografo: 'Cartographe', ojo: 'Œil Voyageur', guia: 'Guide Local', rutas: 'Parcours', mundo: 'Monde' },
    almostTitle: 'Presque gagné !',
    rarity: { common: 'Commun', rare: 'Rare', epic: 'Épique', legend: 'Légendaire' },
    unlockedLabel: 'Obtenu',
    lockedLabel: 'À débloquer',
    emptyFilter: 'Aucun autocollant dans ce filtre pour le moment.',
  },
  de: {
    albumTitle: 'Sticker-Sammlung',
    progressText: (g, t) => `${g} von ${t} Stickern gesammelt`,
    filterAll: 'Alle',
    filterUnlocked: 'Erhalten',
    filterLocked: 'Offen',
    allPages: 'Alle',
    pages: { cartografo: 'Kartograf', ojo: 'Fotoauge', guia: 'Reiseführer', rutas: 'Routen', mundo: 'Welt' },
    almostTitle: 'Fast geschafft!',
    rarity: { common: 'Gewöhnlich', rare: 'Selten', epic: 'Episch', legend: 'Legendär' },
    unlockedLabel: 'Erhalten',
    lockedLabel: 'Noch offen',
    emptyFilter: 'Noch keine Sticker in diesem Filter.',
  },
  it: {
    albumTitle: 'Collezione di Figurine',
    progressText: (g, t) => `${g} su ${t} figurine raccolte`,
    filterAll: 'Tutte',
    filterUnlocked: 'Ottenute',
    filterLocked: 'Mancanti',
    allPages: 'Tutte',
    pages: { cartografo: 'Cartografo', ojo: 'Occhio Viaggiatore', guia: 'Guida Locale', rutas: 'Percorsi', mundo: 'Mondo' },
    almostTitle: 'Quasi fatta!',
    rarity: { common: 'Comune', rare: 'Rara', epic: 'Epica', legend: 'Leggendaria' },
    unlockedLabel: 'Ottenuta',
    lockedLabel: 'Da sbloccare',
    emptyFilter: 'Nessuna figurina in questo filtro al momento.',
  },
};

const RARITY_STYLES: Record<StickerRarity, { grad: string; pill: string; ring: string }> = {
  common: {
    grad: 'from-sky-500 to-cyan-600',
    pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40',
    ring: 'ring-sky-300/60',
  },
  rare: {
    grad: 'from-emerald-500 to-teal-600',
    pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
    ring: 'ring-emerald-300/60',
  },
  epic: {
    grad: 'from-violet-500 via-fuchsia-500 to-pink-500',
    pill: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-400/40',
    ring: 'ring-fuchsia-300/60',
  },
  legend: {
    grad: 'from-amber-400 via-orange-500 to-rose-500',
    pill: 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-400/50',
    ring: 'ring-amber-300/80',
  },
};

const ROTATIONS = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'];
function tiltFor(id: string): string {
  const sum = [...id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return ROTATIONS[sum % ROTATIONS.length];
}

function StickerIcon({ iconKey, className = 'w-8 h-8' }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'pin': return <MapPin className={className} />;
    case 'compass': return <Compass className={className} />;
    case 'map': return <MapIcon className={className} />;
    case 'trophy': return <Trophy className={className} />;
    case 'flag': return <Flag className={className} />;
    case 'globe': return <Globe2 className={className} />;
    case 'camera': return <Camera className={className} />;
    case 'sparkles': return <Sparkles className={className} />;
    case 'heart': return <Heart className={className} />;
    case 'star': return <Star className={className} />;
    case 'award': return <Award className={className} />;
    case 'message': return <MessageSquare className={className} />;
    case 'village': return <Home className={className} />;
    case 'city': return <Building2 className={className} />;
    case 'nature': return <Trees className={className} />;
    case 'heritage': return <Landmark className={className} />;
    case 'layers': return <Layers className={className} />;
    case 'users': return <Users className={className} />;
    case 'ikurrina': return <Ikurrina className="w-9 h-6 shadow-sm" />;
    default: return <Award className={className} />;
  }
}

function getStickerUrl(id: string): string {
  const fileName = `${id}.webp`;
  return supabase
    ? supabase.storage.from('stickers').getPublicUrl(fileName).data.publicUrl
    : `${SUPABASE_STICKERS_PUBLIC_URL}/${fileName}`;
}

function StickerVisual({
  item,
  lang,
  large = false,
}: {
  item: StickerItem;
  lang: PassportLang;
  large?: boolean;
}) {
  const [imgState, setImgState] = useState<'loading' | 'loaded' | 'missing'>('loading');
  const src = getStickerUrl(item.id);
  const st = RARITY_STYLES[item.rarity];
  const sizeClass = large ? 'w-32 h-32 sm:w-36 sm:h-36' : 'w-24 h-24 sm:w-28 sm:h-28';

  useEffect(() => {
    setImgState('loading');
  }, [src]);

  if (!item.unlocked) {
    return (
      <div className={`relative ${sizeClass} grid place-items-center`}>
        <div className="w-[84%] h-[84%] rounded-[28%] bg-[#d6d8de]/80 dark:bg-slate-300/20 border-4 border-white/75 dark:border-slate-400/20 shadow-sm grid place-items-center text-slate-400/70 dark:text-slate-400/45">
          <StickerIcon iconKey={item.iconKey} className={large ? 'w-10 h-10 opacity-45' : 'w-7 h-7 opacity-45'} />
        </div>
        {imgState !== 'missing' && (
          <img
            src={src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            onLoad={() => setImgState('loaded')}
            onError={() => setImgState('missing')}
            className={`pointer-events-none absolute inset-0 w-full h-full object-contain grayscale contrast-75 blur-[2px] transition-opacity duration-300 ${
              imgState === 'loaded' ? 'opacity-25 group-hover:opacity-35' : 'opacity-0'
            }`}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`relative ${sizeClass} grid place-items-center ${large ? '' : tiltFor(item.id)}`}>
      {imgState !== 'missing' && (
        <img
          src={src}
          alt={item.title[lang] ?? item.title.es}
          loading="lazy"
          decoding="async"
          onLoad={() => setImgState('loaded')}
          onError={() => setImgState('missing')}
          className={`w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.28)] transition-opacity duration-300 ${
            imgState === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
      {imgState !== 'loaded' && (
        <div
          className={`absolute inset-[8%] rounded-[28%] bg-gradient-to-br ${st.grad} text-white border-[4px] border-white dark:border-slate-100 shadow-[0_8px_18px_rgba(0,0,0,0.25)] ring-2 ${st.ring} grid place-items-center`}
        >
          <StickerIcon iconKey={item.iconKey} className={large ? 'w-12 h-12 drop-shadow' : 'w-9 h-9 drop-shadow'} />
        </div>
      )}
    </div>
  );
}

export function PassportStickersModal({ lang, passLang, stickers, onClose }: PassportStickersModalProps) {
  const ui = UI[passLang] ?? UI.es;
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [pageFilter, setPageFilter] = useState<'all' | StickerPage>('all');
  const [selected, setSelected] = useState<StickerItem | null>(null);

  const scopeStickers = useMemo(
    () => (pageFilter === 'all' ? stickers : stickers.filter((s) => s.page === pageFilter)),
    [stickers, pageFilter],
  );
  const scopeUnlocked = useMemo(() => scopeStickers.filter((s) => s.unlocked).length, [scopeStickers]);
  const scopeTotal = scopeStickers.length;
  const scopePct = scopeTotal > 0 ? ((scopeUnlocked / scopeTotal) * 100).toFixed(1) : '0.0';
  const pctLabel = passLang === 'eu' ? `% ${scopePct}` : `${scopePct}%`;
  const scopeName = pageFilter === 'all' ? ui.albumTitle : ui.pages[pageFilter];

  const closestThree = useMemo(
    () =>
      [...stickers]
        .filter((s) => !s.unlocked && s.current > 0)
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 3),
    [stickers],
  );

  const visible = useMemo(() => {
    if (statusFilter === 'unlocked') return scopeStickers.filter((s) => s.unlocked);
    if (statusFilter === 'locked') return scopeStickers.filter((s) => !s.unlocked);
    return scopeStickers;
  }, [scopeStickers, statusFilter]);

  const bookPage = Math.max(0, BOOK_SCOPES.indexOf(pageFilter));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selected) setSelected(null);
        else onClose();
      } else if (!selected && e.key === 'ArrowRight') {
        const nextIdx = Math.min(BOOK_SCOPES.length - 1, bookPage + 1);
        setPageFilter(BOOK_SCOPES[nextIdx] ?? 'all');
      } else if (!selected && e.key === 'ArrowLeft') {
        const prevIdx = Math.max(0, bookPage - 1);
        setPageFilter(BOOK_SCOPES[prevIdx] ?? 'all');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, selected, bookPage]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[99999] grid place-items-center p-3 sm:p-4 animate-fadeIn">
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ui.albumTitle}
          className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-[#fbf7ec] dark:bg-slate2-900 border-2 border-amber-200/80 dark:border-slate2-700 shadow-2xl overflow-hidden animate-popIn"
        >
          <div className="shrink-0 bg-gradient-to-r from-[#0f2942] via-[#133b5c] to-[#0284C7] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-white/15 border border-white/25 shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-700 leading-tight truncate">{ui.albumTitle}</h2>
                <p className="text-xs text-white/85 truncate">{ui.progressText(scopeUnlocked, scopeTotal)}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="px-3 py-1 rounded-xl bg-white/15 border border-white/25 backdrop-blur-sm text-center">
                <span className="font-display text-base sm:text-lg font-800 tracking-tight leading-none">
                  {pctLabel}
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
                  {scopeName} · <span className="font-600 text-forest-700/70 dark:text-sand-300/70">{scopeUnlocked} / {scopeTotal}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#0284C7]/15 text-[#0284C7] dark:text-sky-300 font-800 text-[11px] shrink-0">
                  {pctLabel}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-amber-100 dark:bg-slate2-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0f2942] via-[#0284C7] to-amber-500 transition-all duration-500"
                  style={{ width: `${scopeUnlocked === 0 ? 0 : Math.min(100, Math.max(2, Number(scopePct)))}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {([
                ['all', `${ui.filterAll} (${scopeTotal})`],
                ['unlocked', `${ui.filterUnlocked} (${scopeUnlocked})`],
                ['locked', `${ui.filterLocked} (${scopeTotal - scopeUnlocked})`],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStatusFilter(id)}
                  className={`px-3 py-1 rounded-full text-xs font-700 transition-colors cursor-pointer ${
                    statusFilter === id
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
                onClick={() => setPageFilter('all')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-600 whitespace-nowrap transition-colors cursor-pointer border ${
                  pageFilter === 'all'
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200'
                    : 'bg-white/60 dark:bg-slate2-900 border-amber-200/70 dark:border-slate2-700 text-forest-800/70 dark:text-sand-300/70 hover:bg-white'
                }`}
              >
                {ui.allPages}
              </button>
              {PAGES.map((pid) => {
                const itemsInPage = stickers.filter((s) => s.page === pid);
                const got = itemsInPage.filter((s) => s.unlocked).length;
                const active = pageFilter === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setPageFilter(pid)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-600 whitespace-nowrap transition-colors cursor-pointer border ${
                      active
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200'
                        : 'bg-white/60 dark:bg-slate2-900 border-amber-200/70 dark:border-slate2-700 text-forest-800/70 dark:text-sand-300/70 hover:bg-white'
                    }`}
                  >
                    {ui.pages[pid]} ({got}/{itemsInPage.length})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {closestThree.length > 0 && statusFilter !== 'unlocked' && pageFilter === 'all' && (
              <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-sky-50/70 dark:from-amber-950/30 dark:via-slate2-850 dark:to-sky-950/30 border border-amber-300/75 dark:border-amber-700/45">
                <div className="flex items-center gap-1.5 text-[11px] font-700 text-terracotta-600 dark:text-terracotta-300 mb-2">
                  <Flame className="w-3.5 h-3.5" />
                  <span>{ui.almostTitle}</span>
                </div>
                <div className="grid sm:grid-cols-3 gap-2">
                  {closestThree.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelected(s)}
                      className="flex items-center gap-2 p-2 rounded-xl bg-white/85 dark:bg-slate2-900/80 border border-amber-200/70 dark:border-slate2-800 text-left hover:border-amber-400 transition-colors cursor-pointer"
                    >
                      <div className={`grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br ${RARITY_STYLES[s.rarity].grad} text-white shrink-0 opacity-85`}>
                        <StickerIcon iconKey={s.iconKey} className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-700 text-forest-900 dark:text-sand-100 truncate">
                          {s.title[passLang] ?? s.title.es}
                        </p>
                        <p className="text-[10px] font-700 text-forest-700/65 dark:text-sand-300/65">
                          {s.current} / {s.target}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <AlbumBookPager
              page={bookPage}
              totalPages={BOOK_SCOPES.length}
              pageLabel={pageFilter === 'all' ? ui.allPages : ui.pages[pageFilter]}
              onPageChange={(idx) => setPageFilter(BOOK_SCOPES[idx] ?? 'all')}
              lang={lang}
            >
              {visible.length === 0 ? (
                <p className="py-10 text-center text-sm text-forest-800/70 dark:text-sand-300/70">
                  {ui.emptyFilter}
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-6">
                  {visible.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelected(s)}
                      className="group flex flex-col items-center text-center select-none cursor-pointer transition-transform hover:scale-105 active:scale-95"
                    >
                      <StickerVisual item={s} lang={passLang} />
                      <p className={`mt-1.5 text-xs sm:text-[13px] font-700 leading-tight max-w-full px-1 truncate ${
                        s.unlocked ? 'text-forest-900 dark:text-sand-100' : 'text-forest-800/60 dark:text-sand-300/65'
                      }`}>
                        {s.title[passLang] ?? s.title.es}
                      </p>
                      {!s.unlocked && s.target > 1 && (
                        <span className="text-[10px] font-700 text-forest-700/50 dark:text-sand-300/50 mt-0.5">
                          {s.current} / {s.target}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </AlbumBookPager>
          </div>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-[100001] grid place-items-center p-4 animate-fadeIn">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-sm rounded-3xl bg-[#fbf7ec] dark:bg-slate2-900 border-2 border-amber-200/80 dark:border-slate2-700 p-6 text-center shadow-2xl animate-popIn flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close"
              className="absolute top-3.5 right-3.5 grid place-items-center w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-forest-900 dark:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-800 uppercase tracking-wider border ${RARITY_STYLES[selected.rarity].pill}`}>
              {ui.rarity[selected.rarity]} · {ui.pages[selected.page]}
            </span>

            <div className="my-4">
              <StickerVisual item={selected} lang={passLang} large />
            </div>

            <h3 className="font-display text-xl font-800 text-forest-900 dark:text-sand-100">
              {selected.title[passLang] ?? selected.title.es}
            </h3>
            <p className="text-xs sm:text-sm text-forest-700/75 dark:text-sand-300/75 mt-1.5 leading-relaxed">
              {selected.desc[passLang] ?? selected.desc.es}
            </p>

            {selected.unlocked ? (
              <span className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-700">
                ✓ {ui.unlockedLabel}
              </span>
            ) : (
              <div className="w-full mt-4 p-3 rounded-2xl bg-white/80 dark:bg-slate2-850 border border-amber-200/70 dark:border-slate2-800">
                <div className="flex items-center justify-between text-xs font-700 text-forest-800 dark:text-sand-200 mb-1.5">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Lock className="w-3 h-3" /> {ui.lockedLabel}
                  </span>
                  <span>{selected.current} / {selected.target}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-amber-100 dark:bg-slate2-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-amber-500"
                    style={{ width: `${selected.pct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>,
    document.body,
  );
}