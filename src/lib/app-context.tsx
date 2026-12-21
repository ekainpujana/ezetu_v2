import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LangCode, ViewTab, Photo, Spot, Tip } from './types';

export interface UserReview {
  spotId: string;
  spotName: string;
  province: string;
  image?: string;
  overall: number;
  photogenic?: number;
  tranquility?: number;
  accessibility?: number;
  weightedScore?: number;
  tip?: string;
  date: string;
}

import { makeT } from './i18n';
import { computeXp, levelProgress, type LevelProgress } from './passport-progress';
import {
  fetchVisits, markVisited, unmarkVisited,
  fetchWishlist, toggleWishlist,
  fetchLikedPhotoIds, togglePhotoLike,
  fetchMyRatings, fetchFollowedAuthors,
  fetchMyPhotos, fetchMyPioneerSpotIds, fetchMyTips,
  type AutocompletePlace,
} from './data';
import { replaceFollowedUsers, toUserProfile } from './followed-users';
import { spotProvinceLabel } from './geo';
import { localizedSpotName, getLocalizedCountry } from './utils';
import { removeUserAvatar } from './user-avatar';
import { supabase, hasSupabase } from './supabase';
import {
  loadReports, persistReports, loadBannedUsers, persistBannedUsers,
  type ModerationReport,
} from './moderation';

type ThemeMode = 'light' | 'dark' | 'auto';
type ResolvedTheme = 'light' | 'dark';

interface Toast {
  id: number;
  message: string;
  emoji?: string;
}

export interface RankingsFilter {
  continent: string;
  country: string;
  province: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface AppCtx {
  mapLayer: 'all' | 'visited' | 'saved';
  setMapLayer: (v: 'all' | 'visited' | 'saved') => void;
  photographerOpen: string | null;
  setPhotographerOpen: (name: string | null) => void;
  theme: ResolvedTheme;
  themeMode: ThemeMode;
  setThemeMode: (m: ThemeMode) => void;
  toggleTheme: () => void;
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: (k: string) => string;
  tab: ViewTab;
  setTab: (v: ViewTab) => void;
  galleryMode: 'feed' | 'best';
  setGalleryMode: (m: 'feed' | 'best') => void;
  uploadOpen: boolean;
  setUploadOpen: (v: boolean) => void;
  addPlaceOpen: boolean;
  setAddPlaceOpen: (v: boolean) => void;
  addPlaceWithPhotoOpen: boolean;
  setAddPlaceWithPhotoOpen: (v: boolean) => void;
  contributeOpen: boolean;
  setContributeOpen: (v: boolean) => void;
  prefilledComarca: string | null;
  setPrefilledComarca: (v: string | null) => void;
  prefilledPlaceQuery: string | null;
  setPrefilledPlaceQuery: (q: string | null) => void;
  prefilledPlace: AutocompletePlace | null;
  setPrefilledPlace: (p: AutocompletePlace | null) => void;
  sharedPhotoFile: File | null;
  setSharedPhotoFile: (f: File | null) => void;
  wishlistOpen: boolean;
  setWishlistOpen: (v: boolean) => void;
  focusedSpotId: string | null;
  setFocusedSpotId: (id: string | null) => void;
  focusedAreaBounds: [[number, number], [number, number]] | null;
  setFocusedAreaBounds: (b: [[number, number], [number, number]] | null) => void;
  lightboxPhotos: Photo[] | null;
  lightboxSpot: Spot | null;
  lightboxIndex: number;
  lightboxPhotoSpots: Record<string, Spot> | null;
  lightboxViewSpot: ((spot: Spot) => void) | null;
  lightboxAwardLabels: Record<string, string> | null;
  openLightbox: (photos: Photo[], spot: Spot | null, index: number, opts?: { photoSpots?: Record<string, Spot>; onViewSpot?: (spot: Spot) => void; awardLabels?: Record<string, string> }) => void;
  closeLightbox: () => void;
  spotsRefreshKey: number;
  bumpSpotsRefresh: () => void;
  visitedSpotIds: Set<string>;
  toggleVisited: (spotId: string) => void;
  ensureVisited: (spotId: string) => void;
  newlyVisitedSpotIds: string[];
  consumeNewlyVisitedSpotIds: (ids: string[]) => void;
  savedSpotIds: string[];
  toggleSaved: (spotId: string) => void;
  isSaved: (spotId: string) => boolean;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  showToast: (message: string, emoji?: string) => void;
  rankingsFilter: RankingsFilter | null;
  navigateToRankings: (filter: RankingsFilter) => void;
  clearRankingsFilter: () => void;
  isAdmin: boolean;
  userRole: 'user' | 'admin';
  setUserRole: (r: 'user' | 'admin') => void;
  moderationOpen: boolean;
  setModerationOpen: (v: boolean) => void;
  moderationReports: ModerationReport[];
  pendingReportCount: number;
  deleteReportedItem: (reportId: string, type: 'photo' | 'tip', targetId: string) => void;
  dismissReport: (reportId: string) => void;
  banUser: (authorName: string, reportId?: string) => void;
  bannedUsers: string[];
  deletedPhotoIds: string[];
  deletedTipIds: string[];
  likedPhotoIds: string[];
  toggleLikedPhoto: (photoId: string) => void;
  userReviews: Record<string, UserReview>;
  saveUserReview: (review: UserReview) => void;
  userPhotos: Photo[];
  addUserPhoto: (photo: Photo) => void;
  userTips: Tip[];
  addUserTip: (tip: Tip) => void;
  pioneerSpotIds: string[];
  addPioneerSpotId: (spotId: string) => void;
  xp: number;
  xpProgress: LevelProgress;
  user: AuthUser | null;
  isAuthenticated: boolean;
  authOpen: boolean;
  setAuthOpen: (v: boolean) => void;
  passwordRecovery: boolean;
  setPasswordRecovery: (v: boolean) => void;
  login: (user: AuthUser) => void;
  updateUserName: (name: string) => void;
  logout: () => Promise<void>;
}

const Ctx = createContext<AppCtx | null>(null);

const LANG_KEY = 'ezetu.lang';
const THEME_KEY = 'ezetu.theme';
const ROLE_KEY = 'ezetu.test_role';
const DELETED_PHOTOS_KEY = 'ezetu_deleted_photos';
const DELETED_TIPS_KEY = 'ezetu_deleted_tips';
const USER_KEY = 'ezetu_user';

const LEGACY_PROGRESS_KEYS = [
  'ezetu.visited',
  'ezetu_saved_spots',
  'ezetu_liked_photos',
  'ezetu_user_reviews',
  'ezetu_user_photos',
  'ezetu_pioneer_spots',
  'ezetu_passport_tiers',
  'ezetu_followed_users',
  'ezetu_spot_ratings_overrides',
];

function clearLegacyProgressStorage() {
  try {
    for (const k of LEGACY_PROGRESS_KEYS) localStorage.removeItem(k);
  } catch { /* ignore */ }
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'auto') return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  return mode;
}

const ADMIN_EMAILS = ['ekainpujana@gmail.com'];
const LAST_UID_KEY = 'ezetu_last_uid';

const URL_LANG_MAP: Record<string, LangCode> = {
  eu: 'EUS',
  eus: 'EUS',
  es: 'ES',
  en: 'EN',
  fr: 'FR',
  pt: 'PT',
  de: 'DE',
  it: 'IT',
};

function resolveInitialLang(): LangCode {
  try {
    const seg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    const q = new URLSearchParams(window.location.search).get('lang')?.toLowerCase() ?? '';
    const fromUrl = URL_LANG_MAP[seg] ?? URL_LANG_MAP[q];
    if (fromUrl) {
      localStorage.setItem(LANG_KEY, fromUrl);
      return fromUrl;
    }
    const saved = localStorage.getItem(LANG_KEY) as LangCode | null;
    if (saved && Object.values(URL_LANG_MAP).includes(saved)) return saved;
  } catch { /* ignore */ }
  return 'ES';
}

const EMPTY_SET = new Set<string>();
const EMPTY_STRINGS: string[] = [];
const EMPTY_REVIEWS: Record<string, UserReview> = {};
const EMPTY_PHOTOS: Photo[] = [];
const EMPTY_TIPS: Tip[] = [];
const RETURN_FALSE = () => false;

export function AppProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    return saved ?? 'auto';
  });
  const [theme, setTheme] = useState<ResolvedTheme>(() => resolveTheme(localStorage.getItem(THEME_KEY) as ThemeMode | null ?? 'auto'));
  const [lang, setLangState] = useState<LangCode>(resolveInitialLang);

  useEffect(() => {
    const seg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (URL_LANG_MAP[seg]) {
      window.history.replaceState({}, '', `/${window.location.search}`);
    }
  }, []);
  const [tab, setTabState] = useState<ViewTab>('gallery');
  const [galleryMode, setGalleryMode] = useState<'feed' | 'best'>('feed');

  const setTab = useCallback((v: ViewTab) => {
    setTabState(v);
    if (v === 'gallery') setGalleryMode('feed');
  }, []);

  const [mapLayer, setMapLayer] = useState<'all' | 'visited' | 'saved'>('all');
  const [photographerOpen, setPhotographerOpen] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [addPlaceOpen, setAddPlaceOpen] = useState(false);
  const [addPlaceWithPhotoOpen, setAddPlaceWithPhotoOpen] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(false);
  const [prefilledComarca, setPrefilledComarca] = useState<string | null>(null);
  const [prefilledPlaceQuery, setPrefilledPlaceQuery] = useState<string | null>(null);
  const [prefilledPlace, setPrefilledPlace] = useState<AutocompletePlace | null>(null);
  const [sharedPhotoFile, setSharedPhotoFile] = useState<File | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [focusedSpotId, setFocusedSpotId] = useState<string | null>(null);
  const [focusedAreaBounds, setFocusedAreaBounds] = useState<[[number, number], [number, number]] | null>(null);
  const [spotsRefreshKey, setSpotsRefreshKey] = useState(0);
  const [lightboxPhotos, setLightboxPhotos] = useState<Photo[] | null>(null);
  const [lightboxSpot, setLightboxSpot] = useState<Spot | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxPhotoSpots, setLightboxPhotoSpots] = useState<Record<string, Spot> | null>(null);
  const [lightboxViewSpot, setLightboxViewSpot] = useState<((spot: Spot) => void) | null>(null);
  const [lightboxAwardLabels, setLightboxAwardLabels] = useState<Record<string, string> | null>(null);

  const [visitedSpotIds, setVisitedSpotIds] = useState<Set<string>>(() => new Set());
  const [newlyVisitedSpotIds, setNewlyVisitedSpotIds] = useState<string[]>([]);
  const consumeNewlyVisitedSpotIds = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const drop = new Set(ids);
    setNewlyVisitedSpotIds((prev) => prev.filter((id) => !drop.has(id)));
  }, []);
  const [savedSpotIds, setSavedSpotIds] = useState<string[]>([]);
  const [likedPhotoIds, setLikedPhotoIds] = useState<string[]>([]);
  const [userReviews, setUserReviews] = useState<Record<string, UserReview>>({});
  const [userPhotos, setUserPhotos] = useState<Photo[]>([]);
  const [userTips, setUserTips] = useState<Tip[]>([]);
  const [pioneerSpotIds, setPioneerSpotIds] = useState<string[]>([]);
  const [activeSpotIds, setActiveSpotIds] = useState<Set<string> | null>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [rankingsFilter, setRankingsFilter] = useState<RankingsFilter | null>(null);
  const [userRole, setUserRoleState] = useState<'user' | 'admin'>(() => (localStorage.getItem(ROLE_KEY) === 'admin' ? 'admin' : 'user'));
  const [moderationOpen, setModerationOpen] = useState(false);
  const [moderationReports, setModerationReports] = useState<ModerationReport[]>(() => loadReports());
  const [bannedUsers, setBannedUsers] = useState<string[]>(() => loadBannedUsers());
  const [deletedPhotoIds, setDeletedPhotoIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(DELETED_PHOTOS_KEY) ?? '[]'); } catch { return []; }
  });
  const [deletedTipIds, setDeletedTipIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(DELETED_TIPS_KEY) ?? '[]'); } catch { return []; }
  });
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null'); } catch { return null; }
  });
  const [authOpen, setAuthOpen] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  const t = useMemo(() => makeT(lang), [lang]);
  const bumpSpotsRefresh = useCallback(() => setSpotsRefreshKey((k) => k + 1), []);

  // Limpiar restos viejos de progreso en localStorage al arrancar si hay Supabase
  useEffect(() => {
    if (hasSupabase) clearLegacyProgressStorage();
  }, []);

  // Hidratar 100% de los datos del usuario desde Supabase
  useEffect(() => {
    if (!hasSupabase || !user?.id) return;
    let alive = true;

    (async () => {
      try {
        const { data: authData } = await supabase.auth.getSession();
        if (!alive || !authData.session?.user?.id) return;
      } catch {
        return;
      }

      supabase
        .from('spots')
        .select('id')
        .then(({ data, error }) => {
          if (!alive || error) return;
          setActiveSpotIds(new Set((data ?? []).map((s: { id: string }) => s.id)));
        })
        .catch(() => {});

      fetchVisits()
        .then((rows) => {
          if (!alive) return;
          setVisitedSpotIds(new Set(rows.map((r) => r.spot_id)));
        })
        .catch(() => {});

      fetchWishlist()
        .then((rows) => {
          if (!alive) return;
          setSavedSpotIds(rows.map((r) => r.spot_id));
        })
        .catch(() => {});

      fetchLikedPhotoIds()
        .then((ids) => {
          if (!alive) return;
          setLikedPhotoIds(ids);
        })
        .catch(() => {});

      fetchMyPhotos()
        .then((rows) => {
          if (!alive) return;
          setUserPhotos(rows);
        })
        .catch(() => {});

      fetchMyTips()
        .then((rows) => {
          if (!alive) return;
          setUserTips(rows);
        })
        .catch(() => {});

      fetchMyPioneerSpotIds()
        .then((ids) => {
          if (!alive) return;
          setPioneerSpotIds(ids);
        })
        .catch(() => {});

      fetchMyRatings()
        .then((rows) => {
          if (!alive) return;
          const next: Record<string, UserReview> = {};
          for (const r of rows) {
            const sp = r.spot;
            const cp = sp?.cover_photo;
            const cover = Array.isArray(cp)
              ? [...cp].sort((a, b) => b.likes - a.likes)[0]
              : cp ?? undefined;
            const overallVal = r.overall ?? Math.round((r.photogenic + r.tranquility + r.accessibility) / 3);
            next[r.spot_id] = {
              spotId: r.spot_id,
              spotName: sp ? localizedSpotName(sp, lang) : r.spot_id,
              province: sp ? (spotProvinceLabel(sp, lang) || getLocalizedCountry(sp, lang).name) : '',
              image: cover?.image_url,
              overall: overallVal,
              photogenic: r.photogenic,
              tranquility: r.tranquility,
              accessibility: r.accessibility,
              date: r.created_at ?? new Date().toISOString(),
            };
          }
          setUserReviews((prev) => {
            const merged: Record<string, UserReview> = { ...next };
            const now = Date.now();
            for (const [id, rev] of Object.entries(prev)) {
              const ageMs = now - Date.parse(rev.date || '');
              if (Number.isFinite(ageMs) && ageMs < 30000) {
                merged[id] = rev;
              }
            }
            return merged;
          });
        })
        .catch(() => {});

      fetchFollowedAuthors()
        .then((authors) => {
          if (!alive) return;
          replaceFollowedUsers(authors.map((a) => toUserProfile(a)));
        })
        .catch(() => {});
    })();

    return () => { alive = false; };
  }, [user?.id, lang, spotsRefreshKey]);

  // Refresco automático en vivo al volver a la app o encender el móvil (máx. cada 8 s)
  useEffect(() => {
    let lastAuto = 0;
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible' && user?.id) {
        const now = Date.now();
        if (now - lastAuto < 8000) return;
        lastAuto = now;
        bumpSpotsRefresh();
      }
    };
    window.addEventListener('visibilitychange', onFocusOrVisible);
    window.addEventListener('focus', onFocusOrVisible);
    return () => {
      window.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('focus', onFocusOrVisible);
    };
  }, [user?.id, bumpSpotsRefresh]);

  const openLightbox = useCallback((photos: Photo[], spot: Spot | null, index: number, opts?: { photoSpots?: Record<string, Spot>; onViewSpot?: (spot: Spot) => void; awardLabels?: Record<string, string> }) => {
    setLightboxPhotos(photos); setLightboxSpot(spot); setLightboxIndex(index);
    setLightboxPhotoSpots(opts?.photoSpots ?? null);
    setLightboxViewSpot(opts?.onViewSpot ? () => opts.onViewSpot! : null);
    setLightboxAwardLabels(opts?.awardLabels ?? null);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxPhotos(null); setLightboxPhotoSpots(null); setLightboxViewSpot(null); setLightboxAwardLabels(null);
  }, []);

  const navigateToRankings = useCallback((filter: RankingsFilter) => {
    setLightboxPhotos(null); setLightboxPhotoSpots(null); setLightboxViewSpot(null); setLightboxAwardLabels(null);
    setPhotographerOpen(null); setUploadOpen(false); setAddPlaceOpen(false); setAddPlaceWithPhotoOpen(false);
    setContributeOpen(false); setWishlistOpen(false); setFocusedSpotId(null);
    setRankingsFilter(filter);
    setTab('rankings');
  }, [setTab]);

  const clearRankingsFilter = useCallback(() => setRankingsFilter(null), []);

  const setUserRole = useCallback((r: 'user' | 'admin') => {
    setUserRoleState(r);
    localStorage.setItem(ROLE_KEY, r);
  }, []);

  const resolveReport = useCallback((reportId: string) => {
    setModerationReports((prev) => {
      const next = prev.map((r) => (r.id === reportId ? { ...r, status: 'resolved' as const } : r));
      persistReports(next);
      return next;
    });
  }, []);

  const deleteReportedItem = useCallback((reportId: string, type: 'photo' | 'tip', targetId: string) => {
    if (type === 'photo') {
      setDeletedPhotoIds((prev) => {
        if (prev.includes(targetId)) return prev;
        const next = [...prev, targetId];
        try { localStorage.setItem(DELETED_PHOTOS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    } else {
      setDeletedTipIds((prev) => {
        if (prev.includes(targetId)) return prev;
        const next = [...prev, targetId];
        try { localStorage.setItem(DELETED_TIPS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    }
    resolveReport(reportId);
  }, [resolveReport]);

  const dismissReport = useCallback((reportId: string) => {
    resolveReport(reportId);
  }, [resolveReport]);

  const banUser = useCallback((authorName: string, reportId?: string) => {
    const clean = authorName.replace(/^@/, '');
    setBannedUsers((prev) => {
      if (prev.some((b) => b.toLowerCase() === clean.toLowerCase())) return prev;
      const next = [...prev, clean];
      persistBannedUsers(next);
      return next;
    });
    if (reportId) resolveReport(reportId);
  }, [resolveReport]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, emoji?: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, emoji }]);
    setTimeout(() => dismissToast(id), 3000);
  }, [dismissToast]);

  const toggleVisited = useCallback((spotId: string) => {
    const wasVisited = visitedSpotIds.has(spotId);
    if (!wasVisited && user) {
      setNewlyVisitedSpotIds((prev) => (prev.includes(spotId) ? prev : [...prev, spotId]));
    }
    setVisitedSpotIds((prev) => {
      const next = new Set(prev);
      if (wasVisited) next.delete(spotId);
      else next.add(spotId);
      return next;
    });

    const op = wasVisited ? unmarkVisited(spotId) : markVisited(spotId);
    op.catch(() => {
      setVisitedSpotIds((prev) => {
        const next = new Set(prev);
        if (wasVisited) next.add(spotId);
        else next.delete(spotId);
        return next;
      });
      showToast(
        lang === 'EUS'
          ? 'Errorea gordetzean. Egiaztatu zure saioa.'
          : 'Error al guardar en la nube. Comprueba tu sesión.',
        '⚠️',
      );
    });

    if (wasVisited) {
      showToast(lang === 'EUS' ? 'Lekua zure Pasaportetik kendu da' : t('visitedRemoved'));
    } else {
      showToast(lang === 'EUS' ? 'Lekua zure Pasaporteara gehitu da' : t('visitedToast'), '🎉');
    }
  }, [visitedSpotIds, user, showToast, t, lang]);

  const ensureVisited = useCallback((spotId: string) => {
    if (!visitedSpotIds.has(spotId) && user) {
      setNewlyVisitedSpotIds((prev) => (prev.includes(spotId) ? prev : [...prev, spotId]));
    }
    setVisitedSpotIds((prev) => {
      if (prev.has(spotId)) return prev;
      const next = new Set(prev);
      next.add(spotId);
      return next;
    });
    markVisited(spotId).catch(() => {});
  }, [visitedSpotIds, user]);

  const toggleSaved = useCallback((spotId: string) => {
    const exists = savedSpotIds.includes(spotId);
    setSavedSpotIds((prev) => (exists ? prev.filter((id) => id !== spotId) : [...prev, spotId]));

    if (!exists) {
      showToast(
        lang === 'EUS'
          ? 'Zure zerrenda gordetara gehitu da!'
          : lang === 'PT'
          ? 'Adicionado aos teus locais guardados!'
          : lang === 'EN'
          ? 'Added to your saved places!'
          : '¡Añadido a tus lugares guardados!',
        '🔖',
      );
    }

    toggleWishlist(spotId, exists).catch(() => {
      setSavedSpotIds((prev) => (exists ? (prev.includes(spotId) ? prev : [...prev, spotId]) : prev.filter((id) => id !== spotId)));
      showToast(
        lang === 'EUS'
          ? 'Errorea gordetzean. Egiaztatu zure saioa.'
          : 'Error al guardar en la nube. Comprueba tu sesión.',
        '⚠️',
      );
    });
  }, [savedSpotIds, showToast, lang]);

  const isSaved = useCallback((spotId: string) => savedSpotIds.includes(spotId), [savedSpotIds]);

  const toggleLikedPhoto = useCallback((photoId: string) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const wasLiked = likedPhotoIds.includes(photoId);
    setLikedPhotoIds((prev) => (prev.includes(photoId) ? prev.filter((id) => id !== photoId) : [...prev, photoId]));
    togglePhotoLike(photoId, wasLiked).catch(() => {});
  }, [user, likedPhotoIds, setAuthOpen]);

  const saveUserReview = useCallback((review: UserReview) => {
    setUserReviews((prev) => ({ ...prev, [review.spotId]: review }));
  }, []);

  const addUserPhoto = useCallback((photo: Photo) => {
    setUserPhotos((prev) => (prev.some((p) => p.id === photo.id) ? prev : [photo, ...prev]));
  }, []);

  const addUserTip = useCallback((tip: Tip) => {
    setUserTips((prev) => (prev.some((tp) => tp.id === tip.id) ? prev : [tip, ...prev]));
  }, []);

  const addPioneerSpotId = useCallback((spotId: string) => {
    setPioneerSpotIds((prev) => (prev.includes(spotId) ? prev : [...prev, spotId]));
    setActiveSpotIds((prev) => {
      if (!prev) return prev;
      const next = new Set(prev);
      next.add(spotId);
      return next;
    });
  }, []);

  const login = useCallback((u: AuthUser) => {
    try {
      const prevUid = localStorage.getItem(LAST_UID_KEY);
      const isLegacyOwner = ADMIN_EMAILS.includes((u.email ?? '').trim().toLowerCase());
      if (prevUid !== u.id && !(prevUid === null && isLegacyOwner)) {
        setVisitedSpotIds(new Set());
        setSavedSpotIds([]);
        setLikedPhotoIds([]);
        setUserReviews({});
        setUserPhotos([]);
        setUserTips([]);
        setPioneerSpotIds([]);
        clearLegacyProgressStorage();
        removeUserAvatar();
      }
      localStorage.setItem(LAST_UID_KEY, u.id);
      localStorage.setItem(USER_KEY, JSON.stringify(u));
    } catch { /* ignore */ }
    setUser(u);
  }, []);

  const updateUserName = useCallback((name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, name: clean };
      try { localStorage.setItem(USER_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    setUserPhotos((prev) => prev.map((p) => ({ ...p, author: clean })));
    setUserTips((prev) => prev.map((tp) => ({ ...tp, author: clean })));
    bumpSpotsRefresh();
  }, [bumpSpotsRefresh]);

  const logout = useCallback(async () => {
    if (hasSupabase) {
      try { await supabase.auth.signOut(); } catch { /* ignore */ }
    }
    try {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem('supabase.auth.token');
      localStorage.removeItem(ROLE_KEY);
      clearLegacyProgressStorage();
    } catch { /* ignore */ }
    replaceFollowedUsers([]);
    setVisitedSpotIds(new Set());
    setNewlyVisitedSpotIds([]);
    setSavedSpotIds([]);
    setLikedPhotoIds([]);
    setUserReviews({});
    setUserPhotos([]);
    setUserTips([]);
    setPioneerSpotIds([]);
    setUserRoleState('user');
    setUser(null);
    setAuthOpen(false);
  }, [setAuthOpen]);

  useEffect(() => {
    if (!hasSupabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
        setAuthOpen(true);
      }
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION' || event === 'PASSWORD_RECOVERY') && session?.user) {
        const u = session.user;
        login({
          id: u.id,
          email: u.email ?? '',
          name: (u.user_metadata?.name as string) || u.email?.split('@')[0] || 'Explorer',
        });
      } else if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session?.user)) {
        try { localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
        setUser(null);
      }
    });
    return () => { subscription.unsubscribe(); };
  }, [login]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    if (themeMode !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setTheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', handler);
    setTheme(mq.matches ? 'dark' : 'light');
    return () => mq.removeEventListener('change', handler);
  }, [themeMode]);

  const setThemeMode = useCallback((m: ThemeMode) => {
    setThemeModeState(m);
    localStorage.setItem(THEME_KEY, m);
    setTheme(resolveTheme(m));
  }, []);

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    localStorage.setItem(LANG_KEY, l);
    document.documentElement.lang = l.toLowerCase();
    if (hasSupabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          supabase.auth.updateUser({ data: { language: l } }).catch(() => {});
        }
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang.toLowerCase();
    document.title = `Ezetuz · ${t('tagline')}`;
  }, [lang, t]);

  const toggleTheme = useCallback(() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark'), [themeMode, setThemeMode]);

  const pendingReportCount = useMemo(
    () => moderationReports.filter((r) => r.status === 'pending').length,
    [moderationReports],
  );

  const isAdmin = !!user?.email && ADMIN_EMAILS.includes(user.email.trim().toLowerCase());

  // Cálculo ÚNICO centralizado de XP y Nivel (compartido por UserMenu y PassportView)
  const { xp, xpProgress } = useMemo(() => {
    if (!user) return { xp: 0, xpProgress: levelProgress(0) };
    const hasFilter = activeSpotIds !== null;
    const validVisits = hasFilter
      ? [...visitedSpotIds].filter((id) => activeSpotIds.has(id)).length
      : visitedSpotIds.size;
    const validReviews = hasFilter
      ? Object.keys(userReviews).filter((id) => activeSpotIds.has(id)).length
      : Object.keys(userReviews).length;
    const deletedPhotos = new Set(deletedPhotoIds);
    const validPhotos = userPhotos.filter(
      (p) => !deletedPhotos.has(p.id) && (!hasFilter || activeSpotIds.has(p.spot_id)),
    );
    const totalLikes = validPhotos.reduce((sum, p) => sum + (Number(p.likes) || 0), 0);
    const deletedTips = new Set(deletedTipIds);
    const validTips = userTips.filter(
      (tp) => !deletedTips.has(tp.id) && (!hasFilter || activeSpotIds.has(tp.spot_id)),
    );
    const validPioneers = hasFilter
      ? pioneerSpotIds.filter((id) => activeSpotIds.has(id)).length
      : pioneerSpotIds.length;
    const total = computeXp({
      visits: validVisits,
      reviews: validReviews,
      photos: validPhotos.length,
      tips: validTips.length,
      photoLikes: totalLikes,
      pioneerSpots: validPioneers,
    });
    return { xp: total, xpProgress: levelProgress(total) };
  }, [user, activeSpotIds, visitedSpotIds, userReviews, userPhotos, deletedPhotoIds, userTips, deletedTipIds, pioneerSpotIds]);

  const value: AppCtx = {
    mapLayer, setMapLayer,
    photographerOpen, setPhotographerOpen,
    theme, themeMode, setThemeMode, toggleTheme, lang, setLang, t,
    tab, setTab, galleryMode, setGalleryMode, uploadOpen, setUploadOpen, addPlaceOpen, setAddPlaceOpen, addPlaceWithPhotoOpen, setAddPlaceWithPhotoOpen, contributeOpen, setContributeOpen, prefilledComarca, setPrefilledComarca, prefilledPlaceQuery, setPrefilledPlaceQuery, prefilledPlace, setPrefilledPlace, sharedPhotoFile, setSharedPhotoFile, wishlistOpen, setWishlistOpen,
    focusedSpotId, setFocusedSpotId, focusedAreaBounds, setFocusedAreaBounds, spotsRefreshKey, bumpSpotsRefresh,
    lightboxPhotos, lightboxSpot, lightboxIndex, lightboxPhotoSpots, lightboxViewSpot, lightboxAwardLabels, openLightbox, closeLightbox,
    visitedSpotIds: user ? visitedSpotIds : EMPTY_SET,
    toggleVisited,
    ensureVisited,
    newlyVisitedSpotIds: user ? newlyVisitedSpotIds : EMPTY_STRINGS,
    consumeNewlyVisitedSpotIds,
    savedSpotIds: user ? savedSpotIds : EMPTY_STRINGS,
    toggleSaved,
    isSaved: user ? isSaved : RETURN_FALSE,
    toasts, dismissToast, showToast,
    rankingsFilter, navigateToRankings, clearRankingsFilter,
    isAdmin,
    userRole: isAdmin ? 'admin' : 'user',
    setUserRole, moderationOpen, setModerationOpen,
    moderationReports, pendingReportCount, deleteReportedItem, dismissReport, banUser,
    bannedUsers, deletedPhotoIds, deletedTipIds,
    likedPhotoIds: user ? likedPhotoIds : EMPTY_STRINGS,
    toggleLikedPhoto,
    userReviews: user ? userReviews : EMPTY_REVIEWS,
    saveUserReview,
    userPhotos: user ? userPhotos : EMPTY_PHOTOS,
    addUserPhoto,
    userTips: user ? userTips : EMPTY_TIPS,
    addUserTip,
    pioneerSpotIds: user ? pioneerSpotIds : EMPTY_STRINGS,
    addPioneerSpotId,
    xp,
    xpProgress,
    user,
    isAuthenticated: !!user,
    authOpen, setAuthOpen,
    passwordRecovery, setPasswordRecovery,
    login, updateUserName, logout,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (c) return c;
  const noop = (() => {}) as (...args: unknown[]) => unknown;
  return {
    mapLayer: 'all', setMapLayer: noop as AppCtx['setMapLayer'],
    photographerOpen: null, setPhotographerOpen: noop as AppCtx['setPhotographerOpen'],
    theme: 'light', themeMode: 'auto', setThemeMode: noop as AppCtx['setThemeMode'], toggleTheme: noop as AppCtx['toggleTheme'],
    lang: 'ES', setLang: noop as AppCtx['setLang'],
    t: (k: string) => k,
    tab: 'gallery', setTab: noop as AppCtx['setTab'],
    galleryMode: 'feed', setGalleryMode: noop as AppCtx['setGalleryMode'],
    uploadOpen: false, setUploadOpen: noop as AppCtx['setUploadOpen'],
    addPlaceOpen: false, setAddPlaceOpen: noop as AppCtx['setAddPlaceOpen'],
    addPlaceWithPhotoOpen: false, setAddPlaceWithPhotoOpen: noop as AppCtx['setAddPlaceWithPhotoOpen'],
    contributeOpen: false, setContributeOpen: noop as AppCtx['setContributeOpen'],
    prefilledComarca: null, setPrefilledComarca: noop as AppCtx['setPrefilledComarca'],
    prefilledPlaceQuery: null, setPrefilledPlaceQuery: noop as AppCtx['setPrefilledPlaceQuery'],
    prefilledPlace: null, setPrefilledPlace: noop as AppCtx['setPrefilledPlace'],
    sharedPhotoFile: null, setSharedPhotoFile: noop as AppCtx['setSharedPhotoFile'],
    wishlistOpen: false, setWishlistOpen: noop as AppCtx['setWishlistOpen'],
    focusedSpotId: null, setFocusedSpotId: noop as AppCtx['setFocusedSpotId'],
    focusedAreaBounds: null, setFocusedAreaBounds: noop as AppCtx['setFocusedAreaBounds'],
    spotsRefreshKey: 0, bumpSpotsRefresh: noop as AppCtx['bumpSpotsRefresh'],
    lightboxPhotos: null, lightboxSpot: null, lightboxIndex: 0,
    lightboxPhotoSpots: null, lightboxViewSpot: null, lightboxAwardLabels: null,
    openLightbox: noop as AppCtx['openLightbox'], closeLightbox: noop as AppCtx['closeLightbox'],
   visitedSpotIds: new Set(), toggleVisited: noop as AppCtx['toggleVisited'],
    ensureVisited: noop as AppCtx['ensureVisited'],
    newlyVisitedSpotIds: [], consumeNewlyVisitedSpotIds: noop as AppCtx['consumeNewlyVisitedSpotIds'],
    savedSpotIds: [], toggleSaved: noop as AppCtx['toggleSaved'], isSaved: (() => false) as AppCtx['isSaved'],
    toasts: [], dismissToast: noop as AppCtx['dismissToast'], showToast: noop as AppCtx['showToast'],
    rankingsFilter: null,
    navigateToRankings: noop as AppCtx['navigateToRankings'],
    clearRankingsFilter: noop as AppCtx['clearRankingsFilter'],
    isAdmin: false,
    userRole: 'user' as const, setUserRole: noop as AppCtx['setUserRole'],
    moderationOpen: false, setModerationOpen: noop as AppCtx['setModerationOpen'],
    moderationReports: [], pendingReportCount: 0,
    deleteReportedItem: noop as AppCtx['deleteReportedItem'],
    dismissReport: noop as AppCtx['dismissReport'],
    banUser: noop as AppCtx['banUser'],
    bannedUsers: [], deletedPhotoIds: [], deletedTipIds: [],
    likedPhotoIds: [], toggleLikedPhoto: noop as AppCtx['toggleLikedPhoto'],
    userReviews: {}, saveUserReview: noop as AppCtx['saveUserReview'],
    userPhotos: [], addUserPhoto: noop as AppCtx['addUserPhoto'],
    userTips: [], addUserTip: noop as AppCtx['addUserTip'],
    pioneerSpotIds: [], addPioneerSpotId: noop as AppCtx['addPioneerSpotId'],
    xp: 0, xpProgress: levelProgress(0),
    user: null, isAuthenticated: false, authOpen: false, setAuthOpen: noop as AppCtx['setAuthOpen'],
    passwordRecovery: false, setPasswordRecovery: noop as AppCtx['setPasswordRecovery'],
    login: noop as AppCtx['login'], updateUserName: noop as AppCtx['updateUserName'], logout: noop as AppCtx['logout'],
  };
}