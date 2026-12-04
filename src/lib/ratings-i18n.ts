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
        es: 'Paisaje',
        eu: 'Paisaia',
        en: 'Scenery',
        fr: 'Paysage',
        de: 'Landschaft',
        it: 'Paesaggio',
        pt: 'Paisagem',
      },
      tooltip: {
        es: 'Espectacularidad visual, magnitud y belleza natural del entorno.',
        eu: 'Ikusgarritasun bisuala eta ingurunearen edertasun naturala.',
        en: 'Visual spectacularity, scale, and natural beauty of the environment.',
        fr: 'Spectacularité visuelle, ampleur et beauté naturelle du cadre.',
        de: 'Visuelle Spektakularität, Größe und natürliche Schönheit der Umgebung.',
        it: 'Spettacolarità visiva, ampiezza e bellezza naturale dell\'ambiente.',
        pt: 'Espetacularidade visual, grandeza e beleza natural da envolvente.',
      },
    },
    c2: {
      name: {
        es: 'Accesibilidad',
        eu: 'Irisgarritasuna',
        en: 'Accessibility',
        fr: 'Accessibilité',
        de: 'Erreichbarkeit',
        it: 'Accessibilità',
        pt: 'Acessibilidade',
      },
      tooltip: {
        es: 'Facilidad de acceso físico. 5★ = acceso llano o en coche; 1★ = sendero técnico exigente de montaña.',
        eu: 'Irisgarritasun fisikoa. 5★ = sarbide erraza edo autoz; 1★ = mendiko bide tekniko eta zorrotza.',
        en: 'Ease of physical access. 5★ = flat walk or by car; 1★ = demanding technical mountain trail.',
        fr: 'Facilité d\'accès physique. 5★ = accès plat ou en voiture ; 1★ = sentier de montagne technique et exigeant.',
        de: 'Leichtigkeit des physischen Zugangs. 5★ = flacher Weg oder mit dem Auto; 1★ = anspruchsvoller technischer Bergpfad.',
        it: 'Facilità di accesso fisico. 5★ = percorso pianeggiante o in auto; 1★ = sentiero di montagna tecnico e impegnativo.',
        pt: 'Facilidade de acesso físico. 5★ = acesso plano ou de carro; 1★ = trilho de montanha técnico e exigente.',
      },
    },
    c3: {
      name: {
        es: 'Masificación',
        eu: 'Masifikazioa',
        en: 'Crowding',
        fr: 'Affluence',
        de: 'Überfüllung',
        it: 'Affollamento',
        pt: 'Sobrelotação',
      },
      tooltip: {
        es: 'Preservación del entorno. 5★ = salvaje, virgen y en soledad; 1★ = masificación y colas de visitantes.',
        eu: 'Ingurunearen kontserbazioa. 5★ = basatia, birjina eta bakardadean; 1★ = masifikazioa eta jende-ilarak.',
        en: 'Preservation of the setting. 5★ = wild, untouched and peaceful; 1★ = overcrowded with visitor queues.',
        fr: 'Préservation du cadre. 5★ = sauvage, intact et paisible ; 1★ = surpeuplé avec des files d\'attente.',
        de: 'Erhaltung der Umgebung. 5★ = wild, unberührt und friedlich; 1★ = überlaufen mit Besucherstaus.',
        it: 'Conservazione dell\'ambiente. 5★ = selvaggio, intatto e tranquillo; 1★ = sovraffollato con code di visitatori.',
        pt: 'Preservação do espaço. 5★ = selvagem, virgem e tranquilo; 1★ = sobrelotado e com filas de visitantes.',
      },
    },
  } as CategoryCriteria,

  village: {
    c1: {
      name: {
        es: 'Fotogenia',
        eu: 'Fotogenia',
        en: 'Charm',
        fr: 'Charme',
        de: 'Charme',
        it: 'Fascino',
        pt: 'Fotogenia',
      },
      tooltip: {
        es: 'Rincones de postal, fachadas tradicionales y armonía estética del conjunto.',
        eu: 'Postalezko txokoak, fatxada tradizionalak eta multzoaren harmonia estetikoa.',
        en: 'Picture-postcard corners, traditional facades, and overall aesthetic harmony.',
        fr: 'Coins de carte postale, façades traditionnelles et harmonie esthétique d\'ensemble.',
        de: 'Postkartenwinkel, traditionelle Fassaden und ästhetische Gesamtharmonie.',
        it: 'Angoli da cartolina, facciate tradizionali e armonia estetica generale.',
        pt: 'Recantos de postal, fachadas tradicionais e harmonia estética do conjunto.',
      },
    },
    c2: {
      name: {
        es: 'Masificación turística',
        eu: 'Masifikazio turistikoa',
        en: 'Tourist crowding',
        fr: 'Affluence touristique',
        de: 'Touristenüberfüllung',
        it: 'Affollamento turistico',
        pt: 'Sobrelotação turística',
      },
      tooltip: {
        es: '¿Pueblo tranquilo o masificado de turismo? 5★ = paz, sosiego y paseo relajado sin agobios; 1★ = saturado de turistas, colas y autobuses.',
        eu: 'Herri lasaia da ala masifikazio turistikoak jota dago? 5★ = bakea, patxada eta ibilaldi lasaia; 1★ = turismoz gainezka, ilarak eta autobusak.',
        en: 'Peaceful village or overrun by tourists? 5★ = calm, relaxing stroll; 1★ = overcrowded with tour buses and queues.',
        fr: 'Village paisible ou envahi par les touristes ? 5★ = balade calme et reposante ; 1★ = saturé de touristes, files et bus.',
        de: 'Ruhiges Dorf oder von Touristen überlaufen? 5★ = ruhiger, entspannter Spaziergang; 1★ = überlaufen mit Touristenbussen und Schlangen.',
        it: 'Borgo tranquillo o invaso dai turisti? 5★ = passeggiata calma e rilassante; 1★ = sovraffollato di pullman turistici e code.',
        pt: 'Aldeia tranquila ou invadida por turistas? 5★ = paz, sossego e passeio relaxado sem confusão; 1★ = saturada de turistas, filas e autocarros.',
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
        es: 'Ambiente acogedor, plazas con vida, tradición y gastronomía típica de calidad.',
        eu: 'Giro atsegina, enparantza biziak, tradizioa eta kalitatezko bertako gastronomia.',
        en: 'Welcoming atmosphere, lively town squares, living traditions, and authentic regional food.',
        fr: 'Ambiance accueillante, places vivantes, traditions vivantes et gastronomie locale de qualité.',
        de: 'Einladende Atmosphäre, lebendige Plätze, Traditionen und authentische regionale Küche.',
        it: 'Atmosfera accogliente, piazze vivaci, tradizioni vive e gastronomia locale autentica.',
        pt: 'Ambiente acolhedor, praças com vida, tradição e gastronomia típica de qualidade.',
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
        es: 'Belleza visual: arquitectura, perspectivas de sus calles y miradores urbanos.',
        eu: 'Edertasun bisuala: arkitektura, kaleen ikuspegiak eta hiriko begiratokiak.',
        en: 'Visual beauty: architecture, urban perspectives, and city viewpoints.',
        fr: 'Beauté visuelle : architecture, perspectives de rues et points de vue urbains.',
        de: 'Visuelle Schönheit: Architektur, Straßenperspektiven und städtische Aussichtspunkte.',
        it: 'Bellezza visiva: architettura, prospettive stradali e punti panoramici cittadini.',
        pt: 'Beleza visual: arquitetura, perspetivas das ruas e miradouros urbanos.',
      },
    },
    c2: {
      name: {
        es: 'Comodidad urbana',
        eu: 'Erosotasun urbanoa',
        en: 'Walkability',
        fr: 'Marchabilité',
        de: 'Begehbarkeit',
        it: 'Percorribilità',
        pt: 'Comodidade urbana',
      },
      tooltip: {
        es: 'Facilidad para recorrerla a pie de forma agradable, fluida y sin agobios de tráfico.',
        eu: 'Oinez erraz, atsegin eta auto-ilararik edo estutasunik gabe ibiltzeko aukera.',
        en: 'Ease of exploring on foot, pedestrian areas, and smooth mobility without traffic stress.',
        fr: 'Facilité de parcours à pied, zones piétonnes et mobilité fluide sans stress de circulation.',
        de: 'Leichtigkeit der Erkundung zu Fuß, Fußgängerzonen und fließende Mobilität ohne Verkehrsstress.',
        it: 'Facilità di esplorazione a piedi, aree pedonali e mobilità scorrevole senza stress del traffico.',
        pt: 'Facilidade para percorrer a pé de forma agradável, fluida e sem stress de trânsito.',
      },
    },
    c3: {
      name: {
        es: 'Cultura y ambiente',
        eu: 'Kultura eta giroa',
        en: 'Culture & Vibe',
        fr: 'Culture & Ambiance',
        de: 'Kultur & Atmosphäre',
        it: 'Cultura e Atmosfera',
        pt: 'Cultura e ambiente',
      },
      tooltip: {
        es: 'Oferta de museos, monumentos, historia viva, ocio callejero y vida de terrazas.',
        eu: 'Museoak, monumentuak, historia bizia, kaleko aisialdia eta terrazetako giroa.',
        en: 'Museums, monuments, living history, vibrant street life, and cafe terrace culture.',
        fr: 'Musées, monuments, histoire vivante, vie de rue animée et culture des terrasses de cafés.',
        de: 'Museen, Monumente, lebendige Geschichte, lebendiges Straßenleben und Café-Terrassen-Kultur.',
        it: 'Musei, monumenti, storia viva, vita di strada vibrante e cultura delle terrazze dei caffè.',
        pt: 'Oferta de museus, monumentos, história viva, animação de rua e vida de esplanadas.',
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
        es: 'Impacto visual, encuadres y espectacularidad del monumento y su enclave.',
        eu: 'Ikusgarritasun bisuala, enkoadraketak eta monumentuaren nahiz ingurunearen edertasuna.',
        en: 'Visual impact, framing, and splendour of the monument and its setting.',
        fr: 'Impact visuel, cadrages et splendeur du monument et de son cadre.',
        de: 'Visuelle Wirkung, Bildausschnitte und Pracht des Monuments und seiner Lage.',
        it: 'Impatto visivo, inquadrature e spettacolarità del monumento e del suo contesto.',
        pt: 'Impacto visual, enquadramentos e espetacularidade do monumento e do seu cenário.',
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
        es: 'Importancia histórica, conservación y autenticidad del monumento o yacimiento.',
        eu: 'Garrantzi historikoa, kontserbazio-egoera eta monumentuaren edo aztarnategiaren benetakotasuna.',
        en: 'Historical significance, preservation, and authenticity of the monument or site.',
        fr: 'Importance historique, état de conservation et authenticité du monument ou site.',
        de: 'Historische Bedeutung, Erhaltungszustand und Authentizität der Stätte.',
        it: 'Importanza storica, stato di conservazione e autenticità del monumento o sito.',
        pt: 'Importância histórica, conservação e autenticidade do monumento ou sítio.',
      },
    },
    c3: {
      name: {
        es: 'Tranquilidad',
        eu: 'Lasaitasuna',
        en: 'Peacefulness',
        fr: 'Tranquillité',
        de: 'Ruhe',
        it: 'Tranquillità',
        pt: 'Tranquilidade',
      },
      tooltip: {
        es: '¿Visita en calma o hordas de turistas? 5★ = paz y recorrido sin colas; 1★ = grupos masivos, colas y saturación.',
        eu: 'Bisita lasaia ala turista-saldoak? 5★ = bakea eta ilararik gabe; 1★ = talde handiak, ilarak eta jendetza.',
        en: 'Calm visit or tourist crowds? 5★ = peaceful, no queues; 1★ = tour buses, long queues, and overcrowding.',
        fr: 'Visite paisible ou foules de touristes ? 5★ = calme et sans files ; 1★ = groupes massifs, files et saturation.',
        de: 'Ruhiger Besuch oder Touristenmassen? 5★ = ruhig und ohne Schlangen; 1★ = große Gruppen, Schlangen und Gedränge.',
        it: 'Visita tranquilla o folle di turisti? 5★ = pace e zero code; 1★ = gruppi numerosi, code e sovraffollamento.',
        pt: 'Visita calma ou multidões? 5★ = paz e visita sem filas; 1★ = grupos massivos, filas e saturação.',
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