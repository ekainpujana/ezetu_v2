import { Landmark, Lock } from 'lucide-react';
import { CategoryIcon, type EzetuCategory } from '../CategoryIcon';
import { AnimatedBar } from './AnimatedBar';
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

const BAR_FILL_STYLE: Record<Tier, string> = {
  0: 'bg-gradient-to-r from-forest-500 to-terracotta-500',
  1: 'bg-gradient-to-r from-amber-500 to-slate-400',
  2: 'bg-gradient-to-r from-slate-400 to-yellow-500',
  3: 'bg-gradient-to-r from-yellow-500 to-sky-400',
  4: 'bg-gradient-to-r from-sky-500 to-emerald-500',
  5: 'bg-gradient-to-r from-emerald-500 via-amber-400 to-sky-500',
};

const PIP_COLOR: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'bg-amber-500 border-amber-600',
  2: 'bg-slate-400 border-slate-500',
  3: 'bg-yellow-400 border-yellow-500',
  4: 'bg-sky-400 border-sky-500',
  5: 'bg-emerald-500 border-emerald-600',
};

const MAX_TIER: Tier = 5;
const ALL_MEDAL_TIERS = [1, 2, 3, 4, 5] as const;

export function RetoBadgesBlock({ t, values, tiers }: RetoBadgesBlockProps) {
  return (
    <section className="mb-8">
      <h2 className="font-display text-2xl font-700 text-forest-800 dark:text-sand-100 mb-4">{t('retosTitle')}</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {RETOS.map((reto) => {
          const categoryIcon = CATEGORY_ICONS[reto.id];
          const Icon = ICONS[reto.id] ?? Compass;
          const tier = tiers[reto.id];
          const value = values[reto.id];
          const base = tier > 0 ? reto.thresholds[tier - 1] : 0;
          const target = tier < MAX_TIER ? reto.thresholds[tier] : reto.thresholds[MAX_TIER - 1];
          const pct = tier >= MAX_TIER ? 100 : Math.min(100, Math.max(0, ((value - base) / (target - base)) * 100));
          const tierName = t(TIER_NAME_KEY[tier]);
          const nextTierName = tier < MAX_TIER ? t(TIER_NAME_KEY[tier + 1]) : '';
          const hasMedal = tier > 0;

          return (
            <div
              key={reto.id}
              className={`relative overflow-hidden p-5 rounded-2xl border transition-all ${CARD_STYLE[tier]}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className={`grid place-items-center w-11 h-11 rounded-2xl ${
                  hasMedal
                    ? 'bg-white/90 dark:bg-slate2-900/90 shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                    : 'bg-forest-50 dark:bg-slate2-900 text-forest-600 dark:text-forest-300'
                }`}>
                  {categoryIcon ? (
                    <CategoryIcon category={categoryIcon} variant="duotone" className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>

                {hasMedal ? (
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-700 uppercase tracking-wider ${BADGE_PILL_STYLE[tier]}`}>
                      {tierName}
                    </span>
                    <RetoMedal tier={tier} className="w-10 h-10 -my-1" />
                  </div>
                ) : (
                  <div className={`flex items-center gap-1 text-xs font-600 ${BADGE_PILL_STYLE[0]}`}>
                    <Lock className="w-3 h-3" />
                    <span>{tierName}</span>
                  </div>
                )}
              </div>

              <h3 className="font-700 text-forest-800 dark:text-sand-100 mt-3">{t(COPY_KEYS[reto.id].name)}</h3>
              <p className="text-xs text-forest-700/60 dark:text-sand-300/60 mt-0.5">{t(COPY_KEYS[reto.id].desc)}</p>

              {/* Escalera de 5 medallas */}
              <div className="mt-3.5 flex items-center gap-1.5" aria-label={tierName}>
                {ALL_MEDAL_TIERS.map((lvl) => {
                  const unlocked = tier >= lvl;
                  const isNext = tier + 1 === lvl;
                  return (
                    <span
                      key={lvl}
                      title={t(TIER_NAME_KEY[lvl])}
                      className={`h-2 flex-1 rounded-full border transition-all ${
                        unlocked
                          ? `${PIP_COLOR[lvl]} shadow-sm`
                          : isNext
                          ? 'bg-forest-200/80 dark:bg-slate2-700 border-forest-400/60 dark:border-slate2-500 animate-pulse'
                          : 'bg-forest-100/70 dark:bg-slate2-800/80 border-transparent'
                      }`}
                    />
                  );
                })}
              </div>

              <AnimatedBar
                pct={pct}
                className="mt-2.5 h-2 rounded-full bg-forest-100 dark:bg-slate2-800 overflow-hidden"
                fillClassName={`h-full rounded-full ${BAR_FILL_STYLE[tier]}`}
              />

              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <p className={hasMedal ? 'font-600 text-forest-800 dark:text-sand-100' : 'text-forest-700/70 dark:text-sand-300/70'}>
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