import { Landmark, Lock } from 'lucide-react';
import { CategoryIcon, type EzetuCategory } from '../CategoryIcon';
import { RetoMedal } from './RetoMedal';
import { RETOS, type RetoId, type Tier } from '@/lib/passport-progress';
import { type PassportKey, type PassportT } from '@/lib/passport-strings';

interface RetoBadgesBlockProps {
  t: PassportT;
  values: Record<RetoId, number>;
  tiers: Record<RetoId, Tier>;
}

const CATEGORY_ICONS: Partial<Record<RetoId, EzetuCategory>> = {
  alma: 'village',
  hiritarra: 'city',
  naturazalea: 'nature',
};

function RetoCustomIcon({ id, className = 'w-5 h-5' }: { id: RetoId; className?: string }) {
  if (id === 'kartografoa') {
    return (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} shrink-0 text-sky-600 dark:text-sky-400`}>
        <path d="M11 21 6.2 12.7a5.5 5.5 0 1 1 9.6 0L11 21Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="11" cy="9.8" r="2.1" fill="currentColor" />
        <path d="M18.5 3l.7 1.8L21 5.5l-1.8.7-.7 1.8-.7-1.8L16 5.5l1.8-.7.7-1.8Z" fill="currentColor" />
      </svg>
    );
  }
  if (id === 'guia') {
    return (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} shrink-0 text-amber-600 dark:text-amber-400`}>
        <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7.5a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V16.3A2.5 2.5 0 0 1 4 14V6.5Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 7l1 2.1 2.3.3-1.65 1.6.4 2.3-2.05-1.1-2.05 1.1.4-2.3-1.65-1.6 2.3-.3L12 7Z" fill="currentColor" />
      </svg>
    );
  }
  if (id === 'ojo') {
    return (
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} shrink-0 text-teal-600 dark:text-teal-400`}>
        <path d="M3 8.5a2 2 0 0 1 2-2h2.5l1.3-2h6.4l1.3 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="13" r="3.8" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="13" r="1.4" fill="currentColor" />
        <circle cx="17.5" cy="9.5" r="0.9" fill="currentColor" />
      </svg>
    );
  }
  return <Landmark className={className} />;
}

const COPY_KEYS: Record<RetoId, { name: PassportKey; desc: PassportKey }> = {
  alma: { name: 'retoName_alma', desc: 'retoDesc_alma' },
  hiritarra: { name: 'retoName_hiritarra', desc: 'retoDesc_hiritarra' },
  naturazalea: { name: 'retoName_naturazalea', desc: 'retoDesc_naturazalea' },
  ondarezalea: { name: 'retoName_ondarezalea', desc: 'retoDesc_ondarezalea' },
  kartografoa: { name: 'retoName_kartografoa', desc: 'retoDesc_kartografoa' },
  ojo: { name: 'retoName_ojo', desc: 'retoDesc_ojo' },
  guia: { name: 'retoName_guia', desc: 'retoDesc_guia' },
};

const TIER_NAME_KEY: Record<Tier, PassportKey> = {
  0: 'tierNone',
  1: 'tierBronze',
  2: 'tierSilver',
  3: 'tierGold',
  4: 'tierPlatinum',
  5: 'tierLegend',
};

const CARD_STYLE: Record<Tier, string> = {
  0: 'bg-white dark:bg-slate2-850 border-forest-100 dark:border-slate2-800 shadow-soft',
  1: 'bg-gradient-to-br from-amber-50/85 via-white to-orange-50/50 dark:from-amber-950/30 dark:via-slate2-850 dark:to-slate2-900 border-amber-300/90 dark:border-amber-700/60 shadow-[0_8px_24px_-10px_rgba(217,119,6,0.35)]',
  2: 'bg-gradient-to-br from-slate-100/90 via-white to-sky-50/40 dark:from-slate-800/70 dark:via-slate2-850 dark:to-slate2-900 border-slate-300 dark:border-slate-500/70 shadow-[0_8px_24px_-10px_rgba(100,116,139,0.35)]',
  3: 'bg-gradient-to-br from-yellow-50/90 via-white to-amber-50/60 dark:from-yellow-950/30 dark:via-slate2-850 dark:to-slate2-900 border-yellow-400/90 dark:border-yellow-600/60 shadow-[0_8px_28px_-10px_rgba(234,179,8,0.4)]',
  4: 'bg-gradient-to-br from-sky-50/90 via-white to-cyan-50/60 dark:from-sky-950/35 dark:via-slate2-850 dark:to-slate2-900 border-sky-400/90 dark:border-sky-500/60 shadow-[0_8px_28px_-10px_rgba(14,165,233,0.4)]',
  5: 'bg-gradient-to-br from-emerald-50/90 via-amber-50/40 to-sky-50/50 dark:from-emerald-950/35 dark:via-slate2-850 dark:to-amber-950/30 border-emerald-400 dark:border-emerald-500/70 shadow-[0_10px_32px_-10px_rgba(16,185,129,0.45)]',
};

const BADGE_PILL_STYLE: Record<Tier, string> = {
  0: 'text-forest-700/50 dark:text-sand-300/50',
  1: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/40',
  2: 'bg-slate-500/15 text-slate-700 dark:text-slate-200 border border-slate-400/40',
  3: 'bg-yellow-500/20 text-yellow-800 dark:text-yellow-300 border border-yellow-400/50',
  4: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-400/50',
  5: 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-400/50',
};

const PIP_FILL: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'bg-amber-500',
  2: 'bg-slate-400',
  3: 'bg-yellow-400',
  4: 'bg-sky-400',
  5: 'bg-emerald-500',
};

const MAX_TIER: Tier = 5;
const ALL_MEDAL_TIERS = [1, 2, 3, 4, 5] as const;

export function RetoBadgesBlock({ t, values, tiers }: RetoBadgesBlockProps) {
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalUnlocked = 0;
  for (const r of RETOS) {
    const tr = tiers[r.id];
    totalUnlocked += tr;
    for (const lvl of ALL_MEDAL_TIERS) {
      if (tr >= lvl) counts[lvl]++;
    }
  }

  return (
    <section className="space-y-4">
      {/* Vitrina resumen de medallas */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 shadow-soft">
        <div className="flex items-center gap-2">
          <span className="font-display text-lg font-700 text-forest-800 dark:text-sand-100">{t('retosTitle')}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-forest-100 dark:bg-slate2-800 text-xs font-700 text-forest-700 dark:text-sand-200">
            {totalUnlocked} / {RETOS.length * 5}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ALL_MEDAL_TIERS.map((lvl) => (
            <div
              key={lvl}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-700 border ${
                counts[lvl] > 0
                  ? BADGE_PILL_STYLE[lvl]
                  : 'border-forest-100 dark:border-slate2-800 text-forest-700/40 dark:text-sand-300/40'
              }`}
              title={t(TIER_NAME_KEY[lvl])}
            >
              <RetoMedal tier={lvl} className="w-4 h-4" />
              <span>{counts[lvl]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Rejilla de 7 retos más estilizada */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {RETOS.map((reto) => {
          const categoryIcon = CATEGORY_ICONS[reto.id];
          const tier = tiers[reto.id];
          const value = values[reto.id];
          const base = tier > 0 ? reto.thresholds[tier - 1] : 0;
          const target = tier < MAX_TIER ? reto.thresholds[tier] : reto.thresholds[MAX_TIER - 1];
          const pct = tier >= MAX_TIER ? 100 : Math.min(100, Math.max(0, ((value - base) / (target - base)) * 100));
          const tierName = t(TIER_NAME_KEY[tier]);
          const nextTierName = tier < MAX_TIER ? t(TIER_NAME_KEY[tier + 1]) : '';
          const hasMedal = tier > 0;
          const almostThere = tier < MAX_TIER && pct >= 75;

          return (
            <div
              key={reto.id}
              className={`relative overflow-hidden p-4 rounded-2xl border transition-all ${CARD_STYLE[tier]} ${
                almostThere ? 'ring-2 ring-terracotta-400/50' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`grid place-items-center w-10 h-10 rounded-xl shrink-0 text-forest-600 dark:text-forest-300 ${
                    hasMedal
                      ? 'bg-white/90 dark:bg-slate2-900/90 shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                      : 'bg-forest-50 dark:bg-slate2-900'
                  }`}>
                    {categoryIcon ? (
                      <CategoryIcon category={categoryIcon} variant="duotone" className="w-5 h-5" />
                    ) : (
                      <RetoCustomIcon id={reto.id} className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-700 text-sm sm:text-base text-forest-800 dark:text-sand-100 truncate">
                      {t(COPY_KEYS[reto.id].name)}
                    </h3>
                    <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60 truncate">
                      {t(COPY_KEYS[reto.id].desc)}
                    </p>
                  </div>
                </div>

                {hasMedal ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-700 uppercase tracking-wider ${BADGE_PILL_STYLE[tier]}`}>
                      {tierName}
                    </span>
                    <RetoMedal tier={tier} className="w-9 h-9" />
                  </div>
                ) : (
                  <div className={`flex items-center gap-1 text-[11px] font-600 shrink-0 ${BADGE_PILL_STYLE[0]}`}>
                    <Lock className="w-3 h-3" />
                    <span>0/5</span>
                  </div>
                )}
              </div>

              {/* Barra única de 5 tramos: los ya ganados enteros, y el siguiente rellenándose en vivo */}
              <div className="mt-3.5 flex items-center gap-1.5" aria-label={tierName}>
                {ALL_MEDAL_TIERS.map((lvl) => {
                  const unlocked = tier >= lvl;
                  const isNext = tier + 1 === lvl;
                  return (
                    <div
                      key={lvl}
                      title={t(TIER_NAME_KEY[lvl])}
                      className="h-2.5 flex-1 rounded-full bg-forest-100/80 dark:bg-slate2-800 overflow-hidden"
                    >
                      {unlocked ? (
                        <div className={`h-full w-full ${PIP_FILL[lvl]}`} />
                      ) : isNext ? (
                        <div
                          className={`h-full ${PIP_FILL[lvl]} transition-all duration-700`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <p className={hasMedal ? 'font-600 text-forest-800 dark:text-sand-100' : 'text-forest-700/70 dark:text-sand-300/70'}>
                  {almostThere && <span className="mr-1">⚡</span>}
                  {tier >= MAX_TIER
                    ? t('tierDone')
                    : t('nextTier', { value, total: target, tier: nextTierName })}
                </p>
                <span className="text-[11px] font-700 text-forest-700/50 dark:text-sand-300/50 shrink-0">
                  {tier}/5
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}