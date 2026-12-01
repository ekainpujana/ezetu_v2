import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, MapPin } from 'lucide-react';
import { WishlistIcon } from '@/components/WishlistBadge';
import type { Photo, Spot } from '@/lib/types';
import { useApp } from '@/lib/app-context';
import { formatLikes, localizedSpotName } from '@/lib/utils';
import { ProtectedPhoto } from '@/components/ProtectedPhoto';
import { PlaceBreadcrumb } from '@/components/PlaceBreadcrumb';
import { ConqueredIcon } from '@/components/ConqueredBadge';
import { QuickRateModal } from '@/components/QuickRateModal';

export function PhotoCard({ photo, spot, onSpotClick, allPhotos, photoIndex }: {
  photo: Photo;
  spot?: Spot;
  onSpotClick?: (id: string) => void;
  allPhotos?: (Photo & { spot?: Spot })[];
  photoIndex?: number;
}) {
  const { t, lang, setTab, setPhotographerOpen, openLightbox, likedPhotoIds, toggleLikedPhoto, isAuthenticated, setAuthOpen, visitedSpotIds, toggleVisited, isSaved, toggleSaved, userReviews, user, userPhotos } = useApp();
  const liked = likedPhotoIds.includes(photo.id);
  const [likeCount, setLikeCount] = useState(Number(photo.likes) || 0);
  const [heart, setHeart] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const isVisited = spot ? visitedSpotIds.has(spot.id) : false;
  const isSavedSpot = spot ? isSaved(spot.id) : false;

  useEffect(() => {
    setLikeCount(Number(photo.likes) || 0);
  }, [photo.id, photo.likes]);

  const ownerId = (photo as Photo & { user_id?: string | null }).user_id;
  const isOwnPhoto = Boolean(
    user && (
      (ownerId && ownerId === user.id) ||
      userPhotos.some((up) => up.id === photo.id) ||
      (photo.author && user.name && photo.author.trim().toLowerCase() === user.name.trim().toLowerCase())
    ),
  );

  const aspect = photo.width / photo.height;

  const onLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOwnPhoto) return;
    if (!isAuthenticated) {
      setAuthOpen(true);
      return;
    }
    const next = !liked;
    toggleLikedPhoto(photo.id);
    setLikeCount((c) => Math.max(0, c + (next ? 1 : -1)));
    setHeart(true);
    setTimeout(() => setHeart(false), 450);
  };

  const openPlace = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!spot) return;
    if (onSpotClick) onSpotClick(spot.id);
    else setTab('map');
  };

  const openPhotographer = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotographerOpen(photo.author);
  };

  const openLight = () => {
    if (allPhotos && photoIndex != null) {
      const spotsMap: Record<string, Spot> = {};
      for (const p of allPhotos) if (p.spot) spotsMap[p.id] = p.spot;
      openLightbox(allPhotos, spot ?? null, photoIndex, { photoSpots: spotsMap });
    } else {
      openLightbox([photo], spot ?? null, 0);
    }
  };

  return (
    <figure className="group relative overflow-hidden rounded-2xl bg-forest-50 dark:bg-slate2-850 shadow-soft hover:shadow-lift transition-shadow animate-riseIn">
      <div className="relative overflow-hidden cursor-pointer" style={{ aspectRatio: aspect }} onClick={openLight}>
        <ProtectedPhoto
          src={photo.image_url}
          alt={spot ? localizedSpotName(spot, lang) : 'Landscape'}
          loading="lazy"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0 opacity-90" />
      </div>

      {(spot || !isOwnPhoto) && (
        <div className="absolute top-3 right-3 z-10 flex items-center gap-0.5 px-1.5 h-8 rounded-full bg-white/85 dark:bg-slate2-900/85 backdrop-blur shadow-soft">
          {spot && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isAuthenticated) { setAuthOpen(true); return; }
                  toggleSaved(spot.id);
                }}
                title={isSavedSpot ? (lang === 'EUS' ? 'Gordeetatik kendu' : 'Quitar de Quiero ir') : (lang === 'EUS' ? 'Joan nahi dut' : 'Quiero ir')}
                className={`p-1 rounded-full transition-all ${
                  isSavedSpot ? 'hover:scale-110' : 'opacity-70 hover:opacity-100 hover:scale-110'
                }`}
              >
                <WishlistIcon className="w-4 h-4" checked={isSavedSpot} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isAuthenticated) { setAuthOpen(true); return; }
                  const wasVisited = isVisited;
                  toggleVisited(spot.id);
                  if (!wasVisited && !userReviews[spot.id]) {
                    setRatingOpen(true);
                  }
                }}
                title={isVisited ? (lang === 'EUS' ? 'Hemen izan naiz (Markatuta)' : 'He estado aquí (Visitado)') : (lang === 'EUS' ? 'Hemen izan naiz' : 'He estado aquí')}
                className={`p-1 rounded-full transition-all ${
                  isVisited ? 'hover:scale-110' : 'opacity-65 hover:opacity-100 hover:scale-110'
                }`}
              >
                <ConqueredIcon className="w-4 h-4" checked={isVisited} />
              </button>

              {!isOwnPhoto && (
                <span className="w-px h-3.5 bg-slate-300/80 dark:bg-slate-600/80 mx-0.5" aria-hidden="true" />
              )}
            </>
          )}

          {!isOwnPhoto && (
            <button
              type="button"
              onClick={onLike}
              aria-label={t('likes')}
              className="p-1 rounded-full hover:scale-110 active:scale-95 transition-transform"
            >
              <Heart
                className={`w-4 h-4 ${liked ? 'text-terracotta-500 fill-terracotta-500' : 'text-forest-800 dark:text-sand-100'} ${heart ? 'animate-heartbeat' : ''}`}
              />
            </button>
          )}
        </div>
      )}

      <figcaption className="absolute bottom-0 inset-x-0 p-3.5 text-white">
        {spot && (
          <button onClick={openPlace} className="block text-left w-full group/place">
            <div className="flex items-center gap-1.5 text-sm font-600">
              <MapPin className="w-3.5 h-3.5 text-terracotta-300" />
              <span className="truncate group-hover/place:text-terracotta-300 transition-colors">
                {localizedSpotName(spot, lang)}
              </span>
            </div>
          </button>
        )}
        {spot && <PlaceBreadcrumb spot={spot} tone="onDark" className="mt-1 -ml-2" />}
        <div className="flex items-center justify-between mt-2">
          <button
            onClick={openPhotographer}
            className="text-[11px] text-white/75 hover:text-terracotta-300 transition-colors truncate max-w-[70%] text-left"
          >
            @{photo.author}
          </button>
          <span className="flex items-center gap-1 text-[11px] font-600">
            <Heart className="w-3 h-3 fill-terracotta-400 text-terracotta-400" />
            {formatLikes(likeCount)}
          </span>
        </div>
      </figcaption>

      {ratingOpen && spot && createPortal(
        <QuickRateModal spot={spot} onClose={() => setRatingOpen(false)} />,
        document.body,
      )}
    </figure>
  );
}