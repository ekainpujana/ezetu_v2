import type { LangCode, Spot } from './types';

interface GeoEntry {
  canonical: string;
  eu: string;
  es: string;
  en: string;
  fr: string;
  it: string;
  de: string;
  pt: string;
  aliases?: string[];
}

const GEO_ENTRIES: GeoEntry[] = [
  // Euskal Herria & Navarra
  { canonical: 'Navarra', eu: 'Nafarroa', es: 'Navarra', en: 'Navarre', fr: 'Navarre', it: 'Navarra', de: 'Navarra', pt: 'Navarra', aliases: ['Nafarroa', 'Navarre', 'Comunidad Foral de Navarra', 'Nafarroako Foru Komunitatea'] },
  { canonical: 'Bizkaia', eu: 'Bizkaia', es: 'Vizcaya', en: 'Biscay', fr: 'Biscaye', it: 'Biscaglia', de: 'Bizkaia', pt: 'Biscaia', aliases: ['Vizcaya', 'Biscay', 'Biscaye', 'Biscaia'] },
  { canonical: 'Gipuzkoa', eu: 'Gipuzkoa', es: 'Guipúzcoa', en: 'Gipuzkoa', fr: 'Guipuscoa', it: 'Gipuzkoa', de: 'Gipuzkoa', pt: 'Guipúzcoa', aliases: ['Guipúzcoa', 'Guipuzcoa', 'Guipuscoa'] },
  { canonical: 'Álava', eu: 'Araba', es: 'Álava', en: 'Álava', fr: 'Alava', it: 'Álava', de: 'Álava', pt: 'Álava', aliases: ['Araba', 'Alava', 'Araba/Álava'] },
  { canonical: 'Lapurdi', eu: 'Lapurdi', es: 'Labort', en: 'Labourd', fr: 'Labourd', it: 'Labourd', de: 'Labourd', pt: 'Labourd', aliases: ['Labourd', 'Labort'] },
  { canonical: 'Behe Nafarroa', eu: 'Behe Nafarroa', es: 'Baja Navarra', en: 'Lower Navarre', fr: 'Basse-Navarre', it: 'Bassa Navarra', de: 'Niedernavarra', pt: 'Baixa Navarra', aliases: ['Baja Navarra', 'Basse-Navarre', 'Lower Navarre'] },
  { canonical: 'Zuberoa', eu: 'Zuberoa', es: 'Sola', en: 'Soule', fr: 'Soule', it: 'Soule', de: 'Soule', pt: 'Sola', aliases: ['Sola', 'Soule', 'Xiberoa'] },
  { canonical: 'País Vasco', eu: 'Euskadi', es: 'País Vasco', en: 'Basque Country', fr: 'Pays basque', it: 'Paesi Baschi', de: 'Baskenland', pt: 'País Basco', aliases: ['Euskadi', 'Basque Country', 'Pays basque', 'Paesi Baschi', 'Baskenland', 'Euskal Autonomia Erkidegoa'] },
  { canonical: 'Busturialdea', eu: 'Busturialdea', es: 'Busturialdea', en: 'Busturialdea', fr: 'Busturialdea', it: 'Busturialdea', de: 'Busturialdea', pt: 'Busturialdea' },
  { canonical: 'Arratia', eu: 'Arratia', es: 'Arratia', en: 'Arratia', fr: 'Arratia', it: 'Arratia', de: 'Arratia', pt: 'Arratia' },
  { canonical: 'Goierri', eu: 'Goierri', es: 'Goierri', en: 'Goierri', fr: 'Goierri', it: 'Goierri', de: 'Goierri', pt: 'Goierri' },
  { canonical: 'Debagoiena', eu: 'Debagoiena', es: 'Alto Deba', en: 'Debagoiena', fr: 'Debagoiena', it: 'Debagoiena', de: 'Debagoiena', pt: 'Debagoiena' },
  { canonical: 'Donostialdea', eu: 'Donostialdea', es: 'Comarca de San Sebastián', en: 'Donostialdea', fr: 'Donostialdea', it: 'Donostialdea', de: 'Donostialdea', pt: 'Donostialdea' },
  { canonical: 'Erribera', eu: 'Erribera', es: 'Ribera de Navarra', en: 'Ribera Navarra', fr: 'Ribera de Navarre', it: 'Ribera di Navarra', de: 'Ribera Navarra', pt: 'Ribera de Navarra' },

  // España
  { canonical: 'Cataluña', eu: 'Katalunia', es: 'Cataluña', en: 'Catalonia', fr: 'Catalogne', it: 'Catalogna', de: 'Katalonien', pt: 'Catalunha', aliases: ['Catalonia', 'Catalunya', 'Katalunia', 'Catalogne', 'Catalogna', 'Katalonien', 'Catalunha'] },
  { canonical: 'Andalucía', eu: 'Andaluzia', es: 'Andalucía', en: 'Andalusia', fr: 'Andalousie', it: 'Andalusia', de: 'Andalusien', pt: 'Andaluzia', aliases: ['Andalusia', 'Andaluzia', 'Andalousie', 'Andalusien'] },
  { canonical: 'Aragón', eu: 'Aragoi', es: 'Aragón', en: 'Aragon', fr: 'Aragon', it: 'Aragona', de: 'Aragonien', pt: 'Aragão', aliases: ['Aragon', 'Aragoi', 'Aragona', 'Aragonien', 'Aragão'] },
  { canonical: 'Asturias', eu: 'Asturias', es: 'Asturias', en: 'Asturias', fr: 'Asturies', it: 'Asturie', de: 'Asturien', pt: 'Astúrias', aliases: ['Principado de Asturias', 'Principality of Asturias', 'Asturies'] },
  { canonical: 'Cantabria', eu: 'Kantabria', es: 'Cantabria', en: 'Cantabria', fr: 'Cantabrie', it: 'Cantabria', de: 'Kantabrien', pt: 'Cantábria', aliases: ['Kantabria', 'Cantabrie', 'Kantabrien'] },
  { canonical: 'Galicia', eu: 'Galizia', es: 'Galicia', en: 'Galicia', fr: 'Galice', it: 'Galizia', de: 'Galicien', pt: 'Galiza', aliases: ['Galizia', 'Galice', 'Galicien', 'Galiza'] },
  { canonical: 'Comunidad Valenciana', eu: 'Valentziako Erkidegoa', es: 'Comunidad Valenciana', en: 'Valencian Community', fr: 'Communauté valencienne', it: 'Comunità Valenciana', de: 'Valencianische Gemeinschaft', pt: 'Comunidade Valenciana', aliases: ['Valencian Community', 'Comunitat Valenciana'] },
  { canonical: 'Islas Baleares', eu: 'Balear Uharteak', es: 'Islas Baleares', en: 'Balearic Islands', fr: 'Îles Baléares', it: 'Isole Baleari', de: 'Balearen', pt: 'Ilhas Baleares', aliases: ['Balearic Islands', 'Illes Balears', 'Baleares'] },
  { canonical: 'Islas Canarias', eu: 'Kanariar Uharteak', es: 'Islas Canarias', en: 'Canary Islands', fr: 'Îles Canaries', it: 'Isole Canarie', de: 'Kanarische Inseln', pt: 'Ilhas Canárias', aliases: ['Canary Islands', 'Canarias'] },
  { canonical: 'Castilla y León', eu: 'Gaztela eta Leon', es: 'Castilla y León', en: 'Castile and León', fr: 'Castille-et-León', it: 'Castiglia e León', de: 'Kastilien und León', pt: 'Castela e Leão', aliases: ['Castile and León', 'Castile and Leon'] },
  { canonical: 'Castilla-La Mancha', eu: 'Gaztela-Mantxa', es: 'Castilla-La Mancha', en: 'Castilla-La Mancha', fr: 'Castille-La Manche', it: 'Castiglia-La Mancia', de: 'Kastilien-La Mancha', pt: 'Castela-Mancha' },
  { canonical: 'Comunidad de Madrid', eu: 'Madrilgo Erkidegoa', es: 'Madrid', en: 'Madrid', fr: 'Madrid', it: 'Madrid', de: 'Madrid', pt: 'Madrid', aliases: ['Madrid'] },
  { canonical: 'Extremadura', eu: 'Extremadura', es: 'Extremadura', en: 'Extremadura', fr: 'Estrémadure', it: 'Estremadura', de: 'Extremadura', pt: 'Estremadura' },
  { canonical: 'La Rioja', eu: 'Errioxa', es: 'La Rioja', en: 'La Rioja', fr: 'La Rioja', it: 'La Rioja', de: 'La Rioja', pt: 'La Rioja', aliases: ['Rioja'] },
  { canonical: 'Murcia', eu: 'Murtzia', es: 'Murcia', en: 'Murcia', fr: 'Murcie', it: 'Murcia', de: 'Murcia', pt: 'Múrcia', aliases: ['Región de Murcia'] },
  { canonical: 'Huesca', eu: 'Oska', es: 'Huesca', en: 'Huesca', fr: 'Huesca', it: 'Huesca', de: 'Huesca', pt: 'Huesca' },
  { canonical: 'Girona', eu: 'Girona', es: 'Gerona', en: 'Girona', fr: 'Gérone', it: 'Girona', de: 'Girona', pt: 'Girona', aliases: ['Gerona', 'Gérone'] },
  { canonical: 'Lleida', eu: 'Lleida', es: 'Lérida', en: 'Lleida', fr: 'Lérida', it: 'Lleida', de: 'Lleida', pt: 'Lérida', aliases: ['Lérida', 'Lerida'] },
  { canonical: 'Teruel', eu: 'Teruel', es: 'Teruel', en: 'Teruel', fr: 'Teruel', it: 'Teruel', de: 'Teruel', pt: 'Teruel' },
  { canonical: 'Málaga', eu: 'Malaga', es: 'Málaga', en: 'Málaga', fr: 'Malaga', it: 'Malaga', de: 'Málaga', pt: 'Málaga', aliases: ['Malaga'] },
  { canonical: 'Cádiz', eu: 'Cadiz', es: 'Cádiz', en: 'Cádiz', fr: 'Cadix', it: 'Cadice', de: 'Cádiz', pt: 'Cádis', aliases: ['Cadiz'] },
  { canonical: 'Granada', eu: 'Granada', es: 'Granada', en: 'Granada', fr: 'Grenade', it: 'Granada', de: 'Granada', pt: 'Granada' },
  { canonical: 'Jaén', eu: 'Jaen', es: 'Jaén', en: 'Jaén', fr: 'Jaén', it: 'Jaén', de: 'Jaén', pt: 'Jaén' },

  // Italia y Alpes
  { canonical: 'Toscana', eu: 'Toskana', es: 'Toscana', en: 'Tuscany', fr: 'Toscane', it: 'Toscana', de: 'Toskana', pt: 'Toscana', aliases: ['Tuscany', 'Toskana', 'Toscane'] },
  { canonical: "Val d'Orcia", eu: "Val d'Orcia", es: "Val d'Orcia", en: "Val d'Orcia", fr: "Val d'Orcia", it: "Val d'Orcia", de: "Val d'Orcia", pt: "Val d'Orcia" },
  { canonical: 'Dolomiti', eu: 'Dolomiti', es: 'Dolomitas', en: 'Dolomites', fr: 'Dolomites', it: 'Dolomiti', de: 'Dolomiten', pt: 'Dolomitas', aliases: ['Dolomitas', 'Dolomites', 'Dolomiten'] },
  { canonical: 'Véneto', eu: 'Veneto', es: 'Véneto', en: 'Veneto', fr: 'Vénétie', it: 'Veneto', de: 'Venetien', pt: 'Vêneto', aliases: ['Veneto', 'Vénétie', 'Venetien'] },
  { canonical: 'Trentino-Alto Ádige', eu: 'Trentino-Alto Adige', es: 'Trentino-Alto Adigio', en: 'Trentino-South Tyrol', fr: 'Trentin-Haut-Adige', it: 'Trentino-Alto Adige', de: 'Trentino-Südtirol', pt: 'Trentino-Alto Ádige', aliases: ['Trentino-Alto Adige', 'Trentino-South Tyrol', 'Trentino-Südtirol'] },
  { canonical: 'Lombardía', eu: 'Lombardia', es: 'Lombardía', en: 'Lombardy', fr: 'Lombardie', it: 'Lombardia', de: 'Lombardei', pt: 'Lombardia', aliases: ['Lombardy', 'Lombardia', 'Lombardie', 'Lombardei'] },
  { canonical: 'Belluno', eu: 'Belluno', es: 'Belluno', en: 'Belluno', fr: 'Belluno', it: 'Belluno', de: 'Belluno', pt: 'Belluno' },
  { canonical: 'Bolzano', eu: 'Bolzano', es: 'Bolzano', en: 'Bolzano', fr: 'Bolzano', it: 'Bolzano', de: 'Bozen', pt: 'Bolzano', aliases: ['Bozen', 'South Tyrol', 'Südtirol', 'Alto Adige'] },
  { canonical: 'Siena', eu: 'Siena', es: 'Siena', en: 'Siena', fr: 'Sienne', it: 'Siena', de: 'Siena', pt: 'Siena', aliases: ['Sienne'] },

  // Francia, Alemania, Suiza, Austria y resto
  { canonical: 'Pirinioak (Sobrarbe)', eu: 'Pirinioak (Sobrarbe)', es: 'Pirineos (Sobrarbe)', en: 'Pyrenees (Sobrarbe)', fr: 'Pyrénées (Sobrarbe)', it: 'Pirenei (Sobrarbe)', de: 'Pyrenäen (Sobrarbe)', pt: 'Pirenéus (Sobrarbe)' },
  { canonical: 'Normandie', eu: 'Normandia', es: 'Normandía', en: 'Normandy', fr: 'Normandie', it: 'Normandia', de: 'Normandie', pt: 'Normandia', aliases: ['Normandy', 'Normandía', 'Normandia'] },
  { canonical: 'Bretagne', eu: 'Bretainia', es: 'Bretaña', en: 'Brittany', fr: 'Bretagne', it: 'Bretagna', de: 'Bretagne', pt: 'Bretanha', aliases: ['Brittany', 'Bretaña', 'Bretagna'] },
  { canonical: 'Hautes-Pyrénées', eu: 'Pirinio Garaiak', es: 'Altos Pirineos', en: 'Hautes-Pyrénées', fr: 'Hautes-Pyrénées', it: 'Alti Pirenei', de: 'Hautes-Pyrénées', pt: 'Altos Pirenéus' },
  { canonical: 'Haute-Savoie', eu: 'Saboia Garaia', es: 'Alta Saboya', en: 'Haute-Savoie', fr: 'Haute-Savoie', it: 'Alta Savoia', de: 'Haute-Savoie', pt: 'Alta Saboia' },
  { canonical: 'Bayern', eu: 'Bavaria', es: 'Baviera', en: 'Bavaria', fr: 'Bavière', it: 'Baviera', de: 'Bayern', pt: 'Baviera', aliases: ['Bavaria', 'Baviera', 'Bavière'] },
  { canonical: 'Tirol', eu: 'Tirol', es: 'Tirol', en: 'Tyrol', fr: 'Tyrol', it: 'Tirolo', de: 'Tirol', pt: 'Tirol', aliases: ['Tyrol', 'Tirolo'] },
  { canonical: 'Valais', eu: 'Valais', es: 'Valais', en: 'Valais', fr: 'Valais', it: 'Vallese', de: 'Wallis', pt: 'Valais', aliases: ['Wallis', 'Vallese'] },
  { canonical: 'Bernese Oberland', eu: 'Bernako Oberland', es: 'Oberland Bernés', en: 'Bernese Oberland', fr: 'Oberland bernois', it: 'Oberland Bernese', de: 'Berner Oberland', pt: 'Oberland Bernês' },
  { canonical: 'Patagonia', eu: 'Patagonia', es: 'Patagonia', en: 'Patagonia', fr: 'Patagonie', it: 'Patagonia', de: 'Patagonien', pt: 'Patagónia' },

  // Europa (regiones ya subidas)
  { canonical: 'Chequia', eu: 'Txekia', es: 'Chequia', en: 'Czechia', fr: 'Tchéquie', it: 'Cechia', de: 'Tschechien', pt: 'Chéquia', aliases: ['Txekia', 'Czechia', 'Czech Republic', 'República Checa', 'Tchéquie', 'Cechia', 'Tschechien', 'Chéquia', 'Tchequia'] },
  { canonical: 'Bohemia', eu: 'Bohemia', es: 'Bohemia', en: 'Bohemia', fr: 'Bohême', it: 'Boemia', de: 'Böhmen', pt: 'Boémia', aliases: ['Bohemia', 'Bohême', 'Boemia', 'Böhmen', 'Boémia', 'Boêmia', 'Čechy'] },
  { canonical: 'Jutlandia Septentrional', eu: 'Ipar Jutlandia', es: 'Jutlandia Septentrional', en: 'North Jutland', fr: 'Jutland du Nord', it: 'Jutland Settentrionale', de: 'Nordjütland', pt: 'Jutlândia do Norte', aliases: ['Ipar Jutlandia', 'Nordjylland', 'North Denmark Region', 'North Jutland', 'Region Nordjylland', 'Jutland du Nord', 'Jutland Settentrionale', 'Nordjütland', 'Jutlândia do Norte'] },
  { canonical: 'Pirineos Atlánticos', eu: 'Pirinio Atlantikoak', es: 'Pirineos Atlánticos', en: 'Pyrénées-Atlantiques', fr: 'Pyrénées-Atlantiques', it: 'Pirenei Atlantici', de: 'Pyrénées-Atlantiques', pt: 'Pirenéus Atlânticos', aliases: ['Pyrénées-Atlantiques', 'Pyrenees-Atlantiques', 'Pirinio Atlantikoak', 'Pirenei Atlantici', 'Pirenéus Atlânticos', 'Pyrénées Atlantiques'] },
];

function normGeo(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

const ENTRY_BY_KEY = new Map<string, GeoEntry>();
for (const entry of GEO_ENTRIES) {
  ENTRY_BY_KEY.set(normGeo(entry.canonical), entry);
  for (const field of [entry.eu, entry.es, entry.en, entry.fr, entry.it, entry.de, entry.pt]) {
    ENTRY_BY_KEY.set(normGeo(field), entry);
  }
  for (const alias of entry.aliases ?? []) {
    ENTRY_BY_KEY.set(normGeo(alias), entry);
  }
}

export function canonicalProvince(raw: string): string {
  const entry = ENTRY_BY_KEY.get(normGeo(raw));
  return entry ? entry.canonical : raw.trim();
}

export function geoLabel(
  key: string,
  lang: LangCode | string,
  translations?: Record<string, string> | null,
): string {
  const entry = ENTRY_BY_KEY.get(normGeo(key));
  const k = String(lang).toUpperCase();
  if (entry) {
    if (k === 'EUS' || k === 'EU') return entry.eu;
    if (k === 'ES') return entry.es;
    if (k === 'FR') return entry.fr;
    if (k === 'IT') return entry.it;
    if (k === 'DE') return entry.de;
    if (k === 'PT') return entry.pt;
    return entry.en;
  }
  if (translations) {
    const short = k === 'EUS' || k === 'EU' ? 'eu' : k.toLowerCase().slice(0, 2);
    const tr = short === 'es'
      ? (translations.region_es || translations.region_en)
      : (translations[`region_${short}`] || translations.region_en || translations.region_fr || translations.region_es);
    if (tr && tr.trim()) return tr.trim();
  }
  return key;
}

export function spotProvinceLabel(
  spot: Pick<Spot, 'province' | 'euskal_herria' | 'translations'>,
  lang: LangCode | string,
): string {
  const k = String(lang).toUpperCase();
  if ((k === 'EUS' || k === 'EU') && spot.euskal_herria) {
    return geoLabel(spot.euskal_herria, lang);
  }
  if (!spot.province) return '';
  return geoLabel(spot.province, lang, spot.translations);
}

export function getDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/** Closest spots in the same country first, then same category, then anything nearby. */
export function pickNearbySpots<T extends Spot>(current: Spot, all: T[], limit = 4): Array<T & { distanceKm: number }> {
  const ranked = all
    .filter((s) => s.id !== current.id && Number.isFinite(s.latitude) && Number.isFinite(s.longitude))
    .map((spot) => ({ spot, distanceKm: getDistanceKm(current.latitude, current.longitude, spot.latitude, spot.longitude) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  const sameCountry = ranked.filter((r) => r.spot.country_code === current.country_code);
  const otherCountry = ranked.filter((r) => r.spot.country_code !== current.country_code);
  const sameCategory = otherCountry.filter((r) => r.spot.category === current.category);
  const rest = otherCountry.filter((r) => r.spot.category !== current.category);
  return [...sameCountry, ...sameCategory, ...rest]
    .slice(0, limit)
    .map(({ spot, distanceKm }) => ({ ...spot, distanceKm }));
}