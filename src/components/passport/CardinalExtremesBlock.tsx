import { useMemo } from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Compass, MapPin } from 'lucide-react';
import type { LangCode, Spot } from '@/lib/types';
import type { PassportLang } from '@/lib/passport-strings';
import { localizedSpotName, getLocalizedCountry } from '@/lib/utils';

interface CardinalExtremesBlockProps {
  lang: PassportLang;
  appLang: LangCode;
  visitedSpots: Spot[];
  onViewOnMap: (spot: Spot) => void;
}

const COPY: Record<PassportLang, {
  title: string;
  north: string;
  south: string;
  west: string;
  east: string;
  nDir: string;
  sDir: string;
  wDir: string;
  eDir: string;
}> = {
  es: { title: 'Tus 4 puntos cardinales', north: 'Más al Norte', south: 'Más al Sur', west: 'Más al Oeste', east: 'Más al Este', nDir: 'N', sDir: 'S', wDir: 'O', eDir: 'E' },
  eu: { title: 'Zure 4 puntu kardinalak', north: 'Iparralderen', south: 'Hegoalderen', west: 'Mendebalderen', east: 'Ekialderen', nDir: 'I', sDir: 'H', wDir: 'M', eDir: 'E' },
  en: { title: 'Your 4 cardinal extremes', north: 'Furthest North', south: 'Furthest South', west: 'Furthest West', east: 'Furthest East', nDir: 'N', sDir: 'S', wDir: 'W', eDir: 'E' },
  pt: { title: 'Os teus 4 pontos cardeais', north: 'Mais a Norte', south: 'Mais a Sul', west: 'Mais a Oeste', east: 'Mais a Este', nDir: 'N', sDir: 'S', wDir: 'O', eDir: 'E' },
  fr: { title: 'Tes 4 points cardinaux', north: 'Plus au Nord', south: 'Plus au Sud', west: 'Plus à l’Ouest', east: 'Plus à l’Est', nDir: 'N', sDir: 'S', wDir: 'O', eDir: 'E' },
  de: { title: 'Deine 4 Himmelsrichtungen', north: 'Nördlichster', south: 'Südlichster', west: 'Westlichster', east: 'Östlichster', nDir: 'N', sDir: 'S', wDir: 'W', eDir: 'O' },
  it: { title: 'I tuoi 4 punti cardinali', north: 'Più a Nord', south: 'Più a Sud', west: 'Più a Ovest', east: 'Più a Est', nDir: 'N', sDir: 'S', wDir: 'O', eDir: 'E' },
};

function fmtCoord(val: number, posDir: string, negDir: string): string {
  return `${Math.abs(val).toFixed(2)}° ${val >= 0 ? posDir : negDir}`;
}

export function CardinalExtremesBlock({ lang, appLang, visitedSpots, onViewOnMap }: CardinalExtremesBlockProps) {
  const c = COPY[lang] ?? COPY.es;

  const extremes = useMemo(() => {
    const valid = visitedSpots.filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude));
    if (valid.length === 0) return null;

    let north = valid[0];
    let south = valid[0];
    let west = valid[0];
    let east = valid[0];

    for (const s of valid) {
      if (s.latitude > north.latitude) north = s;
      if (s.latitude < south.latitude) south = s;
      if (s.longitude < west.longitude) west = s;
      if (s.longitude > east.longitude) east = s;
    }

    return [
      { key: 'n', label: c.north, icon: ArrowUp, spot: north, coord: fmtCoord(north.latitude, c.nDir, c.sDir), accent: 'text-sky-600 dark:text-sky-400 bg-sky-500/10' },
      { key: 's', label: c.south, icon: ArrowDown, spot: south, coord: fmtCoord(south.latitude, c.nDir, c.sDir), accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/10' },
      { key: 'w', label: c.west, icon: ArrowLeft, spot: west, coord: fmtCoord(west.longitude, c.eDir, c.wDir), accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10' },
      { key: 'e', label: c.east, icon: ArrowRight, spot: east, coord: fmtCoord(east.longitude, c.eDir, c.wDir), accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10' },
    ];
  }, [visitedSpots, c]);

  if (!extremes) return null;

  return (
    <section className="rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 shadow-soft p-4">
      <div className="flex items-center gap-2 mb-3">
        <Compass className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
        <h3 className="text-xs font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70">
          {c.title}
        </h3>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {extremes.map((item) => {
          const Icon = item.icon;
          const country = getLocalizedCountry(item.spot, appLang).name;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onViewOnMap(item.spot)}
              className="flex flex-col text-left p-3 rounded-xl bg-sand-50/70 dark:bg-slate2-900 border border-forest-100/80 dark:border-slate2-800 hover:border-[#0284C7]/50 hover:shadow-sm transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-700 ${item.accent}`}>
                  <Icon className="w-3 h-3" />
                  {item.label}
                </span>
                <span className="font-mono text-[10px] font-700 text-forest-700/55 dark:text-sand-300/55">
                  {item.coord}
                </span>
              </div>
              <p className="font-700 text-xs sm:text-sm text-forest-900 dark:text-sand-100 mt-2 truncate w-full group-hover:text-[#0284C7] dark:group-hover:text-sky-300 transition-colors">
                {localizedSpotName(item.spot, appLang)}
              </p>
              <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60 truncate w-full flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{country}</span>
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}