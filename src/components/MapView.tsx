import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Star, ShieldAlert, BadgeCheck, Footprints, MapPin, Camera,
  Navigation, Flag, Mountain, X, ChevronUp, ChevronDown, Lock, Sparkles, Maximize2,
} from 'lucide-react';
import { MapNavIcon } from './NavIcons';
import { ProtectedPhoto } from './ProtectedPhoto';
import { PlaceBreadcrumb } from './PlaceBreadcrumb';
import type { Spot } from '@/lib/types';
import { useApp } from '@/lib/app-context';
import { useSpots, fetchSpotGalleryPhotos, type SpotWithRelations } from '@/lib/data';
import { categoryColor, localizedSpotName, getLocalizedCountry } from '@/lib/utils';
import { getSpotScore } from '@/lib/scoring';
import { SpotDrawer } from './SpotDrawer';
import { Ikurrina } from './Ikurrina';
import { flagPinHtml } from './FlagIcon';
import { CategoryIcon, categoryPinSvg } from './CategoryIcon';
import { getConqueredIconHtml, ConqueredBadge, ConqueredIcon } from './ConqueredBadge';
import { WishlistIcon, getWishlistIconHtml } from './WishlistBadge';
import { QuickRateModal } from './QuickRateModal';

try {
  delete (L.Icon.Default.prototype as unknown as { _getIconUrl: unknown })._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
} catch { /* leaflet icon fix — safe to ignore */ }

const INITIAL_CENTER: [number, number] = [46.5, 6.5];
const INITIAL_ZOOM = 5;

type PinMode = 'flags' | 'icons';
type SheetSnap = 'collapsed' | 'half' | 'full';

const SNAP_PCT: Record<SheetSnap, number> = {
  collapsed: 11,
  half: 48,
  full: 88,
};

const CAT_COLORS: Record<string, string> = {
  nature: '#16a34a',
  village: '#92400e',
  city: '#64748b',
  heritage: '#6366f1',
};

function rankBadgeClass(rank: number): string {
  if (rank === 1) return 'bg-gradient-to-br from-amber-400 to-amber-600 text-white';
  if (rank === 2) return 'bg-gradient-to-br from-slate-300 to-slate-500 text-white';
  if (rank === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-white';
  return 'bg-forest-100 dark:bg-slate2-800 text-forest-700 dark:text-sand-300';
}

function isValidCoord(lat: unknown, lng: unknown): boolean {
  return typeof lat === 'number' && typeof lng === 'number'
    && !Number.isNaN(lat) && !Number.isNaN(lng)
    && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

const IKURRINA_BODY = '<rect width="240" height="160" fill="#D52B1E"/><path d="M0,0 L21,0 L240,146 L240,160 L219,160 L0,14 Z" fill="#009B48"/><path d="M219,0 L240,0 L240,14 L21,160 L0,160 L0,146 Z" fill="#009B48"/><rect x="108" width="24" height="160" fill="#FFFFFF"/><rect y="68" width="240" height="24" fill="#FFFFFF"/>';

const ikurrinaSvg = (attrs: string) => `<svg viewBox="0 0 240 160" ${attrs} preserveAspectRatio="xMidYMid slice" shape-rendering="geometricPrecision">${IKURRINA_BODY}</svg>`;

function buildPinHtml(spot: Spot, mode: PinMode, size: number, isActive: boolean, lang: string): string {
  const color = CAT_COLORS[spot.category] ?? '#64748b';
  const ringSize = isActive ? 4 : 2;
  const innerSize = size - ringSize * 2 - 4;

  if (mode === 'icons') {
    const iconSvg = categoryPinSvg(spot.category, innerSize - 2);
    return `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};border:${ringSize}px solid white;
      box-shadow:0 2px 6px rgba(0,0,0,.35);
      display:flex;align-items:center;justify-content:center;
      ${isActive ? 'outline:2px solid ' + color + ';outline-offset:1px' : ''}
    ">${iconSvg}</div>`;
  }

  const isEusSpot = lang === 'EUS' && spot.euskal_herria;
  const flagSvg = isEusSpot
    ? ikurrinaSvg('width="100%" height="100%" style="border-radius:50%;overflow:hidden;display:block"')
    : flagPinHtml(spot.country_code, innerSize);

  return `<div style="
    width:${size}px;height:${size}px;border-radius:50%;
    background:${color};border:${ringSize}px solid white;
    box-shadow:0 2px 6px rgba(0,0,0,.35);
    display:flex;align-items:center;justify-content:center;
    overflow:hidden;padding:3px;
    ${isActive ? 'outline:2px solid ' + color + ';outline-offset:1px' : ''}
  ">${flagSvg}</div>`;
}

const COLLECTOR_DOT_COLORS: Record<string, { fill: string; glow: string }> = {
  nature: { fill: '#22c55e', glow: 'rgba(34, 197, 94, 0.78)' },
  village: { fill: '#f59e0b', glow: 'rgba(245, 158, 11, 0.78)' },
  city: { fill: '#38bdf8', glow: 'rgba(56, 189, 248, 0.82)' },
  heritage: { fill: '#818cf8', glow: 'rgba(129, 140, 248, 0.82)' },
};

function buildCollectorDotHtml(spot: Spot, isActive: boolean): string {
  const c = COLLECTOR_DOT_COLORS[spot.category] ?? { fill: '#38bdf8', glow: 'rgba(56, 189, 248, 0.82)' };
  const size = isActive ? 20 : 12;
  const ring = isActive ? '2.5px solid #ffffff' : '1.5px solid rgba(255,255,255,0.92)';
  const shadow = isActive
    ? `0 0 0 4px ${c.glow}, 0 0 18px ${c.glow}`
    : `0 0 7px ${c.glow}, 0 0 14px ${c.glow}`;
  return `<div style="
    width:${size}px;height:${size}px;border-radius:50%;
    background:${c.fill};border:${ring};
    box-shadow:${shadow};
    transition:transform 0.15s ease;
  "></div>`;
}

const PROXIMITY_THRESHOLD_PX = 55;

function weightedCentroid(coords: [number, number][]): [number, number] {
  if (coords.length === 0) return [0, 0];
  const lat = coords.reduce((a, c) => a + c[0], 0) / coords.length;
  const lng = coords.reduce((a, c) => a + c[1], 0) / coords.length;
  return [lat, lng];
}

interface ProximityCluster {
  spots: Spot[];
  centroid: [number, number];
  bounds: L.LatLngBounds;
}

function buildProximityClusters(
  spots: Spot[],
  mapInstance: L.Map,
  thresholdPx: number,
  excludeId?: string | null,
): { clusters: ProximityCluster[]; singletons: Spot[] } {
  const singletons: Spot[] = [];
  const clusterable = excludeId
    ? spots.filter((s) => {
        if (s.id === excludeId) {
          singletons.push(s);
          return false;
        }
        return true;
      })
    : spots;

  const points = clusterable.map((s) => ({
    spot: s,
    px: mapInstance.latLngToContainerPoint(L.latLng(s.latitude, s.longitude)),
  }));

  const visited = new Set<number>();
  const clusters: ProximityCluster[] = [];

  for (let i = 0; i < points.length; i++) {
    if (visited.has(i)) continue;
    visited.add(i);
    const group = [points[i]];

    let changed = true;
    while (changed) {
      changed = false;
      for (let j = 0; j < points.length; j++) {
        if (visited.has(j)) continue;
        const closeToGroup = group.some((g) =>
          Math.hypot(g.px.x - points[j].px.x, g.px.y - points[j].px.y) < thresholdPx,
        );
        if (closeToGroup) {
          visited.add(j);
          group.push(points[j]);
          changed = true;
        }
      }
    }

    if (group.length >= 2) {
      const coords = group.map((g) => [g.spot.latitude, g.spot.longitude] as [number, number]);
      clusters.push({
        spots: group.map((g) => g.spot),
        centroid: weightedCentroid(coords),
        bounds: L.latLngBounds(coords),
      });
    } else {
      singletons.push(group[0].spot);
    }
  }

  return { clusters, singletons };
}

function numericBubbleHtml(count: number): string {
  const size = count > 30 ? 50 : count >= 10 ? 44 : 38;
  const fontSize = count > 30 ? 18 : count >= 10 ? 16 : 14;
  return `<div style="background-color:#10b981;color:#0f172a;border:3px solid #0f172a;border-radius:50%;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${fontSize}px;box-shadow:0 6px 18px rgba(16,185,129,0.5);cursor:pointer;transition:transform 0.15s ease;user-select:none;">${count}</div>`;
}

export function MapView({ refreshKey }: { refreshKey?: number }) {
  const { t, lang, focusedSpotId, setFocusedSpotId, focusedAreaBounds, setFocusedAreaBounds, mapLayer, setMapLayer, visitedSpotIds, savedSpotIds, isAuthenticated, setAuthOpen, spotsRefreshKey, toggleVisited, toggleSaved, userReviews, openLightbox } = useApp();
  const [ratingSpot, setRatingSpot] = useState<Spot | null>(null);
  const [loadingPhotosId, setLoadingPhotosId] = useState<string | null>(null);
  const { spots, loading } = useSpots(refreshKey ?? spotsRefreshKey);

  const savedIds = useMemo(() => new Set(savedSpotIds), [savedSpotIds]);

  const [selected, setSelected] = useState<SpotWithRelations | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'city' | 'village' | 'nature' | 'heritage'>('all');
  const [boundsVersion, setBoundsVersion] = useState(0);
  const [pinMode, setPinMode] = useState<PinMode>('flags');
  const [collectorMode, setCollectorMode] = useState(true);
  const [visibleMapCount, setVisibleMapCount] = useState(12);

  // Responsive mobile bottom sheet state (starts in Vista Mixta 'half')
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('half');
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const cardRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const boundsVersionRef = useRef(0);
  const panelScrollRef = useRef<HTMLDivElement>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const numericClusterMarkersRef = useRef<L.Marker[]>([]);
  const sheetSnapRef = useRef<SheetSnap>(sheetSnap);
  sheetSnapRef.current = sheetSnap;
  const selectedRef = useRef<SpotWithRelations | null>(null);
  selectedRef.current = selected;
  const prevViewRef = useRef<{ center: L.LatLng; zoom: number } | null>(null);
  const lastNonFullSnapRef = useRef<'collapsed' | 'half'>('half');
  if (sheetSnap !== 'full') lastNonFullSnapRef.current = sheetSnap;

  // Listen to breakpoint changes cleanly
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const skipInitialMobileBoundsRef = useRef(Boolean(focusedSpotId || focusedAreaBounds || mapLayer !== 'all'));

  // Init Leaflet map
  useEffect(() => {
    if (!mapRef.current || map.current) return;
    let m: L.Map;
    try {
      m = L.map(mapRef.current, {
        center: INITIAL_CENTER,
        zoom: INITIAL_ZOOM,
        zoomSnap: 0.5,
        minZoom: 2,
        worldCopyJump: true,
        scrollWheelZoom: true,
        zoomControl: false,
      });
    } catch (e) {
      console.error('[MapView] Failed to init Leaflet', e);
      return;
    }
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(m);
    map.current = m;
    markersGroupRef.current = L.layerGroup().addTo(m);

    requestAnimationFrame(() => {
      m.invalidateSize();
      if (window.innerWidth < 768 && !skipInitialMobileBoundsRef.current) {
        const size = m.getSize();
        const sheetH = Math.round((size.y || window.innerHeight * 0.7) * (SNAP_PCT.half / 100));
        m.fitBounds(
          [[35.5, -10.5], [55.5, 22]],
          {
            animate: false,
            paddingTopLeft: [8, 48],
            paddingBottomRight: [8, sheetH + 12],
          },
        );
      }
      boundsVersionRef.current++;
      setBoundsVersion(boundsVersionRef.current);
    });
    const resizeTimer = setTimeout(() => m.invalidateSize(), 250);

    const onMove = () => {
      boundsVersionRef.current++;
      setBoundsVersion(boundsVersionRef.current);
    };
    m.on('moveend', onMove);
    m.on('zoomend', onMove);
    m.on('click', () => { prevViewRef.current = null; setSelected(null); setFocusedSpotId(null); });

    return () => {
      clearTimeout(resizeTimer);
      m.remove();
      map.current = null;
    };
  }, [setFocusedSpotId]);

  useEffect(() => {
    const timer = setTimeout(() => map.current?.invalidateSize(), 120);
    return () => clearTimeout(timer);
  }, [isMobile]);

  const validSpots = useMemo(
    () => spots.filter((s) => isValidCoord(s.latitude, s.longitude)),
    [spots],
  );

  const visitedIds = visitedSpotIds;

  const visitedSpots = useMemo(
    () => validSpots.filter((s) => visitedIds.has(s.id) && (categoryFilter === 'all' || s.category === categoryFilter)),
    [validSpots, visitedIds, categoryFilter],
  );
  const savedSpots = useMemo(
    () => validSpots.filter((s) => savedIds.has(s.id) && (categoryFilter === 'all' || s.category === categoryFilter)),
    [validSpots, savedIds, categoryFilter],
  );

  const collectorStats = useMemo(() => {
    const countries = new Set(visitedSpots.map((s) => s.country_code).filter(Boolean)).size;
    let cities = 0;
    let villages = 0;
    let nature = 0;
    let heritage = 0;
    for (const s of visitedSpots) {
      if (s.category === 'city') cities++;
      else if (s.category === 'village') villages++;
      else if (s.category === 'heritage') heritage++;
      else nature++;
    }
    return { countries, cities, villages, nature, heritage };
  }, [visitedSpots]);

  const pinSpots = useMemo(() => {
    if (loading) return [];
    const byCat = (s: Spot) => categoryFilter === 'all' || s.category === categoryFilter;
    if (mapLayer === 'visited') {
      return validSpots
        .filter((s) => visitedIds.has(s.id) && byCat(s))
        .sort((a, b) => getSpotScore(b).sortScore - getSpotScore(a).sortScore);
    }
    if (mapLayer === 'saved') {
      return validSpots
        .filter((s) => savedIds.has(s.id) && byCat(s))
        .sort((a, b) => getSpotScore(b).sortScore - getSpotScore(a).sortScore);
    }
    if (!map.current) {
      return validSpots
        .filter(byCat)
        .slice()
        .sort((a, b) => getSpotScore(b).sortScore - getSpotScore(a).sortScore);
    }
    const b = map.current.getBounds();
    return validSpots
      .filter((s) => byCat(s) && b.contains(L.latLng(s.latitude, s.longitude)))
      .sort((a, b) => getSpotScore(b).sortScore - getSpotScore(a).sortScore);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validSpots, categoryFilter, loading, boundsVersion, mapLayer, visitedIds, savedIds, spotsRefreshKey]);

  const visibleRankedSpots = useMemo(() => {
    if (loading) return [];
    const m = map.current;
    if (!m || !isMobile || mapLayer !== 'all') return pinSpots;
    const size = m.getSize();
    if (size.x === 0 || size.y === 0) return pinSpots;
    const activeSnap = sheetSnap === 'full' ? lastNonFullSnapRef.current : sheetSnap;
    const visibleH = Math.max(80, size.y * (1 - SNAP_PCT[activeSnap] / 100) - 14);
    return pinSpots.filter((s) => {
      const px = m.latLngToContainerPoint(L.latLng(s.latitude, s.longitude));
      return px.x >= 8 && px.x <= size.x - 8 && px.y >= 8 && px.y <= visibleH;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinSpots, loading, isMobile, sheetSnap, boundsVersion, mapLayer]);

  useEffect(() => {
    setVisibleMapCount(12);
  }, [boundsVersion]);

  const topSpots = useMemo(() => visibleRankedSpots.slice(0, visibleMapCount), [visibleRankedSpots, visibleMapCount]);
  const totalVisible = visibleRankedSpots.length;

  // Smart flyTo: zooms close enough to separate the spot from nearby pins and centers it in visible area
  const flyToSpot = useCallback((s: Spot) => {
    const m = map.current;
    if (!m) return;
    let zoom = Math.max(m.getZoom(), 12);
    while (zoom < 15) {
      const targetPt = m.project([s.latitude, s.longitude], zoom);
      const hasCloseNeighbor = validSpots.some((other) => {
        if (other.id === s.id) return false;
        const otherPt = m.project([other.latitude, other.longitude], zoom);
        return targetPt.distanceTo(otherPt) < PROXIMITY_THRESHOLD_PX + 10;
      });
      if (!hasCloseNeighbor) break;
      zoom++;
    }
    if (window.innerWidth < 768 && sheetSnapRef.current === 'half') {
      const containerH = m.getSize().y;
      const targetPx = m.project([s.latitude, s.longitude], zoom);
      const offsetLatLng = m.unproject(L.point(targetPx.x, targetPx.y + containerH * 0.24), zoom);
      m.flyTo(offsetLatLng, zoom, { duration: 0.6 });
    } else {
      m.flyTo([s.latitude, s.longitude], zoom, { duration: 0.6 });
    }
  }, [validSpots]);

  // Proximity clustering + pins (en Visitados no se agrupa nunca)
  useEffect(() => {
    const group = markersGroupRef.current;
    const m = map.current;
    if (!group) return;

    numericClusterMarkersRef.current.forEach((mk) => group.removeLayer(mk));
    numericClusterMarkersRef.current = [];

    const activeSpotId = selected?.id ?? focusedSpotId;
    const shouldCluster = mapLayer !== 'visited';
    const { clusters: proxClusters, singletons } = m && shouldCluster
      ? buildProximityClusters(pinSpots, m, PROXIMITY_THRESHOLD_PX, activeSpotId)
      : { clusters: [], singletons: pinSpots };

    const singletonIds = new Set(singletons.map((s) => s.id));

    markersRef.current.forEach((mk, id) => {
      if (!singletonIds.has(id)) { group.removeLayer(mk); markersRef.current.delete(id); }
    });

    for (const cluster of proxClusters) {
      const count = cluster.spots.length;
      const bubbleSize = count > 30 ? 50 : count >= 10 ? 44 : 38;
      const icon = L.divIcon({
        className: '',
        html: numericBubbleHtml(count),
        iconSize: [bubbleSize, bubbleSize],
        iconAnchor: [bubbleSize / 2, bubbleSize / 2],
      });
      const mk = L.marker(cluster.centroid, { icon }).addTo(group);
      mk.on('click', () => {
        if (!m) return;
        const isMob = window.innerWidth < 768;
        const snap = sheetSnapRef.current;
        const sheetH = isMob && snap !== 'full'
          ? Math.round((m.getSize().y || window.innerHeight * 0.7) * (SNAP_PCT[snap] / 100))
          : 0;
        m.fitBounds(cluster.bounds.pad(0.12), {
          duration: 0.7,
          maxZoom: 15,
          paddingTopLeft: isMob ? [16, 52] : [32, 56],
          paddingBottomRight: isMob ? [16, sheetH + 18] : [32, 32],
        });
      });
      numericClusterMarkersRef.current.push(mk);
    }

    const currentZoom = m ? m.getZoom() : INITIAL_ZOOM;
    const useCollectorDots = mapLayer === 'visited' && collectorMode && currentZoom < 8.5;

    singletons.forEach((s) => {
      const existing = markersRef.current.get(s.id);
      const isActive = hovered === s.id || focusedSpotId === s.id;
      const isVisited = visitedIds.has(s.id);
      const isSaved = savedIds.has(s.id);
      const size = useCollectorDots ? (isActive ? 20 : 12) : (isActive ? 40 : 30);

      const html = useCollectorDots
        ? buildCollectorDotHtml(s, isActive)
        : (() => {
            const pinHtml = buildPinHtml(s, pinMode, size, isActive, lang);
            const visitedBadge = isVisited
              ? `<span style="position:absolute;top:-6px;right:-6px;width:17px;height:17px;border-radius:50%;background:#ffffff;border:1px solid rgba(2,132,199,0.3);box-shadow:0 1px 4px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2">${getConqueredIconHtml(13)}</span>` : '';
            const savedBadge = isSaved
              ? `<span style="position:absolute;top:-6px;left:-6px;width:17px;height:17px;border-radius:50%;background:#ffffff;border:1px solid rgba(16,185,129,0.35);box-shadow:0 1px 4px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2">${getWishlistIconHtml(12)}</span>` : '';
            return `<div style="position:relative">${pinHtml}${visitedBadge}${savedBadge}</div>`;
          })();

      const icon = L.divIcon({
        className: '',
        html: `<div class="ezetu-pin ${s.category} ${isActive ? 'active' : ''} ${isVisited ? 'visited' : ''}" style="width:${size}px;height:${size}px">${html}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      if (existing) {
        existing.setIcon(icon);
        existing.setZIndexOffset(isActive ? 1000 : 0);
      } else {
        const mk = L.marker([s.latitude, s.longitude], { icon, zIndexOffset: isActive ? 1000 : 0 }).addTo(group);
        const label = localizedSpotName(s, lang);
        mk.bindPopup(`<div style="font-weight:600;font-size:13px">${label}<br/><span style="font-weight:400;font-size:11px;opacity:.7">${getLocalizedCountry(s, lang).name}</span></div>`);
        mk.on('click', () => {
          if (!selectedRef.current && !prevViewRef.current && map.current) {
            prevViewRef.current = { center: map.current.getCenter(), zoom: map.current.getZoom() };
          }
          setSelected(s);
          setFocusedSpotId(s.id);
          if (window.innerWidth < 768) {
            setSheetSnap((prev) => (prev === 'collapsed' ? 'half' : prev));
          }
        });
        mk.on('mouseover', () => setHovered(s.id));
        mk.on('mouseout', () => setHovered((h) => (h === s.id ? null : h)));
        markersRef.current.set(s.id, mk);
      }
    });
  }, [pinSpots, hovered, focusedSpotId, selected?.id, visitedIds, savedIds, setFocusedSpotId, lang, pinMode, collectorMode, mapLayer, boundsVersion]);

  const fitLayerBounds = useCallback((targetSpots: Spot[]) => {
    const m = map.current;
    if (!m || targetSpots.length === 0) return;
    const bounds = L.latLngBounds(targetSpots.map((s) => [s.latitude, s.longitude] as [number, number]));
    const isMob = window.innerWidth < 768;
    const snap = sheetSnapRef.current;
    const sheetH = isMob && snap !== 'full'
      ? Math.round((m.getSize().y || window.innerHeight * 0.7) * (SNAP_PCT[snap] / 100))
      : 0;
    m.fitBounds(bounds.pad(0.15), {
      duration: 0.6,
      maxZoom: 15,
      paddingTopLeft: isMob ? [16, 52] : [32, 56],
      paddingBottomRight: isMob ? [16, sheetH + 18] : [32, 32],
    });
  }, []);

  useEffect(() => {
    if (mapLayer === 'all') return;
    const targetSpots = mapLayer === 'visited' ? visitedSpots : savedSpots;
    fitLayerBounds(targetSpots);
  }, [mapLayer, visitedSpots, savedSpots, fitLayerBounds]);

  useEffect(() => {
    if (!focusedSpotId || !map.current) return;
    const s = spots.find((x) => x.id === focusedSpotId);
    if (!s) return;
    if (window.innerWidth < 768) {
      setSheetSnap((prev) => (prev === 'collapsed' ? 'half' : prev));
    }
    flyToSpot(s);
    setSelected(s);
    const timer = setTimeout(() => {
      const el = cardRefs.current.get(focusedSpotId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
    return () => clearTimeout(timer);
  }, [focusedSpotId, spots, flyToSpot]);

  useEffect(() => {
    const m = map.current;
    if (!focusedAreaBounds || !m) return;
    setSelected(null);
    const mobileHalf = window.innerWidth < 768 && sheetSnapRef.current === 'half';
    const sheetH = mobileHalf ? Math.round((m.getSize().y || window.innerHeight * 0.7) * (SNAP_PCT.half / 100)) : 0;
    m.flyToBounds(focusedAreaBounds, {
      duration: 0.8,
      maxZoom: 12,
      paddingTopLeft: mobileHalf ? [24, 52] : [40, 56],
      paddingBottomRight: mobileHalf ? [24, sheetH + 20] : [40, 40],
    });
    const timer = setTimeout(() => {
      boundsVersionRef.current++;
      setBoundsVersion(boundsVersionRef.current);
      setFocusedAreaBounds(null);
    }, 900);
    return () => clearTimeout(timer);
  }, [focusedAreaBounds, setFocusedAreaBounds]);

  useEffect(() => {
    panelScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selected?.id]);

  useEffect(() => {
    if (!hovered) return;
    const el = cardRefs.current.get(hovered);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [hovered]);

  const onCardHover = useCallback((id: string | null) => setHovered(id), []);
  const onCardClick = useCallback((s: Spot) => {
    if (!selectedRef.current && !prevViewRef.current && map.current) {
      prevViewRef.current = { center: map.current.getCenter(), zoom: map.current.getZoom() };
    }
    setSelected(s);
    setFocusedSpotId(s.id);
    if (window.innerWidth < 768 && sheetSnapRef.current === 'collapsed') {
      setSheetSnap('half');
    }
    flyToSpot(s);
  }, [setFocusedSpotId, flyToSpot]);

  const openSpotPhotos = useCallback(async (spot: SpotWithRelations) => {
    setLoadingPhotosId(spot.id);
    try {
      const photos = await fetchSpotGalleryPhotos(spot);
      if (photos.length > 0) {
        openLightbox(photos, spot, 0, { onViewSpot: (sp) => onCardClick(sp) });
      } else {
        onCardClick(spot);
      }
    } finally {
      setLoadingPhotosId((cur) => (cur === spot.id ? null : cur));
    }
  }, [openLightbox, onCardClick]);

  const backToList = useCallback(() => {
    setSelected(null);
    setFocusedSpotId(null);
    const prev = prevViewRef.current;
    prevViewRef.current = null;
    if (prev && map.current) {
      map.current.flyTo(prev.center, prev.zoom, { duration: 0.55 });
    }
  }, [setFocusedSpotId]);

  const stepUp = () => setSheetSnap((s) => (s === 'collapsed' ? 'half' : 'full'));
  const stepDown = () => setSheetSnap((s) => (s === 'full' ? 'half' : 'collapsed'));

  // Smooth touch & mouse dragging on the mobile sheet handle
  const onSheetPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const containerH = rootRef.current?.clientHeight ?? window.innerHeight * 0.8;
    const startY = e.clientY;
    const startSnap = sheetSnapRef.current;
    const startH = (SNAP_PCT[startSnap] / 100) * containerH;
    let moved = false;
    let lastH = startH;

    const onMove = (ev: PointerEvent) => {
      const dy = startY - ev.clientY;
      if (Math.abs(dy) > 4) moved = true;
      const minH = 72;
      const maxH = containerH * 0.92;
      lastH = Math.max(minH, Math.min(maxH, startH + dy));
      setDragHeight(lastH);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setDragHeight(null);

      if (!moved) {
        // Simple tap on collapsed bar opens half view
        if (startSnap === 'collapsed') setSheetSnap('half');
        return;
      }

      const delta = lastH - startH;
      if (delta > 45) {
        setSheetSnap(startSnap === 'collapsed' ? 'half' : 'full');
      } else if (delta < -45) {
        setSheetSnap(startSnap === 'full' ? 'half' : 'collapsed');
      } else {
        const pct = (lastH / containerH) * 100;
        const snaps: SheetSnap[] = ['collapsed', 'half', 'full'];
        const nearest = snaps.reduce((best, s) =>
          Math.abs(SNAP_PCT[s] - pct) < Math.abs(SNAP_PCT[best] - pct) ? s : best,
        );
        setSheetSnap(nearest);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const isEus = (s: Spot) => lang === 'EUS' && s.euskal_herria;

  const placesWord =
    String(lang).toLowerCase().startsWith('eu') ? 'leku' :
    String(lang).toLowerCase().startsWith('es') ? 'lugares' :
    String(lang).toLowerCase().startsWith('pt') ? 'locais' :
    String(lang).toLowerCase().startsWith('fr') ? 'lieux' :
    String(lang).toLowerCase().startsWith('it') ? 'luoghi' :
    String(lang).toLowerCase().startsWith('de') ? 'Orte' : 'places';

  const renderRankedList = () => (
    <>
      <div className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 shadow-soft">
        <div className="px-3 md:px-4 py-2 md:py-3">
          {/* Desktop & Tablet full header */}
          <h2 className="hidden md:flex font-display text-lg font-700 text-forest-800 dark:text-sand-100 items-center gap-2 truncate">
            <MapNavIcon className="w-4 h-4 text-forest-500 shrink-0" />
            <span className="truncate">{t('zoneRanking')}</span>
          </h2>
          <p className="hidden md:flex text-xs text-forest-700/70 dark:text-sand-300/70 mt-1 items-center gap-1.5">
            <MapPin className="w-3 h-3 text-forest-500" />
            {totalVisible > 0 ? (
              <>{totalVisible} {placesWord} · {t('ranking').toLowerCase()}</>
            ) : (
              <span className="text-forest-700/50 dark:text-sand-300/50">{t('panHint')}</span>
            )}
          </p>

          {/* Categories + Quick layer toggles (wrap cleanly on mobile & desktop) */}
          <div className="flex flex-col gap-1.5 md:mt-2">
            <div className="flex flex-wrap items-center gap-1">
              {(['all', 'city', 'village', 'nature', 'heritage'] as const).map((c) => {
                const active = categoryFilter === c;
                return (
                  <button
                    key={c}
                    onClick={() => setCategoryFilter(c)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-600 whitespace-nowrap shrink-0 transition-colors ${
                      active ? 'bg-forest-600 text-white' : 'bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-700/70 dark:text-sand-300/70'
                    }`}
                  >
                    <CategoryIcon category={c} variant={active ? 'mono' : 'duotone'} className="w-3.5 h-3.5" />
                    <span>{c === 'all' ? t('all') : c === 'city' ? t('cities') : c === 'village' ? t('villages') : c === 'heritage' ? t('heritage') : t('nature')}</span>
                  </button>
                );
              })}

              {/* Mobile compact layer toggles */}
              <div className="flex md:hidden items-center gap-1 ml-auto">
                <button
                  onClick={() => setMapLayer(mapLayer === 'visited' ? 'all' : 'visited')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-600 whitespace-nowrap transition-all ${
                    mapLayer === 'visited'
                      ? 'bg-[#0284C7] text-white shadow-soft'
                      : 'bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-700/70 dark:text-sand-300/70'
                  }`}
                >
                  <ConqueredIcon className="w-3.5 h-3.5" checked variant={mapLayer === 'visited' ? 'mono' : 'default'} />
                  {visitedSpots.length}
                </button>
                <button
                  onClick={() => setMapLayer(mapLayer === 'saved' ? 'all' : 'saved')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-600 whitespace-nowrap transition-all ${
                    mapLayer === 'saved'
                      ? 'bg-emerald-600 text-white shadow-soft'
                      : 'bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-700/70 dark:text-sand-300/70'
                  }`}
                >
                  <WishlistIcon className="w-3.5 h-3.5" checked variant={mapLayer === 'saved' ? 'mono' : 'default'} />
                  {savedSpots.length}
                </button>
              </div>
            </div>

            {/* Desktop full 3-way Layer Switcher */}
            <div className="hidden md:flex gap-0.5 p-0.5 rounded-full bg-forest-50 dark:bg-slate2-800 w-fit max-w-full">
              <button
                onClick={() => setMapLayer('all')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-600 transition-all whitespace-nowrap ${
                  mapLayer === 'all'
                    ? 'bg-forest-600 text-white shadow-soft'
                    : 'text-forest-700/60 dark:text-sand-300/60 hover:text-forest-800 dark:hover:text-sand-100'
                }`}
              >
                <CategoryIcon category="all" variant={mapLayer === 'all' ? 'mono' : 'duotone'} className="w-3.5 h-3.5" />
                <span>{t('allLayer')}</span>
              </button>
              <button
                onClick={() => setMapLayer('visited')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-600 transition-all whitespace-nowrap ${
                  mapLayer === 'visited'
                    ? 'bg-[#0284C7] text-white shadow-soft'
                    : 'text-forest-700/60 dark:text-sand-300/60 hover:text-forest-800 dark:hover:text-sand-100'
                }`}
              >
                <ConqueredIcon className="w-3.5 h-3.5" checked variant={mapLayer === 'visited' ? 'mono' : 'default'} />
                {t('visitedLayer')} ({visitedSpots.length})
              </button>
              <button
                onClick={() => setMapLayer('saved')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-600 transition-all whitespace-nowrap ${
                  mapLayer === 'saved'
                    ? 'bg-emerald-600 text-white shadow-soft'
                    : 'text-forest-700/60 dark:text-sand-300/60 hover:text-forest-800 dark:hover:text-sand-100'
                }`}
              >
                <WishlistIcon className="w-3.5 h-3.5" checked variant={mapLayer === 'saved' ? 'mono' : 'default'} />
                {t('savedLayer')} ({savedSpots.length})
              </button>
            </div>

            {mapLayer === 'visited' && visitedSpots.length > 0 && (
              <div className="flex items-center justify-between gap-2 flex-wrap px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-800/60 text-[11px] font-600 text-[#0284C7] dark:text-sky-300">
                <span>
                  ✨ {visitedSpots.length} {placesWord} · {collectorStats.countries} {t('countries')}
                </span>
                <span className="text-[10px] opacity-85">
                  🏙️ {collectorStats.cities} · 🏡 {collectorStats.villages} · 🌲 {collectorStats.nature} · 🏰 {collectorStats.heritage}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pt-3.5 px-3 pb-3 space-y-2.5">
        {loading && Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shimmer-bg animate-shimmer" />
        ))}

        {!loading && totalVisible === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <Navigation className="w-10 h-10 text-forest-300 dark:text-slate2-700 mb-3" />
            <p className="text-sm text-forest-700/60 dark:text-sand-300/60">{t('noSpotsVisible')}</p>
          </div>
        )}

        {!loading && totalVisible > 0 && topSpots.map((s, idx) => {
          const cc = categoryColor(s.category);
          const eus = isEus(s);
          const isActive = hovered === s.id || focusedSpotId === s.id;
          const isVisited = visitedIds.has(s.id);
          const isSaved = savedIds.has(s.id);
          const rank = idx + 1;
          const isLocked = !isAuthenticated && idx >= 3;
          const sc = getSpotScore(s);

          return (
            <div
              key={s.id}
              ref={(el) => { cardRefs.current.set(s.id, el); }}
              onMouseEnter={() => !isLocked && onCardHover(s.id)}
              onMouseLeave={() => !isLocked && onCardHover(null)}
              onClick={() => {
                if (isLocked) {
                  setAuthOpen(true);
                  return;
                }
                onCardClick(s);
              }}
              className={`group relative flex gap-3 p-2.5 sm:p-3 rounded-2xl border cursor-pointer transition-all shadow-sm hover:shadow-md ${
                isActive
                  ? 'border-forest-500 dark:border-forest-400 shadow-lift scale-[1.01]'
                  : isVisited
                  ? 'border-[#0284C7]/50 dark:border-sky-400/40 ring-1 ring-[#0284C7]/20 bg-white dark:bg-slate-800/95'
                  : 'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-800/95 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {isLocked && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-3 bg-slate-950/65 backdrop-blur-[3px] text-center rounded-2xl">
                  <div className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 grid place-items-center mb-1 shadow-sm">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-[11px] font-600 text-white leading-tight max-w-[200px]">
                    {lang === 'EUS'
                      ? 'Erregistratu doan leku guztiak ikusteko'
                      : lang === 'ES'
                      ? 'Regístrate gratis para ver todos los lugares'
                      : lang === 'PT'
                      ? 'Regista-te grátis para ver todos os locais'
                      : 'Sign up free to see all places'}
                  </p>
                </div>
              )}

              <div className={`absolute -top-2 -left-2 z-10 grid place-items-center w-7 h-7 rounded-full text-[11px] font-700 shadow-soft ring-2 ring-white dark:ring-slate-900 ${rankBadgeClass(rank)}`}>
                {rank === 1 ? '★' : `#${rank}`}
              </div>

              {/* Acciones rápidas (Quiero ir + Sello de visita) */}
              {!isLocked && (
                <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm p-0.5 rounded-full border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                  {/* Botón rápido: Quiero ir */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isAuthenticated) { setAuthOpen(true); return; }
                      toggleSaved(s.id);
                    }}
                    title={isSaved ? (lang === 'EUS' ? 'Gordeetatik kendu' : 'Quitar de Quiero ir') : (lang === 'EUS' ? 'Joan nahi dut' : 'Quiero ir')}
                    className={`p-1 rounded-full transition-all ${
                      isSaved
                        ? 'hover:scale-110'
                        : 'opacity-70 hover:opacity-100 hover:scale-110'
                    }`}
                  >
                    <WishlistIcon className="w-4 h-4" checked={isSaved} />
                  </button>

                  {/* Botón rápido: He estado aquí (Sello oficial azul) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isAuthenticated) { setAuthOpen(true); return; }
                      const wasVisited = isVisited;
                      toggleVisited(s.id);
                      if (!wasVisited && !userReviews[s.id]) {
                        setRatingSpot(s);
                      }
                    }}
                    title={isVisited ? (lang === 'EUS' ? 'Hemen izan naiz (Markatuta)' : 'He estado aquí (Visitado)') : (lang === 'EUS' ? 'Hemen izan naiz' : 'He estado aquí')}
                    className={`p-1 rounded-full transition-all ${
                      isVisited
                        ? 'hover:scale-110'
                        : 'opacity-50 hover:opacity-100 hover:scale-110'
                    }`}
                  >
                    <ConqueredIcon className="w-4 h-4" checked={isVisited} />
                  </button>

                  {/* Botón rápido: Valorar / Re-valorar */}
                  {(() => {
                    const isReviewed = Boolean(userReviews[s.id]);
                    return (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isAuthenticated) { setAuthOpen(true); return; }
                          setRatingSpot(s);
                        }}
                        title={
                          isReviewed
                            ? (lang === 'EUS' ? 'Lekua baloratuta (aldatu)' : lang === 'PT' ? 'Local avaliado (alterar)' : 'Lugar valorado (modificar)')
                            : (lang === 'EUS' ? 'Baloratu leku hau' : lang === 'PT' ? 'Avaliar este local' : 'Valorar este lugar')
                        }
                        className={`p-1 rounded-full transition-all ${
                          isReviewed
                            ? 'text-amber-400 hover:scale-110 hover:bg-amber-400/10'
                            : 'text-slate-400 hover:text-amber-400 hover:bg-amber-400/10 opacity-50 hover:opacity-100 hover:scale-110'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isReviewed ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                    );
                  })()}
                </div>
              )}

              {s.cover_photo && !isLocked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openSpotPhotos(s);
                  }}
                  title={lang === 'EUS' ? 'Ikusi tokiko argazkiak' : lang === 'EN' ? 'View place photos' : lang === 'PT' ? 'Ver fotos do local' : 'Ver fotos del lugar'}
                  className="group/thumb relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest-500"
                >
                  <ProtectedPhoto src={s.cover_photo.image_url} alt={s.name} loading="lazy" className="object-cover transition-transform duration-300 group-hover/thumb:scale-110" />
                  <span className="absolute bottom-1 right-1 z-10 grid place-items-center w-5 h-5 rounded-md bg-black/55 backdrop-blur-sm text-white/95 opacity-85 group-hover/thumb:opacity-100 group-hover/thumb:bg-forest-600 transition-all">
                    {loadingPhotosId === s.id ? (
                      <span className="w-2.5 h-2.5 rounded-full border border-white/40 border-t-white animate-spin" />
                    ) : (
                      <Camera className="w-3 h-3" />
                    )}
                  </span>
                </button>
              ) : (
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800">
                  {s.cover_photo && <ProtectedPhoto src={s.cover_photo.image_url} alt={s.name} loading="lazy" className="object-cover" />}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-full font-600 ${cc.bg} ${cc.text} ring-1 ${cc.ring}`}>
                    <CategoryIcon category={s.category} className="w-3.5 h-3.5" />
                  </span>
                </div>
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white truncate mt-1">{localizedSpotName(s, lang)}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 truncate flex items-center gap-1">
                  <PlaceBreadcrumb spot={s} />
                </p>
                <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 text-slate-900 dark:text-white font-700">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {sc.displayScore !== null ? (
                      <span>{sc.displayScore}<span className="text-[10px] font-600 opacity-60">/100</span></span>
                    ) : (
                      <span>—</span>
                    )}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">· {sc.reviewsCount} {t('bayesian').toLowerCase()}</span>
                </div>
              </div>
            </div>
          );
        })}

        {!loading && totalVisible > visibleMapCount && (
          <div className="flex justify-center">
            {isAuthenticated ? (
              <button
                onClick={() => setVisibleMapCount((c) => c + 12)}
                className="px-6 py-3 my-4 mx-auto rounded-full bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-sm font-semibold shadow-lg flex items-center gap-2 transition-all"
              >
                ▾ {t('loadMore')} ({visibleMapCount} / {totalVisible})
              </button>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="px-6 py-3 my-4 mx-auto rounded-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-sm font-semibold shadow-lg flex items-center gap-2 transition-all active:scale-95"
              >
                🔒 {lang === 'EUS' ? 'Erregistratu doan mapa osoa desblokeatzeko' : lang === 'ES' ? 'Regístrate gratis para desbloquear todo el mapa' : lang === 'PT' ? 'Regista-te grátis para desbloquear todo o mapa' : 'Sign up free to unlock the full map'}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );

  const renderMapControls = () => (
    <>
     <div className={`${isMobile && sheetSnap === 'full' ? 'hidden' : ''} absolute top-2.5 sm:top-3 inset-x-3 z-[500] flex flex-wrap items-center justify-center gap-2 pointer-events-none`}>
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur border border-slate-200 dark:border-slate-800 shadow-soft">
          <span className="text-[11px] font-600 text-forest-700/60 dark:text-sand-300/60 hidden sm:inline px-1">{t('pinStyle')}:</span>
          <div className="flex gap-0.5 rounded-full bg-forest-50 dark:bg-slate2-800 p-0.5">
            {mapLayer === 'visited' && (
              <button
                onClick={() => setCollectorMode(true)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-600 transition-all whitespace-nowrap ${
                  collectorMode
                    ? 'bg-[#0284C7] text-white shadow-soft'
                    : 'text-forest-700/60 dark:text-sand-300/60 hover:text-forest-800 dark:hover:text-sand-100'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{lang === 'EUS' ? 'Argiak' : lang === 'EN' ? 'Lights' : lang === 'PT' ? 'Luzes' : lang === 'FR' ? 'Lumières' : lang === 'DE' ? 'Lichter' : lang === 'IT' ? 'Luci' : 'Luces'}</span>
              </button>
            )}
            <button
              onClick={() => { setCollectorMode(false); setPinMode('flags'); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-600 transition-all whitespace-nowrap ${
                (mapLayer !== 'visited' || !collectorMode) && pinMode === 'flags'
                  ? 'bg-forest-600 text-white shadow-soft'
                  : 'text-forest-700/60 dark:text-sand-300/60 hover:text-forest-800 dark:hover:text-sand-100'
              }`}
            >
              <Flag className="w-3 h-3" />
              {t('flagsMode')}
            </button>
            <button
              onClick={() => { setCollectorMode(false); setPinMode('icons'); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-600 transition-all whitespace-nowrap ${
                (mapLayer !== 'visited' || !collectorMode) && pinMode === 'icons'
                  ? 'bg-forest-600 text-white shadow-soft'
                  : 'text-forest-700/60 dark:text-sand-300/60 hover:text-forest-800 dark:hover:text-sand-100'
              }`}
            >
              <Mountain className="w-3 h-3" />
              {t('iconsMode')}
            </button>
          </div>
        </div>

        {mapLayer !== 'all' && (
          <div className={`pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white shadow-lift ${mapLayer === 'visited' ? 'bg-[#0284C7]' : 'bg-emerald-600'}`}>
            {mapLayer === 'visited' ? <ConqueredIcon className="w-3.5 h-3.5" variant="mono" /> : <WishlistIcon className="w-3.5 h-3.5" variant="mono" />}
            <span className="text-[11px] font-600">{mapLayer === 'visited' ? t('visitedLayer') : t('savedLayer')} ({mapLayer === 'visited' ? visitedSpots.length : savedSpots.length})</span>
            {mapLayer === 'visited' && visitedSpots.length > 0 && (
              <button
                type="button"
                onClick={() => { setSelected(null); setFocusedSpotId(null); fitLayerBounds(visitedSpots); }}
                title={lang === 'EUS' ? 'Ikusi bidai guztiak' : lang === 'EN' ? 'Fit all visited places' : 'Ver todos mis viajes'}
                className="ml-0.5 grid place-items-center w-5 h-5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            )}
            <button
              onClick={() => setMapLayer('all')}
              className="grid place-items-center w-5 h-5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Legend — on mobile only visible when sheet is collapsed so the 45% map stays clean */}
      <div className={`${isMobile && sheetSnap !== 'collapsed' ? 'hidden' : ''} absolute bottom-20 left-3 md:bottom-4 md:left-4 z-[500] p-2.5 md:p-3 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur border border-slate-200 dark:border-slate-800 shadow-soft text-[11px] md:text-xs space-y-1 md:space-y-1.5`}>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full" style={{ background: CAT_COLORS.nature }} /> {t('nature')}</div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full" style={{ background: CAT_COLORS.village }} /> {t('villages')}</div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full" style={{ background: CAT_COLORS.city }} /> {t('cities')}</div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full" style={{ background: CAT_COLORS.heritage }} /> {t('heritage')}</div>
      </div>
    </>
  );

  const panelBody = selected ? (
    <SpotDrawer
      spot={selected}
      allSpots={spots}
      inline
      onClose={backToList}
      onVisitedChange={() => {}}
      onWishlistChange={() => {}}
      key={selected.id}
    />
  ) : renderRankedList();

  const selectedScore = selected ? getSpotScore(selected).displayScore : null;
  const topScore = topSpots[0] ? getSpotScore(topSpots[0]).displayScore : null;
  const collapsedSummary = selected
  ? `${localizedSpotName(selected, lang)} · ★ ${selectedScore ?? '—'}/100`
  : totalVisible > 0
    ? `${totalVisible} ${placesWord} · #1 ${localizedSpotName(topSpots[0], lang)} (${topScore ?? '—'}/100)`
    : t('panHint');

  return (
    <div
      ref={rootRef}
      data-sheet={isMobile ? sheetSnap : 'desktop'}
      className="relative flex flex-col md:flex-row w-full h-[calc(100dvh-8.25rem)] md:h-[calc(100dvh-3.5rem)] overflow-hidden"
    >
      {/* ===== Desktop & Tablet Left Sidebar (>= 768px) ===== */}
      {!isMobile && (
        <div
          ref={panelScrollRef}
          className="w-[340px] lg:w-[420px] xl:w-[460px] h-full shrink-0 overflow-y-auto border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 z-10"
        >
          {panelBody}
        </div>
      )}

      {/* ===== Map Panel (always visible & mounted) ===== */}
      <div className="flex-1 h-full w-full relative">
        <div ref={mapRef} className="absolute inset-0" style={{ height: '100%', width: '100%' }} />
        {renderMapControls()}
      </div>

      {/* ===== Mobile 3-State Draggable Bottom Sheet (< 768px) ===== */}
      {isMobile && (
        <div
          style={{ height: dragHeight !== null ? `${dragHeight}px` : `${SNAP_PCT[sheetSnap]}%` }}
          className={`absolute bottom-0 inset-x-0 z-[1300] flex flex-col bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 shadow-[0_-8px_30px_rgba(0,0,0,0.22)] ${
            dragHeight === null ? 'transition-[height] duration-300 ease-out' : 'transition-none'
          }`}
        >
          {/* Draggable Handle + Quick Step Buttons */}
          <div
            onPointerDown={onSheetPointerDown}
            className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing px-4 pt-2 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-t-3xl"
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <MapNavIcon className="w-3.5 h-3.5 text-forest-500 shrink-0" />
              <span className="text-xs font-700 text-forest-800 dark:text-sand-100 truncate">
                {sheetSnap === 'collapsed'
                  ? collapsedSummary
                  : `${totalVisible} ${placesWord}`}
              </span>
            </div>

            {/* Center grab pill */}
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0" />

            {/* Right step arrows for effortless 1-tap switching */}
            <div className="flex items-center gap-1 flex-1 justify-end">
              {sheetSnap !== 'collapsed' && (
                <button
                  type="button"
                  onClick={stepDown}
                  aria-label="Reducir lista"
                  className="grid place-items-center w-7 h-7 rounded-full bg-forest-50 dark:bg-slate-800 text-forest-700 dark:text-sand-200 hover:bg-forest-100 dark:hover:bg-slate-700 transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
              {sheetSnap !== 'full' && (
                <button
                  type="button"
                  onClick={stepUp}
                  aria-label="Ampliar lista"
                  className="grid place-items-center w-7 h-7 rounded-full bg-forest-50 dark:bg-slate-800 text-forest-700 dark:text-sand-200 hover:bg-forest-100 dark:hover:bg-slate-700 transition-colors"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable List or Spot Detail */}
          <div
            ref={panelScrollRef}
            className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${
              sheetSnap === 'collapsed' ? 'hidden' : 'block'
            }`}
          >
            {panelBody}
          </div>
        </div>
      )}

      {ratingSpot && (
        <QuickRateModal spot={ratingSpot} onClose={() => setRatingSpot(null)} />
      )}
    </div>
  );
}