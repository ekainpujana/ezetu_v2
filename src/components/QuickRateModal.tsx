import { useState } from 'react';
import { X, Star, Sparkles, Check, Edit3, ArrowRight } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { upsertRating } from '@/lib/data';
import type { Spot } from '@/lib/types';
import { categoryColor, localizedSpotName } from '@/lib/utils';
import { geoLabel } from '@/lib/geo';
import { getOverride, saveRatingOverride, computeWeightedVote } from '@/lib/rating-overrides';
import { criterionName, criterionTooltip, type CriterionIndex } from '@/lib/ratings-i18n';
import { CategoryIcon } from './CategoryIcon';

interface QuickRateModalProps {
  spot: Spot;
  onClose: () => void;
}

export function QuickRateModal({ spot, onClose }: QuickRateModalProps) {
  const { lang, t, userReviews, saveUserReview, showToast, bumpSpotsRefresh } = useApp();
  const existingReview = userReviews[spot.id];
  const existingOverride = getOverride(spot.id);

  // Si ya existía valoración, empezamos en modo confirmación/pregunta
  const [isEditing, setIsEditing] = useState(!existingReview);

  // Valores de valoración
  const [overall, setOverall] = useState<number>(existingReview?.overall ?? existingOverride?.userVote?.overall ?? 0);
  const [hoverOverall, setHoverOverall] = useState<number>(0);
  const [subRatings, setSubRatings] = useState({
    photogenic: existingOverride?.userVote?.photogenic ?? existingReview?.photogenic ?? 0,
    tranquility: existingOverride?.userVote?.tranquility ?? existingReview?.tranquility ?? 0,
    accessibility: existingOverride?.userVote?.accessibility ?? existingReview?.accessibility ?? 0,
  });
  const [openTip, setOpenTip] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const displayName = localizedSpotName(spot, lang);
  const cc = categoryColor(spot.category);

  const handleSave = async () => {
    if (overall < 1 || saving) return;
    setSaving(true);

    const isFirstTime = !existingReview && !existingOverride;
    const baseCount = spot.ratings_count || 0;
    const baseRating = spot.bayesian_rating || 0;
    const pVal = subRatings.photogenic || overall;
    const tVal = subRatings.tranquility || overall;
    const aVal = subRatings.accessibility || overall;

    // 1. Guardar en memoria de overrides (actualiza ranking y mapa en tiempo real)
    saveRatingOverride({
      spotId: spot.id,
      baseRating,
      baseCount,
      basePhotogenic: baseRating,
      baseTranquility: baseRating,
      baseAccessibility: baseRating,
      overall,
      photogenic: pVal,
      tranquility: tVal,
      accessibility: aVal,
      isFirstVote: isFirstTime,
      previousVote: existingOverride?.userVote ?? (
        existingReview
          ? {
              overall: existingReview.overall,
              photogenic: existingReview.photogenic ?? existingReview.overall,
              tranquility: existingReview.tranquility ?? existingReview.overall,
              accessibility: existingReview.accessibility ?? existingReview.overall,
            }
          : null
      ),
    });

    // 2. Guardar en las reseñas de usuario con puntuación ponderada /100
    const weightedScore = Math.round(computeWeightedVote(overall, pVal, tVal, aVal) * 20);
    saveUserReview({
      spotId: spot.id,
      spotName: displayName,
      province: spot.province ?? spot.country,
      image: spot.cover_photo?.image_url,
      overall,
      photogenic: pVal,
      tranquility: tVal,
      accessibility: aVal,
      weightedScore,
      date: new Date().toISOString(),
    });

    // 3. Esperar a que Supabase guarde el voto ANTES de refrescar
    try {
      await upsertRating(spot.id, pVal, tVal, aVal, overall);
    } catch { /* fallback local ya guardado */ }

    // 4. Forzar refresco visual ya con el voto en la nube
    bumpSpotsRefresh();
    setSaving(false);

    // 4. Notificación honesta de puntos ganados
    if (isFirstTime) {
      showToast(
        lang === 'EUS'
          ? '⭐ Lekua baloratuta! +30 puntu zure Pasaporterako'
          : lang === 'PT'
          ? '⭐ Local avaliado! +30 pontos para o teu Passaporte'
          : lang === 'EN'
          ? '⭐ Place rated! +30 points added to your Passport'
          : lang === 'FR'
          ? '⭐ Lieu évalué ! +30 points ajoutés à votre Passeport'
          : lang === 'IT'
          ? '⭐ Luogo valutato! +30 punti aggiunti al tuo Passaporto'
          : lang === 'DE'
          ? '⭐ Ort bewertet! +30 Punkte zu deinem Pass hinzugefügt'
          : '⭐ ¡Lugar valorado! +30 puntos sumados a tu Pasaporte',
        '🎉',
      );
    } else {
      showToast(
        lang === 'EUS'
          ? '✓ Balorazioa eguneratu da'
          : lang === 'PT'
          ? '✓ Avaliação atualizada'
          : '✓ Valoración actualizada',
        '✨',
      );
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-[99999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white dark:bg-slate2-900 rounded-3xl shadow-2xl border border-forest-100 dark:border-slate2-800 overflow-hidden animate-popIn">
        {/* Cabecera */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-forest-100/80 dark:border-slate2-800/80 bg-forest-50/50 dark:bg-slate2-850/50">
          <div className="flex items-center gap-2 min-w-0 pr-4">
            <span className={`inline-flex items-center justify-center p-1.5 rounded-xl ${cc.bg} ${cc.text} ring-1 ${cc.ring}`}>
              <CategoryIcon category={spot.category} className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-700 text-forest-800 dark:text-sand-100 truncate">
                {displayName}
              </h2>
              <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60">
  {spot.province ? geoLabel(spot.province, lang) : spot.country}
</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid place-items-center w-8 h-8 rounded-full bg-slate-200/60 dark:bg-slate2-800 text-slate-600 dark:text-sand-200 hover:bg-slate-300 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* CONTENIDO 1: Pregunta de re-valoración si ya había votado */}
        {!isEditing && existingReview ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 grid place-items-center mx-auto shadow-sm">
              <Star className="w-7 h-7 fill-current" />
            </div>

            <div>
              <h3 className="font-700 text-base text-forest-800 dark:text-sand-100">
                {lang === 'EUS' ? 'Dagoeneko baloratu duzu leku hau' : lang === 'PT' ? 'Já avaliaste este local' : 'Ya has valorado este lugar'}
              </h3>
              {(() => {
                const current100 = existingReview.weightedScore ?? Math.round(
                  computeWeightedVote(
                    existingReview.overall,
                    existingReview.photogenic ?? existingOverride?.userVote?.photogenic ?? existingReview.overall,
                    existingReview.tranquility ?? existingOverride?.userVote?.tranquility ?? existingReview.overall,
                    existingReview.accessibility ?? existingOverride?.userVote?.accessibility ?? existingReview.overall,
                  ) * 20,
                );
                return (
                  <p className="text-xs text-forest-700/70 dark:text-sand-300/70 mt-1">
                    {lang === 'EUS'
                      ? `Zure aurreko balorazioa: ${current100}/100 ⭐`
                      : lang === 'PT'
                      ? `A tua avaliação anterior: ${current100}/100 ⭐`
                      : `Tu nota actual: ${current100}/100 ⭐`}
                  </p>
                );
              })()}
              <p className="text-[11px] text-forest-700/50 dark:text-sand-300/50 mt-0.5">
                {lang === 'EUS' ? 'Aldatu nahi duzu zure iritzia?' : lang === 'PT' ? 'Queres alterar a tua opinião?' : '¿Quieres modificar tu puntuación?'}
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-800 transition-colors"
              >
                {t('close')}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-forest-600 text-white font-600 text-sm shadow-soft hover:bg-forest-700 transition-colors flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-4 h-4" />
                <span>{lang === 'EUS' ? 'Aldatu' : lang === 'PT' ? 'Modificar' : 'Modificar'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* CONTENIDO 2: El formulario 1 + 3 rápido */
          <div className="p-5 space-y-5">
            {/* 1. Valoración General (Obligatoria) */}
            <div className="text-center p-4 rounded-2xl bg-forest-50/60 dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800">
              <label className="text-xs font-700 uppercase tracking-wider text-forest-700 dark:text-sand-300 block mb-2">
                ⭐ {t('overallRating')}
              </label>

              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverOverall || overall) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverOverall(star)}
                      onMouseLeave={() => setHoverOverall(0)}
                      onClick={() => setOverall(star)}
                      className="p-1 transition-transform hover:scale-125 active:scale-95 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                          active
                            ? 'fill-amber-400 text-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.5)]'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <p className="text-xs font-600 text-amber-600 dark:text-amber-400 mt-2 min-h-[16px]">
                {overall > 0 ? `${overall} / 5 ⭐` : (lang === 'EUS' ? 'Hautatu izarrak' : 'Toca las estrellas')}
              </p>
            </div>

            {/* 2. Los 3 criterios específicos */}
            <div className="space-y-3 px-1">
              <p className="text-[11px] font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60">
                {lang === 'EUS' ? 'Irizpide gehigarriak' : lang === 'PT' ? 'Critérios adicionais' : 'Criterios adicionales'}
              </p>

             {([0, 1, 2] as CriterionIndex[]).map((idx) => {
                const key = (['photogenic', 'tranquility', 'accessibility'] as const)[idx];
                const value = subRatings[key];
                const tip = criterionTooltip(spot.category, idx, lang);
                const isTipOpen = openTip === idx;
                return (
                  <div key={key} className="flex items-center justify-between gap-3 text-xs">
                    <div className="group/tt relative flex items-center gap-1.5">
                      <span className="font-600 text-forest-800 dark:text-sand-200">
                        {criterionName(spot.category, idx, lang)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenTip((prev) => (prev === idx ? null : idx))}
                        aria-label={tip}
                        className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate2-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-[10px] font-bold flex items-center justify-center transition-colors shrink-0"
                      >
                        ⓘ
                      </button>
                      <span
                        className={`pointer-events-none absolute left-0 bottom-full mb-2 w-56 z-50 rounded-xl bg-forest-800 dark:bg-slate2-700 text-white text-[11px] font-400 leading-relaxed p-2.5 transition-opacity shadow-lift whitespace-normal text-left ${
                          isTipOpen ? 'opacity-100' : 'opacity-0 group-hover/tt:opacity-100'
                        }`}
                      >
                        {tip}
                      </span>
                    </div>

                    <div className="flex gap-1 shrink-0">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSubRatings((prev) => ({ ...prev, [key]: n }))}
                          className="p-0.5 hover:scale-110 active:scale-95 transition-transform"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              n <= value
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Botón de Guardar */}
            <button
              type="button"
              disabled={overall < 1 || saving}
              onClick={handleSave}
              className="w-full py-3 px-4 rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-700 text-sm shadow-soft flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? '...' : t('saveRating')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}