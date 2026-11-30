import type { LangCode, Translations } from './types';

export function flagEmoji(cc: string): string {
  if (!cc || cc.length !== 2) return '🏳️';
  const A = 0x1f1e6;
  const base = 'A'.charCodeAt(0);
  return String.fromCodePoint(A + (cc.charCodeAt(0) - base)) +
         String.fromCodePoint(A + (cc.charCodeAt(1) - base));
}

const BASQUE_NAMES: Record<string, string> = {
  '11111111-1111-4111-8111-111111111101': 'Gaztelugatxe',
  '11111111-1111-4111-8111-111111111303': 'Bardenak',
  '11111111-1111-4111-8111-111111111304': 'Donibane Garazi',
  '11111111-1111-4111-8111-111111111302': 'Gorbeiako Gurutzea',
  '11111111-1111-4111-8111-111111111204': 'Aralar mendilerroa',
};

const SEED_SPOT_NAMES: Record<string, Partial<Record<string, string>>> = {
  '11111111-1111-4111-8111-111111111305': { es: 'San Sebastián', eu: 'Donostia', en: 'San Sebastián', fr: 'Saint-Sébastien', it: 'San Sebastián', de: 'San Sebastián', pt: 'San Sebastián' },
  '11111111-1111-4111-8111-111111111304': { es: 'San Juan Pie de Puerto', eu: 'Donibane Garazi', en: 'Saint-Jean-Pied-de-Port', fr: 'Saint-Jean-Pied-de-Port', it: 'Saint-Jean-Pied-de-Port', de: 'Saint-Jean-Pied-de-Port', pt: 'Saint-Jean-Pied-de-Port' },
  '11111111-1111-4111-8111-111111111303': { es: 'Bardenas Reales', eu: 'Bardenak', en: 'Bardenas Reales', fr: 'Bardenas Reales', it: 'Bardenas Reales', de: 'Bardenas Reales', pt: 'Bardenas Reales' },
  '11111111-1111-4111-8111-111111111302': { es: 'Cruz del Gorbeia', eu: 'Gorbeiako Gurutzea', en: 'Gorbeia Cross', fr: 'Croix du Gorbeia', it: 'Croce del Gorbeia', de: 'Gorbeia-Kreuz', pt: 'Cruz do Gorbeia' },
  '11111111-1111-4111-8111-111111111204': { es: 'Sierra de Aralar', eu: 'Aralar mendilerroa', en: 'Aralar Range', fr: 'Massif d’Aralar', it: 'Sierra di Aralar', de: 'Aralar-Gebirge', pt: 'Serra de Aralar' },
  '11111111-1111-4111-8111-111111111206': { es: 'Valle de Ordesa', eu: 'Ordesako harana', en: 'Ordesa Valley', fr: 'Vallée d’Ordesa', it: 'Valle di Ordesa', de: 'Ordesa-Tal', pt: 'Vale de Ordesa' },
  '11111111-1111-4111-8111-111111111207': { es: 'Pico Aneto', eu: 'Aneto gailurra', en: 'Aneto Peak', fr: 'Pic d’Aneto', it: 'Picco Aneto', de: 'Pico de Aneto', pt: 'Pico Aneto' },
  '11111111-1111-4111-8111-111111111209': { es: 'Circo de Gavarnie', eu: 'Gavarnieko zirkua', en: 'Cirque de Gavarnie', fr: 'Cirque de Gavarnie', it: 'Circo di Gavarnie', de: 'Cirque de Gavarnie', pt: 'Circo de Gavarnie' },
  '11111111-1111-4111-8111-111111111210': { es: 'Puerto de Somport', eu: 'Somport mendatea', en: 'Somport Pass', fr: 'Col du Somport', it: 'Passo del Somport', de: 'Somport-Pass', pt: 'Porto de Somport' },
  '11111111-1111-4111-8111-111111111214': { es: 'Cervino / Matterhorn', eu: 'Matterhorn', en: 'Matterhorn', fr: 'Cervin', it: 'Cervino', de: 'Matterhorn', pt: 'Matterhorn' },
  '11111111-1111-4111-8111-111111111217': { es: "Val d'Orcia", eu: "Val d'Orcia", en: "Val d'Orcia", fr: "Val d'Orcia", it: "Val d'Orcia", de: "Val d'Orcia", pt: "Val d'Orcia" },
  '11111111-1111-4111-8111-111111111221': { es: 'Campiña de Siena', eu: 'Sienako landazabala', en: 'Siena Countryside', fr: 'Campagne de Sienne', it: 'Campagna Senese', de: 'Landschaft um Siena', pt: 'Campo de Siena' },
  '11111111-1111-4111-8111-111111111107': { es: 'Kioto', eu: 'Kioto', en: 'Kyoto', fr: 'Kyoto', it: 'Kyoto', de: 'Kyoto', pt: 'Quioto' },
};

export function basqueName(spotId: string, fallback: string): string {
  return BASQUE_NAMES[spotId] ?? fallback;
}

const LANG_SHORT: Record<string, string> = {
  EUS: 'eu', ES: 'es', EN: 'en', FR: 'fr', DE: 'de', IT: 'it', PT: 'pt',
  eu: 'eu', es: 'es', en: 'en', fr: 'fr', de: 'de', it: 'it', pt: 'pt',
};

export function localizedSpotName(
  spot: { id: string; name: string; translations?: Translations | string | null; euskal_herria?: string | null },
  lang: LangCode | string,
): string {
  const key = LANG_SHORT[lang] ?? String(lang).toLowerCase().slice(0, 2);
  if (spot.translations && typeof spot.translations === 'object') {
    const trName = spot.translations[`name_${key}`];
    if (trName && typeof trName === 'string' && trName.trim()) return trName.trim();
  }
  const seedLocalized = SEED_SPOT_NAMES[spot.id]?.[key];
  if (seedLocalized) return seedLocalized;
  if (key === 'eu' && spot.euskal_herria) return basqueName(spot.id, spot.name);
  return spot.name;
}

export const COUNTRY_NAMES: Record<string, Record<string, string>> = {
  es: { ES: 'España', FR: 'Francia', IT: 'Italia', DE: 'Alemania', CH: 'Suiza', AT: 'Austria', JP: 'Japón', CL: 'Chile', PT: 'Portugal' },
  eu: { EH: 'Euskal Herria', ES: 'Espainia', FR: 'Frantzia', IT: 'Italia', DE: 'Alemania', CH: 'Suitza', AT: 'Austria', JP: 'Japonia', CL: 'Txile', PT: 'Portugal' },
  en: { ES: 'Spain', FR: 'France', IT: 'Italy', DE: 'Germany', CH: 'Switzerland', AT: 'Austria', JP: 'Japan', CL: 'Chile', PT: 'Portugal' },
  fr: { ES: 'Espagne', FR: 'France', IT: 'Italie', DE: 'Allemagne', CH: 'Suisse', AT: 'Autriche', JP: 'Japon', CL: 'Chili', PT: 'Portugal' },
  de: { ES: 'Spanien', FR: 'Frankreich', IT: 'Italien', DE: 'Deutschland', CH: 'Schweiz', AT: 'Österreich', JP: 'Japan', CL: 'Chile', PT: 'Portugal' },
  it: { ES: 'Spagna', FR: 'Francia', IT: 'Italia', DE: 'Germania', CH: 'Svizzera', AT: 'Austria', JP: 'Giappone', CL: 'Cile', PT: 'Portugal' },
  pt: { ES: 'Espanha', FR: 'França', IT: 'Itália', DE: 'Alemanha', CH: 'Suíça', AT: 'Áustria', JP: 'Japão', CL: 'Chile', PT: 'Portugal' },
};

const COUNTRY_DICT_KEY: Record<string, string> = {
  EUS: 'eu', ES: 'es', EN: 'en', FR: 'fr', DE: 'de', IT: 'it', PT: 'pt',
  eu: 'eu', es: 'es', en: 'en', fr: 'fr', de: 'de', it: 'it', pt: 'pt',
};

export function countryName(countryCode: string, lang: LangCode | string, fallback: string): string {
  const norm = (lang || '').toLowerCase();
  const dictKey = COUNTRY_DICT_KEY[lang] ?? (norm === 'eus' || norm === 'eu' ? 'eu' : norm.slice(0, 2)) ?? 'es';
  const dict = COUNTRY_NAMES[dictKey] ?? COUNTRY_NAMES.es;

  if (dict?.[countryCode]) return dict[countryCode];

  try {
    if (countryCode && countryCode.length === 2 && countryCode !== 'EH') {
      const dn = new Intl.DisplayNames([dictKey, 'es'], { type: 'region' });
      const localized = dn.of(countryCode.toUpperCase());
      if (localized && localized !== countryCode) return localized;
    }
  } catch {}

  return COUNTRY_NAMES.es?.[countryCode] ?? fallback;
}

export function getLocalizedCountry(
  spot: { country: string; country_code: string; euskal_herria: string | null },
  lang: LangCode,
): { name: string; isEH: boolean } {
  if (lang === 'EUS' && spot.euskal_herria) return { name: COUNTRY_NAMES.eu.EH, isEH: true };
  return { name: countryName(spot.country_code, lang, spot.country), isEH: false };
}

export function formatLikes(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace('.0', '')}k`;
  return `${n}`;
}

export function translatedText(
  translations: Record<string, string> | string | null | undefined,
  langKey: string,
  fallback: string | null | undefined,
): string | null {
  if (typeof translations === 'string') return translations;
  if (!translations || typeof translations !== 'object') return fallback ?? null;
  return translations[langKey] || translations['es'] || fallback || null;
}

export function categoryColor(cat: string): { bg: string; ring: string; text: string; pin: string } {
  if (cat === 'city') return { bg: 'bg-blue-500/15', ring: 'ring-blue-500/30', text: 'text-blue-600 dark:text-blue-300', pin: '#475569' };
  if (cat === 'village') return { bg: 'bg-amber-500/15', ring: 'ring-amber-500/30', text: 'text-amber-600 dark:text-amber-300', pin: '#d97706' };
  if (cat === 'heritage') return { bg: 'bg-indigo-500/15', ring: 'ring-indigo-500/30', text: 'text-indigo-600 dark:text-indigo-300', pin: '#6366f1' };
  return { bg: 'bg-emerald-500/15', ring: 'ring-emerald-500/30', text: 'text-emerald-600 dark:text-emerald-300', pin: '#059669' };
}