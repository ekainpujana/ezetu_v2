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
import { computeWeightedVote } from './rating-overrides';
import {
  fetchVisits, markVisited, unmarkVisited,
  fetchWishlist, toggleWishlist,
  fetchLikedPhotoIds, togglePhotoLike,
  fetchMyRatings, fetchFollowedAuthors,
} from './data';
import { replaceFollowedUsers, toUserProfile } from './followed-users';
import { geoLabel } from './geo';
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
  user: AuthUser | null;
  isAuthenticated: boolean;
  authOpen: boolean;
  setAuthOpen: (v: boolean) => void;
  login: (user: AuthUser) => void;
  updateUserName: (name: string) => void;
  logout: () => Promise<void>;
}

const Ctx = createContext<AppCtx | null>(null);

const LANG_KEY = 'ezetu.lang';
const THEME_KEY = 'ezetu.theme';
const VISITED_KEY = 'ezetu.visited';
const SAVED_KEY = 'ezetu_saved_spots';
const ROLE_KEY = 'ezetu.test_role';
const DELETED_PHOTOS_KEY = 'ezetu_deleted_photos';
const DELETED_TIPS_KEY = 'ezetu_deleted_tips';
const LIKED_PHOTOS_KEY = 'ezetu_liked_photos';
const USER_REVIEWS_KEY = 'ezetu_user_reviews';
const USER_PHOTOS_KEY = 'ezetu_user_photos';
const USER_KEY = 'ezetu_user';

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'auto') return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  return mode;
}

const ADMIN_EMAILS = ['ekainpujana@gmail.com'];
const LAST_UID_KEY = 'ezetu_last_uid';

const EMPTY_SET = new Set<string>();
const EMPTY_STRINGS: string[] = [];
const EMPTY_REVIEWS: Record<string, UserReview> = {};
const EMPTY_PHOTOS: Photo[] = [];
const EMPTY_TIPS: Tip[] = [];
const RETURN_FALSE = () => false;

function loadVisited(): Set<string> {
  try {
    const raw = localStorage.getItem(VISITED_KEY);
    if (raw === null) return new Set();
    const arr = JSON.parse(raw) as string[];
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch { return new Set(); }
}

function saveVisited(ids: Set<string>) {
  try { localStorage.setItem(VISITED_KEY, JSON.stringify([...ids])); } catch { /* ignore */ }
}

function loadSaved(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function persistSaved(ids: string[]) {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(ids)); } catch { /* ignore */ }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    return saved ?? 'auto';
  });
  const [theme, setTheme] = useState<ResolvedTheme>(() => resolveTheme(localStorage.getItem(THEME_KEY) as ThemeMode | null ?? 'auto'));
  const [lang, setLangState] = useState<LangCode>(() => (localStorage.getItem(LANG_KEY) as LangCode) ?? 'ES');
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
  const [visitedSpotIds, setVisitedSpotIds] = useState<Set<string>>(() => loadVisited());
  const [savedSpotIds, setSavedSpotIds] = useState<string[]>(() => loadSaved());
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
  const [likedPhotoIds, setLikedPhotoIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(LIKED_PHOTOS_KEY) ?? '[]'); } catch { return []; }
  });
  const [userReviews, setUserReviews] = useState<Record<string, UserReview>>(() => {
    try { return JSON.parse(localStorage.getItem(USER_REVIEWS_KEY) ?? '{}'); } catch { return {}; }
  });
  const [userPhotos, setUserPhotos] = useState<Photo[]>(() => {
    try { return JSON.parse(localStorage.getItem(USER_PHOTOS_KEY) ?? '[]'); } catch { return []; }
  });
  const [userTips, setUserTips] = useState<Tip[]>([]);
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null'); } catch { return null; }
  });
  const [authOpen, setAuthOpen] = useState(false);

  const t = useMemo(() => makeT(lang), [lang]);
  const bumpSpotsRefresh = useCallback(() => setSpotsRefreshKey((k) => k + 1), []);

  // Hidratar datos del usuario desde Supabase al iniciar sesión
  useEffect(() => {
    if (!hasSupabase || !user?.id) return;
    let alive = true;

    fetchVisits()
      .then((rows) => {
        if (!alive) return;
        const next = new Set(rows.map((r) => r.spot_id));
        setVisitedSpotIds(next);
        saveVisited(next);
      })
      .catch(() => {});

    fetchWishlist()
      .then((rows) => {
        if (!alive) return;
        const next = rows.map((r) => r.spot_id);
        setSavedSpotIds(next);
        persistSaved(next);
      })
      .catch(() => {});

    fetchLikedPhotoIds()
      .then((ids) => {
        if (!alive) return;
        setLikedPhotoIds(ids);
        try { localStorage.setItem(LIKED_PHOTOS_KEY, JSON.stringify(ids)); } catch { /* ignore */ }
      })
      .catch(() => {});

    fetchMyRatings()
      .then((rows) => {
        if (!alive) return;
        if (rows.length === 0) return;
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
            province: sp ? (sp.province ? geoLabel(sp.province, lang) : getLocalizedCountry(sp, lang).name) : '',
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
          try { localStorage.setItem(USER_REVIEWS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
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
    setVisitedSpotIds((prev) => {
      const next = new Set(prev);
      if (next.has(spotId)) {
        next.delete(spotId);
        unmarkVisited(spotId).catch(() => {});
      } else {
        next.add(spotId);
        markVisited(spotId).catch(() => {});
      }
      saveVisited(next);
      return next;
    });
    bumpSpotsRefresh();
    if (wasVisited) {
      showToast(lang === 'EUS' ? 'Lekua zure Pasaportetik kendu da' : t('visitedRemoved'));
    } else {
      showToast(lang === 'EUS' ? 'Lekua zure Pasaporteara gehitu da' : t('visitedToast'), '🎉');
    }
  }, [visitedSpotIds, showToast, t, lang, bumpSpotsRefresh]);

  const ensureVisited = useCallback((spotId: string) => {
    setVisitedSpotIds((prev) => {
      if (prev.has(spotId)) return prev;
      const next = new Set(prev);
      next.add(spotId);
      saveVisited(next);
      return next;
    });
    markVisited(spotId).catch(() => {});
  }, []);

  const toggleSaved = useCallback((spotId: string) => {
    const exists = savedSpotIds.includes(spotId);
    setSavedSpotIds((prev) => {
      const has = prev.includes(spotId);
      const next = has ? prev.filter((id) => id !== spotId) : [...prev, spotId];
      persistSaved(next);
      if (!has) showToast(lang === 'EUS' ? 'Zure zerrenda gordetara gehitu da!' : lang === 'PT' ? 'Adicionado aos teus locais guardados!' : lang === 'EN' ? 'Added to your saved places!' : '¡Añadido a tus lugares guardados!', '🔖');
      return next;
    });
    bumpSpotsRefresh();
    toggleWishlist(spotId, exists).catch(() => {});
  }, [savedSpotIds, showToast, lang, bumpSpotsRefresh]);

  const isSaved = useCallback((spotId: string) => savedSpotIds.includes(spotId), [savedSpotIds]);

  const toggleLikedPhoto = useCallback((photoId: string) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    const wasLiked = likedPhotoIds.includes(photoId);
    setLikedPhotoIds((prev) => {
      const next = prev.includes(photoId) ? prev.filter((id) => id !== photoId) : [...prev, photoId];
      try { localStorage.setItem(LIKED_PHOTOS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    togglePhotoLike(photoId, wasLiked).catch(() => {});
  }, [user, likedPhotoIds, setAuthOpen]);

  const saveUserReview = useCallback((review: UserReview) => {
    setUserReviews((prev) => {
      const next = { ...prev, [review.spotId]: review };
      try { localStorage.setItem(USER_REVIEWS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const addUserPhoto = useCallback((photo: Photo) => {
    setUserPhotos((prev) => {
      if (prev.some((p) => p.id === photo.id)) return prev;
      const next = [photo, ...prev];
      try { localStorage.setItem(USER_PHOTOS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const addUserTip = useCallback((tip: Tip) => {
    setUserTips((prev) => (prev.some((tp) => tp.id === tip.id) ? prev : [tip, ...prev]));
  }, []);

  const login = useCallback((u: AuthUser) => {
    try {
      const prevUid = localStorage.getItem(LAST_UID_KEY);
      const isLegacyOwner = ADMIN_EMAILS.includes((u.email ?? '').trim().toLowerCase());
      if (prevUid !== u.id && !(prevUid === null && isLegacyOwner)) {
        setVisitedSpotIds(new Set());
        saveVisited(new Set());
        setSavedSpotIds([]);
        persistSaved([]);
        setLikedPhotoIds([]);
        localStorage.removeItem(LIKED_PHOTOS_KEY);
        setUserReviews({});
        localStorage.removeItem(USER_REVIEWS_KEY);
        setUserPhotos([]);
        localStorage.removeItem(USER_PHOTOS_KEY);
        setUserTips([]);
        localStorage.removeItem('ezetu_pioneer_spots');
        localStorage.removeItem('ezetu_passport_tiers');
        localStorage.removeItem('ezetu_followed_users');
        localStorage.removeItem('ezetu_spot_ratings_overrides');
        removeUserAvatar();
      } else {
        setVisitedSpotIds(loadVisited());
        setSavedSpotIds(loadSaved());
        try { setLikedPhotoIds(JSON.parse(localStorage.getItem(LIKED_PHOTOS_KEY) ?? '[]')); } catch { setLikedPhotoIds([]); }
        try { setUserReviews(JSON.parse(localStorage.getItem(USER_REVIEWS_KEY) ?? '{}')); } catch { setUserReviews({}); }
        try { setUserPhotos(JSON.parse(localStorage.getItem(USER_PHOTOS_KEY) ?? '[]')); } catch { setUserPhotos([]); }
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
    setUserPhotos((prev) => {
      const next = prev.map((p) => ({ ...p, author: clean }));
      try { localStorage.setItem(USER_PHOTOS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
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
      localStorage.removeItem(VISITED_KEY);
      localStorage.removeItem(SAVED_KEY);
      localStorage.removeItem(LIKED_PHOTOS_KEY);
      localStorage.removeItem(USER_REVIEWS_KEY);
      localStorage.removeItem(USER_PHOTOS_KEY);
      localStorage.removeItem('ezetu_pioneer_spots');
      localStorage.removeItem('ezetu_passport_tiers');
      localStorage.removeItem('ezetu_followed_users');
      localStorage.removeItem('ezetu_spot_ratings_overrides');
    } catch { /* ignore */ }
    setVisitedSpotIds(new Set());
    setSavedSpotIds([]);
    setLikedPhotoIds([]);
    setUserReviews({});
    setUserPhotos([]);
    setUserTips([]);
    setUserRoleState('user');
    setUser(null);
    setAuthOpen(false);
  }, [setAuthOpen]);

  useEffect(() => {
    if (!hasSupabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') && session?.user) {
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
  }, []);

  useEffect(() => { document.documentElement.lang = lang.toLowerCase(); }, [lang]);

  const toggleTheme = useCallback(() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark'), [themeMode, setThemeMode]);

  const pendingReportCount = useMemo(
    () => moderationReports.filter((r) => r.status === 'pending').length,
    [moderationReports],
  );

  const isAdmin = !!user?.email && ADMIN_EMAILS.includes(user.email.trim().toLowerCase());

  const value: AppCtx = {
    mapLayer, setMapLayer,
    photographerOpen, setPhotographerOpen,
    theme, themeMode, setThemeMode, toggleTheme, lang, setLang, t,
    tab, setTab, galleryMode, setGalleryMode, uploadOpen, setUploadOpen, addPlaceOpen, setAddPlaceOpen, addPlaceWithPhotoOpen, setAddPlaceWithPhotoOpen, contributeOpen, setContributeOpen, prefilledComarca, setPrefilledComarca, prefilledPlaceQuery, setPrefilledPlaceQuery, sharedPhotoFile, setSharedPhotoFile, wishlistOpen, setWishlistOpen,
    focusedSpotId, setFocusedSpotId, focusedAreaBounds, setFocusedAreaBounds, spotsRefreshKey, bumpSpotsRefresh,
    lightboxPhotos, lightboxSpot, lightboxIndex, lightboxPhotoSpots, lightboxViewSpot, lightboxAwardLabels, openLightbox, closeLightbox,
    visitedSpotIds: user ? visitedSpotIds : EMPTY_SET,
    toggleVisited,
    ensureVisited,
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
    user,
    isAuthenticated: !!user,
    authOpen, setAuthOpen,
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
    user: null, isAuthenticated: false, authOpen: false, setAuthOpen: noop as AppCtx['setAuthOpen'],
    login: noop as AppCtx['login'], updateUserName: noop as AppCtx['updateUserName'], logout: noop as AppCtx['logout'],
  };
}