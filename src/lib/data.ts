import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase, hasSupabase, getDeviceId } from './supabase';
import { computePhotoFingerprints } from './image-upload';
import { canonicalProvince, getDistanceMeters } from './geo';
import { getSeedSpots, getSeedPhotos, getSeedHeroPhoto, SEED_SPOTS_BY_ID, SEED_PHOTOS } from './seed-data';
import type { Photo, Spot, Tip, RatingRow, WishlistRow, Visit, Category, PhotoAward, AwardPeriod, AwardRank, ReportReason, TipReportReason } from './types';

const SEED_PHOTOS_BY_LIKES = new Map<string, Photo>();
for (const p of [...SEED_PHOTOS].sort((a, b) => b.likes - a.likes)) {
  if (!SEED_PHOTOS_BY_LIKES.has(p.spot_id)) SEED_PHOTOS_BY_LIKES.set(p.spot_id, p);
}
const SEED_PHOTOS_BY_TREND = SEED_PHOTOS_BY_LIKES;

export const deviceId = getDeviceId();

async function getAuthUserId(): Promise<string | null> {
  if (!hasSupabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user?.id) return data.session.user.id;
  } catch {}
  try {
    const raw = localStorage.getItem('ezetu_user');
    if (raw) {
      const u = JSON.parse(raw);
      if (u?.id && !String(u.id).startsWith('mock-')) return u.id;
    }
  } catch {}
  return null;
}

/** Calcula la huella SHA-256 del archivo en el navegador en milisegundos */
export async function computeFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface DuplicatePhotoCheck {
  isDuplicate: boolean;
  sameUser: boolean;
  author?: string;
  spotName?: string;
}

export async function checkDuplicatePhoto(
  hash: string,
  dhash?: string | null,
  currentAuthor?: string | null,
): Promise<DuplicatePhotoCheck> {
  if (!hasSupabase || (!hash && !dhash)) return { isDuplicate: false, sameUser: false };
  try {
    const { data, error } = await supabase.rpc('check_duplicate_photo', {
      p_file_hash: hash || null,
      p_dhash: dhash || null,
    });
    if (error || !data) return { isDuplicate: false, sameUser: false };
    const row = (Array.isArray(data) ? data[0] : data) as {
      is_duplicate?: boolean;
      same_user?: boolean;
      author?: string | null;
      spot_name?: string | null;
    } | undefined;
    if (!row?.is_duplicate) return { isDuplicate: false, sameUser: false };

    const isSameUser = Boolean(
      row.same_user ||
      (currentAuthor && row.author && currentAuthor.trim().toLowerCase() === row.author.trim().toLowerCase()),
    );

    return {
      isDuplicate: true,
      sameUser: isSameUser,
      author: row.author ?? undefined,
      spotName: row.spot_name ?? undefined,
    };
  } catch {
    return { isDuplicate: false, sameUser: false };
  }
}

async function requireLiveAuthUid(): Promise<string> {
  let { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const refreshed = await supabase.auth.refreshSession().catch(() => null);
    session = refreshed?.data?.session ?? null;
  }
  if (!session?.user?.id) {
    throw new Error('Tu sesión ha caducado. Pulsa en tu avatar, cierra sesión y vuelve a entrar.');
  }
  return session.user.id;
}

export interface AutocompletePlace {
  name: string;
  country: string;
  country_code: string;
  region: string;
  euskal_herria: string | null;
  latitude: number;
  longitude: number;
  category_hint: Category;
  place_id?: string;
  is_custom?: boolean;
}

const AUTOCOMPLETE_PLACES: AutocompletePlace[] = [
  { name: 'Otsagabia', country: 'Spain', country_code: 'ES', region: 'Sakanako Harana', euskal_herria: 'Nafarroa', latitude: 42.8833, longitude: -0.9167, category_hint: 'village' },
  { name: 'Oñati', country: 'Spain', country_code: 'ES', region: 'Debagoiena', euskal_herria: 'Gipuzkoa', latitude: 43.0324, longitude: -2.4144, category_hint: 'village' },
  { name: 'Lekeitio', country: 'Spain', country_code: 'ES', region: 'Lea-Artibai', euskal_herria: 'Bizkaia', latitude: 43.3653, longitude: -2.4983, category_hint: 'village' },
  { name: 'Maule-Lextarre', country: 'France', country_code: 'FR', region: 'Xiberuko Lurraldea', euskal_herria: 'Zuberoa', latitude: 43.2322, longitude: -0.7333, category_hint: 'village' },
  { name: 'Potes', country: 'Spain', country_code: 'ES', region: 'Cantabria', euskal_herria: null, latitude: 43.1528, longitude: -4.6778, category_hint: 'village' },
  { name: 'Cadaqués', country: 'Spain', country_code: 'ES', region: 'Girona', euskal_herria: null, latitude: 42.2881, longitude: 3.2778, category_hint: 'village' },
  { name: 'Ronda', country: 'Spain', country_code: 'ES', region: 'Málaga', euskal_herria: null, latitude: 36.7421, longitude: -5.1664, category_hint: 'city' },
  { name: 'Cangas de Onís', country: 'Spain', country_code: 'ES', region: 'Asturias', euskal_herria: null, latitude: 43.3500, longitude: -5.1333, category_hint: 'village' },
  { name: 'Albarracín', country: 'Spain', country_code: 'ES', region: 'Teruel', euskal_herria: null, latitude: 40.4083, longitude: -1.4444, category_hint: 'village' },
  { name: 'Comillas', country: 'Spain', country_code: 'ES', region: 'Cantabria', euskal_herria: null, latitude: 43.3889, longitude: -4.2917, category_hint: 'village' },
  { name: 'Chamonix', country: 'France', country_code: 'FR', region: 'Haute-Savoie', euskal_herria: null, latitude: 45.9237, longitude: 6.8694, category_hint: 'nature' },
  { name: 'Annecy', country: 'France', country_code: 'FR', region: 'Haute-Savoie', euskal_herria: null, latitude: 45.8992, longitude: 6.1294, category_hint: 'city' },
  { name: 'Colmar', country: 'France', country_code: 'FR', region: 'Alsace', euskal_herria: null, latitude: 48.0775, longitude: 7.3550, category_hint: 'village' },
  { name: 'Manarola', country: 'Italy', country_code: 'IT', region: 'Liguria', euskal_herria: null, latitude: 44.1208, longitude: 9.7344, category_hint: 'village' },
  { name: 'Alberobello', country: 'Italy', country_code: 'IT', region: 'Puglia', euskal_herria: null, latitude: 40.7864, longitude: 17.2403, category_hint: 'village' },
  { name: 'Castelluccio', country: 'Italy', country_code: 'IT', region: 'Umbria', euskal_herria: null, latitude: 42.8264, longitude: 13.1750, category_hint: 'nature' },
  { name: 'Siena', country: 'Italy', country_code: 'IT', region: 'Siena', euskal_herria: null, latitude: 43.3188, longitude: 11.3308, category_hint: 'city' },
  { name: 'Hallstatt', country: 'Austria', country_code: 'AT', region: 'Oberösterreich', euskal_herria: null, latitude: 47.5622, longitude: 13.6494, category_hint: 'village' },
  { name: 'Garmisch-Partenkirchen', country: 'Germany', country_code: 'DE', region: 'Bayern', euskal_herria: null, latitude: 47.4917, longitude: 11.0956, category_hint: 'nature' },
  { name: 'Piran', country: 'Slovenia', country_code: 'SI', region: 'Primorska', euskal_herria: null, latitude: 45.5275, longitude: 13.5683, category_hint: 'village' },
  { name: 'Mostar', country: 'Bosnia and Herzegovina', country_code: 'BA', region: 'Herzegovina', euskal_herria: null, latitude: 43.3438, longitude: 17.8078, category_hint: 'city' },
  { name: 'Kotor', country: 'Montenegro', country_code: 'ME', region: 'Boka Kotorska', euskal_herria: null, latitude: 42.4247, longitude: 18.7711, category_hint: 'village' },
  { name: 'Tromsø', country: 'Norway', country_code: 'NO', region: 'Troms', euskal_herria: null, latitude: 69.6492, longitude: 18.9553, category_hint: 'nature' },
  { name: 'Banff', country: 'Canada', country_code: 'CA', region: 'Alberta', euskal_herria: null, latitude: 51.1784, longitude: -115.5708, category_hint: 'nature' },
  { name: 'Quebec City', country: 'Canada', country_code: 'CA', region: 'Québec', euskal_herria: null, latitude: 46.8139, longitude: -71.2080, category_hint: 'city' },
  { name: 'Ushuaia', country: 'Argentina', country_code: 'AR', region: 'Tierra del Fuego', euskal_herria: null, latitude: -54.8019, longitude: -68.3030, category_hint: 'nature' },
  { name: 'Cusco', country: 'Peru', country_code: 'PE', region: 'Cusco', euskal_herria: null, latitude: -13.5319, longitude: -71.9675, category_hint: 'city' },
  { name: 'Lofoten', country: 'Norway', country_code: 'NO', region: 'Nordland', euskal_herria: null, latitude: 68.2109, longitude: 14.5706, category_hint: 'nature' },
];

export function searchAutocomplete(query: string): AutocompletePlace[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return AUTOCOMPLETE_PLACES.filter(
    (p) => p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q) || p.region.toLowerCase().includes(q),
  ).slice(0, 8);
}

const GEOAPIFY_KEY =
  (import.meta.env.VITE_GEOAPIFY_API_KEY as string | undefined) || 'cdd200fbed6e461db30b037a727a3db8';

const BLOCKED_RESULT_TYPES = new Set(['country', 'state', 'county', 'postcode', 'street']);

const BLOCKED_POI_CATEGORIES = [
  'catering', 'commercial', 'accommodation', 'service', 'office', 'healthcare',
  'education', 'parking', 'rental', 'childcare', 'pet', 'production',
  'public_transport', 'airport', 'activity', 'adult', 'sport.fitness',
];

const ALLOWED_LANDMARK_KEYWORDS = [
  'tourism', 'heritage', 'historic', 'natural', 'beach', 'peak', 'mountain',
  'viewpoint', 'castle', 'monument', 'archaeolog', 'ruins', 'waterfall', 'island', 'lake',
];

const BLOCKED_NAME_KEYWORDS = [
  'bar ', 'restaurante', 'cafeteria', 'taberna', 'pub ', 'cerveceria', 'asador',
  'sidreria', 'sagardotegi', 'jatetxea', 'pizzeria', 'burger', 'kebab',
  'hotel ', 'hostal', 'camping', 'supermercado', 'farmacia', 'gasolinera',
];

const BROAD_KEYWORDS = [
  'parque nacional', 'parque natural', 'parke natural', 'national park', 'natural park',
  'parc naturel', 'parc national', 'parco nazionale', 'parco naturale', 'nationalpark', 'naturpark',
  'reserva natural', 'biosfera', 'sierra de', 'cordillera', 'macizo', 'comarca', 'archipielago',
];

const URBAN_MONUMENT_KEYWORDS = [
  'catedral', 'cathedral', 'kathedral', 'katedrala', 'duomo', 'basilica',
  'iglesia', 'church', 'eliza', 'mezquita', 'mosque', 'sinagoga',
  'museo', 'museum', 'palacio real', 'teatro', 'opera', 'estadio', 'stadium',
  'plaza mayor', 'fontana di trevi', 'coliseo', 'colosseum', 'colosseo',
  'alhambra', 'sagrada familia', 'torre eiffel', 'eiffel tower', 'tour eiffel',
  'louvre', 'notre dame', 'notre-dame', 'big ben', 'tower bridge',
  'acropolis', 'partenon', 'parthenon', 'brandenburg', 'puerta de alcala',
  'empire state', 'statue of liberty', 'estatua de la libertad',
];

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

interface GeoapifyItem {
  name?: string;
  address_line1?: string;
  lat?: number;
  lon?: number;
  country?: string;
  country_code?: string;
  state?: string;
  county?: string;
  city?: string;
  town?: string;
  village?: string;
  result_type?: string;
  category?: string;
  place_id?: string;
  bbox?: { lon1: number; lat1: number; lon2: number; lat2: number };
  rank?: { importance?: number; popularity?: number };
}

function guessCategoryHint(item: GeoapifyItem, name: string): Category {
  const cat = (item.category ?? '').toLowerCase();
  const n = stripAccents(name);
  if (
    cat.includes('heritage') || cat.includes('historic') || cat.includes('castle') ||
    cat.includes('ruins') || cat.includes('monument') || cat.includes('archaeolog') ||
    n.includes('castillo') || n.includes('gaztelu') || n.includes('ruinas') ||
    n.includes('abadia') || n.includes('ermita') || n.includes('templo') || n.includes('santuario')
  ) {
    return 'heritage';
  }
  if (
    cat.includes('natural') || cat.includes('beach') || cat.includes('peak') ||
    cat.includes('mountain') || cat.includes('water') || cat.includes('island') ||
    n.includes('playa') || n.includes('cala') || n.includes('hondartza') ||
    n.includes('mirador') || n.includes('cascada') || n.includes('lago') ||
    n.includes('pico') || n.includes('monte') || n.includes('arrecife') ||
    n.includes('pantano') || n.includes('embalse') || n.includes('uharka')
  ) {
    return 'nature';
  }
  if (item.village || cat.includes('village') || cat.includes('hamlet') || cat.includes('town')) {
    return 'village';
  }
  if (item.result_type === 'city' || cat.includes('populated_place.city')) {
    return 'city';
  }
  return 'village';
}

function inferIparraldeProvince(lat?: number, lon?: number, rawRegion?: string | null): string | null {
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  const regionNorm = stripAccents(rawRegion ?? '');
  if (regionNorm.includes('landes') || regionNorm.includes('hautes-pyrenees')) return null;

  // Límites geográficos de Iparralde (excluye Bearne: Pau, Oloron, Salies, etc.)
  if (lat < 42.95 || lat > 43.54 || lon < -1.82 || lon > -0.77) return null;

  // Zuberoa (Maule, Atharratze, Santa Grazi / Kakuetta, Larrau / Holzarté)
  if (lon >= -0.99 && lat <= 43.31) return 'Zuberoa';

  // Costa norte / interior hasta Urt -> Lapurdi
  if (lat >= 43.45 && lon <= -1.16) return 'Lapurdi';

  // Behe Nafarroa (Donibane Garazi, Baigorri, Aldudes, Donapaleu, La Bastide-Clairence)
  if (lat < 43.25 && lon >= -1.48 && lon <= -0.99) return 'Behe Nafarroa';
  if (lon > -1.26 && lon < -0.99 && lat <= 43.44) return 'Behe Nafarroa';
  if (lat < 43.30 && lon >= -1.36 && lon < -0.99) return 'Behe Nafarroa';

  // Lapurdi (Hendaia, Donibane Lohizune, Biarritz, Baiona, Sara, Ainhoa, Ezpeleta, Hazparne)
  if (lon <= -1.26 && lat >= 43.25) return 'Lapurdi';

  return null;
}

function detectEuskalProvince(item: GeoapifyItem): string | null {
  const cc = (item.country_code ?? '').toLowerCase();
  const text = stripAccents(`${item.county ?? ''} ${item.state ?? ''} ${item.city ?? ''} ${item.name ?? ''}`);
  if (cc === 'es') {
    if (text.includes('bizkaia') || text.includes('vizcaya') || text.includes('bilboaldea') || text.includes('durangaldea') || text.includes('busturialdea') || text.includes('enkarterri') || text.includes('lea-artibai') || text.includes('uribe')) return 'Bizkaia';
    if (text.includes('gipuzkoa') || text.includes('guipuzcoa') || text.includes('donostialdea') || text.includes('goierri') || text.includes('tolosaldea') || text.includes('urola') || text.includes('debagoiena') || text.includes('debabarrena') || text.includes('bidasoa')) return 'Gipuzkoa';
    if (text.includes('araba') || text.includes('alava') || text.includes('gasteiz') || text.includes('aiara') || text.includes('ayala') || text.includes('lautada') || text.includes('llanada') || text.includes('gorbeialdea') || text.includes('anana') || text.includes('mendialdea') || text.includes('errioxa')) return 'Araba';
    if (text.includes('nafarroa') || text.includes('navarra')) return 'Nafarroa';
    if (text.includes('euskadi') || text.includes('pais vasco') || text.includes('basque country') || text.includes('euskal autonomia')) {
      if (typeof item.lat === 'number' && typeof item.lon === 'number') {
        if (item.lat < 43.02 && item.lon < -2.20) return 'Araba';
        if (item.lon >= -2.48) return 'Gipuzkoa';
        return 'Bizkaia';
      }
    }
    return null;
  }
  if (cc === 'fr') {
    if (text.includes('lapurdi') || text.includes('labourd')) return 'Lapurdi';
    if (text.includes('behe nafarroa') || text.includes('basse-navarre') || text.includes('baja navarra')) return 'Behe Nafarroa';
    if (text.includes('zuberoa') || text.includes('soule')) return 'Zuberoa';
    return inferIparraldeProvince(item.lat, item.lon, text);
  }
  return null;
}

async function searchCustomPlacesInSupabase(query: string): Promise<AutocompletePlace[]> {
  if (!hasSupabase) return [];
  const qNorm = stripAccents(query.trim());
  if (!qNorm) return [];
  try {
    const { data, error } = await supabase
      .from('custom_places')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error || !data) return [];
    return (data as CustomPlaceRow[])
      .filter((row) => stripAccents(row.name).includes(qNorm) || stripAccents(row.region).includes(qNorm))
      .sort((a, b) => {
        const aName = stripAccents(a.name);
        const bName = stripAccents(b.name);
        const aRank = aName === qNorm ? 0 : aName.startsWith(qNorm) ? 1 : 2;
        const bRank = bName === qNorm ? 0 : bName.startsWith(qNorm) ? 1 : 2;
        return aRank - bRank;
      })
      .slice(0, 8)
      .map((row) => ({
        name: row.name,
        country: row.country,
        country_code: row.country_code,
        region: row.region,
        euskal_herria: row.euskal_herria,
        latitude: row.latitude,
        longitude: row.longitude,
        category_hint: row.category_hint,
        is_custom: true,
      }));
  } catch {
    return [];
  }
}

export async function searchPlacesWorldwide(
  query: string,
  lang: string,
  signal?: AbortSignal,
): Promise<{ places: AutocompletePlace[]; blockedBroadArea: boolean; blockedUrban: { name: string; city: string } | null }> {
  const q = query.trim();
  if (q.length < 3) return { places: searchAutocomplete(q), blockedBroadArea: false, blockedUrban: null };

  const customPromise = searchCustomPlacesInSupabase(q);

  if (!GEOAPIFY_KEY || GEOAPIFY_KEY.startsWith('PON_AQUI')) {
    const customMatches = await customPromise;
    return { places: [...customMatches, ...searchAutocomplete(q)].slice(0, 8), blockedBroadArea: false, blockedUrban: null };
  }

  const apiLang = lang === 'EUS' ? 'eu' : lang.toLowerCase();
  const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(q)}&limit=25&lang=${apiLang}&format=json&apiKey=${GEOAPIFY_KEY}`;

  const [customMatches, res] = await Promise.all([
    customPromise,
    fetch(url, { signal }).catch(() => null),
  ]);

  if (!res || !res.ok) {
    return { places: [...customMatches, ...searchAutocomplete(q)].slice(0, 8), blockedBroadArea: false, blockedUrban: null };
  }

  const data = (await res.json()) as { results?: GeoapifyItem[] };
  const qNorm = stripAccents(q);

  const raw = [...(data.results ?? [])].sort((a, b) => {
    const aName = stripAccents((a.name || a.city || a.town || a.village || a.address_line1 || '').trim());
    const bName = stripAccents((b.name || b.city || b.town || b.village || b.address_line1 || '').trim());
    const aMatch = aName === qNorm ? 0 : aName.startsWith(qNorm) ? 1 : 2;
    const bMatch = bName === qNorm ? 0 : bName.startsWith(qNorm) ? 1 : 2;
    if (aMatch !== bMatch) return aMatch - bMatch;

    const aImp = a.rank?.importance ?? a.rank?.popularity ?? 0;
    const bImp = b.rank?.importance ?? b.rank?.popularity ?? 0;
    if (Math.abs(bImp - aImp) > 0.05) return bImp - aImp;

    const aCity = a.result_type === 'city' ? 0 : a.result_type === 'town' || a.result_type === 'village' ? 1 : 2;
    const bCity = b.result_type === 'city' ? 0 : b.result_type === 'town' || b.result_type === 'village' ? 1 : 2;
    return aCity - bCity;
  });

  const pointInBbox = (lat: number, lon: number, bbox?: GeoapifyItem['bbox']): boolean => {
    if (!bbox) return false;
    const minLat = Math.min(bbox.lat1, bbox.lat2);
    const maxLat = Math.max(bbox.lat1, bbox.lat2);
    const minLon = Math.min(bbox.lon1, bbox.lon2);
    const maxLon = Math.max(bbox.lon1, bbox.lon2);
    return lat >= minLat && lat <= maxLat && lon >= minLon && lon <= maxLon;
  };

  let blockedBroad = false;
  let firstBlockedUrban: { name: string; city: string } | null = null;
  const rankedPlaces: Array<{ place: AutocompletePlace; score: number; bbox?: GeoapifyItem['bbox'] }> = customMatches.map((p) => ({
    place: p,
    score: 100,
  }));

  const addItems = (items: GeoapifyItem[]) => {
    for (const item of items) {
    if (typeof item.lat !== 'number' || typeof item.lon !== 'number') continue;
    const placeName = (item.name || item.city || item.town || item.village || item.address_line1 || '').trim();
    if (!placeName) continue;

    const rType = item.result_type ?? '';
    const cat = String(item.category ?? '').toLowerCase();
    const normName = stripAccents(placeName);

    let tooLarge = false;
    if (item.bbox) {
      const latKm = Math.abs(item.bbox.lat2 - item.bbox.lat1) * 111;
      const lonKm = Math.abs(item.bbox.lon2 - item.bbox.lon1) * 111 * Math.cos((item.lat * Math.PI) / 180);
      const maxDim = Math.max(latKm, lonKm);
      if (rType === 'city' ? maxDim > 75 : maxDim > 25) tooLarge = true;
    }

    const isCommercialPoi =
      BLOCKED_POI_CATEGORIES.some((prefix) => cat.includes(prefix)) ||
      BLOCKED_NAME_KEYWORDS.some((kw) => normName.startsWith(kw) || normName.includes(` ${kw}`)) ||
      ((rType === 'amenity' || rType === 'building') &&
        !ALLOWED_LANDMARK_KEYWORDS.some((kw) => cat.includes(kw)));

    if (isCommercialPoi) continue;

    const isUrbanPoi =
      rType !== 'city' &&
      !cat.includes('populated_place') &&
      Boolean(item.city) &&
      URBAN_MONUMENT_KEYWORDS.some((kw) => normName.includes(kw));

    if (isUrbanPoi) {
      if (!firstBlockedUrban) firstBlockedUrban = { name: placeName, city: item.city! };
      continue;
    }

    const isBlockedCategory =
      BLOCKED_RESULT_TYPES.has(rType) ||
      cat.includes('national_park') ||
      cat.includes('protected_area') ||
      cat.includes('nature_reserve') ||
      BROAD_KEYWORDS.some((kw) => normName.includes(kw));

    if (tooLarge || isBlockedCategory) {
      blockedBroad = true;
      continue;
    }

    const cc = (item.country_code ?? '').toUpperCase();

    // Solo unifica si coinciden en el mismo punto (<1.5 km) o uno cae dentro del contorno del otro con nombre equivalente
    const isSameExactSpot = rankedPlaces.some(({ place, bbox }) => {
      if (place.country_code !== cc) return false;
      const dist = getDistanceMeters(place.latitude, place.longitude, item.lat!, item.lon!);
      if (dist <= 1500) return true;
      const pNorm = stripAccents(place.name);
      const similarName =
        normName.includes(pNorm) ||
        pNorm.includes(normName) ||
        (normName.length >= 4 && pNorm.length >= 4 && normName.slice(0, 4) === pNorm.slice(0, 4));
      if (!similarName) return false;
      return (
        pointInBbox(item.lat!, item.lon!, bbox) ||
        pointInBbox(place.latitude, place.longitude, item.bbox)
      );
    });
    if (isSameExactSpot) continue;

    const ehProvince = detectEuskalProvince(item);
    let region = item.county || item.state || '';
    const regNorm = stripAccents(region);
    if (
      ehProvince &&
      (!region || regNorm.includes('kuadrilla') || regNorm.includes('euskadi') || regNorm.includes('pais vasco') || regNorm.includes('euskal autonomia'))
    ) {
      region = ehProvince;
    }

    const imp = item.rank?.importance ?? item.rank?.popularity ?? 0;
    const matchBonus = normName === qNorm ? 3 : normName.startsWith(qNorm) ? 2 : 1;

    rankedPlaces.push({
      score: matchBonus + imp,
      bbox: item.bbox,
      place: {
        name: placeName,
        country: item.country ?? '',
        country_code: cc,
        region,
        euskal_herria: ehProvince,
        latitude: item.lat,
        longitude: item.lon,
        category_hint: guessCategoryHint(item, placeName),
        place_id: item.place_id,
      },
    });
  }
  };

  addItems(raw);

  if (rankedPlaces.length < 4 && !signal?.aborted) {
    try {
      const [cityRes, nomRes] = await Promise.all([
        fetch(`https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(q)}&type=city&limit=10&lang=${apiLang}&format=json&apiKey=${GEOAPIFY_KEY}`, { signal }).catch(() => null),
        fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&addressdetails=1&limit=8&accept-language=${apiLang}`, { signal }).catch(() => null),
      ]);
      if (cityRes?.ok) {
        const cityData = (await cityRes.json()) as { results?: GeoapifyItem[] };
        addItems(cityData.results ?? []);
      }
      if (nomRes?.ok) {
        const nomList = (await nomRes.json()) as Array<{
          name?: string; lat?: string; lon?: string; category?: string; type?: string;
          address?: { country?: string; country_code?: string; state?: string; county?: string; province?: string; city?: string; town?: string; village?: string };
        }>;
        const mapped: GeoapifyItem[] = nomList
          .filter((n) => ['place', 'natural', 'tourism', 'historic'].includes(n.category ?? '') && n.type !== 'region' && n.type !== 'continent')
          .map((n) => ({
            name: n.name,
            lat: Number(n.lat),
            lon: Number(n.lon),
            country: n.address?.country,
            country_code: n.address?.country_code,
            state: n.address?.state,
            county: n.address?.province || n.address?.county,
            city: n.address?.city,
            town: n.address?.town,
            village: n.address?.village,
            result_type: n.type,
            category: n.category && n.type ? `${n.category}.${n.type}` : n.category,
          }));
        addItems(mapped);
      }
    } catch { /* ignore */ }
  }

  rankedPlaces.sort((a, b) => b.score - a.score);

  const hasTextMatch = rankedPlaces.some(({ place }) => stripAccents(place.name).includes(qNorm));
  const filteredPlaces = hasTextMatch
    ? rankedPlaces.filter(({ place }) => place.is_custom || stripAccents(place.name).includes(qNorm))
    : rankedPlaces;

  return {
    places: filteredPlaces.slice(0, 12).map((x) => x.place),
    blockedBroadArea: customMatches.length === 0 && filteredPlaces.length === 0 && blockedBroad,
    blockedUrban: customMatches.length === 0 && filteredPlaces.length === 0 ? firstBlockedUrban : null,
  };
}

async function fetchRegionInLang(lat: number, lon: number, lk: string): Promise<string | null> {
  if (!GEOAPIFY_KEY || GEOAPIFY_KEY.startsWith('PON_AQUI')) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lon}&lang=${lk}&format=json&apiKey=${GEOAPIFY_KEY}`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: GeoapifyItem[] };
    const item = data.results?.[0];
    if (!item) return null;
    let reg = (item.county || item.state || '').trim();
    if (!reg) {
      try {
        const nomCtrl = new AbortController();
        const nomTimer = setTimeout(() => nomCtrl.abort(), 2500);
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=${lk}`,
          { signal: nomCtrl.signal },
        );
        clearTimeout(nomTimer);
        if (nomRes.ok) {
          const nom = await nomRes.json() as { address?: { county?: string; state?: string; region?: string } };
          reg = (nom.address?.county || nom.address?.state || nom.address?.region || '').trim();
        }
      } catch { /* ignore */ }
    }
    return reg ? canonicalProvince(reg) : null;
  } catch {
    return null;
  }
}

async function fetchWikiSpotNames(title: string, lat: number, lon: number): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (!title.trim() || !Number.isFinite(lat) || !Number.isFinite(lon)) return out;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const url = `https://es.wikipedia.org/w/api.php?action=query&prop=langlinks|coordinates&titles=${encodeURIComponent(title.trim())}&redirects=1&lllimit=500&format=json&origin=*`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return out;
    const json = (await res.json()) as {
      query?: {
        pages?: Record<string, {
          title?: string;
          coordinates?: Array<{ lat: number; lon: number }>;
          langlinks?: Array<{ lang: string; '*': string }>;
        }>;
      };
    };
    const page = Object.values(json.query?.pages ?? {})[0];
    if (!page || !page.coordinates?.length) return out;
    const dist = getDistanceMeters(lat, lon, page.coordinates[0].lat, page.coordinates[0].lon);
    if (dist > 35000) return out;

    const clean = (raw: string) => (title.includes('(') ? raw.trim() : raw.replace(/\s*\([^)]+\)$/, '').trim());
    if (page.title) out.name_es = clean(page.title);
    for (const ll of page.langlinks ?? []) {
      if (['eu', 'en', 'fr', 'de', 'it', 'pt', 'es'].includes(ll.lang) && ll['*']) {
        out[`name_${ll.lang}`] = clean(ll['*']);
      }
    }
  } catch { /* ignore */ }
  return out;
}

async function resolveSpotTranslations(
  place: AutocompletePlace,
  confirmedName: string,
  activeLang?: string,
): Promise<{ canonicalName: string; canonicalRegion: string; translations: Record<string, string> }> {
  const translations: Record<string, string> = {};
  const shortLang = activeLang === 'EUS' ? 'eu' : activeLang ? activeLang.toLowerCase().slice(0, 2) : '';
  if (shortLang) {
    translations[`name_${shortLang}`] = confirmedName;
    if (place.region) translations[`region_${shortLang}`] = canonicalProvince(place.region);
  }

  if (GEOAPIFY_KEY && !GEOAPIFY_KEY.startsWith('PON_AQUI')) {
    // 1) Nombres del lugar + primera tanda de regiones (respetando límite 5 req/s de Geoapify)
    const firstLangs = ['es', 'eu', 'en', 'pt'].filter((l) => l !== shortLang);
    const detailsPromise = place.place_id
      ? (async () => {
          try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 2800);
            const url = `https://api.geoapify.com/v2/place-details?id=${encodeURIComponent(place.place_id!)}&lang=es&apiKey=${GEOAPIFY_KEY}`;
            const res = await fetch(url, { signal: ctrl.signal });
            clearTimeout(timer);
            if (!res.ok) return;
            const json = await res.json() as {
              features?: Array<{
                properties?: {
                  name?: string;
                  datasource?: { raw?: Record<string, unknown> };
                };
              }>;
            };
            const props = json.features?.[0]?.properties;
            const raw = props?.datasource?.raw;
            for (const lk of ['es', 'eu', 'en', 'fr', 'it', 'de', 'pt']) {
              const tagVal = raw?.[`name:${lk}`];
              if (typeof tagVal === 'string' && tagVal.trim() && !translations[`name_${lk}`]) {
                translations[`name_${lk}`] = tagVal.trim();
              }
            }
            if (typeof props?.name === 'string' && props.name.trim() && !translations.name_es) {
              translations.name_es = props.name.trim();
            }
          } catch { /* fallback */ }
        })()
      : Promise.resolve();

    await Promise.all([
      detailsPromise,
      ...firstLangs.map(async (lk) => {
        const reg = await fetchRegionInLang(place.latitude, place.longitude, lk);
        if (reg) translations[`region_${lk}`] = reg;
      }),
    ]);

    // 2) Segunda tanda de regiones tras breve pausa
    const secondLangs = ['fr', 'it', 'de'].filter((l) => l !== shortLang);
    if (secondLangs.length > 0) {
      await new Promise((r) => setTimeout(r, 350));
      await Promise.all(
        secondLangs.map(async (lk) => {
          const reg = await fetchRegionInLang(place.latitude, place.longitude, lk);
          if (reg) translations[`region_${lk}`] = reg;
        }),
      );
    }
  }

  const missingNames = ['es', 'eu', 'en', 'fr', 'it', 'de', 'pt'].some((lk) => !translations[`name_${lk}`]);
  if (missingNames) {
    const wikiNames = await fetchWikiSpotNames(translations.name_es || confirmedName, place.latitude, place.longitude);
    for (const [k, v] of Object.entries(wikiNames)) {
      if (!translations[k] && v) translations[k] = v;
    }
  }

  const canonicalName = translations.name_es || confirmedName;
  const canonicalRegion = translations.region_es || place.region;
  return { canonicalName, canonicalRegion, translations };
}

export interface BroadSubSpot {
  name: string;
  category_hint: Category;
  province?: string;
  description?: string;
  coordinates: [number, number];
}

export interface BroadRegion {
  id: string;
  name: string;
  aliases?: string[];
  country: string;
  country_code: string;
  sub_spots: BroadSubSpot[];
}

const BROAD_REGIONS: BroadRegion[] = [
  {
    id: 'costa-amalfitana',
    name: 'Costa Amalfitana',
    aliases: ['Amalfi Coast', 'Costiera Amalfitana', 'Amalfiko Kosta'],
    country: 'Italy',
    country_code: 'IT',
    sub_spots: [
      { name: 'Positano', category_hint: 'village', province: 'Salerno', description: 'Pueblo con encanto · Salerno', coordinates: [40.6281, 14.4850] },
      { name: 'Amalfi', category_hint: 'village', province: 'Salerno', description: 'Pueblo con encanto · Salerno', coordinates: [40.6340, 14.6027] },
      { name: 'Ravello', category_hint: 'village', province: 'Salerno', description: 'Pueblo histórico · Salerno', coordinates: [40.6493, 14.6116] },
      { name: 'Fiordo di Furore', category_hint: 'nature', province: 'Salerno', description: 'Cala y puente natural', coordinates: [40.6167, 14.4842] },
    ],
  },
  {
    id: 'dolomitas',
    name: 'Dolomitas',
    aliases: ['Dolomiti', 'Dolomites', 'Dolomiten'],
    country: 'Italy',
    country_code: 'IT',
    sub_spots: [
      { name: 'Cortina d\'Ampezzo', category_hint: 'village', province: 'Belluno', description: 'Pueblo alpino · Belluno', coordinates: [46.5405, 12.1357] },
      { name: 'Lago di Braies', category_hint: 'nature', province: 'Bolzano', description: 'Lago alpino · Bolzano', coordinates: [46.6942, 12.0856] },
      { name: 'Seceda', category_hint: 'nature', province: 'Bolzano', description: 'Mirador de cumbres · Bolzano', coordinates: [46.5986, 11.7270] },
      { name: 'Tre Cime di Lavaredo', category_hint: 'nature', province: 'Belluno', description: 'Cumbres icónicas · Belluno', coordinates: [46.6186, 12.2948] },
    ],
  },
  {
    id: 'pirineos',
    name: 'Pirineos',
    aliases: ['Pyrenees', 'Pirinioak', 'Pirénées'],
    country: 'Spain',
    country_code: 'ES',
    sub_spots: [
      { name: 'Potes', category_hint: 'village', province: 'Cantabria', description: 'Pueblo con encanto · Cantabria', coordinates: [43.1528, -4.6778] },
      { name: 'Aínsa', category_hint: 'village', province: 'Huesca', description: 'Pueblo histórico · Huesca', coordinates: [42.4150, 0.1408] },
      { name: 'Ordesa', category_hint: 'nature', province: 'Huesca', description: 'Parque Nacional · Huesca', coordinates: [42.6667, 0.0333] },
      { name: 'Cangas de Onís', category_hint: 'village', province: 'Asturias', description: 'Pueblo con encanto · Asturias', coordinates: [43.3500, -5.1333] },
    ],
  },
  {
    id: 'toscana',
    name: 'Toscana',
    aliases: ['Tuscany', 'Toskana'],
    country: 'Italy',
    country_code: 'IT',
    sub_spots: [
      { name: 'Siena', category_hint: 'city', province: 'Siena', description: 'Ciudad histórica · Siena', coordinates: [43.3188, 11.3308] },
      { name: 'San Gimignano', category_hint: 'village', province: 'Siena', description: 'Pueblo con encanto · Siena', coordinates: [43.4677, 11.0431] },
      { name: 'Val d\'Orcia', category_hint: 'nature', province: 'Siena', description: 'Paisaje de colinas · Siena', coordinates: [43.0600, 11.5500] },
      { name: 'Pienza', category_hint: 'village', province: 'Siena', description: 'Pueblo histórico · Siena', coordinates: [43.0772, 11.6782] },
    ],
  },
  {
    id: 'selva-negra',
    name: 'Selva Negra',
    aliases: ['Schwarzwald', 'Black Forest'],
    country: 'Germany',
    country_code: 'DE',
    sub_spots: [
      { name: 'Triberg', category_hint: 'village', province: 'Baden-Württemberg', description: 'Pueblo de cascadas', coordinates: [48.1318, 8.2330] },
      { name: 'Freiburg', category_hint: 'city', province: 'Baden-Württemberg', description: 'Ciudad universitaria', coordinates: [47.9990, 7.8421] },
      { name: 'Titisee', category_hint: 'nature', province: 'Baden-Württemberg', description: 'Lago alpino', coordinates: [47.9020, 8.1540] },
    ],
  },
  {
    id: 'costa-brava',
    name: 'Costa Brava',
    aliases: ['Costa Brava'],
    country: 'Spain',
    country_code: 'ES',
    sub_spots: [
      { name: 'Cadaqués', category_hint: 'village', province: 'Girona', description: 'Pueblo con encanto · Girona', coordinates: [42.2881, 3.2778] },
      { name: 'Tossa de Mar', category_hint: 'village', province: 'Girona', description: 'Pueblo amurallado · Girona', coordinates: [41.7196, 2.9310] },
      { name: 'Cala Aiguafreda', category_hint: 'nature', province: 'Girona', description: 'Cala escondida · Girona', coordinates: [41.9510, 3.2180] },
    ],
  },
  {
    id: 'cabo-de-gata',
    name: 'Cabo de Gata',
    aliases: ['Parque Natural Cabo de Gata', 'Cabo de Gata-Níjar'],
    country: 'Spain',
    country_code: 'ES',
    sub_spots: [
      { name: 'Arrecife de las Sirenas', category_hint: 'nature', province: 'Almería', description: 'Mirador y arrecife volcánico · Almería', coordinates: [36.7219, -2.1922] },
      { name: 'Playa de Mónsul', category_hint: 'nature', province: 'Almería', description: 'Playa virgen volcánica · Níjar', coordinates: [36.7312, -2.1524] },
      { name: 'La Isleta del Moro', category_hint: 'village', province: 'Almería', description: 'Pueblo pesquero · Níjar', coordinates: [36.8139, -2.0514] },
      { name: 'Playa de los Muertos', category_hint: 'nature', province: 'Almería', description: 'Cala icónica · Carboneras', coordinates: [36.9531, -1.8986] },
    ],
  },
];

export async function reverseGeocodePlace(
  lat: number,
  lng: number,
  lang: string,
): Promise<AutocompletePlace | null> {
  if (!GEOAPIFY_KEY || GEOAPIFY_KEY.startsWith('PON_AQUI')) return null;
  try {
    const apiLang = lang === 'EUS' ? 'eu' : lang.toLowerCase();
    const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&lang=${apiLang}&format=json&apiKey=${GEOAPIFY_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: GeoapifyItem[] };
    const item = data.results?.[0];
    if (!item) return null;
    const placeName = (item.village || item.town || item.city || item.name || item.address_line1 || '').trim();
    if (!placeName) return null;
    const cc = (item.country_code ?? '').toUpperCase();
    return {
      name: placeName,
      country: item.country ?? '',
      country_code: cc,
      region: canonicalProvince(item.county || item.state || ''),
      euskal_herria: detectEuskalProvince(item),
      latitude: lat,
      longitude: lng,
      category_hint: guessCategoryHint(item, placeName),
      place_id: item.place_id,
    };
  } catch {
    return null;
  }
}

export function searchBroadRegions(query: string): BroadRegion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return BROAD_REGIONS.filter(
    (r) => r.name.toLowerCase().includes(q) || (r.aliases ?? []).some((a) => a.toLowerCase().includes(q)),
  ).slice(0, 4);
}

export function getBroadRegion(id: string): BroadRegion | undefined {
  return BROAD_REGIONS.find((r) => r.id === id || r.name === id);
}

const GENERIC_GEO_WORDS = new Set([
  'pantano', 'embalse', 'uharka', 'playa', 'hondartza', 'beach', 'cala', 'lago', 'lake', 'aintzira',
  'monte', 'mendia', 'mount', 'pico', 'peak', 'mirador', 'begiratoki', 'viewpoint', 'castillo',
  'gaztelu', 'castle', 'iglesia', 'eliza', 'ermita', 'basilica', 'catedral', 'monasterio', 'abadia',
  'puente', 'zubia', 'bridge', 'faro', 'itsasargi', 'lighthouse', 'cabo', 'punta', 'valle', 'harana',
  'valley', 'sierra', 'parque', 'parke', 'park', 'pueblo', 'herria', 'ciudad', 'hiria', 'city',
  'isla', 'uhartea', 'island', 'cascada', 'urjauzia', 'waterfall', 'cueva', 'koba', 'cave',
  'santa', 'santo', 'saint', 'san', 'sao',
]);

function distinctiveTokens(raw: string): string[] {
  return stripAccents(raw)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !GENERIC_GEO_WORDS.has(w));
}

function shareDistinctiveRoot(aNames: string[], bNames: string[]): boolean {
  const tokensA = aNames.flatMap(distinctiveTokens);
  const tokensB = bNames.flatMap(distinctiveTokens);
  if (tokensA.length === 0 || tokensB.length === 0) return false;
  for (const a of tokensA) {
    for (const b of tokensB) {
      if (a === b) return true;
      if (
        a.length >= 5 &&
        b.length >= 5 &&
        Math.abs(a.length - b.length) <= 3 &&
        (a.includes(b) || b.includes(a))
      ) {
        return true;
      }
    }
  }
  return false;
}

function allSpotNames(s: Spot): string[] {
  const names = [s.name];
  if (s.translations && typeof s.translations === 'object') {
    for (const [k, v] of Object.entries(s.translations)) {
      if (k.startsWith('name_') && typeof v === 'string' && v.trim()) names.push(v);
    }
  }
  return names;
}

export interface DuplicateMatch {
  spot: SpotWithRelations;
  distanceMeters: number;
  confidence: 'exact' | 'nearby';
}

export function findDuplicateSpot(
  candidate: { name: string; country_code?: string; latitude: number; longitude: number; category_hint?: Category; is_custom?: boolean },
  existingSpots: SpotWithRelations[],
): DuplicateMatch | null {
  if (!Number.isFinite(candidate.latitude) || !Number.isFinite(candidate.longitude)) return null;
  const candNorm = stripAccents(candidate.name).trim();
  const candCC = (candidate.country_code ?? '').toUpperCase();

  let bestExact: DuplicateMatch | null = null;
  let bestNearby: DuplicateMatch | null = null;

  for (const s of existingSpots) {
    if (!Number.isFinite(s.latitude) || !Number.isFinite(s.longitude)) continue;
    const distM = getDistanceMeters(candidate.latitude, candidate.longitude, s.latitude, s.longitude);
    const spotNames = allSpotNames(s);
    const exactNameMatch = candNorm.length > 0 && spotNames.some((n) => stripAccents(n).trim() === candNorm);
    const sameCountry = !candCC || !s.country_code || candCC === s.country_code.toUpperCase();
    const isBothCity = s.category === 'city' && (!candidate.category_hint || candidate.category_hint === 'city');
    const sharedRoot = shareDistinctiveRoot([candidate.name], spotNames);

   const isExact = candidate.is_custom
      ? (distM <= 150 || (exactNameMatch && sameCountry && distM <= 5000))
      : (
          distM <= 450 ||
          (isBothCity && distM <= 4000) ||
          (exactNameMatch && sameCountry && distM <= 5000) ||
          (sharedRoot && (!candidate.category_hint || candidate.category_hint === s.category) && distM <= 3500)
        );

    if (isExact) {
      if (!bestExact || distM < bestExact.distanceMeters) {
        bestExact = { spot: s, distanceMeters: distM, confidence: 'exact' };
      }
      continue;
    }

    if (distM <= 1800 && (!candidate.category_hint || candidate.category_hint === s.category || sharedRoot)) {
      if (!bestNearby || distM < bestNearby.distanceMeters) {
        bestNearby = { spot: s, distanceMeters: distM, confidence: 'nearby' };
      }
    }
  }

  return bestExact ?? bestNearby;
}

async function findLiveSpotDuplicate(place: AutocompletePlace): Promise<SpotWithRelations | null> {
  try {
    const { data } = await supabase
      .from('spots')
      .select('*, cover_photo:photos!photos_spot_id_fkey(*)')
      .gte('latitude', place.latitude - 0.04)
      .lte('latitude', place.latitude + 0.04)
      .gte('longitude', place.longitude - 0.05)
      .lte('longitude', place.longitude + 0.05);
    const rows = (data ?? []) as SpotWithRelations[];
    const dup = findDuplicateSpot(place, rows);
    return dup?.confidence === 'exact' ? dup.spot : null;
  } catch {
    return null;
  }
}

export async function insertSpot(
  place: AutocompletePlace,
  category: Category,
  ratings: { photogenic: number; tranquility: number; accessibility: number; overall?: number },
  tip: string | null,
  tipAuthor: string,
  activeLang?: string,
): Promise<SpotWithRelations | null> {
  if (!hasSupabase) throw new Error('Supabase is not configured');
  const uid = await requireLiveAuthUid();
  const existingDup = await findLiveSpotDuplicate(place);
  if (existingDup) {
    const activeDeviceId = getDeviceId();
    await supabase.from('ratings').upsert(
      {
        spot_id: existingDup.id,
        user_id: uid,
        device_id: activeDeviceId,
        photogenic: ratings.photogenic,
        tranquility: ratings.tranquility,
        accessibility: ratings.accessibility,
        overall: ratings.overall ?? +((ratings.photogenic + ratings.tranquility + ratings.accessibility) / 3).toFixed(2),
      },
      { onConflict: 'spot_id,user_id' },
    );
    if (tip && tip.trim()) {
      await supabase.from('tips').insert({
        user_id: uid,
        spot_id: existingDup.id,
        device_id: activeDeviceId,
        author: tipAuthor || 'Explorador',
        content: tip.trim(),
      });
    }
    return existingDup;
  }
  const bayesian = ratings.overall != null
    ? +(ratings.overall * 0.4 + ratings.photogenic * 0.2 + ratings.tranquility * 0.2 + ratings.accessibility * 0.2).toFixed(2)
    : +((ratings.photogenic + ratings.tranquility + ratings.accessibility) / 3).toFixed(2);
  const { canonicalName, canonicalRegion, translations } = await resolveSpotTranslations(place, place.name, activeLang);
  const ehProvince = place.euskal_herria
    ?? (place.country_code?.toUpperCase() === 'FR'
      ? inferIparraldeProvince(place.latitude, place.longitude, canonicalRegion)
      : null);
  const isFr = place.country_code?.toUpperCase() === 'FR';
  const prov = canonicalProvince(isFr ? (canonicalRegion || 'Pirineos Atlánticos') : (ehProvince ?? canonicalRegion));

  const { data, error } = await supabase
    .from('spots')
    .insert({
      ...(uid ? { user_id: uid } : {}),
      name: canonicalName,
      country: place.country,
      country_code: place.country_code,
      region: canonicalProvince(canonicalRegion),
      category,
      latitude: place.latitude,
      longitude: place.longitude,
      elevation_m: null,
      protected_zone: false,
      euskal_herria: ehProvince,
      province: prov,
      provinces: prov ? [prov] : [],
      comarca: place.euskal_herria ? place.region : null,
      bayesian_rating: bayesian,
      ratings_count: 1,
      verified: false,
      description: null,
      translations,
      iconic_spots: { spots: [] },
    })
    .select('*, cover_photo:photos!photos_spot_id_fkey(*)')
    .single();
  if (error) throw error;
  if (!data) return null;

  const activeDeviceId = getDeviceId();

  if (uid) {
    const { error: rErr } = await supabase.from('ratings').upsert(
      {
        spot_id: data.id,
        user_id: uid,
        device_id: activeDeviceId,
        photogenic: ratings.photogenic,
        tranquility: ratings.tranquility,
        accessibility: ratings.accessibility,
        overall: ratings.overall ?? bayesian,
      },
      { onConflict: 'spot_id,user_id' },
    );
    if (rErr) console.warn('[insertSpot] ratings upsert:', rErr.message);
  } else {
    await supabase.from('ratings').insert({
      spot_id: data.id,
      device_id: activeDeviceId,
      photogenic: ratings.photogenic,
      tranquility: ratings.tranquility,
      accessibility: ratings.accessibility,
      overall: ratings.overall ?? bayesian,
    });
  }

  if (tip && tip.trim()) {
    await supabase.from('tips').insert({
      ...(uid ? { user_id: uid } : {}),
      spot_id: data.id,
      device_id: activeDeviceId,
      author: tipAuthor || 'Explorador',
      content: tip.trim(),
    });
  }

  const rawIconic = (data as Record<string, unknown>).iconic_spots as { spots?: string[] } | string[] | null;
  const iconicSpots: string[] | null = Array.isArray(rawIconic)
    ? rawIconic
    : (rawIconic && Array.isArray(rawIconic.spots) ? rawIconic.spots : null);
  return { ...(data as unknown as Spot), iconic_spots: iconicSpots };
}

export async function insertSpotWithPhoto(
  place: AutocompletePlace,
  category: Category,
  ratings: { photogenic: number; tranquility: number; accessibility: number; overall?: number },
  tip: string | null,
  tipAuthor: string,
  photoData: { imageUrl: string; width: number; height: number; author: string; fileHash?: string | null; dhash?: string | null; exif?: { camera_model?: string | null; lens?: string | null; aperture?: string | null; shutter_speed?: string | null; iso?: number | null } },
  activeLang?: string,
): Promise<SpotWithRelations | null> {
  if (!hasSupabase) throw new Error('Supabase is not configured');
  const uid = await requireLiveAuthUid();
  const existingDup = await findLiveSpotDuplicate(place);
  if (existingDup) {
    const activeDeviceId = getDeviceId();
    const { data: insertedPhoto, error: photoErr } = await supabase
      .from('photos')
      .insert({
        user_id: uid,
        spot_id: existingDup.id,
        image_url: photoData.imageUrl,
        width: photoData.width,
        height: photoData.height,
        author: photoData.author || 'Viajero',
        device_id: activeDeviceId,
        season: 'summer',
        likes: 0,
        trend_score: 50,
        is_hero: false,
        camera_model: photoData.exif?.camera_model ?? null,
        lens: photoData.exif?.lens ?? null,
        aperture: photoData.exif?.aperture ?? null,
        shutter_speed: photoData.exif?.shutter_speed ?? null,
              iso: photoData.exif?.iso ?? null,
              file_hash: photoData.fileHash ?? null,
              dhash: photoData.dhash ?? null,
            })
      .select('*')
      .single();
    if (photoErr) throw photoErr;
    await supabase.from('ratings').upsert(
      {
        spot_id: existingDup.id,
        user_id: uid,
        device_id: activeDeviceId,
        photogenic: ratings.photogenic,
        tranquility: ratings.tranquility,
        accessibility: ratings.accessibility,
        overall: ratings.overall ?? +((ratings.photogenic + ratings.tranquility + ratings.accessibility) / 3).toFixed(1),
      },
      { onConflict: 'spot_id,user_id' },
    );
    if (tip && tip.trim()) {
      await supabase.from('tips').insert({
        user_id: uid,
        spot_id: existingDup.id,
        device_id: activeDeviceId,
        author: tipAuthor || 'Explorador',
        content: tip.trim(),
      });
    }
    return {
      ...existingDup,
      cover_photo: (insertedPhoto as Photo | null) ?? existingDup.cover_photo,
    };
  }
  const bayesian = +(ratings.overall ?? (ratings.photogenic + ratings.tranquility + ratings.accessibility) / 3).toFixed(1);
  const { canonicalName, canonicalRegion, translations } = await resolveSpotTranslations(place, place.name, activeLang);
  const ehProvince = place.euskal_herria
    ?? (place.country_code?.toUpperCase() === 'FR'
      ? inferIparraldeProvince(place.latitude, place.longitude, canonicalRegion)
      : null);
  const isFr = place.country_code?.toUpperCase() === 'FR';
  const prov = canonicalProvince(isFr ? (canonicalRegion || 'Pirineos Atlánticos') : (ehProvince ?? canonicalRegion));

  const { data: spotData, error: spotErr } = await supabase
    .from('spots')
    .insert({
      ...(uid ? { user_id: uid } : {}),
      name: canonicalName,
      country: place.country,
      country_code: place.country_code,
      region: canonicalProvince(canonicalRegion),
      category,
      latitude: place.latitude,
      longitude: place.longitude,
      elevation_m: null,
      protected_zone: false,
      euskal_herria: ehProvince,
      province: prov,
      provinces: prov ? [prov] : [],
      comarca: place.euskal_herria ? place.region : null,
      bayesian_rating: bayesian,
      ratings_count: 1,
      verified: false,
      description: null,
      translations,
      iconic_spots: { spots: [] },
    })
    .select('*, cover_photo:photos!photos_spot_id_fkey(*)')
    .single();
  if (spotErr) throw spotErr;
  if (!spotData) return null;

  const activeDeviceId = getDeviceId();

  const { data: insertedPhoto, error: photoErr } = await supabase
    .from('photos')
    .insert({
      ...(uid ? { user_id: uid } : {}),
      spot_id: spotData.id,
      image_url: photoData.imageUrl,
      width: photoData.width,
      height: photoData.height,
      author: photoData.author || 'Viajero',
      device_id: activeDeviceId,
      season: 'summer',
      likes: 0,
      trend_score: 50,
      is_hero: false,
      camera_model: photoData.exif?.camera_model ?? null,
      lens: photoData.exif?.lens ?? null,
      aperture: photoData.exif?.aperture ?? null,
      shutter_speed: photoData.exif?.shutter_speed ?? null,
                iso: photoData.exif?.iso ?? null,
                file_hash: photoData.fileHash ?? null,
              })
    .select('*')
    .single();
  if (photoErr) throw photoErr;

  if (uid) {
    const { error: rErr } = await supabase.from('ratings').upsert(
      {
        spot_id: spotData.id,
        user_id: uid,
        device_id: activeDeviceId,
        photogenic: ratings.photogenic,
        tranquility: ratings.tranquility,
        accessibility: ratings.accessibility,
        overall: ratings.overall ?? bayesian,
      },
      { onConflict: 'spot_id,user_id' },
    );
    if (rErr) console.warn('[insertSpotWithPhoto] ratings upsert:', rErr.message);
 } else {
    await supabase.from('ratings').insert({
      spot_id: spotData.id,
      device_id: activeDeviceId,
      photogenic: ratings.photogenic,
      tranquility: ratings.tranquility,
      accessibility: ratings.accessibility,
      overall: ratings.overall ?? bayesian,
    });
  }

  if (tip && tip.trim()) {
    await supabase.from('tips').insert({
      ...(uid ? { user_id: uid } : {}),
      spot_id: spotData.id,
      device_id: activeDeviceId,
      author: tipAuthor || 'Explorador',
      content: tip.trim(),
    });
  }

  const rawIconic = (spotData as Record<string, unknown>).iconic_spots as { spots?: string[] } | string[] | null;
  const iconicSpots: string[] | null = Array.isArray(rawIconic)
    ? rawIconic
    : (rawIconic && Array.isArray(rawIconic.spots) ? rawIconic.spots : null);
  return {
    ...(spotData as unknown as Spot),
    cover_photo: (insertedPhoto as Photo | null) ?? undefined,
    iconic_spots: iconicSpots,
  };
}

export interface SpotWithRelations extends Spot {
  cover_photo?: Photo;
  photo_count?: number;
}

export interface Stats {
  cities: number;
  villages: number;
  nature: number;
  countries: Set<string>;
  totalVisited: number;
}

const COUNTRY_CONTINENT: Record<string, string> = {
  ES: 'Europe', FR: 'Europe', IT: 'Europe', GB: 'Europe', AT: 'Europe',
  CH: 'Europe', NO: 'Europe', FO: 'Europe', HR: 'Europe', CZ: 'Europe',
  DE: 'Europe', GR: 'Europe', IS: 'Europe',
  SI: 'Europe', BA: 'Europe', ME: 'Europe',
  JP: 'Asia', MA: 'Africa', TR: 'Asia',
  CA: 'North America', CL: 'South America',
  AR: 'South America', PE: 'South America',
};
export const CONTINENTS_TOTAL = 7;
export const COUNTRIES_TOTAL = 195;

export function continentOf(cc: string): string | null {
  return COUNTRY_CONTINENT[cc] ?? null;
}

export async function fetchSpots(): Promise<SpotWithRelations[]> {
  if (!hasSupabase) return getSeedSpots().map((s) => ({ ...s, cover_photo: SEED_PHOTOS_BY_LIKES.get(s.id) }));
  const { data, error } = await supabase
    .from('spots')
    .select('*, cover_photo:photos!photos_spot_id_fkey(*)')
    .order('bayesian_rating', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((s: Record<string, unknown>) => {
    const cp = s.cover_photo as Photo | Photo[] | null;
    let cover: Photo | undefined;
    if (Array.isArray(cp)) cover = cp.sort((a, b) => b.likes - a.likes)[0];
    else cover = cp ?? undefined;
    const rawIconic = s.iconic_spots as { spots?: string[] } | string[] | null;
    const iconicSpots: string[] | null = Array.isArray(rawIconic)
      ? rawIconic
      : (rawIconic && Array.isArray(rawIconic.spots) ? rawIconic.spots : null);
    const spotObj = s as unknown as Spot;
   const effectiveEH = spotObj.euskal_herria
      ?? (spotObj.country_code?.toUpperCase() === 'FR'
        ? inferIparraldeProvince(spotObj.latitude, spotObj.longitude, spotObj.province ?? spotObj.region)
        : null);
    const isIparraldeFr = spotObj.country_code?.toUpperCase() === 'FR' && !!effectiveEH;
    const rawProv = isIparraldeFr && (!spotObj.province || ['lapurdi', 'labort', 'labourd', 'behe nafarroa', 'baja navarra', 'basse-navarre', 'zuberoa', 'sola', 'soule'].includes(stripAccents(spotObj.province)))
      ? 'Pirineos Atlánticos'
      : (spotObj.province ?? effectiveEH);
    const normProv = rawProv ? canonicalProvince(rawProv) : rawProv;
    const normProvs = isIparraldeFr
      ? [normProv || 'Pirineos Atlánticos']
      : (spotObj.provinces ? spotObj.provinces.map(canonicalProvince) : spotObj.provinces);
    return {
      ...spotObj,
      euskal_herria: effectiveEH,
      province: normProv,
      provinces: normProvs,
      cover_photo: cover,
      iconic_spots: iconicSpots,
    };
  });
}

export async function fetchPhotos(filters?: {
  season?: string; category?: string; time?: string;
}): Promise<(Photo & { spot?: Spot })[]> {
  if (!hasSupabase) return getSeedPhotos(filters);
  let q = supabase.from('photos').select('*, spot:spots(*)');
  if (filters?.season && filters.season !== 'all') q = q.eq('season', filters.season);
  if (filters?.time === 'trending' || filters?.time === 'new') {
    q = q.order('created_at', { ascending: false });
  } else if (filters?.time === 'today') {
    q = q.gte('created_at', new Date(Date.now() - 86400000).toISOString()).order('created_at', { ascending: false });
  } else if (filters?.time === 'week') {
    q = q.gte('created_at', new Date(Date.now() - 7 * 86400000).toISOString()).order('created_at', { ascending: false });
  } else if (filters?.time === 'month') {
    q = q.gte('created_at', new Date(Date.now() - 30 * 86400000).toISOString()).order('likes', { ascending: false });
  } else if (filters?.time === 'historic') {
    q = q.order('likes', { ascending: false });
  } else {
    q = q.order('created_at', { ascending: false });
  }
  q = q.limit(200);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as (Photo & { spot?: Spot })[];
}

export async function fetchPhotosPage(opts: {
  category?: string;
  time?: string;
  authors?: string[];
  offset?: number;
  limit?: number;
}): Promise<{ photos: (Photo & { spot?: Spot })[]; total: number; hasMore: boolean }> {
  const limit = opts.limit ?? 48;
  const offset = opts.offset ?? 0;

  if (!hasSupabase) {
    const all = getSeedPhotos({ category: opts.category, time: opts.time });
    const slice = all.slice(offset, offset + limit);
    return { photos: slice, total: all.length, hasMore: offset + slice.length < all.length };
  }

  if (opts.time === 'following' && (!opts.authors || opts.authors.length === 0)) {
    return { photos: [], total: 0, hasMore: false };
  }

  const hasCat = Boolean(opts.category && opts.category !== 'all');
  const selectStr = hasCat ? '*, spot:spots!inner(*)' : '*, spot:spots(*)';
  let q = supabase.from('photos').select(selectStr, { count: 'exact' });

  if (hasCat) q = q.eq('spot.category', opts.category!);
  if (opts.time === 'following' && opts.authors && opts.authors.length > 0) {
    q = q.in('author', opts.authors);
  }

  if (opts.time === 'month') {
    q = q
      .gte('created_at', new Date(Date.now() - 30 * 86400000).toISOString())
      .order('likes', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
  } else if (opts.time === 'historic') {
    q = q
      .order('likes', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
  } else {
    // 'new', 'trending', 'following': las más recientes siempre primero
    q = q
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
  }

  q = q.range(offset, offset + limit - 1);
  const { data, error, count } = await q;
  if (error) throw error;

  const rows = (data ?? []) as (Photo & { spot?: Spot })[];
  const total = count ?? offset + rows.length;
  return { photos: rows, total, hasMore: offset + rows.length < total };
}

export async function fetchHeroPhoto(): Promise<(Photo & { spot?: Spot }) | null> {
  if (!hasSupabase) return getSeedHeroPhoto();

  // 1. Prioridad editorial manual si hay alguna foto marcada con is_hero = true
  const { data: manualHero } = await supabase
    .from('photos')
    .select('*, spot:spots(*)')
    .eq('is_hero', true)
    .order('trend_score', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (manualHero) return manualHero as Photo & { spot?: Spot };

  // 2. Selección automática entre las fotos reales existentes
  const { data, error } = await supabase
    .from('photos')
    .select('*, spot:spots(*)')
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;

  const list = ((data ?? []) as (Photo & { spot?: Spot })[]).filter((p) => !!p.image_url);
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];

  const now = Date.now();
  const scored = list.map((p) => {
    const ageDays = Math.max(0, (now - new Date(p.created_at || now).getTime()) / 86400000);
    const freshnessBonus = ageDays <= 1 ? 25 : ageDays <= 7 ? 15 : ageDays <= 30 ? 5 : 0;
    const exifBonus = p.camera_model ? 5 : 0;
    const score = (p.likes || 0) * 10 + freshnessBonus + exifBonus;
    return { photo: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const maxScore = scored[0].score;
  const topPool = scored.filter((item) => item.score >= maxScore - 10).slice(0, 6);

  // Rotación diaria determinista (todos los usuarios ven la misma foto cada día)
  const dayIndex = Math.floor(now / 86400000);
  return topPool[dayIndex % topPool.length].photo;
}

export async function fetchPhotosForSpot(spotId: string): Promise<Photo[]> {
  if (!hasSupabase) return SEED_PHOTOS.filter((p) => p.spot_id === spotId)
    .sort((a, b) => b.likes - a.likes);
  const { data, error } = await supabase
    .from('photos').select('*').eq('spot_id', spotId)
    .order('likes', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchSpotGalleryPhotos(
  spot: Spot & { cover_photo?: Photo },
): Promise<Photo[]> {
  try {
    const photos = await fetchPhotosForSpot(spot.id);
    if (photos.length > 0) return photos;
  } catch { /* fallback below */ }
  return spot.cover_photo ? [spot.cover_photo] : [];
}

export async function fetchPhotosByAuthor(author: string): Promise<(Photo & { spot?: Spot })[]> {
  if (!hasSupabase) {
    return SEED_PHOTOS
      .filter((p) => p.author.toLowerCase() === author.toLowerCase())
      .map((p) => ({ ...p, spot: SEED_SPOTS_BY_ID.get(p.spot_id) }))
      .sort((a, b) => b.likes - a.likes);
  }
  const { data, error } = await supabase
    .from('photos').select('*, spot:spots(*)')
    .ilike('author', author)
    .order('likes', { ascending: false });
  if (error) throw error;
  return (data ?? []) as (Photo & { spot?: Spot })[];
}

type AwardRow = {
  id: string;
  period_type: AwardPeriod;
  period_start: string;
  rank: AwardRank;
  photo_id: string;
  author_id: string;
  photo: (Photo & { spot?: Spot }) | null;
};

export async function fetchPhotoAwards(): Promise<PhotoAward[]> {
  if (!hasSupabase) return [];
  const { data, error } = await supabase
    .from('photo_awards')
    .select('id, period_type, period_start, rank, photo_id, author_id, photo:photos(*, spot:spots(*))')
    .order('period_start', { ascending: false })
    .order('rank', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as AwardRow[]).flatMap((row) => row.photo ? [{
    id: row.id,
    period: row.period_type,
    periodStart: row.period_start,
    rank: row.rank,
    photoId: row.photo_id,
    authorId: row.author_id,
    photo: row.photo,
  }] : []);
}

export async function fetchAllPhotographers(): Promise<{ author: string; count: number; likes: number }[]> {
  if (!hasSupabase) {
    const map = new Map<string, { count: number; likes: number }>();
    for (const p of SEED_PHOTOS) {
      const e = map.get(p.author) ?? { count: 0, likes: 0 };
      e.count += 1; e.likes += p.likes;
      map.set(p.author, e);
    }
    return Array.from(map.entries())
      .map(([author, v]) => ({ author, ...v }))
      .sort((a, b) => b.likes - a.likes);
  }
  const { data, error } = await supabase
    .from('photos').select('author, likes');
  if (error) throw error;
  const map = new Map<string, { count: number; likes: number }>();
  for (const row of (data ?? []) as { author: string; likes: number }[]) {
    const e = map.get(row.author) ?? { count: 0, likes: 0 };
    e.count += 1; e.likes += row.likes;
    map.set(row.author, e);
  }
  return Array.from(map.entries())
    .map(([author, v]) => ({ author, ...v }))
    .sort((a, b) => b.likes - a.likes);
}

export async function fetchPhotosByAuthors(authors: string[]): Promise<(Photo & { spot?: Spot })[]> {
  if (authors.length === 0) return [];
  if (!hasSupabase) {
    const set = new Set(authors);
    return SEED_PHOTOS
      .filter((p) => set.has(p.author))
      .map((p) => ({ ...p, spot: SEED_SPOTS_BY_ID.get(p.spot_id) }))
      .sort((a, b) => b.likes - a.likes);
  }
  const { data, error } = await supabase
    .from('photos').select('*, spot:spots(*)')
    .in('author', authors)
    .order('created_at', { ascending: false })
    .limit(96);
  if (error) throw error;
  return (data ?? []) as (Photo & { spot?: Spot })[];
}

export interface AuthorXpStats {
  visits: number;
  reviews: number;
  photos: number;
  tips: number;
  photoLikes: number;
  pioneerSpots: number;
  countriesCount: number;
}

export async function fetchAuthorXpStats(author: string): Promise<AuthorXpStats | null> {
  if (!hasSupabase || !author.trim()) return null;
  try {
    const { data, error } = await supabase.rpc('get_author_xp_stats', { p_author: author.trim() });
    if (error || !data) return null;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return null;
    return {
      visits: Number(row.visits_count) || 0,
      reviews: Number(row.reviews_count) || 0,
      photos: Number(row.photos_count) || 0,
      tips: Number(row.tips_count) || 0,
      photoLikes: Number(row.photo_likes) || 0,
      pioneerSpots: Number(row.pioneer_count) || 0,
      countriesCount: Number(row.countries_count) || 0,
    };
  } catch {
    return null;
  }
}

export async function fetchFollowerCount(author: string): Promise<number> {
  if (!hasSupabase) return 0;
  const { data, error } = await supabase.rpc('follower_count', { p_author: author });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function fetchMyFollowers(author: string): Promise<string[]> {
  if (!hasSupabase || !author.trim()) return [];
  try {
    const { data, error } = await supabase.rpc('get_my_followers', { p_author: author.trim() });
    if (error || !data) return [];
    return (data as { follower_name: string }[])
      .map((r) => r.follower_name)
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function setAuthorFollowed(author: string, follow: boolean): Promise<void> {
  if (!hasSupabase) return;
  const uid = await getAuthUserId();
  if (uid) {
    if (follow) {
      const { error } = await supabase
        .from('photographer_follows')
        .upsert({ user_id: uid, device_id: getDeviceId(), author }, { onConflict: 'user_id,author' });
      if (!error) return;
    } else {
      const { error } = await supabase
        .from('photographer_follows')
        .delete()
        .eq('user_id', uid)
        .eq('author', author);
      if (!error) return;
    }
  }
  const { error } = await supabase.rpc('set_photographer_follow', {
    p_device_id: getDeviceId(),
    p_author: author,
    p_follow: follow,
  });
  if (error) throw error;
}

export async function fetchTips(spotId: string): Promise<Tip[]> {
  if (!hasSupabase) return [];
  const { data, error } = await supabase
    .from('tips').select('*').eq('spot_id', spotId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addTip(spotId: string, author: string, content: string, langKey?: string): Promise<Tip | null> {
  if (!hasSupabase) return null;
  const uid = await getAuthUserId();
  const cleanKey = langKey ? langKey.toLowerCase().slice(0, 2) : null;
  const { data, error } = await supabase
    .from('tips').insert({
      ...(uid ? { user_id: uid } : {}),
      spot_id: spotId,
      device_id: getDeviceId(),
      author: author || 'Viajero',
      content,
      ...(cleanKey ? { translations: { [cleanKey]: content } } : {}),
    })
    .select().single();
  if (error) throw error;
  return data as Tip;
}

export async function fetchMyRating(spotId: string): Promise<RatingRow | null> {
  if (!hasSupabase) return null;
  const uid = await getAuthUserId();
  if (!uid) return null;
  const { data, error } = await supabase
    .from('ratings').select('*').eq('spot_id', spotId).eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return data as RatingRow | null;
}

export interface MyRatingWithSpot extends RatingRow {
  overall?: number | null;
  created_at?: string;
  spot?: (Spot & { cover_photo?: Photo | Photo[] | null }) | null;
}

export async function fetchMyRatings(): Promise<MyRatingWithSpot[]> {
  if (!hasSupabase) return [];
  let uid: string | null = null;
  try {
    const { data: authData } = await supabase.auth.getSession();
    uid = authData.session?.user?.id ?? null;
  } catch { /* ignore */ }
  if (!uid) return [];

  const { data, error } = await supabase
    .from('ratings')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: false });
  if (error) throw error;

  const rows = (data ?? []) as MyRatingWithSpot[];
  if (rows.length === 0) return [];

  try {
    const spotIds = [...new Set(rows.map((r) => r.spot_id))];
    const { data: spotsData } = await supabase
      .from('spots')
      .select('*, cover_photo:photos!photos_spot_id_fkey(*)')
      .in('id', spotIds);
    const byId = new Map(
      ((spotsData ?? []) as (Spot & { cover_photo?: Photo | Photo[] | null })[]).map((sp) => [sp.id, sp]),
    );
    return rows.map((r) => ({ ...r, spot: byId.get(r.spot_id) ?? null }));
  } catch {
    return rows;
  }
}

export async function upsertRating(spotId: string, photogenic: number, tranquility: number, accessibility: number, overall: number | null): Promise<void> {
  if (!hasSupabase) return;
  const uid = await requireLiveAuthUid();
  const { error } = await supabase
    .from('ratings')
    .upsert(
      { spot_id: spotId, user_id: uid, device_id: getDeviceId(), photogenic, tranquility, accessibility, overall: overall ?? null },
      { onConflict: 'spot_id,user_id' },
    );
  if (error) throw error;
}

export async function fetchVisits(): Promise<Visit[]> {
  if (!hasSupabase) return [];
  const uid = await getAuthUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('visits').select('*').eq('user_id', uid);
  if (error) throw error;
  return data ?? [];
}

export async function markVisited(spotId: string): Promise<boolean> {
  if (!hasSupabase) return false;
  const uid = await requireLiveAuthUid();
  const { error } = await supabase
    .from('visits').upsert({ spot_id: spotId, user_id: uid, device_id: getDeviceId() }, { onConflict: 'spot_id,user_id' });
  if (error) throw error;
  return true;
}

export async function unmarkVisited(spotId: string): Promise<void> {
  if (!hasSupabase) return;
  const uid = await requireLiveAuthUid();
  const { error } = await supabase
    .from('visits').delete().eq('spot_id', spotId).eq('user_id', uid);
  if (error) throw error;
}

export async function fetchWishlist(): Promise<WishlistRow[]> {
  if (!hasSupabase) return [];
  const uid = await getAuthUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('wishlists').select('*').eq('user_id', uid);
  if (error) throw error;
  return data ?? [];
}

export async function toggleWishlist(spotId: string, currentlySaved: boolean): Promise<boolean> {
  if (!hasSupabase) return false;
  const uid = await requireLiveAuthUid();
  if (currentlySaved) {
    const { error } = await supabase.from('wishlists').delete()
      .eq('spot_id', spotId).eq('user_id', uid);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase.from('wishlists')
    .upsert({ spot_id: spotId, user_id: uid, device_id: getDeviceId() }, { onConflict: 'spot_id,user_id' });
  if (error) throw error;
  return true;
}

export async function fetchLikedPhotoIds(): Promise<string[]> {
  if (!hasSupabase) return [];
  const uid = await getAuthUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('photo_likes').select('photo_id').eq('user_id', uid);
  if (error) throw error;
  return (data ?? []).map((r: { photo_id: string }) => r.photo_id);
}

export async function isPhotoLiked(photoId: string): Promise<boolean> {
  if (!hasSupabase) return false;
  const uid = await getAuthUserId();
  if (!uid) return false;
  const { data, error } = await supabase
    .from('photo_likes').select('id').eq('photo_id', photoId).eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function togglePhotoLike(photoId: string, currentlyLiked: boolean): Promise<boolean> {
  if (!hasSupabase) return false;
  const uid = await getAuthUserId();
  if (!uid) return false;
  if (currentlyLiked) {
    const { error } = await supabase.from('photo_likes').delete().eq('photo_id', photoId).eq('user_id', uid);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase.from('photo_likes')
    .upsert({ photo_id: photoId, user_id: uid, device_id: getDeviceId() }, { onConflict: 'photo_id,user_id' });
  if (error) throw error;
  return true;
}

export async function fetchFollowedAuthors(): Promise<string[]> {
  if (!hasSupabase) return [];
  const uid = await getAuthUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('photographer_follows').select('author').eq('user_id', uid);
  if (error) throw error;
  return (data ?? []).map((r: { author: string }) => r.author);
}

export async function fetchMyPioneerSpotIds(): Promise<string[]> {
  if (!hasSupabase) return [];
  const uid = await getAuthUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('spots').select('id').eq('user_id', uid);
  if (error) throw error;
  return (data ?? []).map((r: { id: string }) => r.id);
}

export async function fetchMyPhotos(): Promise<(Photo & { spot?: Spot })[]> {
  if (!hasSupabase) return [];
  const uid = await getAuthUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('photos').select('*, spot:spots(*)').eq('user_id', uid)
    .order('likes', { ascending: false });
  if (error) throw error;
  return (data ?? []) as (Photo & { spot?: Spot })[];
}

export async function fetchMyTips(): Promise<Tip[]> {
  if (!hasSupabase) return [];
  const uid = await getAuthUserId();
  if (!uid) return [];
  const { data, error } = await supabase
    .from('tips')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Tip[];
}

export async function updateAuthorNameInSupabase(newName: string): Promise<void> {
  const clean = newName.trim();
  if (!clean || !hasSupabase) return;
  const { error: authErr } = await supabase.auth.updateUser({
    data: { name: clean, full_name: clean },
  });
  if (authErr) throw authErr;
  const uid = await getAuthUserId();
  if (!uid) return;
  await supabase.from('photos').update({ author: clean }).eq('user_id', uid);
  await supabase.from('tips').update({ author: clean }).eq('user_id', uid);
}

export async function searchSpots(query: string): Promise<Spot[]> {
  if (!query.trim()) return [];
  if (!hasSupabase) return getSeedSpots().filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8);
  const { data, error } = await supabase
    .from('spots').select('*').ilike('name', `%${query.trim()}%`).limit(8);
  if (error) throw error;
  return data ?? [];
}

export async function submitReport(photoId: string, reason: ReportReason, details: string | null): Promise<void> {
  if (!hasSupabase) return;
  const { error } = await supabase.from('photo_reports')
    .insert({ photo_id: photoId, device_id: getDeviceId(), reason, details });
  if (error) throw error;
}

export async function submitTipReport(tipId: string, reason: TipReportReason, details: string | null): Promise<void> {
  if (!hasSupabase) return;
  const { error } = await supabase.from('tip_reports')
    .insert({ tip_id: tipId, device_id: getDeviceId(), reason, details });
  if (error) throw error;
}

export async function submitSpotReport(spotId: string, reason: string, details: string | null): Promise<void> {
  if (!hasSupabase) return;
  try {
    const { error } = await supabase.from('spot_reports')
      .insert({ spot_id: spotId, device_id: getDeviceId(), reason, details });
    if (error) throw error;
  } catch {
    const raw = localStorage.getItem('ezetu_moderation_reports');
    const existing = raw ? JSON.parse(raw) : [];
    existing.push({
      id: `rep_spot_${Date.now()}`,
      type: 'spot',
      status: 'pending',
      reason,
      reporterComment: details,
      targetId: spotId,
      spotName: spotId,
      imageUrl: null,
      author: 'Usuario',
      tipText: null,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem('ezetu_moderation_reports', JSON.stringify(existing));
  }
}

export interface SpotReportRow {
  id: string;
  spot_id: string;
  device_id: string;
  reason: string;
  details: string | null;
  created_at: string;
}

export async function fetchSpotReports(): Promise<SpotReportRow[]> {
  if (!hasSupabase) return [];
  const { data, error } = await supabase
    .from('spot_reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as SpotReportRow[];
}

export interface PhotoReportRow {
  id: string;
  photo_id: string;
  device_id: string;
  reason: string;
  details: string | null;
  created_at: string;
  photo?: (Photo & { spot?: Spot }) | null;
}

export interface TipReportRow {
  id: string;
  tip_id: string;
  device_id: string;
  reason: string;
  details: string | null;
  created_at: string;
  tip?: Tip | null;
}

export async function fetchPhotoReports(): Promise<PhotoReportRow[]> {
  if (!hasSupabase) return [];
  const { data: reports, error } = await supabase
    .from('photo_reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = (reports ?? []) as PhotoReportRow[];
  if (rows.length === 0) return [];
  const photoIds = [...new Set(rows.map((r) => r.photo_id))];
  const { data: photosData } = await supabase
    .from('photos')
    .select('*, spot:spots(*)')
    .in('id', photoIds);
  const byId = new Map(((photosData ?? []) as (Photo & { spot?: Spot })[]).map((p) => [p.id, p]));
  return rows.map((r) => ({ ...r, photo: byId.get(r.photo_id) ?? null }));
}

export async function fetchTipReports(): Promise<TipReportRow[]> {
  if (!hasSupabase) return [];
  const { data: reports, error } = await supabase
    .from('tip_reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = (reports ?? []) as TipReportRow[];
  if (rows.length === 0) return [];
  const tipIds = [...new Set(rows.map((r) => r.tip_id))];
  const { data: tipsData } = await supabase
    .from('tips')
    .select('*')
    .in('id', tipIds);
  const byId = new Map(((tipsData ?? []) as Tip[]).map((tp) => [tp.id, tp]));
  return rows.map((r) => ({ ...r, tip: byId.get(r.tip_id) ?? null }));
}

export async function updateOwnSpotCategory(spotId: string, category: Category): Promise<void> {
  if (!hasSupabase) return;
  await requireLiveAuthUid();
  const { error } = await supabase.rpc('update_own_spot_category', {
    p_spot_id: spotId,
    p_category: category,
  });
  if (error) throw error;
}

export async function deleteOwnFreshSpot(spotId: string): Promise<void> {
  if (!hasSupabase) return;
  await requireLiveAuthUid();
  const { error } = await supabase.rpc('delete_own_fresh_spot', {
    p_spot_id: spotId,
  });
  if (error) throw error;
}

export function stripRegionTranslations(tr: Record<string, string> | null | undefined): Record<string, string> {
  const next: Record<string, string> = tr && typeof tr === 'object' ? { ...tr } : {};
  for (const k of Object.keys(next)) {
    if (k.startsWith('region_')) delete next[k];
  }
  return next;
}

export async function updateSpotAsAdmin(
  spotId: string,
  patch: {
    name: string;
    category: Category;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    province?: string | null;
    euskal_herria?: string | null;
    translations?: Record<string, string>;
  },
): Promise<void> {
  if (!hasSupabase) return;
  const payload: Record<string, unknown> = {
    name: patch.name.trim(),
    category: patch.category,
    latitude: patch.latitude,
    longitude: patch.longitude,
  };
  if (patch.country !== undefined) payload.country = patch.country.trim();
  if (patch.country_code !== undefined) payload.country_code = patch.country_code.trim().toUpperCase();
  if (patch.province !== undefined) {
    const cleanProv = patch.province ? canonicalProvince(patch.province) : null;
    payload.province = cleanProv;
    payload.region = cleanProv;
    payload.provinces = cleanProv ? [cleanProv] : [];
  }
  if (patch.euskal_herria !== undefined) {
    payload.euskal_herria = patch.euskal_herria || null;
  }
  if (patch.translations !== undefined) {
    payload.translations = patch.translations;
  }
  const { error } = await supabase
    .from('spots')
    .update(payload)
    .eq('id', spotId);
  if (error) throw error;
}

export async function deletePhotoAsAdmin(photoId: string): Promise<void> {
  if (!hasSupabase) return;
  try { await supabase.from('photo_likes').delete().eq('photo_id', photoId); } catch { /* ignore */ }
  try { await supabase.from('photo_reports').delete().eq('photo_id', photoId); } catch { /* ignore */ }
  try { await supabase.from('photo_awards').delete().eq('photo_id', photoId); } catch { /* ignore */ }
  const { error } = await supabase.from('photos').delete().eq('id', photoId);
  if (error) throw error;
}

export async function deleteTipAsAdmin(tipId: string): Promise<void> {
  if (!hasSupabase) return;
  try { await supabase.from('tip_reports').delete().eq('tip_id', tipId); } catch { /* ignore */ }
  const { error } = await supabase.from('tips').delete().eq('id', tipId);
  if (error) throw error;
}

export async function deleteSpotAsAdmin(spotId: string): Promise<void> {
  if (!hasSupabase) return;
  try { await supabase.from('spot_reports').delete().eq('spot_id', spotId); } catch { /* ignore */ }
  try { await supabase.from('visits').delete().eq('spot_id', spotId); } catch { /* ignore */ }
  try { await supabase.from('wishlists').delete().eq('spot_id', spotId); } catch { /* ignore */ }
  try { await supabase.from('ratings').delete().eq('spot_id', spotId); } catch { /* ignore */ }
  try {
    const { data: tipsData } = await supabase.from('tips').select('id').eq('spot_id', spotId);
    const tipIds = (tipsData ?? []).map((t: { id: string }) => t.id);
    if (tipIds.length > 0) await supabase.from('tip_reports').delete().in('tip_id', tipIds);
    await supabase.from('tips').delete().eq('spot_id', spotId);
  } catch { /* ignore */ }
  try {
    const { data: photosData } = await supabase.from('photos').select('id').eq('spot_id', spotId);
    const photoIds = (photosData ?? []).map((p: { id: string }) => p.id);
    if (photoIds.length > 0) {
      try { await supabase.from('photo_likes').delete().in('photo_id', photoIds); } catch { /* ignore */ }
      try { await supabase.from('photo_reports').delete().in('photo_id', photoIds); } catch { /* ignore */ }
      try { await supabase.from('photo_awards').delete().in('photo_id', photoIds); } catch { /* ignore */ }
    }
    await supabase.from('photos').delete().eq('spot_id', spotId);
  } catch { /* ignore */ }

  const { error } = await supabase.from('spots').delete().eq('id', spotId);
  if (error) throw error;
}

export async function deleteRemoteReport(
  table: 'spot_reports' | 'photo_reports' | 'tip_reports',
  reportId: string,
): Promise<void> {
  if (!hasSupabase) return;
  const { error } = await supabase.from(table).delete().eq('id', reportId);
  if (error) throw error;
}

export type SupportTopic = 'missing_place' | 'upload_issue' | 'bug' | 'other';

export interface SupportMessageRow {
  id: string;
  user_id: string | null;
  user_email: string | null;
  user_name: string | null;
  device_id: string;
  topic: SupportTopic | string;
  place_query: string | null;
  message: string;
  context_info: string | null;
  created_at: string;
}

export async function submitSupportMessage(input: {
  topic: SupportTopic;
  placeQuery?: string | null;
  message: string;
  userEmail?: string | null;
  userName?: string | null;
  contextInfo?: string | null;
}): Promise<void> {
  if (!hasSupabase) throw new Error('Supabase is not configured');
  const uid = await getAuthUserId();
  const { error } = await supabase.from('support_messages').insert({
    user_id: uid,
    user_email: input.userEmail?.trim() || null,
    user_name: input.userName?.trim() || null,
    device_id: getDeviceId(),
    topic: input.topic,
    place_query: input.placeQuery?.trim() || null,
    message: input.message.trim(),
    context_info: input.contextInfo?.trim() || null,
  });
  if (error) throw error;
}

export async function fetchSupportMessages(): Promise<SupportMessageRow[]> {
  if (!hasSupabase) return [];
  const { data, error } = await supabase
    .from('support_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as SupportMessageRow[];
}

export async function deleteSupportMessage(id: string): Promise<void> {
  if (!hasSupabase) return;
  const { error } = await supabase.from('support_messages').delete().eq('id', id);
  if (error) throw error;
}
export async function sendSupportReplyEmail(input: {
  to: string;
  subject: string;
  message: string;
  lang: string;
}): Promise<void> {
  if (!hasSupabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.functions.invoke('send-support-reply', {
    body: input,
  });
  if (error) throw error;
  if (data?.error) throw new Error(String(data.error));
}

export interface CustomPlaceRow {
  id: string;
  name: string;
  country: string;
  country_code: string;
  region: string;
  euskal_herria: string | null;
  latitude: number;
  longitude: number;
  category_hint: Category;
  created_at: string;
}

export async function fetchCustomPlaces(): Promise<CustomPlaceRow[]> {
  if (!hasSupabase) return [];
  const { data, error } = await supabase
    .from('custom_places')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CustomPlaceRow[];
}

export async function insertCustomPlace(input: {
  name: string;
  country: string;
  country_code: string;
  region: string;
  euskal_herria?: string | null;
  latitude: number;
  longitude: number;
  category_hint: Category;
}): Promise<CustomPlaceRow> {
  if (!hasSupabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('custom_places')
    .insert({
      name: input.name.trim(),
      country: input.country.trim(),
      country_code: input.country_code.trim().toUpperCase(),
      region: canonicalProvince(input.region.trim()),
      euskal_herria: input.euskal_herria?.trim() || null,
      latitude: input.latitude,
      longitude: input.longitude,
      category_hint: input.category_hint,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as CustomPlaceRow;
}

export async function deleteCustomPlace(id: string): Promise<void> {
  if (!hasSupabase) return;
  const { error } = await supabase.from('custom_places').delete().eq('id', id);
  if (error) throw error;
}

export async function backfillMissingSpotTranslations(
  spotsList: SpotWithRelations[],
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  if (!hasSupabase) return 0;
  const langs = ['es', 'eu', 'en', 'fr', 'it', 'de', 'pt'] as const;
  const pending = spotsList.filter((sp) => {
    const tr = (sp.translations && typeof sp.translations === 'object' ? sp.translations : {}) as Record<string, string>;
    return langs.some((lk) => !tr[`name_${lk}`] || !tr[`region_${lk}`]);
  });

  let updatedCount = 0;
  for (let i = 0; i < pending.length; i++) {
    const sp = pending[i];
    onProgress?.(i + 1, pending.length);
    const tr: Record<string, string> = {
      ...(sp.translations && typeof sp.translations === 'object' ? sp.translations : {}),
    };
    let changed = false;

    const missingName = langs.some((lk) => !tr[`name_${lk}`]);
    if (missingName && Number.isFinite(sp.latitude) && Number.isFinite(sp.longitude)) {
      const wiki = await fetchWikiSpotNames(tr.name_es || sp.name, sp.latitude, sp.longitude);
      for (const [k, v] of Object.entries(wiki)) {
        if (!tr[k] && v) {
          tr[k] = v;
          changed = true;
        }
      }
    }

    const missingRegs = langs.filter((lk) => !tr[`region_${lk}`]);
    if (missingRegs.length > 0 && Number.isFinite(sp.latitude) && Number.isFinite(sp.longitude)) {
      const firstBatch = missingRegs.slice(0, 4);
      const secondBatch = missingRegs.slice(4);
      await Promise.all(
        firstBatch.map(async (lk) => {
          const reg = await fetchRegionInLang(sp.latitude, sp.longitude, lk);
          if (reg) { tr[`region_${lk}`] = reg; changed = true; }
        }),
      );
      if (secondBatch.length > 0) {
        await new Promise((r) => setTimeout(r, 300));
        await Promise.all(
          secondBatch.map(async (lk) => {
            const reg = await fetchRegionInLang(sp.latitude, sp.longitude, lk);
            if (reg) { tr[`region_${lk}`] = reg; changed = true; }
          }),
        );
      }
    }

    if (changed) {
      await updateSpotAsAdmin(sp.id, {
        name: sp.name,
        category: sp.category,
        latitude: sp.latitude,
        longitude: sp.longitude,
        translations: tr,
      });
      updatedCount++;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return updatedCount;
}

export async function backfillExistingPhotoHashes(
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  if (!hasSupabase) return 0;
  const { data, error } = await supabase
    .from('photos')
    .select('id, image_url')
    .or('dhash.is.null,file_hash.is.null')
    .limit(500);
  if (error) throw error;
  const rows = (data ?? []) as { id: string; image_url: string }[];
  let updated = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    onProgress?.(i + 1, rows.length);
    if (!row.image_url) continue;
    try {
      const res = await fetch(row.image_url);
      if (!res.ok) continue;
      const blob = await res.blob();
      const file = new File([blob], 'photo.jpg', { type: blob.type || 'image/jpeg' });
      const { fileHash, dhash } = await computePhotoFingerprints(file);
      const { error: rpcErr } = await supabase.rpc('set_photo_hashes_admin', {
        p_photo_id: row.id,
        p_file_hash: fileHash,
        p_dhash: dhash || null,
      });
      if (!rpcErr) updated++;
    } catch {
      /* si alguna imagen externa bloquea CORS, sigue con la siguiente */
    }
  }
  return updated;
}

export function computeStats(visits: Visit[], spotsById: Map<string, Spot>): Stats {
  let cities = 0, villages = 0, nature = 0;
  const countries = new Set<string>();
  for (const v of visits) {
    const s = spotsById.get(v.spot_id);
    if (!s) continue;
    if (s.category === 'city') cities++;
    else if (s.category === 'village') villages++;
    else nature++;
    if (s.country_code) countries.add(s.country_code);
  }
  return { cities, villages, nature, countries, totalVisited: visits.length };
}

let spotsCache: { key: number | undefined; data: SpotWithRelations[] } | null = null;
let spotsInflight: { key: number | undefined; promise: Promise<SpotWithRelations[]> } | null = null;

function loadSpotsCached(refreshKey?: number): Promise<SpotWithRelations[]> {
  if (spotsCache && spotsCache.key === refreshKey) {
    return Promise.resolve(spotsCache.data);
  }
  if (spotsInflight && spotsInflight.key === refreshKey) {
    return spotsInflight.promise;
  }
  const promise = fetchSpots()
    .then((data) => {
      spotsCache = { key: refreshKey, data };
      spotsInflight = null;
      return data;
    })
    .catch((err) => {
      spotsInflight = null;
      throw err;
    });
  spotsInflight = { key: refreshKey, promise };
  return promise;
}

export function useSpots(refreshKey?: number) {
  const hasCached = Boolean(spotsCache && spotsCache.key === refreshKey);
  const [spots, setSpots] = useState<SpotWithRelations[]>(() => (hasCached && spotsCache ? spotsCache.data : []));
  const [loading, setLoading] = useState(!hasCached);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    spotsCache = null;
    spotsInflight = null;
    try {
      const s = await loadSpotsCached(refreshKey);
      setSpots(s);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [refreshKey]);

  useEffect(() => {
    let alive = true;
    if (spotsCache && spotsCache.key === refreshKey) {
      setSpots(spotsCache.data);
      setLoading(false);
      return;
    }
    setLoading(true);
    (async () => {
      try {
        const s = await loadSpotsCached(refreshKey);
        if (alive) { setSpots(s); setLoading(false); }
      } catch {
        if (alive) {
          const s = getSeedSpots().map((sp) => ({ ...sp, cover_photo: SEED_PHOTOS_BY_TREND.get(sp.id) }));
          setSpots(s); setLoading(false);
        }
      }
    })();
    return () => { alive = false; };
  }, [refreshKey]);

  return { spots, loading, error, refresh };
}

export function useVisits() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const v = await fetchVisits();
      setVisits(v);
    } catch {
      /* supabase not configured or error — leave empty */
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const visitedIds = useMemo(() => new Set(visits.map((v) => v.spot_id)), [visits]);

  return { visits, visitedIds, loading, refresh, setVisits };
}

export function useWishlist() {
  const [items, setItems] = useState<WishlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try { setItems(await fetchWishlist()); } catch { /* not configured */ } finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const savedIds = useMemo(() => new Set(items.map((i) => i.spot_id)), [items]);
  return { items, savedIds, loading, refresh, setItems };
}