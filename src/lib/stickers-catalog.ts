import type { PassportLang } from '@/lib/passport-strings';
import type { ConquestSnapshot } from '@/lib/passport-conquest';
import type { ContinentId } from '@/lib/world-countries';
import type { Photo, PhotoAward, Spot, Tip } from '@/lib/types';

export type StickerPage = 'cartografo' | 'ojo' | 'guia' | 'rutas' | 'mundo';
export type StickerRarity = 'common' | 'rare' | 'epic' | 'legend';

export interface StickerMetrics {
  lang: PassportLang;
  pioneerCount: number;
  pioneerCountriesCount: number;
  pioneerContinentsCount: number;
  photosCount: number;
  totalLikes: number;
  awardsCount: number;
  reviewsCount: number;
  tipsCount: number;
  villagesCount: number;
  citiesCount: number;
  natureCount: number;
  heritageCount: number;
  ehCount: number;
  followedCount: number;
  snapshot: ConquestSnapshot;
}

export interface StickerItem {
  id: string;
  page: StickerPage;
  rarity: StickerRarity;
  iconKey: string;
  current: number;
  target: number;
  unlocked: boolean;
  pct: number;
  title: Record<PassportLang, string>;
  desc: Record<PassportLang, string>;
}

const EH_PROVS = new Set(['bizkaia', 'gipuzkoa', 'araba', 'nafarroa', 'lapurdi', 'behe nafarroa', 'zuberoa']);
const INHABITED_CONTINENTS: ContinentId[] = ['europe', 'africa', 'americas', 'asia', 'oceania'];

export function computeStickerMetrics(params: {
  lang: PassportLang;
  spots: Spot[];
  pioneerIds: string[];
  visitedSpots: Spot[];
  ownPhotos: Photo[];
  totalLikes: number;
  awards: PhotoAward[];
  reviewedCount: number;
  validTips: Tip[];
  followedCount: number;
  snapshot: ConquestSnapshot;
  countryContinentMap: Map<string, ContinentId>;
}): StickerMetrics {
  const {
    lang, spots, pioneerIds, visitedSpots, ownPhotos, totalLikes,
    awards, reviewedCount, validTips, followedCount, snapshot, countryContinentMap,
  } = params;

  const pioneerSet = new Set(pioneerIds);
  const pioneerSpots = spots.filter((s) => pioneerSet.has(s.id));
  const pioneerCountries = new Set(
    pioneerSpots.map((s) => s.country_code).filter((c): c is string => Boolean(c)),
  );
  const pioneerContinents = new Set<ContinentId>();
  for (const s of pioneerSpots) {
    const cont = countryContinentMap.get(s.country_code);
    if (cont && cont !== 'antarctica') pioneerContinents.add(cont);
  }

  const ehCount = new Set(
    visitedSpots
      .map((s) => s.euskal_herria?.toLowerCase().trim())
      .filter((v): v is string => Boolean(v && EH_PROVS.has(v))),
  ).size;

  return {
    lang,
    pioneerCount: pioneerIds.length,
    pioneerCountriesCount: pioneerCountries.size,
    pioneerContinentsCount: pioneerContinents.size,
    photosCount: ownPhotos.length,
    totalLikes,
    awardsCount: awards.length,
    reviewsCount: reviewedCount,
    tipsCount: validTips.length,
    villagesCount: visitedSpots.filter((s) => s.category === 'village').length,
    citiesCount: visitedSpots.filter((s) => s.category === 'city').length,
    natureCount: visitedSpots.filter((s) => s.category === 'nature').length,
    heritageCount: visitedSpots.filter((s) => s.category === 'heritage').length,
    ehCount,
    followedCount,
    snapshot,
  };
}

function makeItem(
  id: string,
  page: StickerPage,
  rarity: StickerRarity,
  iconKey: string,
  current: number,
  target: number,
  title: Record<PassportLang, string>,
  desc: Record<PassportLang, string>,
): StickerItem {
  const safeCur = Math.max(0, current);
  const unlocked = safeCur >= target;
  const pct = target > 0 ? Math.min(100, Math.max(0, (safeCur / target) * 100)) : 100;
  return { id, page, rarity, iconKey, current: safeCur, target, unlocked, pct, title, desc };
}

export function buildStickers(m: StickerMetrics): StickerItem[] {
  const continentsDone = new Set<ContinentId>(
    m.snapshot.continents.filter((c) => c.visited).map((c) => c.id),
  );
  const inhabitedContinentsCount = INHABITED_CONTINENTS.filter((c) => continentsDone.has(c)).length;

  const catsWithOne =
    (m.villagesCount >= 1 ? 1 : 0) +
    (m.citiesCount >= 1 ? 1 : 0) +
    (m.natureCount >= 1 ? 1 : 0) +
    (m.heritageCount >= 1 ? 1 : 0);

  const minCatCount = Math.min(m.villagesCount, m.citiesCount, m.natureCount, m.heritageCount);

  const list: StickerItem[] = [
    // === PÁGINA 1: CARTÓGRAFO (8) ===
    makeItem('carto_1', 'cartografo', 'common', 'pin', m.pioneerCount, 1,
      { es: 'Primer Pin', eu: 'Lehen Pina', en: 'First Pin', pt: 'Primeiro Pin', fr: 'Première Épingle', de: 'Erster Pin', it: 'Primo Pin' },
      { es: 'Añade tu primer lugar al mapa', eu: 'Gehitu zure lehen lekua mapan', en: 'Add your first spot to the map', pt: 'Adiciona o teu primeiro local', fr: 'Ajoute ton premier lieu', de: 'Füge deinen ersten Ort hinzu', it: 'Aggiungi il tuo primo luogo' },
    ),
    makeItem('carto_5', 'cartografo', 'common', 'pin', m.pioneerCount, 5,
      { es: 'Explorador Local', eu: 'Tokiko Esploratzailea', en: 'Local Scout', pt: 'Explorador Local', fr: 'Éclaireur Local', de: 'Lokaler Entdecker', it: 'Esploratore Locale' },
      { es: 'Añade 5 lugares nuevos', eu: 'Gehitu 5 leku berri', en: 'Add 5 new spots', pt: 'Adiciona 5 locais novos', fr: 'Ajoute 5 nouveaux lieux', de: 'Füge 5 neue Orte hinzu', it: 'Aggiungi 5 nuovi luoghi' },
    ),
    makeItem('carto_15', 'cartografo', 'rare', 'compass', m.pioneerCount, 15,
      { es: 'Descubridor', eu: 'Aurkitzailea', en: 'Discoverer', pt: 'Descobridor', fr: 'Découvreur', de: 'Entdeckergeist', it: 'Scopritore' },
      { es: 'Añade 15 lugares nuevos', eu: 'Gehitu 15 leku berri', en: 'Add 15 new spots', pt: 'Adiciona 15 locais novos', fr: 'Ajoute 15 nouveaux lieux', de: 'Füge 15 neue Orte hinzu', it: 'Aggiungi 15 nuovi luoghi' },
    ),
    makeItem('carto_30', 'cartografo', 'rare', 'compass', m.pioneerCount, 30,
      { es: 'Pionero', eu: 'Aitzindaria', en: 'Pioneer', pt: 'Pioneiro', fr: 'Pionnier', de: 'Pionier', it: 'Pioniere' },
      { es: 'Añade 30 lugares nuevos', eu: 'Gehitu 30 leku berri', en: 'Add 30 new spots', pt: 'Adiciona 30 locais novos', fr: 'Ajoute 30 nouveaux lieux', de: 'Füge 30 neue Orte hinzu', it: 'Aggiungi 30 nuovi luoghi' },
    ),
    makeItem('carto_60', 'cartografo', 'epic', 'map', m.pioneerCount, 60,
      { es: 'Cartógrafo Maestro', eu: 'Kartografo Maisua', en: 'Master Cartographer', pt: 'Cartógrafo Mestre', fr: 'Maître Cartographe', de: 'Meister-Kartograf', it: 'Maestro Cartografo' },
      { es: 'Añade 60 lugares nuevos', eu: 'Gehitu 60 leku berri', en: 'Add 60 new spots', pt: 'Adiciona 60 locais novos', fr: 'Ajoute 60 nouveaux lieux', de: 'Füge 60 neue Orte hinzu', it: 'Aggiungi 60 nuovi luoghi' },
    ),
    makeItem('carto_100', 'cartografo', 'legend', 'trophy', m.pioneerCount, 100,
      { es: 'Leyenda del Mapa', eu: 'Mapako Kondaira', en: 'Map Legend', pt: 'Lenda do Mapa', fr: 'Légende de la Carte', de: 'Karten-Legende', it: 'Leggenda della Mappa' },
      { es: 'Añade 100 lugares nuevos', eu: 'Gehitu 100 leku berri', en: 'Add 100 new spots', pt: 'Adiciona 100 locais novos', fr: 'Ajoute 100 nouveaux lieux', de: 'Füge 100 neue Orte hinzu', it: 'Aggiungi 100 nuovi luoghi' },
    ),
    makeItem('carto_countries_3', 'cartografo', 'rare', 'flag', m.pioneerCountriesCount, 3,
      { es: 'Pionero Sin Fronteras', eu: 'Mugarik Gabeko Aitzindaria', en: 'Borderless Pioneer', pt: 'Pioneiro Sem Fronteiras', fr: 'Pionnier Sans Frontières', de: 'Grenzenloser Pionier', it: 'Pioniere Senza Confini' },
      { es: 'Añade lugares nuevos en 3 países distintos', eu: 'Gehitu leku berriak 3 herrialdetan', en: 'Add new spots in 3 countries', pt: 'Adiciona locais em 3 países', fr: 'Ajoute des lieux dans 3 pays', de: 'Füge Orte in 3 Ländern hinzu', it: 'Aggiungi luoghi in 3 paesi' },
    ),
    makeItem('carto_continents_2', 'cartografo', 'epic', 'globe', m.pioneerContinentsCount, 2,
      { es: 'Pionero Intercontinental', eu: 'Kontinentearteko Aitzindaria', en: 'Intercontinental Pioneer', pt: 'Pioneiro Intercontinental', fr: 'Pionnier Intercontinental', de: 'Interkontinental-Pionier', it: 'Pioniere Intercontinentale' },
      { es: 'Añade lugares nuevos en 2 continentes distintos', eu: 'Gehitu leku berriak 2 kontinentetan', en: 'Add new spots in 2 continents', pt: 'Adiciona locais em 2 continentes', fr: 'Ajoute des lieux sur 2 continents', de: 'Füge Orte auf 2 Kontinenten hinzu', it: 'Aggiungi luoghi in 2 continenti' },
    ),

    // === PÁGINA 2: OJO DE VIAJERO (10) ===
    makeItem('ojo_1', 'ojo', 'common', 'camera', m.photosCount, 1,
      { es: 'Primera Captura', eu: 'Lehen Argazkia', en: 'First Shot', pt: 'Primeira Captura', fr: 'Premier Cliché', de: 'Erstes Foto', it: 'Primo Scatto' },
      { es: 'Publica tu primera foto real', eu: 'Argitaratu zure lehen argazkia', en: 'Publish your first real photo', pt: 'Publica a tua primeira foto', fr: 'Publie ta première photo', de: 'Veröffentliche dein erstes Foto', it: 'Pubblica la tua prima foto' },
    ),
    makeItem('ojo_10', 'ojo', 'common', 'camera', m.photosCount, 10,
      { es: 'Álbum Abierto', eu: 'Album Irekia', en: 'Open Album', pt: 'Álbum Aberto', fr: 'Album Ouvert', de: 'Offenes Album', it: 'Album Aperto' },
      { es: 'Publica 10 fotografías', eu: 'Argitaratu 10 argazki', en: 'Publish 10 photos', pt: 'Publica 10 fotos', fr: 'Publie 10 photos', de: 'Veröffentliche 10 Fotos', it: 'Pubblica 10 foto' },
    ),
    makeItem('ojo_25', 'ojo', 'rare', 'sparkles', m.photosCount, 25,
      { es: 'Cazador de Luces', eu: 'Argi Ehiztaria', en: 'Light Hunter', pt: 'Caçador de Luzes', fr: 'Chasseur de Lumières', de: 'Lichtjäger', it: 'Cacciatore di Luci' },
      { es: 'Publica 25 fotografías', eu: 'Argitaratu 25 argazki', en: 'Publish 25 photos', pt: 'Publica 25 fotos', fr: 'Publie 25 photos', de: 'Veröffentliche 25 Fotos', it: 'Pubblica 25 foto' },
    ),
    makeItem('ojo_50', 'ojo', 'rare', 'camera', m.photosCount, 50,
      { es: 'Cronista Visual', eu: 'Ikus-Kronista', en: 'Visual Chronicler', pt: 'Cronista Visual', fr: 'Chroniqueur Visuel', de: 'Bildchronist', it: 'Cronista Visivo' },
      { es: 'Publica 50 fotografías', eu: 'Argitaratu 50 argazki', en: 'Publish 50 photos', pt: 'Publica 50 fotos', fr: 'Publie 50 photos', de: 'Veröffentliche 50 Fotos', it: 'Pubblica 50 foto' },
    ),
    makeItem('ojo_100', 'ojo', 'epic', 'camera', m.photosCount, 100,
      { es: 'Reportero del Mundo', eu: 'Munduko Erreportaria', en: 'World Reporter', pt: 'Repórter do Mundo', fr: 'Reporter du Monde', de: 'Weltreporter', it: 'Reporter del Mondo' },
      { es: 'Publica 100 fotografías', eu: 'Argitaratu 100 argazki', en: 'Publish 100 photos', pt: 'Publica 100 fotos', fr: 'Publie 100 photos', de: 'Veröffentliche 100 Fotos', it: 'Pubblica 100 foto' },
    ),
    makeItem('ojo_250', 'ojo', 'legend', 'sparkles', m.photosCount, 250,
      { es: 'Ojo Infinito', eu: 'Begi Infinitua', en: 'Infinite Eye', pt: 'Olho Infinito', fr: 'Œil Infini', de: 'Unendliches Auge', it: 'Occhio Infinito' },
      { es: 'Publica 250 fotografías', eu: 'Argitaratu 250 argazki', en: 'Publish 250 photos', pt: 'Publica 250 fotos', fr: 'Publie 250 photos', de: 'Veröffentliche 250 Fotos', it: 'Pubblica 250 foto' },
    ),
    makeItem('likes_10', 'ojo', 'common', 'heart', m.totalLikes, 10,
      { es: 'Primera Chispa', eu: 'Lehen Txinparta', en: 'First Spark', pt: 'Primeira Faísca', fr: 'Première Étincelle', de: 'Erster Funke', it: 'Prima Scintilla' },
      { es: 'Recibe 10 likes en tus fotos', eu: 'Jaso 10 like zure argazkietan', en: 'Receive 10 likes on your photos', pt: 'Recebe 10 gostos nas tuas fotos', fr: 'Reçois 10 likes sur tes photos', de: 'Erhalte 10 Likes auf Fotos', it: 'Ricevi 10 like sulle tue foto' },
    ),
    makeItem('likes_100', 'ojo', 'epic', 'heart', m.totalLikes, 100,
      { es: 'Imán de Miradas', eu: 'Begiraden Iman', en: 'Crowd Magnet', pt: 'Íman de Olhares', fr: 'Aimant à Regards', de: 'Blickfang', it: 'Calamita di Sguardi' },
      { es: 'Recibe 100 likes en tus fotos', eu: 'Jaso 100 like zure argazkietan', en: 'Receive 100 likes on your photos', pt: 'Recebe 100 gostos nas tuas fotos', fr: 'Reçois 100 likes sur tes photos', de: 'Erhalte 100 Likes auf Fotos', it: 'Ricevi 100 like sulle tue foto' },
    ),
    makeItem('likes_500', 'ojo', 'legend', 'heart', m.totalLikes, 500,
      { es: 'Luz Viral', eu: 'Argi Birala', en: 'Viral Light', pt: 'Luz Viral', fr: 'Lumière Virale', de: 'Virales Licht', it: 'Luce Virale' },
      { es: 'Recibe 500 likes en tus fotos', eu: 'Jaso 500 like zure argazkietan', en: 'Receive 500 likes on your photos', pt: 'Recebe 500 gostos nas tuas fotos', fr: 'Reçois 500 likes sur tes photos', de: 'Erhalte 500 Likes auf Fotos', it: 'Ricevi 500 like sulle tue foto' },
    ),
    makeItem('photo_award', 'ojo', 'epic', 'trophy', m.awardsCount, 1,
      { es: 'Foto en el Podio', eu: 'Argazkia Podiumean', en: 'Podium Shot', pt: 'Foto no Pódio', fr: 'Photo sur le Podium', de: 'Podest-Foto', it: 'Foto sul Podio' },
      { es: 'Consigue un premio Top 3 en galería', eu: 'Lortu Top 3 saria galerian', en: 'Win a Top 3 gallery award', pt: 'Ganha um prémio Top 3 na galeria', fr: 'Remporte un Top 3 en galerie', de: 'Gewinne einen Top-3-Preis', it: 'Vinci un premio Top 3 in galleria' },
    ),

    // === PÁGINA 3: GUÍA LOCAL (8) ===
    makeItem('rate_1', 'guia', 'common', 'star', m.reviewsCount, 1,
      { es: 'Primer Veredicto', eu: 'Lehen Epaia', en: 'First Verdict', pt: 'Primeiro Veredito', fr: 'Premier Verdict', de: 'Erstes Urteil', it: 'Primo Verdetto' },
      { es: 'Valora tu primer lugar', eu: 'Baloratu zure lehen lekua', en: 'Rate your first spot', pt: 'Avalia o teu primeiro local', fr: 'Note ton premier lieu', de: 'Bewerte deinen ersten Ort', it: 'Valuta il tuo primo luogo' },
    ),
    makeItem('rate_10', 'guia', 'common', 'star', m.reviewsCount, 10,
      { es: 'Voz Viajera', eu: 'Bidaiari Ahotsa', en: 'Traveler Voice', pt: 'Voz Viajante', fr: 'Voix Voyageuse', de: 'Reisestimme', it: 'Voce Viaggiatrice' },
      { es: 'Valora 10 lugares distintos', eu: 'Baloratu 10 leku desberdin', en: 'Rate 10 different spots', pt: 'Avalia 10 locais diferentes', fr: 'Note 10 lieux différents', de: 'Bewerte 10 verschiedene Orte', it: 'Valuta 10 luoghi diversi' },
    ),
    makeItem('rate_25', 'guia', 'rare', 'star', m.reviewsCount, 25,
      { es: 'Crítico Curioso', eu: 'Kritiko Jakin-mina', en: 'Curious Critic', pt: 'Crítico Curioso', fr: 'Critique Curieux', de: 'Neugieriger Kritiker', it: 'Critico Curioso' },
      { es: 'Valora 25 lugares distintos', eu: 'Baloratu 25 leku desberdin', en: 'Rate 25 different spots', pt: 'Avalia 25 locais diferentes', fr: 'Note 25 lieux différents', de: 'Bewerte 25 verschiedene Orte', it: 'Valuta 25 luoghi diversi' },
    ),
    makeItem('rate_50', 'guia', 'rare', 'compass', m.reviewsCount, 50,
      { es: 'Brújula Fiable', eu: 'Iparrorratz Fidagarria', en: 'Trusted Compass', pt: 'Bússola Fiável', fr: 'Boussole Fiable', de: 'Verlässlicher Kompass', it: 'Bussola Affidabile' },
      { es: 'Valora 50 lugares distintos', eu: 'Baloratu 50 leku desberdin', en: 'Rate 50 different spots', pt: 'Avalia 50 locais diferentes', fr: 'Note 50 lieux différents', de: 'Bewerte 50 verschiedene Orte', it: 'Valuta 50 luoghi diversi' },
    ),
    makeItem('rate_100', 'guia', 'epic', 'award', m.reviewsCount, 100,
      { es: 'Guía Experto', eu: 'Gida Aditua', en: 'Expert Guide', pt: 'Guia Experiente', fr: 'Guide Expert', de: 'Experten-Guide', it: 'Guida Esperta' },
      { es: 'Valora 100 lugares distintos', eu: 'Baloratu 100 leku desberdin', en: 'Rate 100 different spots', pt: 'Avalia 100 locais diferentes', fr: 'Note 100 lieux différents', de: 'Bewerte 100 verschiedene Orte', it: 'Valuta 100 luoghi diversi' },
    ),
    makeItem('rate_200', 'guia', 'legend', 'trophy', m.reviewsCount, 200,
      { es: 'Gran Sabio', eu: 'Jakintsu Handia', en: 'Grand Sage', pt: 'Grande Sábio', fr: 'Grand Sage', de: 'Großer Weiser', it: 'Grande Saggio' },
      { es: 'Valora 200 lugares distintos', eu: 'Baloratu 200 leku desberdin', en: 'Rate 200 different spots', pt: 'Avalia 200 locais diferentes', fr: 'Note 200 lieux différents', de: 'Bewerte 200 verschiedene Orte', it: 'Valuta 200 luoghi diversi' },
    ),
    makeItem('tip_5', 'guia', 'common', 'message', m.tipsCount, 5,
      { es: 'Buen Consejero', eu: 'Aholkulari Ona', en: 'Good Advisor', pt: 'Bom Conselheiro', fr: 'Bon Conseiller', de: 'Guter Ratgeber', it: 'Buon Consigliere' },
      { es: 'Escribe 5 consejos para otros viajeros', eu: 'Idatzi 5 aholku besteentzat', en: 'Write 5 tips for other travelers', pt: 'Escreve 5 dicas de viagem', fr: 'Écris 5 conseils de voyage', de: 'Schreibe 5 Reisetipps', it: 'Scrivi 5 consigli di viaggio' },
    ),
    makeItem('tip_25', 'guia', 'epic', 'message', m.tipsCount, 25,
      { es: 'Manual del Viajero', eu: 'Bidaiariaren Eskuliburua', en: 'Traveler’s Handbook', pt: 'Manual do Viajante', fr: 'Manuel du Voyageur', de: 'Reisehandbuch', it: 'Manuale del Viaggiatore' },
      { es: 'Escribe 25 consejos útiles', eu: 'Idatzi 25 aholku erabilgarri', en: 'Write 25 helpful tips', pt: 'Escreve 25 dicas úteis', fr: 'Écris 25 conseils utiles', de: 'Schreibe 25 hilfreiche Tipps', it: 'Scrivi 25 consigli utili' },
    ),

    // === PÁGINA 4: RUTAS Y CATEGORÍAS (18) ===
    // Pueblos
    makeItem('village_5', 'rutas', 'common', 'village', m.villagesCount, 5,
      { es: 'Aire de Pueblo', eu: 'Herri Giroa', en: 'Village Breeze', pt: 'Ar de Aldeia', fr: 'Air de Village', de: 'Dorfluft', it: 'Aria di Borgo' },
      { es: 'Visita 5 pueblos', eu: 'Bisitatu 5 herri', en: 'Visit 5 villages', pt: 'Visita 5 aldeias', fr: 'Visite 5 villages', de: 'Besuche 5 Dörfer', it: 'Visita 5 borghi' },
    ),
    makeItem('village_25', 'rutas', 'rare', 'village', m.villagesCount, 25,
      { es: 'Alma Rural', eu: 'Herriaren Arima', en: 'Rural Soul', pt: 'Alma Rural', fr: 'Âme Rurale', de: 'Landseele', it: 'Anima Rurale' },
      { es: 'Visita 25 pueblos', eu: 'Bisitatu 25 herri', en: 'Visit 25 villages', pt: 'Visita 25 aldeias', fr: 'Visite 25 villages', de: 'Besuche 25 Dörfer', it: 'Visita 25 borghi' },
    ),
    makeItem('village_50', 'rutas', 'epic', 'village', m.villagesCount, 50,
      { es: 'Corazón de Aldea', eu: 'Herrixkako Bihotza', en: 'Heart of the Village', pt: 'Coração da Aldeia', fr: 'Cœur de Village', de: 'Dorfherz', it: 'Cuore di Paese' },
      { es: 'Visita 50 pueblos', eu: 'Bisitatu 50 herri', en: 'Visit 50 villages', pt: 'Visita 50 aldeias', fr: 'Visite 50 villages', de: 'Besuche 50 Dörfer', it: 'Visita 50 borghi' },
    ),
    makeItem('village_100', 'rutas', 'legend', 'village', m.villagesCount, 100,
      { es: 'Guardián de los Pueblos', eu: 'Herrien Zaindaria', en: 'Keeper of Villages', pt: 'Guardião das Aldeias', fr: 'Gardien des Villages', de: 'Hüter der Dörfer', it: 'Custode dei Borghi' },
      { es: 'Visita 100 pueblos', eu: 'Bisitatu 100 herri', en: 'Visit 100 villages', pt: 'Visita 100 aldeias', fr: 'Visite 100 villages', de: 'Besuche 100 Dörfer', it: 'Visita 100 borghi' },
    ),
    // Ciudades
    makeItem('city_5', 'rutas', 'common', 'city', m.citiesCount, 5,
      { es: 'Paseante Urbano', eu: 'Hiri Ibiltaria', en: 'City Stroller', pt: 'Passeante Urbano', fr: 'Flâneur Urbain', de: 'Stadtbummel', it: 'Passeggiatore Urbano' },
      { es: 'Visita 5 ciudades', eu: 'Bisitatu 5 hiri', en: 'Visit 5 cities', pt: 'Visita 5 cidades', fr: 'Visite 5 villes', de: 'Besuche 5 Städte', it: 'Visita 5 città' },
    ),
    makeItem('city_25', 'rutas', 'rare', 'city', m.citiesCount, 25,
      { es: 'Urbanita', eu: 'Hiritarra', en: 'City Explorer', pt: 'Urbanita', fr: 'Citadin', de: 'Stadtmensch', it: 'Cittadino' },
      { es: 'Visita 25 ciudades', eu: 'Bisitatu 25 hiri', en: 'Visit 25 cities', pt: 'Visita 25 cidades', fr: 'Visite 25 villes', de: 'Besuche 25 Städte', it: 'Visita 25 città' },
    ),
    makeItem('city_50', 'rutas', 'epic', 'city', m.citiesCount, 50,
      { es: 'Cosmopolita', eu: 'Kosmopolita', en: 'Cosmopolitan', pt: 'Cosmopolita', fr: 'Cosmopolite', de: 'Kosmopolit', it: 'Cosmopolita' },
      { es: 'Visita 50 ciudades', eu: 'Bisitatu 50 hiri', en: 'Visit 50 cities', pt: 'Visita 50 cidades', fr: 'Visite 50 villes', de: 'Besuche 50 Städte', it: 'Visita 50 città' },
    ),
    makeItem('city_100', 'rutas', 'legend', 'city', m.citiesCount, 100,
      { es: 'Dueño del Asfalto', eu: 'Asfaltoaren Jabea', en: 'Master of Skylines', pt: 'Dono do Asfalto', fr: 'Roi du Bitume', de: 'Skyline-Meister', it: 'Re dello Skyline' },
      { es: 'Visita 100 ciudades', eu: 'Bisitatu 100 hiri', en: 'Visit 100 cities', pt: 'Visita 100 cidades', fr: 'Visite 100 villes', de: 'Besuche 100 Städte', it: 'Visita 100 città' },
    ),
    // Naturaleza
    makeItem('nature_5', 'rutas', 'common', 'nature', m.natureCount, 5,
      { es: 'Aire Puro', eu: 'Aire Garbia', en: 'Fresh Air', pt: 'Ar Puro', fr: 'Air Pur', de: 'Frische Luft', it: 'Aria Pura' },
      { es: 'Visita 5 parajes naturales', eu: 'Bisitatu 5 natura-paraje', en: 'Visit 5 nature spots', pt: 'Visita 5 locais naturais', fr: 'Visite 5 sites naturels', de: 'Besuche 5 Naturorte', it: 'Visita 5 luoghi naturali' },
    ),
    makeItem('nature_25', 'rutas', 'rare', 'nature', m.natureCount, 25,
      { es: 'Montañero', eu: 'Mendizalea', en: 'Mountaineer', pt: 'Montanheiro', fr: 'Alpiniste', de: 'Bergsteiger', it: 'Alpinista' },
      { es: 'Visita 25 parajes naturales', eu: 'Bisitatu 25 natura-paraje', en: 'Visit 25 nature spots', pt: 'Visita 25 locais naturais', fr: 'Visite 25 sites naturels', de: 'Besuche 25 Naturorte', it: 'Visita 25 luoghi naturali' },
    ),
    makeItem('nature_50', 'rutas', 'epic', 'nature', m.natureCount, 50,
      { es: 'Guardabosques', eu: 'Basozaina', en: 'Forest Ranger', pt: 'Guarda-Florestal', fr: 'Garde Forestier', de: 'Waldhüter', it: 'Guardaboschi' },
      { es: 'Visita 50 parajes naturales', eu: 'Bisitatu 50 natura-paraje', en: 'Visit 50 nature spots', pt: 'Visita 50 locais naturais', fr: 'Visite 50 sites naturels', de: 'Besuche 50 Naturorte', it: 'Visita 50 luoghi naturali' },
    ),
    makeItem('nature_100', 'rutas', 'legend', 'nature', m.natureCount, 100,
      { es: 'Espíritu Salvaje', eu: 'Izpiritu Basatia', en: 'Wild Spirit', pt: 'Espírito Selvagem', fr: 'Esprit Sauvage', de: 'Wilder Geist', it: 'Spirito Selvaggio' },
      { es: 'Visita 100 parajes naturales', eu: 'Bisitatu 100 natura-paraje', en: 'Visit 100 nature spots', pt: 'Visita 100 locais naturais', fr: 'Visite 100 sites naturels', de: 'Besuche 100 Naturorte', it: 'Visita 100 luoghi naturali' },
    ),
    // Patrimonio
    makeItem('heritage_5', 'rutas', 'common', 'heritage', m.heritageCount, 5,
      { es: 'Buscador de Huellas', eu: 'Aztarna Bilatzailea', en: 'Trace Seeker', pt: 'Caçador de Vestígios', fr: 'Chercheur de Traces', de: 'Spurensucher', it: 'Cercatore di Tracce' },
      { es: 'Visita 5 lugares de patrimonio', eu: 'Bisitatu 5 ondare-leku', en: 'Visit 5 heritage sites', pt: 'Visita 5 locais históricos', fr: 'Visite 5 sites historiques', de: 'Besuche 5 Kulturerbe-Orte', it: 'Visita 5 siti storici' },
    ),
    makeItem('heritage_25', 'rutas', 'rare', 'heritage', m.heritageCount, 25,
      { es: 'Cronista de Piedra', eu: 'Harriaren Kronista', en: 'Stone Chronicler', pt: 'Cronista da Pedra', fr: 'Chroniqueur de Pierre', de: 'Steinchro­nist', it: 'Cronista di Pietra' },
      { es: 'Visita 25 lugares de patrimonio', eu: 'Bisitatu 25 ondare-leku', en: 'Visit 25 heritage sites', pt: 'Visita 25 locais históricos', fr: 'Visite 25 sites historiques', de: 'Besuche 25 Kulturerbe-Orte', it: 'Visita 25 siti storici' },
    ),
    makeItem('heritage_50', 'rutas', 'epic', 'heritage', m.heritageCount, 50,
      { es: 'Guardián de la Historia', eu: 'Historiaren Zaindaria', en: 'Guardian of History', pt: 'Guardião da História', fr: 'Gardien de l’Histoire', de: 'Hüter der Geschichte', it: 'Custode della Storia' },
      { es: 'Visita 50 lugares de patrimonio', eu: 'Bisitatu 50 ondare-leku', en: 'Visit 50 heritage sites', pt: 'Visita 50 locais históricos', fr: 'Visite 50 sites historiques', de: 'Besuche 50 Kulturerbe-Orte', it: 'Visita 50 siti storici' },
    ),
    makeItem('heritage_100', 'rutas', 'legend', 'heritage', m.heritageCount, 100,
      { es: 'Maestro del Patrimonio', eu: 'Ondarearen Maisua', en: 'Heritage Master', pt: 'Mestre do Património', fr: 'Maître du Patrimoine', de: 'Meister des Erbes', it: 'Maestro del Patrimonio' },
      { es: 'Visita 100 lugares de patrimonio', eu: 'Bisitatu 100 ondare-leku', en: 'Visit 100 heritage sites', pt: 'Visita 100 locais históricos', fr: 'Visite 100 sites historiques', de: 'Besuche 100 Kulturerbe-Orte', it: 'Visita 100 siti storici' },
    ),
    // Equilibrio
    makeItem('polivalente', 'rutas', 'rare', 'layers', catsWithOne, 4,
      { es: 'Polivalente', eu: 'Polibalentea', en: 'All-Rounder', pt: 'Polivalente', fr: 'Polyvalent', de: 'Allrounder', it: 'Polivalente' },
      { es: '1 pueblo, 1 ciudad, 1 naturaleza y 1 patrimonio', eu: 'Herri 1, hiri 1, natura 1 eta ondare 1', en: '1 village, 1 city, 1 nature & 1 heritage', pt: '1 aldeia, 1 cidade, 1 natureza e 1 património', fr: '1 village, 1 ville, 1 nature et 1 patrimoine', de: '1 Dorf, 1 Stadt, 1 Natur & 1 Erbe', it: '1 borgo, 1 città, 1 natura e 1 patrimonio' },
    ),
    makeItem('todo_terreno', 'rutas', 'legend', 'layers', minCatCount, 25,
      { es: 'Todo Terreno', eu: 'Lur Ororakoa', en: 'Ultimate All-Terrain', pt: 'Todo-o-Terreno', fr: 'Tout-Terrain', de: 'Alleskönner', it: 'Tutto-Terreno' },
      { es: 'Visita al menos 25 de cada categoría', eu: 'Bisitatu gutxienez 25 kategoria bakoitzetik', en: 'Visit at least 25 of each category', pt: 'Visita pelo menos 25 de cada categoria', fr: 'Visite au moins 25 de chaque catégorie', de: 'Besuche mind. 25 je Kategorie', it: 'Visita almeno 25 per categoria' },
    ),

    // === PÁGINA 5: MUNDO Y COMUNIDAD (15 + 1 solo en EUS) ===
    makeItem('countries_3', 'mundo', 'common', 'flag', m.snapshot.countriesVisited, 3,
      { es: 'Primeras Fronteras', eu: 'Lehen Mugak', en: 'First Borders', pt: 'Primeiras Fronteiras', fr: 'Premières Frontières', de: 'Erste Grenzen', it: 'Primi Confini' },
      { es: 'Visita 3 países distintos', eu: '3 herrialde desberdin bisitatu', en: 'Visit 3 different countries', pt: 'Visita 3 países diferentes', fr: 'Visite 3 pays différents', de: 'Besuche 3 verschiedene Länder', it: 'Visita 3 paesi diversi' },
    ),
    makeItem('countries_8', 'mundo', 'common', 'flag', m.snapshot.countriesVisited, 8,
      { es: 'Mochilero', eu: 'Motxiladuna', en: 'Backpacker', pt: 'Mochileiro', fr: 'Routard', de: 'Backpacker', it: 'Zaino in Spalla' },
      { es: 'Visita 8 países distintos', eu: '8 herrialde desberdin bisitatu', en: 'Visit 8 different countries', pt: 'Visita 8 países diferentes', fr: 'Visite 8 pays différents', de: 'Besuche 8 verschiedene Länder', it: 'Visita 8 paesi diversi' },
    ),
    makeItem('countries_15', 'mundo', 'rare', 'flag', m.snapshot.countriesVisited, 15,
      { es: 'Viajero Incansable', eu: 'Bidaiari Nekaezina', en: 'Tireless Traveler', pt: 'Viajante Incansável', fr: 'Voyageur Infatigable', de: 'Unermüdlicher Reisender', it: 'Viaggiatore Instancabile' },
      { es: 'Visita 15 países distintos', eu: '15 herrialde desberdin bisitatu', en: 'Visit 15 different countries', pt: 'Visita 15 países diferentes', fr: 'Visite 15 pays différents', de: 'Besuche 15 verschiedene Länder', it: 'Visita 15 paesi diversi' },
    ),
    makeItem('countries_25', 'mundo', 'epic', 'award', m.snapshot.countriesVisited, 25,
      { es: 'Nómada', eu: 'Nomada', en: 'Nomad', pt: 'Nómada', fr: 'Nomade', de: 'Nomade', it: 'Nomade' },
      { es: 'Visita 25 países distintos', eu: '25 herrialde desberdin bisitatu', en: 'Visit 25 different countries', pt: 'Visita 25 países diferentes', fr: 'Visite 25 pays différents', de: 'Besuche 25 verschiedene Länder', it: 'Visita 25 paesi diversi' },
    ),
    makeItem('countries_40', 'mundo', 'legend', 'trophy', m.snapshot.countriesVisited, 40,
      { es: 'Ciudadano del Mundo', eu: 'Munduko Hiritarra', en: 'World Citizen', pt: 'Cidadão do Mundo', fr: 'Citoyen du Monde', de: 'Weltbürger', it: 'Cittadino del Mondo' },
      { es: 'Visita 40 países distintos', eu: '40 herrialde desberdin bisitatu', en: 'Visit 40 different countries', pt: 'Visita 40 países diferentes', fr: 'Visite 40 pays différents', de: 'Besuche 40 verschiedene Länder', it: 'Visita 40 paesi diversi' },
    ),
    // 5 Continentes (1 país en cada uno)
    makeItem('cont_europe', 'mundo', 'common', 'globe', continentsDone.has('europe') ? 1 : 0, 1,
      { es: 'Huella en Europa', eu: 'Europan Oinatza', en: 'Footprint in Europe', pt: 'Pegada na Europa', fr: 'Empreinte en Europe', de: 'Fußabdruck Europa', it: 'Impronta in Europa' },
      { es: 'Visita al menos 1 país de Europa', eu: 'Bisitatu Europako herrialde 1', en: 'Visit at least 1 country in Europe', pt: 'Visita 1 país da Europa', fr: 'Visite 1 pays d’Europe', de: 'Besuche 1 Land in Europa', it: 'Visita 1 paese in Europa' },
    ),
    makeItem('cont_africa', 'mundo', 'rare', 'globe', continentsDone.has('africa') ? 1 : 0, 1,
      { es: 'Huella en África', eu: 'Afrikan Oinatza', en: 'Footprint in Africa', pt: 'Pegada em África', fr: 'Empreinte en Afrique', de: 'Fußabdruck Afrika', it: 'Impronta in Africa' },
      { es: 'Visita al menos 1 país de África', eu: 'Bisitatu Afrikako herrialde 1', en: 'Visit at least 1 country in Africa', pt: 'Visita 1 país de África', fr: 'Visite 1 pays d’Afrique', de: 'Besuche 1 Land in Afrika', it: 'Visita 1 paese in Africa' },
    ),
    makeItem('cont_americas', 'mundo', 'rare', 'globe', continentsDone.has('americas') ? 1 : 0, 1,
      { es: 'Huella en América', eu: 'Amerikan Oinatza', en: 'Footprint in Americas', pt: 'Pegada na América', fr: 'Empreinte en Amérique', de: 'Fußabdruck Amerika', it: 'Impronta nelle Americhe' },
      { es: 'Visita al menos 1 país de América', eu: 'Bisitatu Amerikako herrialde 1', en: 'Visit at least 1 country in the Americas', pt: 'Visita 1 país da América', fr: 'Visite 1 pays d’Amérique', de: 'Besuche 1 Land in Amerika', it: 'Visita 1 paese nelle Americhe' },
    ),
    makeItem('cont_asia', 'mundo', 'rare', 'globe', continentsDone.has('asia') ? 1 : 0, 1,
      { es: 'Huella en Asia', eu: 'Asian Oinatza', en: 'Footprint in Asia', pt: 'Pegada na Ásia', fr: 'Empreinte en Asie', de: 'Fußabdruck Asien', it: 'Impronta in Asia' },
      { es: 'Visita al menos 1 país de Asia', eu: 'Bisitatu Asiako herrialde 1', en: 'Visit at least 1 country in Asia', pt: 'Visita 1 país da Ásia', fr: 'Visite 1 pays d’Asie', de: 'Besuche 1 Land in Asien', it: 'Visita 1 paese in Asia' },
    ),
    makeItem('cont_oceania', 'mundo', 'epic', 'globe', continentsDone.has('oceania') ? 1 : 0, 1,
      { es: 'Huella en Oceanía', eu: 'Ozeanian Oinatza', en: 'Footprint in Oceania', pt: 'Pegada na Oceânia', fr: 'Empreinte en Océanie', de: 'Fußabdruck Ozeanien', it: 'Impronta in Oceania' },
      { es: 'Visita al menos 1 país de Oceanía', eu: 'Bisitatu Ozeaniako herrialde 1', en: 'Visit at least 1 country in Oceania', pt: 'Visita 1 país da Oceânia', fr: 'Visite 1 pays d’Océanie', de: 'Besuche 1 Land in Ozeanien', it: 'Visita 1 paese in Oceania' },
    ),
    makeItem('trotamundos_3', 'mundo', 'epic', 'compass', inhabitedContinentsCount, 3,
      { es: 'Trotamundos', eu: 'Mundubirazalea', en: 'Globetrotter', pt: 'Trotamundos', fr: 'Globe-Trotter', de: 'Weltenbummler', it: 'Giramondo' },
      { es: 'Visita 3 continentes distintos', eu: 'Bisitatu 3 kontinente desberdin', en: 'Visit 3 different continents', pt: 'Visita 3 continentes diferentes', fr: 'Visite 3 continents différents', de: 'Besuche 3 Kontinente', it: 'Visita 3 continenti diversi' },
    ),
    makeItem('estrellas_5', 'mundo', 'legend', 'trophy', inhabitedContinentsCount, 5,
      { es: '5 Estrellas del Globo', eu: 'Munduko 5 Izarrak', en: '5 Globe Stars', pt: '5 Estrelas do Globo', fr: '5 Étoiles du Globe', de: '5 Welt-Sterne', it: '5 Stelle del Globo' },
      { es: 'Pisa los 5 continentes habitados', eu: 'Zapaldu 5 kontinenteak', en: 'Set foot on all 5 inhabited continents', pt: 'Pisa os 5 continentes habitados', fr: 'Foule les 5 continents habités', de: 'Betritt alle 5 Kontinente', it: 'Visita tutti i 5 continenti abitati' },
    ),
    // Seguidores
    makeItem('follow_5', 'mundo', 'common', 'users', m.followedCount, 5,
      { es: 'Compañero de Ruta', eu: 'Bidailaguna', en: 'Travel Buddy', pt: 'Companheiro de Rota', fr: 'Compagnon de Route', de: 'Reisebegleiter', it: 'Compagno di Viaggio' },
      { es: 'Sigue a 5 exploradores', eu: 'Jarraitu 5 esploratzaile', en: 'Follow 5 explorers', pt: 'Segue 5 exploradores', fr: 'Suis 5 explorateurs', de: 'Folge 5 Entdeckern', it: 'Segui 5 esploratori' },
    ),
    makeItem('follow_25', 'mundo', 'rare', 'users', m.followedCount, 25,
      { es: 'Embajador', eu: 'Enbaxadorea', en: 'Ambassador', pt: 'Embaixador', fr: 'Ambassadeur', de: 'Botschafter', it: 'Ambasciatore' },
      { es: 'Sigue a 25 exploradores', eu: 'Jarraitu 25 esploratzaile', en: 'Follow 25 explorers', pt: 'Segue 25 exploradores', fr: 'Suis 25 explorateurs', de: 'Folge 25 Entdeckern', it: 'Segui 25 esploratori' },
    ),
    makeItem('follow_50', 'mundo', 'epic', 'users', m.followedCount, 50,
      { es: 'Red de Exploradores', eu: 'Esploratzaile Sarea', en: 'Explorer Network', pt: 'Rede de Exploradores', fr: 'Réseau d’Explorateurs', de: 'Entdecker-Netz', it: 'Rete di Esploratori' },
      { es: 'Sigue a 50 exploradores', eu: 'Jarraitu 50 esploratzaile', en: 'Follow 50 explorers', pt: 'Segue 50 exploradores', fr: 'Suis 50 explorateurs', de: 'Folge 50 Entdeckern', it: 'Segui 50 esploratori' },
    ),
  ];

  if (m.lang === 'eu') {
    list.push(
      makeItem('eh_zazpi', 'mundo', 'legend', 'ikurrina', m.ehCount, 7,
        { es: 'Euskal Herria 7/7', eu: 'Euskal Herria 7/7', en: 'Euskal Herria 7/7', pt: 'Euskal Herria 7/7', fr: 'Euskal Herria 7/7', de: 'Euskal Herria 7/7', it: 'Euskal Herria 7/7' },
        { es: 'Completa los 7 territorios de Euskal Herria', eu: 'Osatu Euskal Herriko 7 lurraldeak', en: 'Complete all 7 Basque territories', pt: 'Completa os 7 territórios', fr: 'Complète les 7 territoires', de: 'Alle 7 Gebiete abschließen', it: 'Completa i 7 territori' },
      ),
    );
  }

  return list;
}