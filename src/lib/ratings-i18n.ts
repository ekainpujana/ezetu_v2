import type { LangCode, Category } from './types';

type LangKey = 'es' | 'eu' | 'en' | 'fr' | 'de' | 'it' | 'pt';

const LANG_MAP: Record<LangCode, LangKey> = {
  EUS: 'eu',
  ES: 'es',
  EN: 'en',
  FR: 'fr',
  DE: 'de',
  IT: 'it',
  PT: 'pt',
};

export interface CriterionText {
  name: Record<LangKey, string>;
  tooltip: Record<LangKey, string>;
}

export interface CategoryCriteria {
  c1: CriterionText;
  c2: CriterionText;
  c3: CriterionText;
}

type GeneralQuestionByCategory = Record<Category, Record<LangKey, string>>;

export const RATINGS_I18N = {
  generalTitle: {
    es: 'Valoración general del lugar',
    eu: 'Lekuaren balorazio orokorra',
    en: 'Overall rating',
    fr: 'Note globale',
    de: 'Gesamtbewertung',
    it: 'Valutazione complessiva',
    pt: 'Avaliação geral do local',
  } as Record<LangKey, string>,

  generalQuestion: {
    nature: {
      es: '¿Cuál es tu valoración de este paisaje natural?',
      eu: 'Zein da paisaia natural honi ematen diozun balorazioa?',
      en: 'What is your overall rating of this natural landscape?',
      fr: 'Quelle est votre note globale pour ce paysage naturel ?',
      de: 'Wie ist Ihre Gesamtbewertung dieser Naturlandschaft?',
      it: 'Qual è la tua valutazione complessiva di questo paesaggio naturale?',
      pt: 'Qual é a tua avaliação desta paisagem natural?',
    } as Record<LangKey, string>,
    village: {
      es: '¿Cuál es tu valoración de este pueblo como destino?',
      eu: 'Zein da herri honi ematen diozun balorazioa?',
      en: 'What is your overall rating of this village?',
      fr: 'Quelle est votre note globale pour ce village ?',
      de: 'Wie ist Ihre Gesamtbewertung dieses Dorfes?',
      it: 'Qual è la tua valutazione complessiva di questo borgo?',
      pt: 'Qual é a tua avaliação desta aldeia como destino?',
    } as Record<LangKey, string>,
    city: {
      es: '¿Cuál es tu valoración de esta ciudad como destino?',
      eu: 'Zein da hiri honi ematen diozun balorazioa?',
      en: 'What is your overall rating of this city?',
      fr: 'Quelle est votre note globale pour cette ville ?',
      de: 'Wie ist Ihre Gesamtbewertung dieser Stadt?',
      it: 'Qual è la tua valutazione complessiva di questa città?',
      pt: 'Qual é a tua avaliação desta cidade como destino?',
    } as Record<LangKey, string>,
    heritage: {
      es: '¿Cuál es tu valoración de este lugar histórico?',
      eu: 'Zein da ondare-leku honi ematen diozun balorazioa?',
      en: 'What is your overall rating of this heritage site?',
      fr: 'Quelle est votre note globale pour ce site historique ?',
      de: 'Wie ist Ihre Gesamtbewertung dieser historischen Stätte?',
      it: 'Qual è la tua valutazione complessiva di questo sito storico?',
      pt: 'Qual é a tua avaliação deste local histórico?',
    } as Record<LangKey, string>,
  } as GeneralQuestionByCategory,

  nature: {
    c1: {
      name: {
        es: 'Fotogenia',
        eu: 'Fotogenia',
        en: 'Photogenic',
        fr: 'Photogénie',
        de: 'Fotogenität',
        it: 'Fotogenia',
        pt: 'Fotogenia',
      },
      tooltip: {
        es: 'Espectacularidad del paisaje, luz y potencial fotográfico del entorno.',
        eu: 'Paisaiaren ikusgarritasuna, argia eta argazkiak ateratzeko duen erakargarritasuna.',
        en: 'Scenic beauty, light, and photographic potential of the surroundings.',
        fr: 'Beauté spectaculaire du paysage, lumière et potentiel photographique du lieu.',
        de: 'Spektakuläre Landschaft, Licht und fotografisches Potenzial der Umgebung.',
        it: 'Spettacolarità del paesaggio, luce e potenziale fotografico del contesto.',
        pt: 'Espetacularidade da paisagem, luz e potencial fotográfico da envolvente.',
      },
    },
    c2: {
      name: {
        es: 'Pureza y calma',
        eu: 'Lasaitasuna eta kontserbazioa',
        en: 'Purity & Calm',
        fr: 'Pureté & Calme',
        de: 'Naturbelassenheit & Ruhe',
        it: 'Purezza e Calma',
        pt: 'Pureza e Calma',
      },
      tooltip: {
        es: 'Estado salvaje, conservación y tranquilidad (5★ = virgen y en paz; 1★ = degradado o saturado).',
        eu: 'Ingurunearen egoera basatia, zaintza eta lasaitasuna (5★ = ukitu gabea eta lasaia; 1★ = hondatua edo jendez gainezka).',
        en: 'Wildness, preservation, and peace (5★ = untouched and calm; 1★ = degraded or overcrowded).',
        fr: 'État sauvage, préservation et tranquillité (5★ = intact et paisible ; 1★ = dégradé ou saturé).',
        de: 'Wildheit, Erhaltungszustand und Ruhe (5★ = unberührt und friedlich; 1★ = beeinträchtigt oder überlaufen).',
        it: 'Stato selvaggio, conservazione e tranquillità (5★ = intatto e in pace; 1★ = degradato o saturo).',
        pt: 'Estado selvagem, conservação e tranquilidade (5★ = virgem e em paz; 1★ = degradado ou sobrelotado).',
      },
    },
    c3: {
      name: {
        es: 'Singularidad',
        eu: 'Berezitasuna',
        en: 'Uniqueness',
        fr: 'Singularité',
        de: 'Einzigartigkeit',
        it: 'Singolarità',
        pt: 'Singularidade',
      },
      tooltip: {
        es: '¿Es un paisaje único e irrepetible en el mundo o un rincón bonito más?',
        eu: 'Munduan bakarra eta errepikaezina den paisaia da, ala beste txoko polit bat besterik ez?',
        en: 'Is it a truly unique, one-of-a-kind landscape in the world, or just another pretty spot?',
        fr: 'Est-ce un paysage unique et irremplaçable au monde, ou juste un joli coin parmi d\'autres ?',
        de: 'Ist es eine weltweit einzigartige, unvergleichliche Landschaft oder einfach ein weiterer schöner Ort?',
        it: 'È un paesaggio unico e irripetibile al mondo o solo un altro bel posto?',
        pt: 'É uma paisagem única e irrepetível no mundo ou apenas mais um recanto bonito?',
      },
    },
  } as CategoryCriteria,

  village: {
    c1: {
      name: {
        es: 'Fotogenia',
        eu: 'Fotogenia',
        en: 'Photogenic',
        fr: 'Photogénie',
        de: 'Fotogenität',
        it: 'Fotogenia',
        pt: 'Fotogenia',
      },
      tooltip: {
        es: 'Rincones de postal, fachadas tradicionales y calles con encanto.',
        eu: 'Postalezko txokoak, fatxada tradizionalak eta xarmadun kaleak.',
        en: 'Picture-postcard corners, traditional facades, and charming streets.',
        fr: 'Coins de carte postale, façades traditionnelles et rues pleines de charme.',
        de: 'Postkartenwinkel, traditionelle Fassaden und charmante Gassen.',
        it: 'Angoli da cartolina, facciate tradizionali e stradine piene di fascino.',
        pt: 'Recantos de postal, fachadas tradicionais e ruas com encanto.',
      },
    },
    c2: {
      name: {
        es: 'Autenticidad',
        eu: 'Benetakotasuna',
        en: 'Authenticity',
        fr: 'Authenticité',
        de: 'Authentizität',
        it: 'Autenticità',
        pt: 'Autenticidade',
      },
      tooltip: {
        es: '¿Conserva su esencia real y sosiego, o parece un decorado saturado de turismo?',
        eu: 'Berezko izaera eta patxada gordetzen ditu, ala turismoz gainezka dagoen dekoratu bat dirudi?',
        en: 'Does it keep its real essence and calm, or feel like an overcrowded tourist stage?',
        fr: 'Garde-t-il son essence réelle et sa quiétude, ou ressemble-t-il à un décor saturé de tourisme ?',
        de: 'Bewahrt es sein echtes Wesen und seine Ruhe, oder wirkt es wie eine überlaufene Touristenkulisse?',
        it: 'Conserva la sua vera essenza e quiete, o sembra un set saturo di turismo?',
        pt: 'Conserva a sua essência real e sossego, ou parece um cenário saturado de turismo?',
      },
    },
    c3: {
      name: {
        es: 'Vida local',
        eu: 'Tokiko bizitza',
        en: 'Local life',
        fr: 'Vie locale',
        de: 'Lokales Leben',
        it: 'Vita locale',
        pt: 'Vida local',
      },
      tooltip: {
        es: 'Ambiente acogedor, plazas con vida, gastronomía y entorno.',
        eu: 'Giro atsegina, plaza biziak, gastronomia eta ingurunea.',
        en: 'Welcoming atmosphere, lively squares, local food, and surroundings.',
        fr: 'Ambiance chaleureuse, places animées, gastronomie et cadre environnant.',
        de: 'Einladende Atmosphäre, belebte Plätze, Gastronomie und Umgebung.',
        it: 'Atmosfera accogliente, piazze vive, gastronomia e contesto.',
        pt: 'Ambiente acolhedor, praças com vida, gastronomia e envolvente.',
      },
    },
  } as CategoryCriteria,

  city: {
    c1: {
      name: {
        es: 'Fotogenia',
        eu: 'Fotogenia',
        en: 'Photogenic',
        fr: 'Photogénie',
        de: 'Fotogenität',
        it: 'Fotogenia',
        pt: 'Fotogenia',
      },
      tooltip: {
        es: 'Belleza visual: arquitectura, perspectivas de calles y miradores urbanos.',
        eu: 'Ikusmen-edertasuna: arkitektura, kaleen ikuspegiak eta hiriko begiratokiak.',
        en: 'Visual beauty: architecture, street perspectives, and urban viewpoints.',
        fr: 'Beauté visuelle : architecture, perspectives des rues et belvédères urbains.',
        de: 'Visuelle Schönheit: Architektur, Straßenperspektiven und städtische Aussichtspunkte.',
        it: 'Bellezza visiva: architettura, prospettive delle strade e belvedere urbani.',
        pt: 'Beleza visual: arquitetura, perspetivas das ruas e miradouros urbanos.',
      },
    },
    c2: {
      name: {
        es: 'Cultura e historia',
        eu: 'Kultura eta historia',
        en: 'Culture & History',
        fr: 'Culture & Histoire',
        de: 'Kultur & Geschichte',
        it: 'Cultura e Storia',
        pt: 'Cultura e História',
      },
      tooltip: {
        es: 'Monumentos, museos, patrimonio y rincones icónicos.',
        eu: 'Monumentuak, museoak, ondarea eta txoko ikonikoak.',
        en: 'Monuments, museums, heritage, and iconic landmarks.',
        fr: 'Monuments, musées, patrimoine et lieux emblématiques.',
        de: 'Monumente, Museen, Kulturerbe und ikonische Orte.',
        it: 'Monumenti, musei, patrimonio e luoghi iconici.',
        pt: 'Monumentos, museus, património e recantos icónicos.',
      },
    },
    c3: {
      name: {
        es: 'Ambiente sin agobios',
        eu: 'Giroa jendetzarik gabe',
        en: 'Uncrowded atmosphere',
        fr: 'Ambiance sans foule',
        de: 'Atmosphäre ohne Gedränge',
        it: 'Atmosfera senza folla',
        pt: 'Ambiente sem multidões',
      },
      tooltip: {
        es: 'Calles con vida, terrazas y gastronomía para pasear a gusto sin colas ni turismo asfixiante (5★ = buen ambiente y calma; 1★ = saturada).',
        eu: 'Kale biziak, terrazak eta gastronomia gustura paseatzeko, ilararik eta turismo itogarririk gabe (5★ = giro ona eta lasaia; 1★ = jendez gainezka).',
        en: 'Lively streets, cafes, and food scene to enjoy without queues or suffocating crowds (5★ = great vibe and calm; 1★ = overcrowded).',
        fr: 'Rues animées, terrasses et gastronomie pour flâner sans files d\'attente ni surtourisme (5★ = belle ambiance et calme ; 1★ = saturée).',
        de: 'Lebendige Straßen, Terrassen und Gastronomie zum Genießen ohne Warteschlangen oder Massentourismus (5★ = gute Stimmung und entspannt; 1★ = überlaufen).',
        it: 'Strade vive, locali e gastronomia da godersi senza code né turismo soffocante (5★ = bella atmosfera e calma; 1★ = satura).',
        pt: 'Ruas com vida, esplanadas e gastronomia para passear à vontade sem filas nem turismo asfixiante (5★ = bom ambiente e calma; 1★ = sobrelotada).',
      },
    },
  } as CategoryCriteria,

  heritage: {
    c1: {
      name: {
        es: 'Fotogenia',
        eu: 'Fotogenia',
        en: 'Photogenic',
        fr: 'Photogénie',
        de: 'Fotogenität',
        it: 'Fotogenia',
        pt: 'Fotogenia',
      },
      tooltip: {
        es: 'Impacto visual del monumento o yacimiento, encuadres y estética.',
        eu: 'Monumentuaren edo aztarnategiaren indar bisuala, ikuspuntuak eta estetika.',
        en: 'Visual impact of the monument or site, framing, and aesthetics.',
        fr: 'Impact visuel du monument ou du site, cadrages et esthétique.',
        de: 'Visuelle Wirkung des Monuments oder der Stätte, Perspektiven und Ästhetik.',
        it: 'Impatto visivo del monumento o sito, inquadrature ed estetica.',
        pt: 'Impacto visual do monumento ou sítio, enquadramentos e estética.',
      },
    },
    c2: {
      name: {
        es: 'Valor histórico',
        eu: 'Balio historikoa',
        en: 'Historical value',
        fr: 'Valeur historique',
        de: 'Historischer Wert',
        it: 'Valore storico',
        pt: 'Valor histórico',
      },
      tooltip: {
        es: 'Importancia cultural, autenticidad y estado de conservación.',
        eu: 'Garrantzi kulturala, benetakotasuna eta kontserbazio-egoera.',
        en: 'Cultural significance, authenticity, and state of preservation.',
        fr: 'Importance culturelle, authenticité et état de conservation.',
        de: 'Kulturelle Bedeutung, Authentizität und Erhaltungszustand.',
        it: 'Importanza culturale, autenticità e stato di conservazione.',
        pt: 'Importância cultural, autenticidade e estado de conservação.',
      },
    },
    c3: {
      name: {
        es: 'Enclave y magia',
        eu: 'Ingurunea eta xarma',
        en: 'Setting & Magic',
        fr: 'Cadre & Magie',
        de: 'Lage & Zauber',
        it: 'Contesto e Magia',
        pt: 'Cenário e Magia',
      },
      tooltip: {
        es: 'Espectacularidad del lugar donde está construido y atmósfera de la visita.',
        eu: 'Eraikita dagoen lekuaren ikusgarritasuna eta bisitak sortzen duen giro berezia.',
        en: 'Spectacularity of where it is built and the atmosphere of the visit.',
        fr: 'Spectacularité du lieu où il est bâti et atmosphère de la visite.',
        de: 'Spektakuläre Lage des Bauwerks und besondere Atmosphäre des Besuchs.',
        it: 'Spettacolarità del luogo in cui sorge e atmosfera della visita.',
        pt: 'Espetacularidade do local onde foi construído e atmosfera da visita.',
      },
    },
  } as CategoryCriteria,
} as const;

export function langKey(lang: LangCode): LangKey {
  return LANG_MAP[lang] ?? 'en';
}

export function criterionName(category: Category, index: 0 | 1 | 2, lang: LangCode): string {
  const key = `c${index + 1}` as 'c1' | 'c2' | 'c3';
  const cat = RATINGS_I18N[category] ?? RATINGS_I18N.nature;
  return cat[key].name[langKey(lang)] ?? cat[key].name.es;
}

export function criterionTooltip(category: Category, index: 0 | 1 | 2, lang: LangCode): string {
  const key = `c${index + 1}` as 'c1' | 'c2' | 'c3';
  const cat = RATINGS_I18N[category] ?? RATINGS_I18N.nature;
  return cat[key].tooltip[langKey(lang)] ?? cat[key].tooltip.es;
}

export function generalTitle(lang: LangCode): string {
  return RATINGS_I18N.generalTitle[langKey(lang)] ?? RATINGS_I18N.generalTitle.es;
}

export function generalQuestion(category: Category, lang: LangCode): string {
  const cat = RATINGS_I18N.generalQuestion[category] ?? RATINGS_I18N.generalQuestion.nature;
  return cat[langKey(lang)] ?? cat.es;
}

export type CriterionIndex = 0 | 1 | 2;