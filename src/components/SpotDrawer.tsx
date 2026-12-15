import { useEffect, useMemo, useState } from 'react';
import { Star, X, ShieldAlert, Send, MessageSquare, ArrowLeft, Flag, Trash2, LifeBuoy, Edit3 } from 'lucide-react';
import { ConqueredIcon } from './ConqueredBadge';
import { WishlistIcon } from './WishlistBadge';
import type { Spot, Photo, Tip, Category } from '@/lib/types';
import { LANG_KEY } from '@/lib/types';
import { useApp } from '@/lib/app-context';
import { fetchPhotosForSpot, fetchTips, addTip, fetchMyRating, updateOwnSpotCategory, deleteOwnFreshSpot, type SpotWithRelations } from '@/lib/data';
import { formatLikes, categoryColor, localizedSpotName } from '@/lib/utils';
import { useAutoTranslatedText } from '@/lib/auto-translate';
import { pickNearbySpots } from '@/lib/geo';
import { criterionName, criterionTooltip, type CriterionIndex } from '@/lib/ratings-i18n';
import { computeWeightedVote } from '@/lib/rating-overrides';
import { calculateEzetuScore } from '@/lib/scoring';
import { Ikurrina } from './Ikurrina';
import { ProtectedPhoto } from './ProtectedPhoto';
import { PlaceBreadcrumb } from './PlaceBreadcrumb';
import { NearbySpotsCarousel } from './NearbySpotsCarousel';
import { ReportModal } from './ReportModal';
import { AdminEditSpotModal } from './AdminEditSpotModal';
import { CategoryIcon } from './CategoryIcon';
import { ContactAdminModal } from './ContactAdminModal';
import { QuickRateModal } from './QuickRateModal';

export interface SpotDetailProps {
  spot: Spot;
  allSpots: SpotWithRelations[];
  onClose: () => void;
  onVisitedChange: (id: string, visited: boolean) => void;
  onWishlistChange: (id: string, saved: boolean) => void;
  inline?: boolean;
}

type SpotWithAvgs = Spot & {
  photogenic_avg?: number | null;
  tranquility_avg?: number | null;
  accessibility_avg?: number | null;
};

const CREATOR_UI: Record<string, {
  title: string;
  catLabel: string;
  wrongPlace: string;
  deleteBtn: string;
  confirmMsg: string;
  confirmYes: string;
  cancel: string;
  catUpdated: string;
  deleted: string;
  cannotDelete: string;
}> = {
  ES: {
    title: 'Has creado este rincón',
    catLabel: 'Cambiar categoría:',
    wrongPlace: '¿Me equivoqué de lugar? Escribir al admin',
    deleteBtn: 'Borrar este lugar',
    confirmMsg: '¿Eliminarlo? Solo es posible si nadie más ha participado aún.',
    confirmYes: 'Sí, borrar',
    cancel: 'Cancelar',
    catUpdated: 'Categoría actualizada',
    deleted: 'Lugar eliminado',
    cannotDelete: 'Ya tiene fotos, valoraciones o consejos de otros viajeros. Escribe al admin para cambiarlo.',
  },
  EUS: {
    title: 'Zuk sortutako lekua',
    catLabel: 'Aldatu kategoria:',
    wrongPlace: 'Lekuz nahastu zara? Idatzi administratzaileari',
    deleteBtn: 'Ezabatu leku hau',
    confirmMsg: 'Ezabatu? Beste inork parte hartu ez badu bakarrik da posible.',
    confirmYes: 'Bai, ezabatu',
    cancel: 'Ezeztatu',
    catUpdated: 'Kategoria eguneratu da',
    deleted: 'Lekua ezabatu da',
    cannotDelete: 'Beste bidaiarien argazki, balorazio edo aholkuak ditu jada. Idatzi administratzaileari aldatzeko.',
  },
  EN: {
    title: 'You created this spot',
    catLabel: 'Change category:',
    wrongPlace: 'Wrong place? Write to admin',
    deleteBtn: 'Delete this spot',
    confirmMsg: 'Delete it? Only possible if nobody else has interacted yet.',
    confirmYes: 'Yes, delete',
    cancel: 'Cancel',
    catUpdated: 'Category updated',
    deleted: 'Spot deleted',
    cannotDelete: 'It already has photos, ratings, or tips from other travelers. Write to admin.',
  },
  PT: {
    title: 'Criaste este recanto',
    catLabel: 'Alterar categoria:',
    wrongPlace: 'Enganaste-te no local? Escrever ao admin',
    deleteBtn: 'Eliminar este local',
    confirmMsg: 'Eliminar? Só é possível se mais ninguém tiver participado ainda.',
    confirmYes: 'Sim, eliminar',
    cancel: 'Cancelar',
    catUpdated: 'Categoria atualizada',
    deleted: 'Local eliminado',
    cannotDelete: 'Já tem fotos, avaliações ou dicas de outros viajantes. Escreve ao admin.',
  },
  FR: {
    title: 'Tu as créé ce lieu',
    catLabel: 'Changer de catégorie :',
    wrongPlace: 'Erreur de lieu ? Écrire à l’admin',
    deleteBtn: 'Supprimer ce lieu',
    confirmMsg: 'Supprimer ? Possible uniquement si personne d’autre n’a encore participé.',
    confirmYes: 'Oui, supprimer',
    cancel: 'Annuler',
    catUpdated: 'Catégorie mise à jour',
    deleted: 'Lieu supprimé',
    cannotDelete: 'Ce lieu a déjà des photos, avis ou conseils d’autres voyageurs. Écris à l’admin.',
  },
  DE: {
    title: 'Du hast diesen Ort erstellt',
    catLabel: 'Kategorie ändern:',
    wrongPlace: 'Falscher Ort? Admin schreiben',
    deleteBtn: 'Diesen Ort löschen',
    confirmMsg: 'Löschen? Nur möglich, wenn sonst noch niemand teilgenommen hat.',
    confirmYes: 'Ja, löschen',
    cancel: 'Abbrechen',
    catUpdated: 'Kategorie aktualisiert',
    deleted: 'Ort gelöscht',
    cannotDelete: 'Es gibt bereits Fotos, Bewertungen oder Tipps anderer Reisender. Schreib dem Admin.',
  },
  IT: {
    title: 'Hai creato questo luogo',
    catLabel: 'Cambia categoria:',
    wrongPlace: 'Luogo sbagliato? Scrivi all’admin',
    deleteBtn: 'Elimina questo luogo',
    confirmMsg: 'Eliminare? Possibile solo se nessun altro ha ancora partecipato.',
    confirmYes: 'Sì, elimina',
    cancel: 'Annulla',
    catUpdated: 'Categoria aggiornata',
    deleted: 'Luogo eliminato',
    cannotDelete: 'Ha già foto, valutazioni o consigli di altri viaggiatori. Scrivi all’admin.',
  },
};

export function SpotDrawer({ spot, allSpots, onClose, onVisitedChange, onWishlistChange, inline = false }: SpotDetailProps) {
  const {
    t, lang, setTab, openLightbox, visitedSpotIds, toggleVisited, isSaved, toggleSaved: toggleSavedCtx, setFocusedSpotId,
    deletedTipIds, deletedPhotoIds, bannedUsers, userReviews, addUserTip, bumpSpotsRefresh,
    isAuthenticated, setAuthOpen, isAdmin, user, showToast, pioneerSpotIds,
  } = useApp();
  const [adminEditOpen, setAdminEditOpen] = useState(false);
  const [contactAdminOpen, setContactAdminOpen] = useState(false);
  const [localCategory, setLocalCategory] = useState<Category>(spot.category);
  const [updatingCat, setUpdatingCat] = useState(false);
  const [confirmFreshDelete, setConfirmFreshDelete] = useState(false);
  const [deletingFresh, setDeletingFresh] = useState(false);
  const cui = CREATOR_UI[lang] ?? CREATOR_UI.ES;

  useEffect(() => {
    setLocalCategory(spot.category);
    setConfirmFreshDelete(false);
  }, [spot.id, spot.category]);

  const isCreator = Boolean(
    isAuthenticated && user?.id && (spot.user_id === user.id || pioneerSpotIds.includes(spot.id)),
  );
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [tips, setTips] = useState<Tip[]>([]);
 const [tipText, setTipText] = useState('');
  const [savedRatings, setSavedRatings] = useState<{ photogenic: number; tranquility: number; accessibility: number; overall: number } | null>(null);
  const [quickRateOpen, setQuickRateOpen] = useState(false);
  const [submittingTip, setSubmittingTip] = useState(false);
  const [open, setOpen] = useState(false);
  const [reportTipId, setReportTipId] = useState<string | null>(null);
  const [reportSpotOpen, setReportSpotOpen] = useState(false);

  useEffect(() => {
    if (!inline) setOpen(true);
    let alive = true;
    (async () => {
      try {
        const [p, ts, r] = await Promise.all([
          fetchPhotosForSpot(spot.id), fetchTips(spot.id), fetchMyRating(spot.id),
        ]);
        if (!alive) return;
        setPhotos(p);
        setTips(ts);
        if (r) {
          const ov = r.overall ?? 0;
          setSavedRatings({ photogenic: r.photogenic, tranquility: r.tranquility, accessibility: r.accessibility, overall: ov });
        } else {
          setSavedRatings(null);
        }
      } catch { /* supabase not configured or error — leave empty */ }
    })();
    return () => { alive = false; };
  }, [spot.id, inline]);

  const isEus = lang === 'EUS' && spot.euskal_herria;
  const cc = categoryColor(localCategory);

  const handleChangeCategory = async (newCat: Category) => {
    if (newCat === localCategory || updatingCat) return;
    const prev = localCategory;
    setLocalCategory(newCat);
    setUpdatingCat(true);
    try {
      await updateOwnSpotCategory(spot.id, newCat);
      bumpSpotsRefresh();
      showToast(cui.catUpdated, '✓');
    } catch {
      setLocalCategory(prev);
      showToast(cui.cannotDelete, '⚠️');
    } finally {
      setUpdatingCat(false);
    }
  };

  const handleDeleteFreshSpot = async () => {
    if (deletingFresh) return;
    setDeletingFresh(true);
    try {
      await deleteOwnFreshSpot(spot.id);
      bumpSpotsRefresh();
      showToast(cui.deleted, '🗑️');
      close();
    } catch {
      setConfirmFreshDelete(false);
      showToast(cui.cannotDelete, '⚠️');
    } finally {
      setDeletingFresh(false);
    }
  };
  const langKey = LANG_KEY[lang];
  const descriptionText = useAutoTranslatedText('spots', spot.id, spot.translations, langKey, spot.description);

  const submitTip = async () => {
    if (!isAuthenticated) { setAuthOpen(true); return; }
    if (!tipText.trim() || tipText.length > 140) return;
    setSubmittingTip(true);
    try {
      const authorName = user?.name?.trim() || user?.email?.split('@')[0] || 'Viajero';
      const newTip = await addTip(spot.id, authorName, tipText.trim(), langKey);
      if (newTip) { setTips((p) => [newTip, ...p]); addUserTip(newTip); }
      setTipText('');
    } finally { setSubmittingTip(false); }
  };

  const handleOpenRate = () => {
    if (!isAuthenticated) { setAuthOpen(true); return; }
    setQuickRateOpen(true);
  };

  const nearbySpots = useMemo(() => pickNearbySpots(spot, allSpots), [spot, allSpots]);

  const visibleTips = useMemo(
    () => tips.filter((tip) => !deletedTipIds.includes(tip.id)
      && !bannedUsers.some((b) => b.replace(/^@/, '').toLowerCase() === tip.author.replace(/^@/, '').toLowerCase())),
    [tips, deletedTipIds, bannedUsers],
  );
  const visiblePhotos = useMemo(
    () => photos.filter((p) => !deletedPhotoIds.includes(p.id)),
    [photos, deletedPhotoIds],
  );

  const isVisited = visitedSpotIds.has(spot.id);
  const isSavedSpot = isSaved(spot.id);

  const handleToggleVisited = () => {
    if (!isAuthenticated) { setAuthOpen(true); return; }
    toggleVisited(spot.id);
    onVisitedChange(spot.id, !isVisited);
  };

  const handleToggleSaved = () => {
    if (!isAuthenticated) { setAuthOpen(true); return; }
    toggleSavedCtx(spot.id);
    const next = !isSavedSpot;
    onWishlistChange(spot.id, next);
  };

  const spotAvgs = spot as SpotWithAvgs;
  const communityAvg = spot.bayesian_rating;
  const communityCount = spot.ratings_count;
  const ezetuScore = calculateEzetuScore(communityAvg, communityCount);
  const communityPhotogenic = spotAvgs.photogenic_avg ?? spot.bayesian_rating;
  const communityTranquility = spotAvgs.tranquility_avg ?? spot.bayesian_rating;
  const communityAccessibility = spotAvgs.accessibility_avg ?? spot.bayesian_rating;

  const myRev = userReviews[spot.id];
  const myPhotogenic = myRev?.photogenic ?? savedRatings?.photogenic ?? 0;
  const myTranquility = myRev?.tranquility ?? savedRatings?.tranquility ?? 0;
  const myAccessibility = myRev?.accessibility ?? savedRatings?.accessibility ?? 0;
  const myOverall = myRev?.overall ?? savedRatings?.overall ?? 0;
  const hasMyRating = Boolean(myRev) || savedRatings !== null;
  const effectiveOverall = myOverall > 0 ? myOverall : Math.round((myPhotogenic + myTranquility + myAccessibility) / 3);
  const myScore100 = hasMyRating && effectiveOverall > 0
    ? (myRev?.weightedScore ?? Math.round(
        computeWeightedVote(
          effectiveOverall,
          myPhotogenic || effectiveOverall,
          myTranquility || effectiveOverall,
          myAccessibility || effectiveOverall,
        ) * 20,
      ))
    : null;

  const currentAuthor = (user?.name?.trim() || user?.email?.split('@')[0] || '').toLowerCase();
  const hasOtherPhoto = photos.some((p) => {
    const pUid = (p as Photo & { user_id?: string | null }).user_id;
    if (pUid && user?.id) return pUid !== user.id;
    return currentAuthor ? p.author.trim().toLowerCase() !== currentAuthor : true;
  });
  const hasOtherTip = tips.some((tp) => {
    const tUid = (tp as Tip & { user_id?: string | null }).user_id;
    if (tUid && user?.id) return tUid !== user.id;
    return currentAuthor ? tp.author.trim().toLowerCase() !== currentAuthor : true;
  });
  const hasOwnRating = Boolean(userReviews[spot.id]) || savedRatings !== null;
  const hasOtherRating = spot.ratings_count > (hasOwnRating ? 1 : 0);
  const canDeleteOwnSpot = isCreator && !hasOtherPhoto && !hasOtherTip && !hasOtherRating;

  const close = () => {
    if (inline) { onClose(); return; }
    setOpen(false);
    setTimeout(onClose, 200);
  };

  const body = (
    <>
      <div className="relative h-52 sm:h-64 bg-forest-900 shrink-0">
        {photos[0] && !deletedPhotoIds.includes(photos[0].id) && <img src={photos[0].image_url} alt={spot.name} className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
        <div className="absolute bottom-4 left-4 right-4 text-white">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-600 ${cc.bg} ${cc.text} ring-1 ${cc.ring}`}>
              <CategoryIcon category={localCategory} className="w-3.5 h-3.5" />
              <span>{t(localCategory === 'city' ? 'cities' : localCategory === 'village' ? 'villages' : localCategory === 'heritage' ? 'heritage' : 'nature')}</span>
            </span>
            {isEus && (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur">
                <Ikurrina className="w-4 h-2.5" /> <span className="text-[11px] font-600">{spot.euskal_herria}</span>
              </span>
            )}
          </div>
          <h2 className="font-display text-3xl font-700 drop-shadow">{localizedSpotName(spot, lang)}</h2>
          <p className="text-white/85 text-sm flex items-center gap-1.5 mt-1">
            <PlaceBreadcrumb spot={spot} tone="onDark" />
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {descriptionText && (
          <section>
            <h3 className="font-600 text-forest-800 dark:text-sand-100 mb-1.5">{t('aboutSpot')}</h3>
            <p className="text-sm text-forest-700/80 dark:text-sand-300/80 leading-relaxed">{descriptionText}</p>
          </section>
        )}

        {spot.protected_zone && (
          <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-200 text-sm">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{t('protectedZone')}</span>
          </div>
        )}

        {spot.category === 'city' && spot.iconic_spots && spot.iconic_spots.length > 0 && (
          <section>
            <h3 className="font-600 text-forest-800 dark:text-sand-100 mb-2 flex items-center gap-1.5">
              <span className="text-base">🏛️</span>
              {t('iconicSpots')}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {spot.iconic_spots.map((landmark, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-full bg-forest-50 dark:bg-slate2-850 border border-forest-200 dark:border-slate2-800 text-xs font-600 text-forest-700 dark:text-sand-300"
                >
                  {landmark}
                </span>
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5 sm:gap-3">
          <button
            onClick={handleToggleVisited}
            title={isVisited ? t('unmarkHint') : undefined}
            className={`relative group/visit flex items-center justify-center gap-2.5 px-3 sm:px-4 py-3 rounded-2xl font-600 text-sm transition-all ${
              isVisited
                ? 'bg-sky-50 dark:bg-slate2-850 border-2 border-[#0284C7] dark:border-sky-400 text-[#0284C7] dark:text-sky-300 shadow-soft hover:bg-sky-100/70 dark:hover:bg-slate2-800'
                : 'bg-white dark:bg-slate2-850 border border-forest-200 dark:border-slate2-800 text-forest-800 dark:text-sand-100 hover:border-[#0284C7]/50 hover:shadow-soft'
            }`}
          >
            <ConqueredIcon className="w-5 h-5" checked={isVisited} />
            <span>{
              isVisited ? (
                lang === 'EUS' ? 'Hemen izan zara' :
                lang === 'PT' ? 'Já estiveste aqui' :
                lang === 'EN' ? "You've been here" :
                lang === 'FR' ? 'Tu y es déjà allé' :
                lang === 'DE' ? 'Du warst schon hier' :
                lang === 'IT' ? 'Ci sei già stato' :
                'Has estado aquí'
              ) : (
                lang === 'EUS' ? 'Hemen izan naiz' :
                lang === 'PT' ? 'Já estive aqui' :
                lang === 'EN' ? "I've been here" :
                lang === 'FR' ? "J'y suis allé" :
                lang === 'DE' ? 'Ich war schon hier' :
                lang === 'IT' ? 'Ci sono stato' :
                'He estado aquí'
              )
            }</span>
            {isVisited && (
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-forest-600/0 group-hover/visit:text-forest-600/70 dark:group-hover/visit:text-sand-300/70 whitespace-nowrap transition-colors">
                {t('unmarkHint')}
              </span>
            )}
          </button>
          <button
            onClick={handleToggleSaved}
            className={`flex items-center justify-center gap-2.5 px-3 sm:px-4 py-3 rounded-2xl font-600 text-sm transition-all ${
              isSavedSpot
                ? 'bg-emerald-50 dark:bg-slate2-850 border-2 border-emerald-500 dark:border-emerald-400 text-emerald-700 dark:text-emerald-300 shadow-soft hover:bg-emerald-100/70 dark:hover:bg-slate2-800'
                : 'bg-white dark:bg-slate2-850 border border-forest-200 dark:border-slate2-800 text-forest-800 dark:text-sand-100 hover:border-emerald-500/50 hover:shadow-soft'
            }`}
          >
            <WishlistIcon className="w-5 h-5" checked={isSavedSpot} />
            <span>{isSavedSpot ? t('saveListActive') : t('saveList')}</span>
          </button>
        </div>

        <section className="rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-2 flex-wrap mb-3">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <div className="flex items-baseline gap-1">
                <Star className="w-6 h-6 fill-terracotta-500 text-terracotta-500 self-center" />
                <span className="font-display text-3xl font-700 text-forest-800 dark:text-sand-100">
                  {ezetuScore.displayScore ?? '—'}
                </span>
                <span className="text-sm font-500 text-forest-700/50 dark:text-sand-300/50">/ 100</span>
              </div>
              <span className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70">{t('communityScore')}</span>
            </div>
            <span className="text-xs text-forest-700/50 dark:text-sand-300/50">
              ({communityCount} {t('reviewsCount')})
            </span>
          </div>

          <div className="space-y-2.5">
            {([0, 1, 2] as CriterionIndex[]).map((idx) => {
              const k = (['photogenic', 'tranquility', 'accessibility'] as const)[idx];
              const communityScore = (k === 'photogenic' ? communityPhotogenic : k === 'tranquility' ? communityTranquility : communityAccessibility);
              const userVote = k === 'photogenic' ? myPhotogenic : k === 'tranquility' ? myTranquility : myAccessibility;
              const tip = criterionTooltip(spot.category, idx, lang);
              return (
                <div key={k}>
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-forest-700/80 dark:text-sand-300/80 truncate">{criterionName(spot.category, idx, lang)}</span>
                      <button type="button" className="group/tt relative w-3.5 h-3.5 rounded-full bg-slate-200 dark:bg-slate2-700 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white text-[10px] font-bold flex items-center justify-center transition-colors shrink-0">
                        ⓘ
                        <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-52 z-50 rounded-xl bg-forest-800 dark:bg-slate2-700 text-white text-[11px] font-400 leading-relaxed p-2.5 opacity-0 group-hover/tt:opacity-100 transition-opacity shadow-lift whitespace-normal">
                          {tip}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {userVote > 0 && (
                        <span className="text-[10px] font-600 text-terracotta-600 dark:text-terracotta-400">{t('yourVote')}: {userVote}</span>
                      )}
                      <span className="font-600 text-forest-800 dark:text-sand-100">{Number(communityScore || 0).toFixed(1)} / 5.0</span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate2-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${(Number(communityScore || 0) / 5) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3.5 pt-3 border-t border-forest-100 dark:border-slate2-800">
            {hasMyRating ? (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-600 text-emerald-700 dark:text-emerald-400">
                    ✓ {lang === 'EUS' ? 'Zure balorazioa' : lang === 'PT' ? 'A tua avaliação' : lang === 'EN' ? 'Your rating' : lang === 'FR' ? 'Votre note' : lang === 'DE' ? 'Deine Bewertung' : lang === 'IT' ? 'La tua valutazione' : 'Tu valoración'}:
                  </span>
                  {myScore100 !== null && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs font-700 text-forest-800 dark:text-sand-100">
                      <Star className="w-3 h-3 fill-terracotta-500 text-terracotta-500" />
                      {myScore100}/100
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleOpenRate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-forest-200 dark:border-slate2-700 bg-forest-50/70 dark:bg-slate2-800 hover:bg-forest-100 dark:hover:bg-slate2-700 text-forest-800 dark:text-sand-100 text-xs font-600 transition-colors cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'EUS' ? 'Aldatu' : lang === 'PT' ? 'Alterar' : lang === 'EN' ? 'Edit' : lang === 'FR' ? 'Modifier' : lang === 'DE' ? 'Ändern' : lang === 'IT' ? 'Modifica' : 'Cambiar'}
                  </span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleOpenRate}
                className="w-full py-2.5 px-4 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-sm font-700 shadow-soft flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Star className="w-4 h-4 fill-white/90" />
                <span>
                  {lang === 'EUS' ? 'Baloratu leku hau' : lang === 'PT' ? 'Avaliar este local' : lang === 'EN' ? 'Rate this place' : lang === 'FR' ? 'Noter ce lieu' : lang === 'DE' ? 'Diesen Ort bewerten' : lang === 'IT' ? 'Valuta questo luogo' : 'Valorar este lugar'}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Tips */}
        <section>
          <h3 className="font-600 text-forest-800 dark:text-sand-100 mb-3 flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            {t('travelerTips')}
          </h3>
          <div className="space-y-2.5">
            {visibleTips.length === 0 && <p className="text-sm text-forest-700/50 dark:text-sand-300/50">{t('noTips')}</p>}
            {visibleTips.map((tip) => (
              <div key={tip.id} className="group/tip p-3 rounded-2xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800">
                <TipTranslatedContent tip={tip} langKey={langKey} lang={lang} />
                <div className="flex items-center justify-between mt-1.5">
                  <p className="text-[11px] text-forest-700/50 dark:text-sand-300/50">— {tip.author}</p>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setReportTipId(tip.id);
                    }}
                    className="relative z-30 pointer-events-auto cursor-pointer flex items-center gap-1 text-[11px] text-forest-700/40 dark:text-sand-300/40 hover:text-terracotta-500 dark:hover:text-terracotta-400 transition-colors opacity-0 group-hover/tip:opacity-100"
                  >
                    <Flag className="w-3 h-3" />
                    {lang === 'EUS' ? 'Salatu' : lang === 'PT' ? 'Denunciar' : lang === 'EN' ? 'Report' : 'Reportar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex gap-2">
              <input
                value={tipText}
                onChange={(e) => setTipText(e.target.value.slice(0, 140))}
                placeholder={t('addTip')}
                className="flex-1 px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-sm text-forest-800 dark:text-sand-100 focus:outline-none focus:border-forest-400"
              />
              <button
                onClick={submitTip}
                disabled={!tipText.trim() || submittingTip}
                className="px-3 py-2 rounded-xl bg-terracotta-500 text-white text-sm font-600 disabled:opacity-40 hover:bg-terracotta-600 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-forest-700/50 dark:text-sand-300/50 text-right">{tipText.length}/140</p>
          </div>
        </section>

        {/* Photo stream */}
        <section>
          <h3 className="font-600 text-forest-800 dark:text-sand-100 mb-3">{t('photoStream')}</h3>
          {visiblePhotos.length === 0 ? (
            <p className="text-sm text-forest-700/50 dark:text-sand-300/50">{t('noPhotos')}</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {visiblePhotos.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => openLightbox(visiblePhotos, spot, i)}
                  className="relative rounded-xl overflow-hidden bg-forest-100 dark:bg-slate2-800 group/photo cursor-pointer"
                  style={{ aspectRatio: p.width / p.height }}
                >
                  <ProtectedPhoto src={p.image_url} loading="lazy" alt={spot.name} className="object-cover transition-transform duration-500 group-hover/photo:scale-105" />
                  <span className="absolute top-1 right-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-600">
                    <Star className="w-2.5 h-2.5 fill-terracotta-400 text-terracotta-400" />{formatLikes(p.likes)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {isCreator && (
          <section className="rounded-2xl border border-forest-200 dark:border-slate2-700 bg-forest-50/70 dark:bg-slate2-850 p-4 space-y-3">
            <p className="text-xs font-700 uppercase tracking-wider text-forest-800 dark:text-sand-100">
              ✏️ {cui.title}
            </p>

            <div>
              <p className="text-xs text-forest-700/70 dark:text-sand-300/70 mb-2">{cui.catLabel}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {([
                  { id: 'city', label: t('cities') },
                  { id: 'village', label: t('villages') },
                  { id: 'nature', label: t('nature') },
                  { id: 'heritage', label: t('heritage') },
                ] as const).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={updatingCat}
                    onClick={() => handleChangeCategory(c.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-600 transition-all ${
                      localCategory === c.id
                        ? 'border-terracotta-400 bg-terracotta-50 dark:bg-terracotta-900/25 text-terracotta-700 dark:text-terracotta-300'
                        : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 text-forest-700/75 dark:text-sand-300/75 hover:border-forest-300'
                    }`}
                  >
                    <CategoryIcon category={c.id} className="w-3.5 h-3.5" />
                    <span className="truncate">{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setContactAdminOpen(true)}
                className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-sky-300/80 dark:border-sky-700/60 bg-sky-50/70 dark:bg-sky-950/30 text-[#0284C7] dark:text-sky-300 text-xs font-600 hover:bg-sky-100/70 dark:hover:bg-sky-950/50 transition-colors"
              >
                <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                <span>{cui.wrongPlace}</span>
              </button>

              {canDeleteOwnSpot && !confirmFreshDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmFreshDelete(true)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{cui.deleteBtn}</span>
                </button>
              )}
            </div>

            {canDeleteOwnSpot && confirmFreshDelete && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-600 text-red-700 dark:text-red-300">{cui.confirmMsg}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmFreshDelete(false)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate2-800 text-xs font-600 text-slate-600 dark:text-sand-300"
                  >
                    {cui.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={deletingFresh}
                    onClick={handleDeleteFreshSpot}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-700 hover:bg-red-700 disabled:opacity-50"
                  >
                    {deletingFresh ? '...' : cui.confirmYes}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        <NearbySpotsCarousel spots={nearbySpots} onSelect={setFocusedSpotId} />

        <div className="pt-3 pb-24 md:pb-6 flex items-center justify-between gap-2 flex-wrap border-t border-forest-100/60 dark:border-slate2-800/60">
          <div>
            <p className="text-[10px] text-forest-700/40 dark:text-sand-300/40 font-mono">
              {spot.latitude.toFixed(4)}, {spot.longitude.toFixed(4)}
            </p>
            <button onClick={() => { setTab('map'); onClose(); }} className="text-xs text-forest-700/60 dark:text-sand-300/60 hover:underline mt-0.5 block">
              ← {t('close')}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAdminEditOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-xs font-semibold transition-colors"
              >
                🛡️ Editar (Admin)
              </button>
            )}

            <button
              type="button"
              onClick={() => setReportSpotOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white/70 dark:bg-slate2-850/70 text-forest-700/60 dark:text-sand-300/60 hover:text-terracotta-600 dark:hover:text-terracotta-400 hover:border-terracotta-300 text-xs font-medium transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0">
                <path d="M7.8 2.5h8.4L21.5 7.8v8.4L16.2 21.5H7.8L2.5 16.2V7.8L7.8 2.5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <circle cx="12" cy="16.5" r="1.1" fill="currentColor" />
              </svg>
              <span>{lang === 'EUS' ? 'Salatu lekua' : lang === 'EN' ? 'Report spot' : 'Reportar lugar'}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );

  if (inline) {
    return (
      <div className="flex flex-col h-full bg-sand-50 dark:bg-slate2-900 animate-fadeIn">
        <button
          onClick={close}
          className="sticky top-0 z-10 flex items-center gap-2 px-4 py-3 bg-white dark:bg-slate2-850 border-b border-forest-100 dark:border-slate2-800 text-forest-800 dark:text-sand-100 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-800 transition-colors shadow-soft"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('backToList')}
        </button>
        <div className="flex-1 overflow-y-auto">{body}</div>
        {reportTipId && <ReportModal tipId={reportTipId} onClose={() => setReportTipId(null)} />}
        {reportSpotOpen && <ReportModal spotId={spot.id} onClose={() => setReportSpotOpen(false)} />}
        {adminEditOpen && <AdminEditSpotModal spot={spot} onClose={() => setAdminEditOpen(false)} onDeleted={close} />}
        {quickRateOpen && (
          <QuickRateModal
            spot={{ ...spot, cover_photo: spot.cover_photo ?? visiblePhotos[0] }}
            startEditing={hasMyRating}
            onClose={() => setQuickRateOpen(false)}
          />
        )}
        {contactAdminOpen && (
          <ContactAdminModal
            initialTopic="other"
            initialPlaceQuery={localizedSpotName(spot, lang)}
            contextInfo={`Corregir Spot ID: ${spot.id} (${spot.latitude.toFixed(4)}, ${spot.longitude.toFixed(4)})`}
            onClose={() => setContactAdminOpen(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`fixed inset-0 z-[9999] flex justify-end ${open ? 'animate-fadeIn' : ''}`}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={close} />
      <aside className={`relative w-full sm:max-w-xl md:max-w-2xl h-full bg-sand-50 dark:bg-slate2-900 shadow-lift overflow-y-auto ${open ? 'translate-x-0' : 'translate-x-full'} transition-transform duration-300`}>
        <button onClick={close} className="absolute top-4 right-4 z-20 grid place-items-center w-9 h-9 rounded-full bg-white/85 dark:bg-slate2-900/85 text-forest-800 dark:text-sand-100 backdrop-blur hover:scale-110 transition-transform">
          <X className="w-5 h-5" />
        </button>
        {body}
        {reportTipId && <ReportModal tipId={reportTipId} onClose={() => setReportTipId(null)} />}
        {reportSpotOpen && <ReportModal spotId={spot.id} onClose={() => setReportSpotOpen(false)} />}
        {adminEditOpen && <AdminEditSpotModal spot={spot} onClose={() => setAdminEditOpen(false)} onDeleted={close} />}
        {quickRateOpen && (
          <QuickRateModal
            spot={{ ...spot, cover_photo: spot.cover_photo ?? visiblePhotos[0] }}
            startEditing={hasMyRating}
            onClose={() => setQuickRateOpen(false)}
          />
        )}
      </aside>
    </div>
  );
}
function TipTranslatedContent({ tip, langKey, lang }: { tip: Tip; langKey: string; lang: string }) {
  const translated = useAutoTranslatedText('tips', tip.id, tip.translations, langKey, tip.content);
  const [showOriginal, setShowOriginal] = useState(false);
  const isTranslated = Boolean(translated && translated.trim() !== tip.content.trim());

  return (
    <div>
      <p className="text-sm text-forest-800 dark:text-sand-100">
        {showOriginal ? tip.content : (translated ?? tip.content)}
      </p>
      {isTranslated && (
        <button
          type="button"
          onClick={() => setShowOriginal((v) => !v)}
          className="mt-1 text-[10px] font-600 text-[#0284C7] dark:text-sky-300 hover:underline"
        >
          {showOriginal
            ? (lang === 'EUS' ? 'Ikusi itzulpena' : lang === 'EN' ? 'Show translation' : lang === 'PT' ? 'Ver tradução' : lang === 'FR' ? 'Voir la traduction' : lang === 'DE' ? 'Übersetzung anzeigen' : lang === 'IT' ? 'Vedi traduzione' : 'Ver traducción')
            : (lang === 'EUS' ? 'Itzulia · Ikusi jatorrizkoa' : lang === 'EN' ? 'Translated · Show original' : lang === 'PT' ? 'Traduzido · Ver original' : lang === 'FR' ? 'Traduit · Voir l’original' : lang === 'DE' ? 'Übersetzt · Original anzeigen' : lang === 'IT' ? 'Tradotto · Vedi originale' : 'Traducido · Ver original')}
        </button>
      )}
    </div>
  );
}