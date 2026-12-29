import { useState, type ReactNode } from 'react';
import { Landmark, Sparkles, Stamp } from 'lucide-react';
import { AnimatedBar } from './AnimatedBar';
import type { LangCode, Spot } from '@/lib/types';
import { type PassportT, type PassportLang } from '@/lib/passport-strings';
import type { ConquestSnapshot } from '@/lib/passport-conquest';
import type { StickerItem } from '@/lib/stickers-catalog';
import { PassportStampsModal } from './PassportStampsModal';
import { PassportPostcardsModal } from './PassportPostcardsModal';
import { PassportStickersModal } from './PassportStickersModal';

const TO_APP_LANG: Record<PassportLang, LangCode> = {
  es: 'ES', eu: 'EUS', en: 'EN', pt: 'PT', fr: 'FR', de: 'DE', it: 'IT',
};

const COLLECTION_COPY: Record<PassportLang, {
  sectionTitle: string;
  stamps: string;
  postcards: string;
  stickers: string;
}> = {
  es: {
    sectionTitle: 'Tus Colecciones',
    stamps: 'Colección de Sellos',
    postcards: 'Colección de Postales',
    stickers: 'Colección de Pegatinas',
  },
  eu: {
    sectionTitle: 'Zure Bildumak',
    stamps: 'Zigilu Bilduma',
    postcards: 'Postal Bilduma',
    stickers: 'Kromo Bilduma',
  },
  en: {
    sectionTitle: 'Your Collections',
    stamps: 'Stamp Collection',
    postcards: 'Postcard Collection',
    stickers: 'Sticker Collection',
  },
  pt: {
    sectionTitle: 'As Tuas Coleções',
    stamps: 'Coleção de Carimbos',
    postcards: 'Coleção de Postais',
    stickers: 'Coleção de Cromos',
  },
  fr: {
    sectionTitle: 'Tes Collections',
    stamps: 'Collection de Tampons',
    postcards: 'Collection de Cartes',
    stickers: 'Collection d’Autocollants',
  },
  de: {
    sectionTitle: 'Deine Sammlungen',
    stamps: 'Stempelsammlung',
    postcards: 'Postkartensammlung',
    stickers: 'Stickersammlung',
  },
  it: {
    sectionTitle: 'Le Tue Collezioni',
    stamps: 'Collezione di Timbri',
    postcards: 'Collezione di Cartoline',
    stickers: 'Collezione di Figurine',
  },
};

interface ConquestBlockProps {
  t: PassportT;
  lang: PassportLang;
  snapshot: ConquestSnapshot;
  visitedSpots: Spot[];
  stickers: StickerItem[];
  stickersOpen: boolean;
  onOpenStickersChange: (open: boolean) => void;
  onExplore: () => void;
}

type OpenList = 'capitals' | 'countries' | null;

export function ConquestBlock({
  lang,
  snapshot,
  visitedSpots,
  stickers,
  stickersOpen,
  onOpenStickersChange,
  onExplore,
}: ConquestBlockProps) {
  const [open, setOpen] = useState<OpenList>(null);
  const copy = COLLECTION_COPY[lang] ?? COLLECTION_COPY.es;

  const capitalsVisited = snapshot.capitals.filter((c) => c.visited).length;
  const capitalsTotal = snapshot.capitals.length;
  const { countriesVisited, countriesTotal } = snapshot;
  const worldPct = ((countriesVisited / countriesTotal) * 100).toFixed(1);
  const stickersGot = stickers.filter((s) => s.unlocked).length;
  const stickersTotal = stickers.length;
  const stickersPct = stickersTotal > 0 ? (stickersGot / stickersTotal) * 100 : 0;

  const cards: { id: string; icon: ReactNode; label: string; value: string; pct: number; fill: string; onClick: () => void }[] = [
    {
      id: 'world',
      icon: <Stamp className="w-5 h-5" />,
      label: copy.stamps,
      value: `${countriesVisited} / ${countriesTotal}`,
      pct: Number(worldPct),
      fill: 'from-[#0284C7] to-emerald-500',
      onClick: () => setOpen('countries'),
    },
    {
      id: 'capitals',
      icon: <Landmark className="w-5 h-5" />,
      label: copy.postcards,
      value: `${capitalsVisited} / ${capitalsTotal}`,
      pct: (capitalsVisited / capitalsTotal) * 100,
      fill: 'from-amber-500 to-terracotta-500',
      onClick: () => setOpen('capitals'),
    },
    {
      id: 'stickers',
      icon: <Sparkles className="w-5 h-5" />,
      label: copy.stickers,
      value: `${stickersGot} / ${stickersTotal}`,
      pct: stickersPct,
      fill: 'from-fuchsia-500 to-amber-500',
      onClick: () => onOpenStickersChange(true),
    },
  ];

  return (
    <section className="mb-4 sm:mb-5">
      <h2 className="text-xs font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60 mb-2.5">{copy.sectionTitle}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
        {cards.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={c.onClick}
            className={`flex flex-col items-stretch w-full h-full text-left p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 shadow-soft hover:border-forest-300 dark:hover:border-slate2-700 hover:shadow-lift transition-all cursor-pointer ${
              c.id === 'stickers' ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className="flex items-start gap-1.5 sm:gap-2 min-h-[24px] text-forest-600 dark:text-forest-300">
              <span className="shrink-0 mt-0.5">{c.icon}</span>
              <span className="text-[10px] sm:text-[11px] leading-tight uppercase tracking-wider font-700 text-forest-700/75 dark:text-sand-300/75">{c.label}</span>
            </div>
            <div className="font-display text-xl sm:text-2xl font-700 text-forest-800 dark:text-sand-100 mt-1.5">{c.value}</div>
            <div className="mt-auto pt-2.5 w-full">
              <AnimatedBar pct={c.pct} className="h-1.5 rounded-full bg-forest-100 dark:bg-slate2-800 overflow-hidden" fillClassName={`h-full rounded-full bg-gradient-to-r ${c.fill}`} />
            </div>
          </button>
        ))}
      </div>

      {open === 'capitals' && (
        <PassportPostcardsModal
          lang={TO_APP_LANG[lang]}
          snapshot={snapshot}
          onExplore={() => { setOpen(null); onExplore(); }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'countries' && (
        <PassportStampsModal
          lang={TO_APP_LANG[lang]}
          snapshot={snapshot}
          visitedSpots={visitedSpots}
          onExplore={() => { setOpen(null); onExplore(); }}
          onClose={() => setOpen(null)}
        />
      )}
      {stickersOpen && (
        <PassportStickersModal
          lang={TO_APP_LANG[lang]}
          passLang={lang}
          stickers={stickers}
          onClose={() => onOpenStickersChange(false)}
        />
      )}
    </section>
  );
}