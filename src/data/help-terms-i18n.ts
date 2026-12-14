import type { LangCode } from '@/lib/types';

export interface FaqItem {
  q: string;
  a: string;
}

export interface HelpTab {
  id: string;
  label: string;
  faqs: FaqItem[];
}

export interface HelpContent {
  title: string;
  subtitle: string;
  tabs: HelpTab[];
  contactText: string;
  contactButton: string;
}

export interface TermPoint {
  title: string;
  text: string;
}

export interface TermBlock {
  title: string;
  points: TermPoint[];
}

export interface TermsContent {
  title: string;
  subtitle: string;
  blocks: TermBlock[];
  contactText: string;
}

type Lang = LangCode;

/* ───────────── HELP CONTENT ───────────── */

const helpEUS: HelpContent = {
  title: 'Laguntza eta euskarria',
  subtitle: 'Ezetuzen laguntza zentroa',
  tabs: [
    {
      id: 'foto',
      label: 'Argazkigintza eta benetakotasuna',
      faqs: [
        {
          q: 'Zein argazki mota igo ditzaket Ezetuzera?',
          a: 'Zuk zeuk ateratako bidaia, paisaia, natura, arkitektura edo txoko berezien benetako argazkiak. Guztiz debekatuta daude Adimen Artifizialak sortutako irudiak, internetetik deskargatutakoak eta irudi-bankuetakoak. Era berean, ez dira onartzen selfieak, erretratuak edo lehen planoan posatzen ari diren pertsonak (ez aurrez ezta bizkarrez ere); protagonista lekua bera izan behar da beti (atzealdean saihestezina den jende txikia bakarrik onartzen da).',
        },
        {
          q: 'Sakelako telefonoarekin ateratako argazkiak onartzen dira?',
          a: 'Bai, noski. Ezetuzen begirada, argia eta unearen benetakotasuna baloratzen ditugu, ez kameraren prezioa. Bai kamera profesionalekin bai mugikorrekin egindako argazkiak ongi etorriak dira, betiere kalitate eta zorroztasun onekoak badira.',
        },
        {
          q: 'Baimenduta al dago argazkiak editatzea (Lightroom, Photoshop)?',
          a: 'Bai. Errebelatze digitaleko ohiko doikuntzak onartzen dira (argia, kontrastea, kolorea, zuri-balantzea edo birkoadraketa). Onartzen ez dena lekuaren errealitatea aldatzea da, elementu garrantzitsuak gehituz edo kenduz (mendiak, eraikinak edo zeru faltsuak), ezta IAren bidezko betegarri sortzailerik erabiltzea ere.',
        },
        {
          q: 'Zergatik ezin dira argazkiak eskuineko botoiarekin deskargatu?',
          a: 'Gure argazkilari komunitatearen lana eta egile-eskubideak babesteko. Zuzeneko deskarga desgaitzeak irudien baimenik gabeko erabilera edo kopia masiboa saihesten laguntzen du.',
        },
      ],
    },
    {
      id: 'mapa',
      label: 'Lekuak eta kartografia',
      faqs: [
        {
          q: 'Nola aukeratzen dira helmuga bakoitzeko azaleko argazkiak?',
          a: 'Leku bakoitzaren azala eguneratu egiten da txokoaren benetako irudikapen bisualik onena erakusteko, komunitateak leku horretan hobekien baloratutako argazkiei lehentasuna emanez.',
        },
        {
          q: 'Zer gertatzen da leku bat bi lurralderen arteko mugan badago?',
          a: 'Mugarri geografiko jakin batzuk, hala nola Tre Cime di Lavaredo (Dolomitetan, Belluno eta Bolzano artean) edo Everest mendia (Nepal eta Txina banatzen dituena), ofizialki bi lurraldeetakoak dira. Ezetuzen modu partekatuan lotuta daude eta justizia osoz agertzen dira mugaren bi aldeetako sailkapenetan.',
        },
        {
          q: 'Zergatik biltzen ditu mapak lekuak zenbaki dinamikoetan?',
          a: 'Ezetuzek taldekatze kartografiko adimenduneko sistema bat du: mapa urrun dagoenean, gertuko puntuak zenbaki-burbuiletan biltzen dira pantaila garbi mantentzeko. Zooma hurbiltzean, zirkulua leunki zabaltzen da eta banakako txokoak erakusten ditu.',
        },
        {
          q: 'Zertarako balio du "Joan nahi dut" zerrendak?',
          a: 'Zure bidaia-nahien zerrenda pertsonala da. Galerietan edo mapan aurkitzen dituzun txokoak gordetzeko aukera ematen dizu, beti eskura izateko eta zure hurrengo ibilbideak eta irteerak planifikatzeko.',
        },
      ],
    },
    {
      id: 'rankings',
      label: 'Balorazioak eta sailkapenak',
      faqs: [
        {
          q: 'Nola kalkulatzen da helmuga baten nota ofiziala Sailkapenetan?',
          a: 'Helmuga ezagutzen eta puntuatzen duten erabiltzaileen benetako balorazioetatik abiatuta kalkulatzen da, 100 puntuko eskalan. Sistemak balorazio orokorra kategoria bakoitzeko irizpide espezifikoekin konbinatzen du, eta iritzi kopurua zein noten sendotasuna haztatzen ditu, sailkapenek komunitatearen adostasun bidezko eta fidagarria isla dezaten.',
        },
        {
          q: 'Zer esan nahi dute Fotogenia, Lasaitasuna eta kontserbazioa, Benetakotasuna eta antzeko barrek?',
          a: 'Kategoria bakoitzari (natura, herriak, hiriak eta ondarea) egokitutako neurgailu praktikoak dira: begiratu batean erakusten dizute zer potentzial bisual duen leku batek (Fotogenia), nolakoa den haren Lasaitasuna eta kontserbazioa, Benetakotasuna, Balio historikoa edo Giroa jendetzarik gabe, bertaratu aurretik zer espero jakin dezazun.',
        },
        {
          q: 'Nola funtzionatzen du galeriako "Joerak" algoritmoak?',
          a: 'Joeren atalak azkenaldian interes handiena pizten ari diren argazkiak eta lekuak nabarmentzen ditu (botoak, interakzioak eta azken jarduerak konbinatuz). Horrela, ekarpen berriek benetako ikusgarritasuna dute.',
        },
      ],
    },
    {
      id: 'comunidad',
      label: 'Pasaportea eta komunitatea',
      faqs: [
        {
          q: 'Nola funtzionatzen du Hileko eta Urteko Argazkiaren lehiaketak?',
          a: 'Hilero, komunitateak hobekien baloratutako argazkiek Hileko Argazkiaren aitortza lortzeko lehiatzen dute. Irudi horiek Ezetuzen Urteko Argazkiaren saria lortzeko hautagai izango den aukeraketaren parte izatera pasatzen dira.',
        },
        {
          q: 'Nola irabazten dira esperientzia puntuak eta zer abantaila ditu mailaz igotzeak?',
          a: 'Esperientzia-puntuak irabazten dituzu aktiboki parte hartzean: benetako argazkiak igotzen, leku berriak proposatzen, balorazioak osatzen eta komunitatearen aitortzak jasotzen. Mailaz igotzeak zure bidaiari-pasaportea eboluzionarazten du eta intsigniak desblokeatzen ditu.',
        },
        {
          q: 'Nola salatu argazki faltsu bat, IA bidez sortua edo desegokia?',
          a: 'IA bidez sortutako, lapurtutako edo arauak betetzen ez dituen irudiren bat ikusten baduzu, argazkiaren bertako salaketa-botoitik salatu dezakezu zuzenean, edo mezu bat idatziz info@ezetuz.com helbidera, esteka edo lekuaren izena adieraziz.',
        },
      ],
    },
  ],
  contactText: 'Ez duzu bilatzen ari zarena aurkitzen? Gure taldea hemen dago edozein zalantza tekniko, iradokizun edo arazorekin laguntzeko.',
  contactButton: 'Harremanetan jarri: info@ezetuz.com',
};

const helpES: HelpContent = {
  title: 'Ayuda y soporte',
  subtitle: 'Centro de ayuda de Ezetuz',
  tabs: [
    {
      id: 'foto',
      label: 'Fotografía y autenticidad',
      faqs: [
        {
          q: '¿Qué tipo de fotos puedo subir a Ezetuz?',
          a: 'Fotografías reales de viajes, paisajes, naturaleza, arquitectura o rincones especiales tomadas por ti mismo. No están permitidas imágenes generadas por Inteligencia Artificial, fotos descargadas de internet ni material de bancos de imágenes. Tampoco se admiten selfies, retratos ni personas posando en primer plano (ni de frente ni de espaldas): el protagonista debe ser siempre el lugar, aceptando únicamente transeúntes pequeños al fondo cuando resulte inevitable.',
        },
        {
          q: '¿Se permiten fotos tomadas con el teléfono móvil?',
          a: 'Sí, por supuesto. En Ezetuz valoramos la mirada, la luz y la autenticidad del momento, no el precio de la cámara. Tanto fotografías tomadas con cámara profesional como con smartphone son bienvenidas siempre que tengan buena calidad y nitidez.',
        },
        {
          q: '¿Está permitido editar las fotos (Lightroom, Photoshop)?',
          a: 'Sí. Se permiten los ajustes habituales de revelado fotográfico (luz, contraste, color, balance de blancos o reencuadre). Lo que no está permitido es alterar la realidad del lugar añadiendo o eliminando elementos significativos (como montañas, edificios o cielos falsos) ni utilizar herramientas de relleno generativo con IA.',
        },
        {
          q: '¿Por qué no se pueden descargar las fotos con el botón derecho?',
          a: 'Para proteger el trabajo y los derechos de autor de nuestra comunidad de fotógrafos. Desactivar la descarga directa ayuda a evitar el uso no autorizado o la copia masiva de imágenes sin permiso de su creador.',
        },
      ],
    },
    {
      id: 'mapa',
      label: 'Lugares y cartografía',
      faqs: [
        {
          q: '¿Cómo se eligen las fotos de portada de cada destino?',
          a: 'La portada de cada lugar se actualiza para mostrar la mejor representación visual real del rincón, dando prioridad a las fotografías mejor valoradas por la comunidad en ese destino.',
        },
        {
          q: '¿Qué pasa si un lugar está en la frontera entre dos territorios?',
          a: 'Hitos geográficos concretos como las Tre Cime di Lavaredo (en los Dolomitas, justo en la frontera entre las provincias de Belluno y Bolzano) o el Monte Everest (cuya cima divide Nepal y China) pertenecen oficialmente a ambos territorios. En Ezetuz están vinculados de forma compartida y aparecen con total justicia en los rankings de ambos lados de la frontera.',
        },
        {
          q: '¿Por qué el mapa agrupa los lugares en números dinámicos?',
          a: 'Ezetuz incorpora un sistema de agrupación cartográfica inteligente: cuando el mapa está alejado, los puntos cercanos se condensan en burbujas numéricas para mantener la pantalla limpia y no saturar de chinchetas. Al hacer clic sobre cualquier número o acercar el zoom, el círculo se expande suavemente y despliega los rincones individuales.',
        },
        {
          q: '¿Para qué sirve la lista "Quiero ir" (Joan nahi dut)?',
          a: 'Es tu lista personal de deseos viajeros. Te permite guardar los rincones que descubres en la galería o en el mapa para tenerlos siempre a mano y planificar tus próximas rutas y escapadas fotográficas.',
        },
      ],
    },
    {
      id: 'rankings',
      label: 'Valoraciones y rankings',
      faqs: [
        {
          q: '¿Cómo se calcula la nota oficial de un destino en los Rankings?',
          a: 'Se calcula en una escala sobre 100 puntos a partir de las valoraciones reales de los usuarios que conocen y puntúan el destino. El sistema combina la valoración general con los criterios específicos de cada categoría y pondera el número de opiniones y la consistencia de las notas para que los rankings reflejen un consenso justo y fiable de la comunidad.',
        },
        {
          q: '¿Qué significan las barritas de Fotogenia, Pureza y calma, Autenticidad, etc.?',
          a: 'Son métricas prácticas adaptadas a cada categoría (naturaleza, pueblos, ciudades y patrimonio) pensadas para viajeros y fotógrafos: te muestran de un vistazo qué potencial visual ofrece un lugar (Fotogenia) junto a otros criterios clave como Pureza y calma, Autenticidad, Ambiente sin agobios o Valor histórico para que sepas qué esperar antes de ir.',
        },
        {
          q: '¿Cómo funciona el algoritmo de "Tendencias" en la galería?',
          a: 'La sección de Tendencias destaca las fotografías y lugares que están despertando mayor interés recientemente (combinando votos, interacciones y actividad reciente). De este modo, las nuevas aportaciones tienen visibilidad real y el escaparate se mantiene vivo.',
        },
      ],
    },
    {
      id: 'comunidad',
      label: 'Pasaporte y comunidad',
      faqs: [
        {
          q: '¿Cómo funciona el concurso de la Foto del Mes y del Año?',
          a: 'Cada mes, las fotografías más valoradas por la comunidad compiten por el reconocimiento a la Foto del Mes. Las imágenes destacadas mensualmente pasan a formar parte de la selección que optará al galardón anual de Foto del Año en Ezetuz.',
        },
        {
          q: '¿Cómo se ganan puntos de experiencia y qué ventajas tiene subir de nivel?',
          a: 'Ganas puntos de experiencia al participar activamente: subiendo fotografías reales, aportando nuevos lugares, completando valoraciones y recibiendo reconocimientos de la comunidad. Subir de nivel hace evolucionar tu Pasaporte de viajero, desbloquea insignias y refleja tu trayectoria como explorador dentro de Ezetuz.',
        },
        {
          q: '¿Cómo denuncio una foto falsa, generada por IA o inapropiada?',
          a: 'Si detectas una imagen generada por IA, robada de otro autor o que incumple las normas de la comunidad, puedes reportarla directamente desde la opción de denuncia de la propia fotografía o escribiéndonos a info@ezetuz.com indicando el enlace o el nombre del lugar.',
        },
      ],
    },
  ],
  contactText: '¿No encuentras lo que buscas? Nuestro equipo está aquí para ayudarte con cualquier duda técnica, sugerencia o incidencia.',
  contactButton: 'Contactar: info@ezetuz.com',
};

const helpEN: HelpContent = {
  title: 'Help & Support',
  subtitle: 'Ezetuz Help Center',
  tabs: [
    {
      id: 'foto',
      label: 'Photography & authenticity',
      faqs: [
        {
          q: 'What kind of photos can I upload to Ezetuz?',
          a: 'Real photographs of travels, landscapes, nature, architecture or special spots taken by you. AI-generated images, photos downloaded from the internet or stock-image material are strictly prohibited. Selfies, portraits, and people posing in the foreground (front or from behind) are also not allowed: the place itself must always be the subject, with only small distant passersby accepted when unavoidable.',
        },
        {
          q: 'Are photos taken with a mobile phone allowed?',
          a: 'Yes, of course. At Ezetuz we value the eye, the light and the authenticity of the moment, not the price of the camera. Both professional-camera and smartphone photos are welcome, as long as they have good quality and sharpness.',
        },
        {
          q: 'Is editing photos allowed (Lightroom, Photoshop)?',
          a: 'Yes. Common digital-developing adjustments are permitted (light, contrast, color, white balance or reframing). What is not allowed is altering the reality of the place by adding or removing significant elements (such as mountains, buildings or fake skies), nor using generative-AI fill tools.',
        },
        {
          q: 'Why can\'t photos be downloaded with the right-click button?',
          a: 'To protect the work and copyright of our community of photographers. Disabling direct download helps prevent unauthorized use or mass copying of images without the creator\'s permission.',
        },
      ],
    },
    {
      id: 'mapa',
      label: 'Places & cartography',
      faqs: [
        {
          q: 'How are cover photos chosen for each destination?',
          a: 'The cover of each place is updated to show the best real visual representation of the spot, giving priority to the highest-rated photographs by the community for that destination.',
        },
        {
          q: 'What happens if a place is on the border between two territories?',
          a: 'Specific geographical landmarks such as the Tre Cime di Lavaredo (in the Dolomites, right on the border between the provinces of Belluno and Bolzano) or Mount Everest (whose summit divides Nepal and China) officially belong to both territories. In Ezetuz they are linked in a shared way and appear with full fairness in the rankings on both sides of the border.',
        },
        {
          q: 'Why does the map group places into dynamic numbers?',
          a: 'Ezetuz has an intelligent cartographic clustering system: when the map is zoomed out, nearby points condense into numbered bubbles to keep the screen clean and avoid cluttering it with pins. When you click on any number or zoom in, the circle smoothly expands and reveals the individual spots.',
        },
        {
          q: 'What is the "Want to go" list for?',
          a: 'It is your personal travel wish list. It lets you save the spots you discover in the gallery or on the map so you always have them at hand and can plan your next routes and photographic getaways.',
        },
      ],
    },
    {
      id: 'rankings',
      label: 'Ratings & rankings',
      faqs: [
        {
          q: 'How is the official score of a destination calculated in the Rankings?',
          a: 'It is calculated on a 100-point scale (/ 100) from the real ratings of users who know and score the destination. The system combines the overall rating with each category\'s specific criteria and weighs the number of opinions and score consistency so that rankings reflect a fair and reliable community consensus.',
        },
        {
          q: 'What do the Photogenic, Purity & Calm, Authenticity and similar bars mean?',
          a: 'They are practical metrics tailored to each category (nature, villages, cities, and heritage) for travelers and photographers: they show you at a glance the visual potential of a place (Photogenic) alongside key aspects like Purity & Calm, Authenticity, Uncrowded atmosphere, or Historical value so you know what to expect before you go.',
        },
        {
          q: 'How does the "Trending" algorithm work in the gallery?',
          a: 'The Trending section highlights the photographs and places that are generating the most interest recently (combining votes, interactions and recent activity). This way, new contributions get real visibility and the showcase stays alive.',
        },
      ],
    },
    {
      id: 'comunidad',
      label: 'Passport & community',
      faqs: [
        {
          q: 'How does the Photo of the Month and Photo of the Year contest work?',
          a: 'Each month, the highest-rated photographs by the community compete for the Photo of the Month recognition. The images highlighted monthly become part of the selection that will compete for the annual Photo of the Year award in Ezetuz.',
        },
        {
          q: 'How do you earn experience points and what are the advantages of leveling up?',
          a: 'You earn experience points by participating actively: uploading real photographs, contributing new places, completing ratings and receiving community recognitions. Leveling up evolves your traveler Passport, unlocks badges and reflects your track record as an explorer within Ezetuz.',
        },
        {
          q: 'How do I report a fake, AI-generated or inappropriate photo?',
          a: 'If you spot an AI-generated, stolen or rule-breaking image, you can report it directly from the report button on the photo itself, or by writing to us at info@ezetuz.com indicating the link or the name of the place.',
        },
      ],
    },
  ],
  contactText: 'Can\'t find what you\'re looking for? Our team is here to help you with any technical question, suggestion or issue.',
  contactButton: 'Contact us: info@ezetuz.com',
};

const helpFR: HelpContent = {
  title: 'Aide et support',
  subtitle: "Centre d'aide d'Ezetuz",
  tabs: [
    {
      id: 'foto',
      label: 'Photographie et authenticité',
      faqs: [
        {
          q: 'Quel type de photos puis-je téléverser sur Ezetuz ?',
          a: 'De vraies photographies de voyages, de paysages, de nature, d\'architecture ou de coins spéciaux prises par vous-même. Les images générées par intelligence artificielle, les photos téléchargées depuis internet ou le matériel de banques d\'images sont strictement interdits. Les selfies, portraits et personnes posant au premier plan (de face comme de dos) ne sont pas non plus acceptés : le lieu doit toujours rester le sujet principal.',
        },
        {
          q: 'Les photos prises avec un téléphone mobile sont-elles acceptées ?',
          a: 'Oui, bien sûr. Sur Ezetuz, nous valorisons le regard, la lumière et l\'authenticité du moment, pas le prix de l\'appareil. Les photos prises avec un appareil professionnel ou un smartphone sont les bienvenues, à condition qu\'elles soient de bonne qualité et nettes.',
        },
        {
          q: 'L\'édition des photos est-elle autorisée (Lightroom, Photoshop) ?',
          a: 'Oui. Les ajustements habituels de développement numérique sont autorisés (lumière, contraste, couleur, balance des blancs ou recadrage). Ce qui n\'est pas autorisé, c\'est modifier la réalité du lieu en ajoutant ou en supprimant des éléments significatifs (comme des montagnes, des bâtiments ou des faux ciels), ni utiliser des outils de remplissage génératif par IA.',
        },
        {
          q: 'Pourquoi ne peut-on pas télécharger les photos avec le clic droit ?',
          a: 'Pour protéger le travail et les droits d\'auteur de notre communauté de photographes. Désactiver le téléchargement direct aide à prévenir l\'utilisation non autorisée ou la copie massive d\'images sans l\'autorisation de leur créateur.',
        },
      ],
    },
    {
      id: 'mapa',
      label: 'Lieux et cartographie',
      faqs: [
        {
          q: 'Comment sont choisies les photos de couverture de chaque destination ?',
          a: 'La couverture de chaque lieu est mise à jour pour montrer la meilleure représentation visuelle réelle du coin, en donnant la priorité aux photographies les mieux notées par la communauté pour cette destination.',
        },
        {
          q: 'Que se passe-t-il si un lieu se trouve à la frontière entre deux territoires ?',
          a: 'Des repères géographiques précis comme les Tre Cime di Lavaredo (dans les Dolomites, juste à la frontière entre les provinces de Belluno et Bolzano) ou le mont Everest (dont le sommet sépare le Népal et la Chine) appartiennent officiellement aux deux territoires. Sur Ezetuz, ils sont liés de manière partagée et apparaissent avec une totale équité dans les classements des deux côtés de la frontière.',
        },
        {
          q: 'Pourquoi la carte regroupe-t-elle les lieux en nombres dynamiques ?',
          a: 'Ezetuz dispose d\'un système de regroupement cartographique intelligent : lorsque la carte est dézoomée, les points proches se condensent en bulles numérotées pour garder l\'écran propre et éviter la saturation de marqueurs. Quand vous cliquez sur un nombre ou zoomez, le cercle s\'agrandit en douceur et révèle les lieux individuels.',
        },
        {
          q: 'À quoi sert la liste « Envie d\'y aller » ?',
          a: 'C\'est votre liste personnelle de souhaits de voyage. Elle vous permet d\'enregistrer les coins que vous découvrez dans la galerie ou sur la carte pour les avoir toujours à portée de main et planifier vos prochains itinéraires et escapades photographiques.',
        },
      ],
    },
    {
      id: 'rankings',
      label: 'Évaluations et classements',
      faqs: [
        {
          q: 'Comment est calculée la note officielle d\'une destination dans les Classements ?',
          a: 'Elle est calculée sur une échelle sur 100 points (/ 100) à partir des évaluations réelles des utilisateurs qui connaissent et notent la destination. Le système combine la note globale avec les critères propres à chaque catégorie et pondère le nombre d\'avis ainsi que la cohérence des notes afin que les classements reflètent un consensus juste et fiable.',
        },
        {
          q: 'Que signifient les barres de Photogénie, Pureté & Calme, Authenticité, etc. ?',
          a: 'Ce sont des métriques pratiques adaptées à chaque catégorie (nature, villages, villes et patrimoine) pour les voyageurs et photographes : elles vous montrent d\'un coup d\'œil le potentiel visuel d\'un lieu (Photogénie) ainsi que d\'autres aspects clés comme Pureté & Calme, Authenticité, Ambiance sans foule ou Valeur historique afin que vous sachiez à quoi vous attendre avant d\'y aller.',
        },
        {
          q: 'Comment fonctionne l\'algorithme « Tendances » dans la galerie ?',
          a: 'La section Tendances met en avant les photographies et les lieux qui suscitent le plus d\'intérêt récemment (en combinant votes, interactions et activité récente). Ainsi, les nouvelles contributions bénéficient d\'une visibilité réelle et la vitrine reste vivante.',
        },
      ],
    },
    {
      id: 'comunidad',
      label: 'Passeport et communauté',
      faqs: [
        {
          q: 'Comment fonctionne le concours Photo du Mois et Photo de l\'Année ?',
          a: 'Chaque mois, les photographies les mieux notées par la communauté concourent pour la reconnaissance de Photo du Mois. Les images mises en avant chaque mois font partie de la sélection qui concourra pour le prix annuel de Photo de l\'Année sur Ezetuz.',
        },
        {
          q: 'Comment gagne-t-on des points d\'expérience et quels sont les avantages de monter de niveau ?',
          a: 'Vous gagnez des points d\'expérience en participant activement : en téléversant de vraies photographies, en proposant de nouveaux lieux, en complétant des évaluations et en recevant des reconnaissances de la communauté. Monter de niveau fait évoluer votre Passeport de voyageur, débloque des badges et reflète votre parcours en tant qu\'explorateur sur Ezetuz.',
        },
        {
          q: 'Comment signaler une fausse photo, générée par IA ou inappropriée ?',
          a: 'Si vous repérez une image générée par IA, volée ou qui enfreint les règles de la communauté, vous pouvez la signaler directement depuis le bouton de signalement de la photo elle-même, ou en nous écrivant à info@ezetuz.com en indiquant le lien ou le nom du lieu.',
        },
      ],
    },
  ],
  contactText: 'Vous ne trouvez pas ce que vous cherchez ? Notre équipe est là pour vous aider avec toute question technique, suggestion ou incident.',
  contactButton: 'Nous contacter : info@ezetuz.com',
};

const helpIT: HelpContent = {
  title: 'Aiuto e supporto',
  subtitle: 'Centro assistenza di Ezetuz',
  tabs: [
    {
      id: 'foto',
      label: 'Fotografia e autenticità',
      faqs: [
        {
          q: 'Che tipo di foto posso caricare su Ezetuz?',
          a: 'Fotografie reali di viaggi, paesaggi, natura, architettura o angoli speciali scattate da te. Le immagini generate da intelligenza artificiale, le foto scaricate da internet o materiale di banche immagini sono rigorosamente proibite. Non sono inoltre ammessi selfie, ritratti o persone in posa in primo piano (né di fronte né di spalle): il protagonista deve essere sempre il luogo stesso.',
        },
        {
          q: 'Le foto scattate con il telefono cellulare sono accettate?',
          a: 'Sì, certo. Su Ezetuz valorizziamo lo sguardo, la luce e l\'autenticità del momento, non il prezzo della fotocamera. Sia le foto scattate con fotocamere professionali sia con smartphone sono benvenute, purché siano di buona qualità e nitide.',
        },
        {
          q: 'È permesso modificare le foto (Lightroom, Photoshop)?',
          a: 'Sì. Sono permessi gli abituali aggiustamenti di sviluppo digitale (luce, contrasto, colore, bilanciamento del bianco o ricomposizione). Non è permesso alterare la realtà del luogo aggiungendo o rimuovendo elementi significativi (come montagne, edifici o cieli falsi), né utilizzare strumenti di riempimento generativo con IA.',
        },
        {
          q: 'Perché non si possono scaricare le foto con il tasto destro?',
          a: 'Per proteggere il lavoro e i diritti d\'autore della nostra community di fotografi. Disattivare il download diretto aiuta a prevenire l\'uso non autorizzato o la copia massiva di immagini senza il permesso del creatore.',
        },
      ],
    },
    {
      id: 'mapa',
      label: 'Luoghi e cartografia',
      faqs: [
        {
          q: 'Come vengono scelte le foto di copertina di ogni destinazione?',
          a: 'La copertina di ogni luogo viene aggiornata per mostrare la migliore rappresentazione visiva reale dell\'angolo, dando priorità alle fotografie meglio valutate dalla community per quella destinazione.',
        },
        {
          q: 'Cosa succede se un luogo si trova al confine tra due territori?',
          a: 'Specifici punti di riferimento geografici come le Tre Cime di Lavaredo (nelle Dolomiti, proprio al confine tra le province di Belluno e Bolzano) o il Monte Everest (la cui vetta divide Nepal e Cina) appartengono ufficialmente a entrambi i territori. Su Ezetuz sono collegati in modo condiviso e appaiono con piena equità nelle classifiche di entrambi i lati del confine.',
        },
        {
          q: 'Perché la mappa raggruppa i luoghi in numeri dinamici?',
          a: 'Ezetuz dispone di un sistema intelligente di raggruppamento cartografico: quando la mappa è rimpicciolita, i punti vicini si condensano in bolle numerate per mantenere lo schermo pulito e non saturarlo di spilli. Quando si clicca su un numero o si zooma, il cerchio si espande dolcemente e rivela i singoli luoghi.',
        },
        {
          q: 'A cosa serve la lista "Vorrei andare"?',
          a: 'È la tua lista personale di desideri di viaggio. Ti permette di salvare gli angoli che scopri nella galleria o sulla mappa per averli sempre a portata di mano e pianificare i tuoi prossimi itinerari ed escursioni fotografiche.',
        },
      ],
    },
    {
      id: 'rankings',
      label: 'Valutazioni e classifiche',
      faqs: [
        {
          q: 'Come viene calcolato il punteggio ufficiale di una destinazione nelle Classifiche?',
          a: 'Viene calcolato su una scala fino a 100 punti (/ 100) dalle valutazioni reali degli utenti che conoscono e votano la destinazione. Il sistema combina la valutazione complessiva con i criteri specifici di ciascuna categoria e pondera il numero di opinioni e la coerenza dei punteggi affinché le classifiche riflettano un consenso equo e affidabile.',
        },
        {
          q: 'Cosa significano le barre di Fotogenia, Purezza e Calma, Autenticità, ecc.?',
          a: 'Sono metriche pratiche pensate per ciascuna categoria (natura, borghi, città e patrimonio): ti mostrano a colpo d\'occhio il potenziale visivo di un luogo (Fotogenia) insieme ad altri criteri chiave come Purezza e Calma, Autenticità, Atmosfera senza folla o Valore storico per sapere cosa aspettarti prima di andare.',
        },
        {
          q: 'Come funziona l\'algoritmo "Tendenze" nella galleria?',
          a: 'La sezione Tendenze mette in evidenza le fotografie e i luoghi che stanno suscitando maggiore interesse di recente (combinando voti, interazioni e attività recente). In questo modo, i nuovi contributi ottengono visibilità reale e la vetrina resta viva.',
        },
      ],
    },
    {
      id: 'comunidad',
      label: 'Passaporto e community',
      faqs: [
        {
          q: 'Come funziona il concorso Foto del Mese e Foto dell\'Anno?',
          a: 'Ogni mese, le fotografie meglio valutate dalla community competono per il riconoscimento di Foto del Mese. Le immagini messe in evidenza mensilmente entrano a far parte della selezione che concorrerà al premio annuale di Foto dell\'Anno su Ezetuz.',
        },
        {
          q: 'Come si guadagnano punti esperienza e quali vantaggi offre salire di livello?',
          a: 'Guadagni punti esperienza partecipando attivamente: caricando fotografie reali, proponendo nuovi luoghi, completando valutazioni e ricevendo riconoscimenti dalla community. Salire di livello fa evolvere il tuo Passaporto di viaggiatore, sblocca badge e riflette il tuo percorso come esploratore su Ezetuz.',
        },
        {
          q: 'Come segnalo una foto falsa, generata con IA o inappropriata?',
          a: 'Se individui un\'immagine generata con IA, rubata o che viola le regole della community, puoi segnalarla direttamente dal pulsante di segnalazione della foto stessa, oppure scrivendoci a info@ezetuz.com indicando il link o il nome del luogo.',
        },
      ],
    },
  ],
  contactText: 'Non trovi quello che cerchi? Il nostro team è qui per aiutarti con qualsiasi dubbio tecnico, suggerimento o problema.',
  contactButton: 'Contattaci: info@ezetuz.com',
};

const helpDE: HelpContent = {
  title: 'Hilfe & Support',
  subtitle: 'Ezetuz Hilfe-Center',
  tabs: [
    {
      id: 'foto',
      label: 'Fotografie & Authentizität',
      faqs: [
        {
          q: 'Welche Art von Fotos kann ich auf Ezetuz hochladen?',
          a: 'Echte Fotografien von Reisen, Landschaften, Natur, Architektur oder besonderen Orten, die von Ihnen selbst aufgenommen wurden. KI-generierte Bilder, aus dem Internet heruntergeladene Fotos oder Stockbild-Material sind strengstens verboten. Ebenso sind Selfies, Porträts und posierende Personen im Vordergrund (ob von vorn oder von hinten) nicht erlaubt: Im Mittelpunkt muss immer der Ort selbst stehen.',
        },
        {
          q: 'Sind Fotos erlaubt, die mit dem Handy aufgenommen wurden?',
          a: 'Ja, natürlich. Bei Ezetuz schätzen wir den Blick, das Licht und die Authentizität des Moments, nicht den Preis der Kamera. Sowohl Fotos mit professionellen Kameras als auch mit Smartphones sind willkommen, solange sie gute Qualität und Schärfe aufweisen.',
        },
        {
          q: 'Ist das Bearbeiten von Fotos erlaubt (Lightroom, Photoshop)?',
          a: 'Ja. Die üblichen digitalen Entwicklungs-Anpassungen sind erlaubt (Licht, Kontrast, Farbe, Weißabgleich oder Neuzuschneiden). Nicht erlaubt ist es, die Realität des Ortes zu verändern, indem bedeutsame Elemente hinzugefügt oder entfernt werden (wie Berge, Gebäude oder falsche Himmel), noch die Nutzung generativer KI-Füllwerkzeuge.',
        },
        {
          q: 'Warum können Fotos nicht mit der rechten Maustaste heruntergeladen werden?',
          a: 'Um die Arbeit und das Urheberrecht unserer Community von Fotografen zu schützen. Das Deaktivieren des direkten Downloads hilft, unbefugte Nutzung oder massenhaftes Kopieren von Bildern ohne Erlaubnis des Erstellers zu verhindern.',
        },
      ],
    },
    {
      id: 'mapa',
      label: 'Orte & Kartografie',
      faqs: [
        {
          q: 'Wie werden die Titelbilder für jedes Reiseziel ausgewählt?',
          a: 'Das Titelbild jedes Ortes wird aktualisiert, um die beste echte visuelle Darstellung des Winkels zu zeigen, wobei den von der Community am besten bewerteten Fotografien für dieses Reiseziel Vorrang gegeben wird.',
        },
        {
          q: 'Was passiert, wenn ein Ort an der Grenze zwischen zwei Gebieten liegt?',
          a: 'Bestimmte geografische Wahrzeichen wie die Tre Cime di Lavaredo (in den Dolomiten, genau an der Grenze zwischen den Provinzen Belluno und Bozen) oder der Mount Everest (dessen Gipfel Nepal und China trennt) gehören offiziell zu beiden Gebieten. Auf Ezetuz sind sie auf geteilte Weise verknüpft und erscheinen mit völliger Fairness in den Rankings auf beiden Seiten der Grenze.',
        },
        {
          q: 'Warum gruppiert die Karte Orte in dynamische Zahlen?',
          a: 'Ezetuz verfügt über ein intelligentes kartografisches Cluster-System: Wenn die Karte herausgezoomt ist, verdichten sich nahegelegene Punkte zu nummerierten Blasen, um den Bildschirm sauber zu halten und eine Überladung mit Stecknadeln zu vermeiden. Wenn Sie auf eine Zahl klicken oder hineinzoomen, erweitert sich der Kreis sanft und zeigt die einzelnen Orte.',
        },
        {
          q: 'Wozu dient die Liste „Möchte ich hin“?',
          a: 'Es ist Ihre persönliche Reise-Wunschliste. Sie ermöglicht es Ihnen, die Orte, die Sie in der Galerie oder auf der Karte entdecken, zu speichern, um sie immer griffbereit zu haben und Ihre nächsten Routen und Fototouren zu planen.',
        },
      ],
    },
    {
      id: 'rankings',
      label: 'Bewertungen & Rankings',
      faqs: [
        {
          q: 'Wie wird die offizielle Bewertung eines Reiseziels in den Rankings berechnet?',
          a: 'Sie wird auf einer 100-Punkte-Skala (/ 100) aus den echten Bewertungen von Nutzern berechnet, die das Reiseziel kennen und bewerten. Das System kombiniert die Gesamtbewertung mit den spezifischen Kriterien jeder Kategorie und gewichtet die Anzahl der Meinungen sowie die Konsistenz der Noten für einen fairen und verlässlichen Konsens.',
        },
        {
          q: 'Was bedeuten die Balken für Fotogenität, Naturbelassenheit & Ruhe, Authentizität usw.?',
          a: 'Dies sind praktische, auf jede Kategorie (Natur, Dörfer, Städte und Kulturerbe) zugeschnittene Metriken: Sie zeigen Ihnen auf einen Blick das visuelle Potenzial eines Ortes (Fotogenität) sowie weitere Schlüsselaspekte wie Naturbelassenheit & Ruhe, Authentizität, Atmosphäre ohne Gedränge oder Historischer Wert, damit Sie wissen, was Sie vor Ort erwartet.',
        },
        {
          q: 'Wie funktioniert der „Trends“-Algorithmus in der Galerie?',
          a: 'Der Trends-Bereich hebt die Fotografien und Orte hervor, die kürzlich das größte Interesse wecken (durch Kombination von Stimmen, Interaktionen und letzter Aktivität). Auf diese Weise erhalten neue Beiträge echte Sichtbarkeit und die Vitrine bleibt lebendig.',
        },
      ],
    },
    {
      id: 'comunidad',
      label: 'Pass & Community',
      faqs: [
        {
          q: 'Wie funktioniert der Wettbewerb Foto des Monats und Foto des Jahres?',
          a: 'Jeden Monat konkurrieren die von der Community am besten bewerteten Fotografien um die Anerkennung als Foto des Monats. Die monatlich hervorgehobenen Bilder werden Teil der Auswahl, die um den jährlichen Preis Foto des Jahres auf Ezetuz wetteifern wird.',
        },
        {
          q: 'Wie verdient man Erfahrungspunkte und welche Vorteile hat das Aufsteigen im Level?',
          a: 'Sie verdienen Erfahrungspunkte durch aktive Teilnahme: das Hochladen echter Fotografien, das Einbringen neuer Orte, das Ausfüllen von Bewertungen und das Erhalten von Anerkennungen der Community. Das Aufsteigen im Level entwickelt Ihren Reisepass weiter, schaltet Abzeichen frei und spiegelt Ihren Werdegang als Entdecker auf Ezetuz wider.',
        },
        {
          q: 'Wie melde ich ein gefälschtes, KI-generiertes oder unangemessenes Foto?',
          a: 'Wenn Sie ein KI-generiertes, gestohlenes oder regelbrechendes Bild erkennen, können Sie es direkt über die Meldefunktion des Fotos selbst melden oder uns unter info@ezetuz.com schreiben und dabei den Link oder den Namen des Ortes angeben.',
        },
      ],
    },
  ],
  contactText: 'Sie finden nicht, was Sie suchen? Unser Team ist hier, um Ihnen bei technischen Fragen, Vorschlägen oder Problemen zu helfen.',
  contactButton: 'Kontakt: info@ezetuz.com',
};

const helpPT: HelpContent = {
  title: 'Ajuda e suporte',
  subtitle: 'Centro de ajuda do Ezetuz',
  tabs: [
    {
      id: 'foto',
      label: 'Fotografia e autenticidade',
      faqs: [
        {
          q: 'Que tipo de fotos posso carregar para o Ezetuz?',
          a: 'Fotografias reais de viagens, paisagens, natureza, arquitetura ou recantos especiais tiradas por ti mesmo. Não são permitidas imagens geradas por Inteligência Artificial, fotos descarregadas da internet nem material de bancos de imagens. Também não são permitidas selfies, retratos nem pessoas a posar em primeiro plano (de frente ou de costas): o protagonista deve ser sempre o próprio local.',
        },
        {
          q: 'São permitidas fotos tiradas com o telemóvel?',
          a: 'Sim, claro. No Ezetuz valorizamos o olhar, a luz e a autenticidade do momento, não o preço da câmara. Tanto fotografias tiradas com câmara profissional como com smartphone são bem-vindas, desde que tenham boa qualidade e nitidez.',
        },
        {
          q: 'É permitido editar as fotos (Lightroom, Photoshop)?',
          a: 'Sim. São permitidos os ajustes habituais de revelação fotográfica (luz, contraste, cor, balanço de brancos ou reenquadramento). O que não é permitido é alterar a realidade do local adicionando ou removendo elementos significativos (como montanhas, edifícios ou céus falsos), nem utilizar ferramentas de preenchimento generativo com IA.',
        },
        {
          q: 'Porque é que não é possível descarregar as fotos com o botão direito?',
          a: 'Para proteger o trabalho e os direitos de autor da nossa comunidade de fotógrafos. Desativar a transferência direta ajuda a evitar o uso não autorizado ou a cópia em massa de imagens sem permissão do seu criador.',
        },
      ],
    },
    {
      id: 'mapa',
      label: 'Locais e cartografia',
      faqs: [
        {
          q: 'Como são escolhidas as fotos de capa de cada destino?',
          a: 'A capa de cada local é atualizada para mostrar a melhor representação visual real do recanto, dando prioridade às fotografias mais bem avaliadas pela comunidade nesse destino.',
        },
        {
          q: 'O que acontece se um local estiver na fronteira entre dois territórios?',
          a: 'Marcos geográficos concretos como as Tre Cime di Lavaredo (nas Dolomitas, mesmo na fronteira entre as províncias de Belluno e Bolzano) ou o Monte Evereste (cujo cume divide o Nepal e a China) pertencem oficialmente a ambos os territórios. No Ezetuz estão ligados de forma partilhada e aparecem com total justiça nos rankings de ambos os lados da fronteira.',
        },
        {
          q: 'Porque é que o mapa agrupa os locais em números dinâmicos?',
          a: 'O Ezetuz integra um sistema inteligente de agrupamento cartográfico: quando o mapa está afastado, os pontos próximos condensam-se em bolhas numéricas para manter o ecrã limpo e não saturar com marcadores. Ao clicar sobre qualquer número ou aproximar o zoom, o círculo expande-se suavemente e revela os recantos individuais.',
        },
        {
          q: 'Para que serve a lista "Quero ir"?',
          a: 'É a tua lista pessoal de desejos de viagem. Permite-te guardar os recantos que descobres na galeria ou no mapa para os teres sempre à mão e planeares os teus próximos roteiros e escapadinhas fotográficas.',
        },
      ],
    },
    {
      id: 'rankings',
      label: 'Avaliações e rankings',
      faqs: [
        {
          q: 'Como é calculada a nota oficial de um destino nos Rankings?',
          a: 'É calculada numa escala de 100 pontos (/ 100) a partir das avaliações reais dos utilizadores que conhecem e pontuam o destino. O sistema combina a avaliação geral com os critérios específicos de cada categoria e pondera o número de opiniões e a consistência das notas para que os rankings reflitam um consenso justo e fiável.',
        },
        {
          q: 'O que significam as barras de Fotogenia, Pureza e Calma, Autenticidade, etc.?',
          a: 'São métricas práticas adaptadas a cada categoria (natureza, aldeias, cidades e património) pensadas para viajantes e fotógrafos: mostram-te num instante que potencial visual oferece um local (Fotogenia) junto de outros aspetos-chave como Pureza e Calma, Autenticidade, Ambiente sem multidões ou Valor histórico para que saibas o que esperar antes de ir.',
        },
        {
          q: 'Como funciona o algoritmo de "Tendências" na galeria?',
          a: 'A secção de Tendências destaca as fotografias e os locais que estão a despertar maior interesse recentemente (combinando votos, interações e atividade recente). Desta forma, os novos contributos ganham visibilidade real e a galeria mantém-se viva.',
        },
      ],
    },
    {
      id: 'comunidad',
      label: 'Passaporte e comunidade',
      faqs: [
        {
          q: 'Como funciona o concurso da Foto do Mês e do Ano?',
          a: 'Todos os meses, as fotografias mais votadas pela comunidade competem pelo reconhecimento de Foto do Mês. As imagens destacadas mensalmente passam a fazer parte da seleção que concorrerá ao prémio anual de Foto do Ano no Ezetuz.',
        },
        {
          q: 'Como se ganhan pontos de experiência e que vantagens tem subir de nível?',
          a: 'Ganhas pontos de experiência ao participar ativamente: carregando fotografias reais, sugerindo novos locais, completando avaliações e recebendo reconhecimentos da comunidade. Subir de nível faz evoluir o teu Passaporte de viajante, desbloqueia medalhas e reflete o teu percurso como explorador no Ezetuz.',
        },
        {
          q: 'Como denuncio uma foto falsa, gerada por IA ou inapropriada?',
          a: 'Se detetares uma imagem gerada por IA, roubada de outro autor ou que incumpra as regras da comunidade, podes denunciá-la diretamente através da opção de denúncia na própria fotografia ou escrevendo-nos para info@ezetuz.com indicando a ligação ou o nome do local.',
        },
      ],
    },
  ],
  contactText: 'Não encontras o que procuras? A nossa equipa está aqui para te ajudar com qualquer dúvida técnica, sugestão ou problema.',
  contactButton: 'Contactar: info@ezetuz.com',
};

/* ───────────── TERMS CONTENT ───────────── */

const termsEUS: TermsContent = {
  title: 'Baldintzak eta pribatutasuna',
  subtitle: 'Ezetuz komunitate bidezko eta benetakoa izaten laguntzen duten baldintzak.',
  blocks: [
    {
      title: 'Jabetza intelektuala (% 100 egilearena)',
      points: [
        {
          title: 'Zure argazkiak zureak dira',
          text: 'Une oro gordetzen dituzu Ezetuzera igotzen dituzun argazkien gaineko egile-eskubideen eta jabetza intelektualaren % 100.',
        },
        {
          title: 'Bistaratze-lizentzia',
          text: 'Irudi bat argitaratzean, Ezetuzeri lizentzia doakoa, ez-esklusiboa eta ezeztagarria ematen diozu plataformaren barruan erakusteko, betiere zure egiletza aitortuz.',
        },
        {
          title: 'Hirugarrenei saldu gabe',
          text: 'Ezetuzek ez dizkie inoiz zure argazkiak salduko edo lagako irudi-bankuei edo hirugarrenei zure baimenik gabe.',
        },
      ],
    },
    {
      title: 'Komunitatearen arauak eta AAren aurkako konpromisoa',
      points: [
        {
          title: 'Benetakotasuna ororen gainetik',
          text: 'Erabat debekatuta dago Adimen Artifizial bidez sortutako irudiak, fotomuntaketa engainagarriak, zuri ez dagozkizun argazkiak edo selfieak nahiz posatzen ari diren pertsonen argazkiak (aurrez edo bizkarrez) igotzea.',
        },
        {
          title: 'Errespetua eta bizikidetza',
          text: 'Ez dira onartuko eduki iraingarriak, spama, ezkutuko publizitatea, ezta ingurune naturalarekiko errespeturik gabeko jokabideak ere.',
        },
        {
          title: 'Moderazioa',
          text: 'Ezetuzek arauak hausten dituen edukia kentzeko eskubidea du.',
        },
      ],
    },
    {
      title: 'Pribatutasuna eta datuen babesa (DBEO / RGPD)',
      points: [
        {
          title: 'Zure datuen erabilera arduratsua',
          text: 'Datuak Babesteko Erregelamendu Orokorraren (DBEO) arabera tratatzen ditugu datuak. Zure kontua eta pasaportea kudeatzeko beharrezkoa den informazioa baino ez dugu biltzen.',
        },
        {
          title: 'Daturik ez saltzea',
          text: 'Ez diegu inoiz zure datu pertsonalik saltzen hirugarrenei.',
        },
        {
          title: 'Metadatuak eta kokapena',
          text: 'Argazki bat igotzean, irudia zure nabigatzailean bertan prozesatu eta optimizatzen da, jatorrizko fitxategiko GPS metadatu pribatuak automatikoki ezabatuz. Argazkiak zuk aukeratutako helmuga publikora soilik lotzen dira (eta, existitzen badira, kameraren datu teknikoetara), datu pertsonal sentikorrik ez erakusteko.',
        },
        {
          title: 'Cookieak eta biltegiratze teknikoa',
          text: 'Ezetuzek ez du publizitate-cookierik edo hirugarrenen jarraitzaile komertzialik erabiltzen. Zure saioa, hizkuntza eta itxura-hobespenak gordetzeko funtsezko biltegiratze teknikoa baino ez dugu erabiltzen.',
        },
        {
          title: 'Zure eskubideak',
          text: 'Edonoiz balia ditzakezu eskubideak info@ezetuz.com helbidera idatziz.',
        },
      ],
    },
  ],
  contactText: 'Baldintza hauei edo zure datuen tratamenduari buruzko edozein kontsulta gure taldera bidera daiteke.',
};

const termsES: TermsContent = {
  title: 'Términos y privacidad',
  subtitle: 'Las condiciones que hacen de Ezetuz una comunidad justa y auténtica.',
  blocks: [
    {
      title: 'Propiedad Intelectual (100 % del autor)',
      points: [
        {
          title: 'Tus fotos son tuyas',
          text: 'Conservas en todo momento el 100 % de los derechos de autor y la propiedad intelectual sobre las fotografías que subas a Ezetuz.',
        },
        {
          title: 'Licencia de visualización',
          text: 'Al publicar una imagen, únicamente concedes a Ezetuz una licencia gratuita, no exclusiva y revocable para mostrarla dentro de la plataforma (galerías, mapas, rankings, concursos y menciones de la comunidad), siempre reconociendo tu autoría.',
        },
        {
          title: 'Sin venta a terceros',
          text: 'Ezetuz nunca venderá ni cederá tus fotografías a bancos de imágenes o terceros sin tu consentimiento expreso. Si decides eliminar una fotografía o cerrar tu cuenta, se retirará de la plataforma.',
        },
      ],
    },
    {
      title: 'Normas de la Comunidad y Compromiso Anti-IA',
      points: [
        {
          title: 'Autenticidad ante todo',
          text: 'Ezetuz es una comunidad de fotografía real de viajes y naturaleza centrada exclusivamente en los lugares. Queda estrictamente prohibido subir imágenes generadas total o parcialmente mediante Inteligencia Artificial, fotomontajes engañosos, fotografías de las que no seas autor o selfies, retratos y personas posando (de frente o de espaldas).',
        },
        {
          title: 'Respeto y convivencia',
          text: 'No se tolerarán contenidos ofensivos, ilegales, spam, publicidad encubierta ni conductas irrespetuosas hacia otros miembros de la comunidad o hacia el entorno natural (promovemos un turismo responsable y respetuoso con cada territorio).',
        },
        {
          title: 'Moderación',
          text: 'Ezetuz se reserva el derecho de retirar cualquier contenido que incumpla estas normas y de suspender las cuentas que infrinjan reiteradamente el compromiso de autenticidad.',
        },
      ],
    },
    {
      title: 'Privacidad y Protección de Datos (RGPD)',
      points: [
        {
          title: 'Uso responsable de tus datos',
          text: 'Tratamos tus datos personales conforme al Reglamento General de Protección de Datos (RGPD). Solo recopilamos la información estrictamente necesaria para gestionar tu cuenta, tu perfil de viajero, tu Pasaporte y el funcionamiento seguro de la plataforma.',
        },
        {
          title: 'Cero venta de datos',
          text: 'Nunca vendemos ni alquilamos tus datos personales a terceros con fines comerciales.',
        },
        {
          title: 'Metadatos y ubicación',
          text: 'Al subir una fotografía, el archivo se procesa y optimiza en tu propio navegador, eliminando automáticamente los metadatos GPS privados de la imagen original. Las fotografías se vinculan únicamente a los destinos públicos que tú elijas asociar (y, si existen, a datos técnicos de cámara/exposición), protegiendo tu privacidad.',
        },
        {
          title: 'Cookies y almacenamiento técnico',
          text: 'Ezetuz no utiliza cookies publicitarias ni rastreadores comerciales de terceros. Únicamente empleamos almacenamiento técnico esencial del navegador para mantener tu sesión activa, tu idioma y tus preferencias visuales.',
        },
        {
          title: 'Tus derechos',
          text: 'Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión (derecho al olvido), limitación, oposición y portabilidad escribiéndonos a info@ezetuz.com.',
        },
      ],
    },
  ],
  contactText: 'Cualquier consulta sobre estos términos o sobre el tratamiento de tus datos puede dirigirse a nuestro equipo.',
};

const termsEN: TermsContent = {
  title: 'Terms & Privacy',
  subtitle: 'The conditions that make Ezetuz a fair and authentic community.',
  blocks: [
    {
      title: 'Intellectual Property (100% the author\'s)',
      points: [
        {
          title: 'Your photos are yours',
          text: 'You retain at all times 100% of the copyright and intellectual property over the photographs you upload to Ezetuz.',
        },
        {
          title: 'Display license',
          text: 'By publishing an image, you only grant Ezetuz a free, non-exclusive and revocable license to display it within the platform (galleries, maps, rankings, contests and community mentions), always acknowledging your authorship.',
        },
        {
          title: 'No sale to third parties',
          text: 'Ezetuz will never sell or transfer your photographs to stock-image banks or third parties without your express consent. If you decide to delete a photograph or close your account, it will be removed from the platform.',
        },
      ],
    },
    {
      title: 'Community Rules & Anti-AI Commitment',
      points: [
        {
          title: 'Authenticity above all',
          text: 'Ezetuz is a community of real travel and nature photography focused strictly on places. It is prohibited to upload AI-generated images, deceptive photomontages, photos of which you are not the author, or selfies, portraits and people posing (front or back).',
        },
        {
          title: 'Respect and coexistence',
          text: 'Offensive, illegal content, spam, covert advertising or disrespectful behavior toward other community members or the natural environment (we promote responsible tourism that respects each territory) will not be tolerated.',
        },
        {
          title: 'Moderation',
          text: 'Ezetuz reserves the right to remove any content that breaches these rules and to suspend accounts that repeatedly violate the authenticity commitment.',
        },
      ],
    },
    {
      title: 'Privacy & Data Protection (GDPR)',
      points: [
        {
          title: 'Responsible use of your data',
          text: 'We process your personal data in accordance with the General Data Protection Regulation (GDPR). We only collect the information strictly necessary to manage your account, your traveler profile, your Passport and the secure operation of the platform.',
        },
        {
          title: 'Zero data sales',
          text: 'We never sell or rent your personal data to third parties for commercial purposes.',
        },
        {
          title: 'Metadata and location',
          text: 'When you upload a photograph, the image is processed and optimized in your browser, automatically stripping private GPS metadata from the original file. Photos are linked solely to the public destinations you choose to associate (and, if available, camera/exposure technical specs), protecting your privacy.',
        },
        {
          title: 'Cookies and technical storage',
          text: 'Ezetuz does not use advertising cookies or third-party commercial trackers. We only use essential technical browser storage to keep your session active, your language and your visual preferences.',
        },
        {
          title: 'Your rights',
          text: 'You may exercise at any time your rights of access, rectification, erasure (right to be forgotten), restriction, objection and portability by writing to us at info@ezetuz.com.',
        },
      ],
    },
  ],
  contactText: 'Any questions about these terms or about the processing of your data may be directed to our team.',
};

const termsFR: TermsContent = {
  title: 'Conditions et confidentialité',
  subtitle: 'Les conditions qui font d\'Ezetuz une communauté juste et authentique.',
  blocks: [
    {
      title: 'Propriété intellectuelle (100 % à l\'auteur)',
      points: [
        {
          title: 'Vos photos sont les vôtres',
          text: 'Vous conservez à tout moment 100 % des droits d\'auteur et de la propriété intellectuelle sur les photographies que vous téléversez sur Ezetuz.',
        },
        {
          title: 'Licence d\'affichage',
          text: 'En publiant une image, vous accordez uniquement à Ezetuz une licence gratuite, non exclusive et révocable pour l\'afficher dans la plateforme (galeries, cartes, classements, concours et mentions de la communauté), en reconnaissant toujours votre paternité.',
        },
        {
          title: 'Pas de vente à des tiers',
          text: 'Ezetuz ne vendra ni ne cédera jamais vos photographies à des banques d\'images ou à des tiers sans votre consentement exprès. Si vous décidez de supprimer une photographie ou de fermer votre compte, elle sera retirée de la plateforme.',
        },
      ],
    },
    {
      title: 'Règles de la communauté et engagement anti-IA',
      points: [
        {
          title: 'L\'authenticité avant tout',
          text: 'Ezetuz est une communauté de photographie réelle dédiée uniquement aux lieux. Il est strictement interdit de téléverser des images générées par IA, des photomontages trompeurs, des photos dont vous n\'êtes pas l\'auteur, ou des selfies, portraits et personnes posant (de face comme de dos).',
        },
        {
          title: 'Respect et coexistence',
          text: 'Les contenus offensants, illégaux, le spam, la publicité déguisée ou les comportements irrespectueux envers d\'autres membres de la communauté ou l\'environnement naturel (nous promouvons un tourisme responsable et respectueux de chaque territoire) ne seront pas tolérés.',
        },
        {
          title: 'Modération',
          text: 'Ezetuz se réserve le droit de retirer tout contenu enfreignant ces règles et de suspendre les comptes qui enfreignent à plusieurs reprises l\'engagement d\'authenticité.',
        },
      ],
    },
    {
      title: 'Confidentialité et protection des données (RGPD)',
      points: [
        {
          title: 'Utilisation responsable de vos données',
          text: 'Nous traitons vos données personnelles conformément au Règlement Général sur la Protection des Données (RGPD). Nous ne collectons que les informations strictement nécessaires pour gérer votre compte, votre profil de voyageur, votre Passeport et le fonctionnement sécurisé de la plateforme.',
        },
        {
          title: 'Zéro vente de données',
          text: 'Nous ne vendons ni ne louons jamais vos données personnelles à des tiers à des fins commerciales.',
        },
        {
          title: 'Métadonnées et localisation',
          text: 'Lors du téléversement d\'une photographie, l\'image est traitée et optimisée directement dans votre navigateur, ce qui supprime automatiquement les métadonnées GPS privées du fichier d\'origine. Les photos sont liées uniquement aux destinations publiques que vous choisissez d\'associer (et, si disponibles, aux données techniques de l\'appareil), afin de protéger votre vie privée.',
        },
        {
          title: 'Cookies et stockage technique',
          text: 'Ezetuz n\'utilise ni cookies publicitaires ni traceurs commerciaux tiers. Nous utilisons uniquement le stockage technique essentiel du navigateur pour maintenir votre session active, votre langue et vos préférences d\'affichage.',
        },
        {
          title: 'Vos droits',
          text: 'Vous pouvez exercer à tout moment vos droits d\'accès, de rectification, d\'effacement (droit à l\'oubli), de limitation, d\'opposition et de portabilité en nous écrivant à info@ezetuz.com.',
        },
      ],
    },
  ],
  contactText: 'Toute question concernant ces conditions ou le traitement de vos données peut être adressée à notre équipe.',
};

const termsIT: TermsContent = {
  title: 'Termini e privacy',
  subtitle: 'Le condizioni che fanno di Ezetuz una community equa e autentica.',
  blocks: [
    {
      title: 'Proprietà Intellettuale (100% dell\'autore)',
      points: [
        {
          title: 'Le tue foto sono tue',
          text: 'Conservi in ogni momento il 100% dei diritti d\'autore e della proprietà intellettuale sulle fotografie che carichi su Ezetuz.',
        },
        {
          title: 'Licenza di visualizzazione',
          text: 'Pubblicando un\'immagine, concedi solo a Ezetuz una licenza gratuita, non esclusiva e revocabile per mostrarla all\'interno della piattaforma (gallerie, mappe, classifiche, concorsi e menzioni della community), riconoscendo sempre la tua paternità.',
        },
        {
          title: 'Nessuna vendita a terzi',
          text: 'Ezetuz non venderà mai né cederà le tue fotografie a banche immagini o a terzi senza il tuo esplicito consenso. Se decidi di eliminare una fotografia o chiudere il tuo account, verrà rimossa dalla piattaforma.',
        },
      ],
    },
    {
      title: 'Regole della Community e Impegno Anti-IA',
      points: [
        {
          title: 'Autenticità prima di tutto',
         text: 'Ezetuz è una community di fotografia reale dedicata esclusivamente ai luoghi. È severamente proibito caricare immagini generate da IA, fotomontaggi ingannevoli, foto di cui non sei l\'autore, o selfie, ritratti e persone in posa (di fronte o di spalle).',
        },
        {
          title: 'Rispetto e convivenza',
          text: 'Non saranno tollerati contenuti offensivi, illegali, spam, pubblicità occulta o comportamenti irrispettosi verso altri membri della community o verso l\'ambiente naturale (promuoviamo un turismo responsabile e rispettoso di ogni territorio).',
        },
        {
          title: 'Moderazione',
          text: 'Ezetuz si riserva il diritto di rimuovere qualsiasi contenuto che violi queste regole e di sospendere gli account che infrangono ripetutamente l\'impegno di autenticità.',
        },
      ],
    },
    {
      title: 'Privacy e Protezione dei Dati (GDPR)',
      points: [
        {
          title: 'Uso responsabile dei tuoi dati',
          text: 'Trattiamo i tuoi dati personali conformemente al Regolamento Generale sulla Protezione dei Dati (GDPR). Raccogliamo solo le informazioni strettamente necessarie per gestire il tuo account, il tuo profilo di viaggiatore, il tuo Passaporto e il funzionamento sicuro della piattaforma.',
        },
        {
          title: 'Zero vendita di dati',
          text: 'Non vendiamo né affittiamo mai i tuoi dati personali a terzi per scopi commerciali.',
        },
        {
          title: 'Metadati e posizione',
          text: 'Quando carichi una fotografia, l\'immagine viene elaborata e ottimizzata nel tuo browser, rimuovendo automaticamente i metadati GPS privati dal file originale. Le foto sono collegate unicamente alle destinazioni pubbliche che scegli di associare (e, se presenti, ai dati tecnici della fotocamera), tutelando la tua privacy.',
        },
        {
          title: 'Cookie e archiviazione tecnica',
          text: 'Ezetuz non utilizza cookie pubblicitari né traccianti commerciali di terze parti. Utilizziamo esclusivamente l\'archiviazione tecnica essenziale del browser per mantenere attiva la sessione, la lingua e le preferenze visive.',
        },
        {
          title: 'I tuoi diritti',
          text: 'Puoi esercitare in qualsiasi momento i tuoi diritti di accesso, rettifica, cancellazione (diritto all\'oblio), limitazione, opposizione e portabilità scrivendoci a info@ezetuz.com.',
        },
      ],
    },
  ],
  contactText: 'Qualsiasi domanda su questi termini o sul trattamento dei tuoi dati può essere indirizzata al nostro team.',
};

const termsDE: TermsContent = {
  title: 'Nutzungsbedingungen & Datenschutz',
  subtitle: 'Die Bedingungen, die Ezetuz zu einer fairen und authentischen Community machen.',
  blocks: [
    {
      title: 'Urheberrecht (100 % des Autors)',
      points: [
        {
          title: 'Ihre Fotos gehören Ihnen',
          text: 'Sie behalten jederzeit 100 % der Urheberrechte und des geistigen Eigentums an den Fotografien, die Sie auf Ezetuz hochladen.',
        },
        {
          title: 'Anzeigelizenz',
          text: 'Durch die Veröffentlichung eines Bildes räumen Sie Ezetuz lediglich eine kostenlose, nicht-exklusive und widerrufbare Lizenz ein, es innerhalb der Plattform anzuzeigen (Galerien, Karten, Rankings, Wettbewerbe und Community-Nennungen), wobei stets Ihre Urheberschaft anerkannt wird.',
        },
        {
          title: 'Kein Verkauf an Dritte',
          text: 'Ezetuz wird Ihre Fotografien niemals ohne Ihre ausdrückliche Zustimmung an Stockbild-Banken oder Dritte verkaufen oder übertragen. Wenn Sie sich entscheiden, eine Fotografie zu löschen oder Ihr Konto zu schließen, wird sie von der Plattform entfernt.',
        },
      ],
    },
    {
      title: 'Community-Regeln & Anti-KI-Verpflichtung',
      points: [
        {
          title: 'Authentizität vor allem',
          text: 'Ezetuz ist eine Community für echte Reise- und Naturfotografie. Es ist strengstens verboten, Bilder hochzuladen, die ganz oder teilweise durch Künstliche Intelligenz generiert wurden, irreführende Fotomontagen oder Fotografien, deren rechtmäßiger Autor Sie nicht sind.',
        },
        {
          title: 'Respekt und Zusammenleben',
          text: 'Beleidigende, illegale Inhalte, Spam, verdeckte Werbung oder respektloses Verhalten gegenüber anderen Community-Mitgliedern oder der natürlichen Umgebung (wir fördern verantwortungsvollen Tourismus, der jedes Gebiet respektiert) werden nicht toleriert.',
        },
        {
          title: 'Moderation',
          text: 'Ezetuz behält sich das Recht vor, alle Inhalte zu entfernen, die gegen diese Regeln verstoßen, und Konten zu sperren, die wiederholt gegen die Authentizitätsverpflichtung verstoßen.',
        },
      ],
    },
    {
      title: 'Datenschutz & Datenschutz (DSGVO)',
      points: [
        {
          title: 'Verantwortungsvolle Nutzung Ihrer Daten',
          text: 'Wir verarbeiten Ihre personenbezogenen Daten gemäß der Datenschutz-Grundverordnung (DSGVO). Wir erheben nur die Informationen, die für die Verwaltung Ihres Kontos, Ihres Reiseprofils, Ihres Passes und den sicheren Betrieb der Plattform zwingend erforderlich sind.',
        },
        {
          title: 'Null Datenverkauf',
          text: 'Wir verkaufen oder vermieten Ihre personenbezogenen Daten niemals an Dritte für kommerzielle Zwecke.',
        },
        {
          title: 'Metadaten und Standort',
          text: 'Beim Hochladen eines Fotos wird das Bild direkt in Ihrem Browser verarbeitet und optimiert, wobei private GPS-Metadaten automatisch aus der Originaldatei entfernt werden. Fotos werden ausschließlich mit den von Ihnen gewählten öffentlichen Orten verknüpft (sowie gegebenenfalls mit technischen Kamera-/Belichtungsdaten), um Ihre Privatsphäre zu schützen.',
        },
        {
          title: 'Cookies und technische Speicherung',
          text: 'Ezetuz verwendet keine Werbe-Cookies und keine kommerziellen Tracker von Drittanbietern. Wir nutzen ausschließlich die technisch notwendige Speicherung Ihres Browsers, um Ihre Sitzung, Sprache und Darstellungseinstellungen beizubehalten.',
        },
        {
          title: 'Ihre Rechte',
          text: 'Sie können jederzeit Ihre Rechte auf Zugang, Berichtigung, Löschung (Recht auf Vergessenwerden), Einschränkung, Widerspruch und Übertragbarkeit ausüben, indem Sie uns unter info@ezetuz.com schreiben.',
        },
      ],
    },
  ],
  contactText: 'Anfragen zu diesen Bedingungen oder zur Verarbeitung Ihrer Daten können an unser Team gerichtet werden.',
};

const termsPT: TermsContent = {
  title: 'Termos e privacidade',
  subtitle: 'As condições que fazem do Ezetuz uma comunidade justa e autêntica.',
  blocks: [
    {
      title: 'Propriedade Intelectual (100% do autor)',
      points: [
        {
          title: 'As tuas fotos são tuas',
          text: 'Conservas em todo o momento 100% dos direitos de autor e a propriedade intelectual sobre as fotografias que carregas para o Ezetuz.',
        },
        {
          title: 'Licença de exibição',
          text: 'Ao publicar uma imagem, apenas concedes ao Ezetuz uma licença gratuita, não exclusiva e revogável para a exibir na plataforma (galerias, mapas, rankings, concursos e menções da comunidade), reconhecendo sempre a tua autoria.',
        },
        {
          title: 'Sem venda a terceiros',
          text: 'O Ezetuz nunca venderá nem cederá as tuas fotografias a bancos de imagens ou terceiros sem o teu consentimento expresso. Se decidires eliminar uma fotografia ou encerrar a tua conta, será retirada da plataforma.',
        },
      ],
    },
    {
      title: 'Regras da Comunidade e Compromisso Anti-IA',
      points: [
        {
          title: 'Autenticidade acima de tudo',
          text: 'O Ezetuz é uma comunidade de fotografia real de viagens e natureza. É estritamente proibido carregar imagens geradas total ou parcialmente por Inteligência Artificial, fotomontagens enganosas ou fotografias das quais não sejas o autor legítimo.',
        },
        {
          title: 'Respeito e convivência',
          text: 'Não serão tolerados conteúdos ofensivos, ilegais, spam, publicidade encapotada nem condutas desrespeitosas para com outros membros da comunidade ou para com o meio natural (promovemos um turismo responsável e respeitador de cada território).',
        },
        {
          title: 'Moderação',
          text: 'O Ezetuz reserva-se o direito de retirar qualquer conteúdo que incumpra estas regras e de suspender as contas que infrinjam reiteradamente o compromisso de autenticidade.',
        },
      ],
    },
    {
      title: 'Privacidade e Proteção de Dados (RGPD)',
      points: [
        {
          title: 'Uso responsável dos teus dados',
          text: 'Tratamos os teus dados pessoais em conformidade com o Regulamento Geral sobre a Proteção de Dados (RGPD). Recolhemos apenas a informação estritamente necessária para gerir a tua conta, o teu perfil de viajante, o teu Passaporte e o funcionamento seguro da plataforma.',
        },
        {
          title: 'Zero venda de dados',
          text: 'Nunca vendemos nem alugamos os teus dados pessoais a terceiros para fins comerciais.',
        },
        {
          title: 'Metadados e localização',
          text: 'Ao carregar uma fotografia, a imagem é processada e otimizada no teu próprio navegador, removendo automaticamente os metadados GPS privados do ficheiro original. As fotografias são associadas apenas aos destinos públicos que escolheres ligar (e, se existirem, a dados técnicos de câmara/exposição), protegendo a tua privacidade.',
        },
        {
          title: 'Cookies e armazenamento técnico',
          text: 'O Ezetuz não utiliza cookies publicitários nem rastreadores comerciais de terceiros. Utilizamos apenas armazenamento técnico essencial do navegador para manter a tua sessão ativa, o idioma e as tuas preferências visuais.',
        },
        {
          title: 'Os teus direitos',
          text: 'Podes exercer em qualquer momento os teus direitos de acesso, retificação, apagamento (direito ao esquecimento), limitação, oposição e portabilidade escrevendo-nos para info@ezetuz.com.',
        },
      ],
    },
  ],
  contactText: 'Qualquer dúvida sobre estes termos ou sobre o tratamento dos teus dados pode ser dirigida à nossa equipa.',
};

/* ───────────── EXPORTS ───────────── */

const HELP_MAP: Record<Lang, HelpContent> = {
  EUS: helpEUS,
  ES: helpES,
  EN: helpEN,
  FR: helpFR,
  DE: helpDE,
  IT: helpIT,
  PT: helpPT,
};

const TERMS_MAP: Record<Lang, TermsContent> = {
  EUS: termsEUS,
  ES: termsES,
  EN: termsEN,
  FR: termsFR,
  DE: termsDE,
  IT: termsIT,
  PT: termsPT,
};

export function getHelpContent(lang: string): HelpContent {
  const code = (lang.toUpperCase()) as Lang;
  return HELP_MAP[code] ?? helpES;
}

export function getTermsContent(lang: string): TermsContent {
  const code = (lang.toUpperCase()) as Lang;
  return TERMS_MAP[code] ?? termsES;
}