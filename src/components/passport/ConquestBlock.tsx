import { useState, type ReactNode } from 'react';
import { Landmark, Map as MapIcon } from 'lucide-react';
import { AnimatedBar } from './AnimatedBar';
import type { LangCode, Spot } from '@/lib/types';
import { type PassportT, type PassportLang } from '@/lib/passport-strings';
import type { ConquestSnapshot } from '@/lib/passport-conquest';
import { PassportStampsModal } from './PassportStampsModal';
import { PassportPostcardsModal } from './PassportPostcardsModal';

const TO_APP_LANG: Record<PassportLang, LangCode> = {
  es: 'ES', eu: 'EUS', en: 'EN', pt: 'PT', fr: 'FR', de: 'DE', it: 'IT',
};

interface ConquestBlockProps {
  t: PassportT;
  lang: PassportLang;
  snapshot: ConquestSnapshot;
  visitedSpots: Spot[];
  onExplore: () => void;
}

type OpenList = 'capitals' | 'countries' | null;

export function ConquestBlock({ t, lang, snapshot, visitedSpots, onExplore }: ConquestBlockProps) {
  const [open, setOpen] = useState<OpenList>(null);

  const capitalsVisited = snapshot.capitals.filter((c) => c.visited).length;
  const capitalsTotal = snapshot.capitals.length;
  const { countriesVisited, countriesTotal } = snapshot;
  const worldPct = ((countriesVisited / countriesTotal) * 100).toFixed(1);

  const cards: { id: string; icon: ReactNode; label: string; value: string; pct: number; onClick: () => void }[] = [
    {
      id: 'capitals',
      icon: <Landmark className="w-5 h-5" />,
      label: t('capitalsMetric'),
      value: `${capitalsVisited} / ${capitalsTotal}`,
      pct: (capitalsVisited / capitalsTotal) * 100,
      onClick: () => setOpen('capitals'),
    },
    {
      id: 'world',
      icon: <MapIcon className="w-5 h-5" />,
      label: t('worldMetric'),
      value: `${countriesVisited} / ${countriesTotal}`,
      pct: Number(worldPct),
      onClick: () => setOpen('countries'),
    },
  ];

  return (
    <section className="mb-4 sm:mb-5">
      <h2 className="text-xs font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60 mb-2.5">{t('conquestTitle')}</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        {cards.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={c.onClick}
            className="flex flex-col items-stretch w-full h-full text-left p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 shadow-soft hover:border-forest-300 dark:hover:border-slate2-700 hover:shadow-lift transition-all cursor-pointer"
          >
            <div className="flex items-start gap-1.5 sm:gap-2 min-h-[24px] text-forest-600 dark:text-forest-300">
              <span className="shrink-0 mt-0.5">{c.icon}</span>
              <span className="text-[10px] sm:text-[11px] leading-tight uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70">{c.label}</span>
            </div>
            <div className="font-display text-xl sm:text-2xl font-700 text-forest-800 dark:text-sand-100 mt-1.5">{c.value}</div>
            <div className="mt-auto pt-2.5 w-full">
              <AnimatedBar pct={c.pct} className="h-1.5 rounded-full bg-forest-100 dark:bg-slate2-800 overflow-hidden" fillClassName="h-full rounded-full bg-gradient-to-r from-forest-500 to-terracotta-500" />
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
    </section>
  );
}