import type { LangCode } from './types';

export type ModerationReportType = 'photo' | 'tip' | 'spot';
export type ModerationReportStatus = 'pending' | 'resolved';
export interface ModerationReport {
  id: string;
  type: ModerationReportType;
  status: ModerationReportStatus;
  reason: string;
  reporterComment: string | null;
  targetId: string;
  imageUrl: string | null;
  spotName: string;
  author: string;
  tipText: string | null;
  createdAt: string;
}

const KEY = 'ezetu_moderation_reports';
const BANNED_KEY = 'ezetu_banned_users';

function makeId(): string {
  return `rep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function seedReports(): ModerationReport[] {
  return [
    {
      id: 'rep_sample_photo_ai',
      type: 'photo',
      status: 'pending',
      reason: 'ai_generated',
      reporterComment: null,
      targetId: 's101',
      imageUrl: 'https://images.pexels.com/photos/29809979/pexels-photo-29809979.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
      spotName: 'Gaztelugatxe',
      author: '@usuario_fake',
      tipText: null,
      createdAt: '2026-11-09T10:24:00.000Z',
    },
    {
      id: 'rep_sample_tip_spam',
      type: 'tip',
      status: 'pending',
      reason: 'spam',
      reporterComment: null,
      targetId: 'tip_tre_cime_spam',
      imageUrl: null,
      spotName: 'Tre Cime',
      author: '@criptoboy',
      tipText: 'Visita mi web de cryptos www.spam.com',
      createdAt: '2026-11-10T18:03:00.000Z',
    },
  ];
}

export function loadReports(): ModerationReport[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedReports();
    const arr = JSON.parse(raw) as ModerationReport[];
    return Array.isArray(arr) ? arr : seedReports();
  } catch {
    return seedReports();
  }
}

export function persistReports(reports: ModerationReport[]) {
  try { localStorage.setItem(KEY, JSON.stringify(reports)); } catch { /* ignore */ }
}

export function loadBannedUsers(): string[] {
  try {
    const raw = localStorage.getItem(BANNED_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function persistBannedUsers(names: string[]) {
  try { localStorage.setItem(BANNED_KEY, JSON.stringify(names)); } catch { /* ignore */ }
}

export function newReportId(): string {
  return makeId();
}

export function isUserBanned(name: string, banned: string[]): boolean {
  if (!name) return false;
  const n = name.replace(/^@/, '').toLowerCase();
  return banned.some((b) => b.replace(/^@/, '').toLowerCase() === n);
}

export const REASON_LABELS: Record<LangCode, Record<string, string>> = {
  ES: {
    ai_generated: 'Imagen generada con IA',
    fake_place: 'Lugar falso o inventado',
    wrong_place: 'Lugar incorrecto',
    people_selfie: 'Personas o selfie',
    plagiarism: 'Plagio',
    spam: 'Spam o publicidad',
    abuse: 'Abuso o insultos',
    false_info: 'Información falsa',
    wrong_location: 'Ubicación o pin incorrecto en el mapa',
    broad_area: 'Zona demasiado amplia (parque, comarca)',
    wrong_category: 'Categoría incorrecta (ciudad, pueblo, etc.)',
    fake_closed: 'Lugar inexistente o permanentemente cerrado',
  },
  EUS: {
    ai_generated: 'AIaren bidez sortutako irudia',
    fake_place: 'Leku faltsua edo asmatua',
    wrong_place: 'Okerreko lekua',
    people_selfie: 'Pertsonak edo selfie',
    plagiarism: 'Plagioa',
    spam: 'Spam edo publizitatea',
    abuse: 'Gaztigatzea edo irainak',
    false_info: 'Informazio faltsua',
    wrong_location: 'Kokapen edo pin okerra mapan',
    broad_area: 'Eremu zabalegia (parkea, eskualdea)',
    wrong_category: 'Kategoria okerra (hiria, herria...)',
    fake_closed: 'Leku ez-erreala edo betiko itxia',
  },
  EN: {
    ai_generated: 'AI-generated image',
    fake_place: 'Fake or invented place',
    wrong_place: 'Wrong place',
    people_selfie: 'People or selfie',
    plagiarism: 'Plagiarism',
    spam: 'Spam or advertising',
    abuse: 'Abuse or insults',
    false_info: 'False information',
    wrong_location: 'Wrong map pin location',
    broad_area: 'Too broad area (entire park or region)',
    wrong_category: 'Incorrect category',
    fake_closed: 'Non-existent or permanently closed place',
  },
  PT: {
    ai_generated: 'Imagem gerada por IA',
    fake_place: 'Local falso ou inventado',
    wrong_place: 'Local incorreto',
    people_selfie: 'Pessoas ou selfie',
    plagiarism: 'Plágio',
    spam: 'Spam ou publicidade',
    abuse: 'Abuso ou insultos',
    false_info: 'Informação falsa',
    wrong_location: 'Localização ou pin incorreto no mapa',
    broad_area: 'Área demasiado ampla (parque, região)',
    wrong_category: 'Categoria incorreta',
    fake_closed: 'Local inexistente ou encerrado permanentemente',
  },
  FR: {
    ai_generated: 'Image générée par IA',
    fake_place: 'Lieu faux ou inventé',
    wrong_place: 'Lieu incorrect',
    people_selfie: 'Personnes ou selfie',
    plagiarism: 'Plagiat',
    spam: 'Spam ou publicité',
    abuse: 'Abus ou insultes',
    false_info: 'Fausse information',
    wrong_location: 'Emplacement ou marqueur incorrect sur la carte',
    broad_area: 'Zone trop large (parc, région)',
    wrong_category: 'Catégorie incorrecte (ville, village, etc.)',
    fake_closed: 'Lieu inexistant ou définitivement fermé',
  },
  DE: {
    ai_generated: 'KI-generiertes Bild',
    fake_place: 'Falscher oder erfundener Ort',
    wrong_place: 'Falscher Ort',
    people_selfie: 'Personen oder Selfie',
    plagiarism: 'Plagiat',
    spam: 'Spam oder Werbung',
    abuse: 'Missbrauch oder Beleidigungen',
    false_info: 'Falsche Information',
    wrong_location: 'Falscher Standort oder Pin auf der Karte',
    broad_area: 'Zu großes Gebiet (Park, Region)',
    wrong_category: 'Falsche Kategorie (Stadt, Dorf usw.)',
    fake_closed: 'Nicht existierender oder dauerhaft geschlossener Ort',
  },
  IT: {
    ai_generated: 'Immagine generata con IA',
    fake_place: 'Luogo falso o inventato',
    wrong_place: 'Luogo errato',
    people_selfie: 'Persone o selfie',
    plagiarism: 'Plagio',
    spam: 'Spam o pubblicità',
    abuse: 'Abusi o insulti',
    false_info: 'Informazioni false',
    wrong_location: 'Posizione o pin errato sulla mappa',
    broad_area: 'Zona troppo ampia (parco, regione)',
    wrong_category: 'Categoria errata (città, borgo, ecc.)',
    fake_closed: 'Luogo inesistente o chiuso definitivamente',
  },
};

export const MOD_PANEL_STRINGS = {
  title: {
    es: 'Panel de Moderación',
    eu: 'Moderatzaile Panela',
    en: 'Moderation Panel',
    pt: 'Painel de Moderação',
    fr: 'Panneau de Modération',
    de: 'Moderationsbereich',
    it: 'Pannello di Moderazione',
  },
  tabPhotos: {
    es: 'Fotos denunciadas',
    eu: 'Salatutako argazkiak',
    en: 'Reported Photos',
    pt: 'Fotos denunciadas',
    fr: 'Photos signalées',
    de: 'Gemeldete Fotos',
    it: 'Foto segnalate',
  },
  tabSpots: {
    es: 'Lugares denunciados',
    eu: 'Salatutako lekuak',
    en: 'Reported Spots',
    pt: 'Locais denunciados',
    fr: 'Lieux signalés',
    de: 'Gemeldete Orte',
    it: 'Luoghi segnalati',
  },
  tabTips: {
    es: 'Consejos denunciados',
    eu: 'Salatutako aholkuak',
    en: 'Reported Tips',
    pt: 'Dicas denunciadas',
    fr: 'Conseils signalés',
    de: 'Gemeldete Tipps',
    it: 'Consigli segnalati',
  },
  empty: {
    es: 'Todo limpio. No hay denuncias pendientes de revisión.',
    eu: 'Dena garbi. Ez dago berrikusteko salaketarik.',
    en: 'All clear. No pending reports to review.',
    pt: 'Tudo limpo. Não há denúncias pendentes de revisão.',
    fr: 'Tout est propre. Aucun signalement en attente.',
    de: 'Alles sauber. Keine offenen Meldungen vorhanden.',
    it: 'Tutto pulito. Nessuna segnalazione in attesa.',
  },
  deleteBtn: {
    es: 'Borrar contenido',
    eu: 'Ezabatu',
    en: 'Delete content',
    pt: 'Apagar conteúdo',
    fr: 'Supprimer le contenu',
    de: 'Inhalt löschen',
    it: 'Elimina contenuto',
  },
  banBtn: {
    es: 'Bloquear usuario',
    eu: 'Blokeatu erabiltzailea',
    en: 'Ban user',
    pt: 'Bloquear utilizador',
    fr: "Bloquer l'utilisateur",
    de: 'Nutzer sperren',
    it: 'Blocca utente',
  },
  dismissBtn: {
    es: 'Descartar',
    eu: 'Baztertu',
    en: 'Dismiss',
    pt: 'Descartar',
    fr: 'Ignorer',
    de: 'Verwerfen',
    it: 'Ignora',
  },
  by: { es: 'Autor', eu: 'Egilea', en: 'Author', pt: 'Autor', fr: 'Auteur', de: 'Autor', it: 'Autore' },
  spot: { es: 'Lugar', eu: 'Lekua', en: 'Spot', pt: 'Local', fr: 'Lieu', de: 'Ort', it: 'Luogo' },
  comment: {
    es: 'Comentario del denunciante',
    eu: 'Salatzailearen iruzkina',
    en: "Reporter's comment",
    pt: 'Comentário do denunciante',
    fr: 'Commentaire du signalement',
    de: 'Kommentar des Meldenden',
    it: 'Commento della segnalazione',
  },
  role: {
    es: 'Rol de prueba',
    eu: 'Froga-rola',
    en: 'Test Role',
    pt: 'Função de teste',
    fr: 'Rôle de test',
    de: 'Testrolle',
    it: 'Ruolo di prova',
  },
  roleUser: {
    es: 'Usuario normal',
    eu: 'Erabiltzaile arrunta',
    en: 'Standard User',
    pt: 'Utilizador normal',
    fr: 'Utilisateur normal',
    de: 'Standardnutzer',
    it: 'Utente standard',
  },
  roleAdmin: {
    es: 'Administrador',
    eu: 'Administratzailea',
    en: 'Administrator',
    pt: 'Administrador',
    fr: 'Administrateur',
    de: 'Administrator',
    it: 'Amministratore',
  },
  moderationPanel: {
    es: 'Panel de Moderación',
    eu: 'Moderatzaile Panela',
    en: 'Moderation Panel',
    pt: 'Painel de Moderação',
    fr: 'Panneau de Modération',
    de: 'Moderationsbereich',
    it: 'Pannello di Moderazione',
  },
  deletedToast: {
    es: 'Contenido eliminado y denuncia resuelta',
    eu: 'Edukia ezabatua eta salaketa ebaztua',
    en: 'Content deleted and report resolved',
    pt: 'Conteúdo eliminado e denúncia resolvida',
    fr: 'Contenu supprimé et signalement résolu',
    de: 'Inhalt gelöscht und Meldung erledigt',
    it: 'Contenuto eliminato e segnalazione risolta',
  },
  bannedToast: {
    es: 'Usuario bloqueado y denuncia resuelta',
    eu: 'Erabiltzailea blokeatua eta salaketa ebaztua',
    en: 'User banned and report resolved',
    pt: 'Utilizador bloqueado e denúncia resolvida',
    fr: 'Utilisateur bloqué et signalement résolu',
    de: 'Nutzer gesperrt und Meldung erledigt',
    it: 'Utente bloccato e segnalazione risolta',
  },
  dismissedToast: {
    es: 'Denuncia descartada',
    eu: 'Salaketa baztertua',
    en: 'Report dismissed',
    pt: 'Denúncia descartada',
    fr: 'Signalement ignoré',
    de: 'Meldung verworfen',
    it: 'Segnalazione ignorata',
  },
} as const;

export function modStrings(lang: LangCode) {
  const map: Record<LangCode, string> = {
    EUS: 'eu',
    ES: 'es',
    EN: 'en',
    PT: 'pt',
    FR: 'fr',
    DE: 'de',
    IT: 'it',
  };
  const key = map[lang] ?? 'es';
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(MOD_PANEL_STRINGS)) {
    out[k] = (v as Record<string, string>)[key];
  }
  return out;
}
