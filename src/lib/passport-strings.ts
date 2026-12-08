import type { LangCode } from './types';

export type PassportLang = 'es' | 'eu' | 'en' | 'pt' | 'fr' | 'it' | 'de';

const STRINGS = {
  passportTitle: { es: 'Mi Pasaporte', eu: 'Nire Pasaportea', en: 'My Passport', pt: 'O Meu Passaporte', fr: 'Mon Passeport', it: 'Il Mio Passaporto', de: 'Mein Reisepass' },
  passportSubtitle: { es: 'Tu viaje, tu progreso y tus fotos en un solo lugar', eu: 'Zure bidaiak, zure esperientzia eta zure argazkiak, dena leku bakarrean', en: 'Your travels, progress and photos in one place', pt: 'As tuas viagens, o teu progresso e as tuas fotos num só lugar', fr: 'Tes voyages, ta progression et tes photos au même endroit', it: 'I tuoi viaggi, i tuoi progressi e le tue foto in un unico posto', de: 'Deine Reisen, dein Fortschritt und deine Fotos an einem Ort' },
  changePhoto: { es: 'Cambiar foto', eu: 'Aldatu argazkia', en: 'Change photo', pt: 'Alterar foto', fr: 'Changer la photo', it: 'Cambia foto', de: 'Foto ändern' },
  removePhoto: { es: 'Quitar foto', eu: 'Kendu argazkia', en: 'Remove photo', pt: 'Remover foto', fr: 'Supprimer la photo', it: 'Rimuovi foto', de: 'Foto entfernen' },
  levelHelp: { es: '¿Cómo subir de nivel?', eu: 'Nola igo mailaz?', en: 'How do I level up?', pt: 'Como subir de nível?', fr: 'Comment monter de niveau ?', it: 'Come salire di livello?', de: 'Wie steige ich auf?' },
  levelHelpTitle: { es: 'Cómo subir de nivel', eu: 'Nola igo mailaz', en: 'How to level up', pt: 'Como subir de nível', fr: 'Comment monter de niveau', it: 'Come salire di livello', de: 'So steigst du im Level auf' },
  xpRulesTitle: { es: 'Cómo ganas puntos', eu: 'Nola irabazi puntuak', en: 'How you earn points', pt: 'Como ganhas pontos', fr: 'Comment gagner des points', it: 'Come guadagni punti', de: 'So sammelst du Punkte' },
  ruleVisit: { es: 'Marcar como visitado', eu: 'Bisitatutako lekua', en: 'Spot visited', fr: 'Lieu visité', it: 'Luogo visitato', de: 'Ort besucht', pt: 'Recanto visitado' },
  ruleReview: { es: 'Valorar un lugar', eu: 'Lekua baloratzea', en: 'Rate a spot', fr: 'Noter un lieu', it: 'Valutare un luogo', de: 'Ort bewerten', pt: 'Avaliar um local' },
  ruleTip: { es: 'Escribir reseña / consejo', eu: 'Iritzia / aholkua idaztea', en: 'Write a review / tip', fr: 'Écrire un avis / conseil', it: 'Scrivere recensione / consiglio', de: 'Bewertung / Tipp schreiben', pt: 'Escrever dica / avaliação' },
  rulePhoto: { es: 'Foto subida', eu: 'Igotako argazkia', en: 'Photo uploaded', fr: 'Photo publiée', it: 'Foto caricata', de: 'Foto hochgeladen', pt: 'Foto carregada' },
  rulePhotoLike: { es: 'Like en tus fotos', eu: 'Zure argazkien like-a', en: 'Like on your photos', fr: 'J’aime sur vos photos', it: 'Like alle tue foto', de: 'Like für deine Fotos', pt: 'Gosto nas tuas fotos' },
  rulePioneer: { es: 'Rincón nuevo registrado', eu: 'Erregistratutako leku berria', en: 'New spot registered', fr: 'Nouveau lieu enregistré', it: 'Nuovo luogo registrato', de: 'Neuer Ort registriert', pt: 'Novo recanto registado' },
  levelsTitle: { es: 'Niveles', eu: 'Mailak', en: 'Levels', pt: 'Níveis', fr: 'Niveaux', it: 'Livelli', de: 'Stufen' },
  levelLabel: { es: 'Nivel {n}', eu: '{n}. maila', en: 'Level {n}', pt: 'Nível {n}', fr: 'Niveau {n}', it: 'Livello {n}', de: 'Stufe {n}' },
  xpCurrent: { es: '{xp} puntos', eu: '{xp} puntu', en: '{xp} points', pt: '{xp} pontos', fr: '{xp} points', it: '{xp} punti', de: '{xp} Punkte' },
  xpNext: { es: 'Te faltan {n} puntos para {level}', eu: '{n} puntu falta zaizkizu {level} mailara', en: '{n} points to go until {level}', pt: 'Faltam-te {n} pontos para {level}', fr: 'Il te manque {n} points pour {level}', it: 'Ti mancano {n} punti per {level}', de: 'Noch {n} Punkte bis {level}' },
  xpMax: { es: 'Has alcanzado el nivel máximo', eu: 'Maila gorena lortu duzu', en: 'You have reached the top level', pt: 'Alcançaste o nível máximo', fr: 'Tu as atteint le niveau maximum', it: 'Hai raggiunto il livello massimo', de: 'Du hast die höchste Stufe erreicht' },
  followersBtn: { es: 'Seguidores', eu: 'Jarraitzaileak', en: 'Followers', pt: 'Seguidores', fr: 'Abonnés', it: 'Follower', de: 'Follower' },
  followingBtn: { es: 'Siguiendo', eu: 'Jarraitzen', en: 'Following', pt: 'A seguir', fr: 'Abonnements', it: 'Seguiti', de: 'Folge ich' },
  followersTitle: { es: 'Tus seguidores', eu: 'Zure jarraitzaileak', en: 'Your followers', pt: 'Os teus seguidores', fr: 'Tes abonnés', it: 'I tuoi follower', de: 'Deine Follower' },
  followingTitle: { es: 'A quién sigues', eu: 'Nor jarraitzen duzun', en: 'Who you follow', pt: 'Quem estás a seguir', fr: 'Qui tu suis', it: 'Chi segui', de: 'Wem du folgst' },
  viewProfile: { es: 'Ver perfil', eu: 'Profila ikusi', en: 'View profile', pt: 'Ver perfil', fr: 'Voir le profil', it: 'Vedi profilo', de: 'Profil ansehen' },
  unfollow: { es: 'Dejar de seguir', eu: 'Utzi jarraitzeari', en: 'Unfollow', pt: 'Deixar de seguir', fr: 'Ne plus suivre', it: 'Smetti di seguire', de: 'Entfolgen' },
  emptyList: { es: 'No hay nadie en esta lista', eu: 'Zerrenda honetan ez dago inor', en: 'Nobody in this list', pt: 'Ninguém nesta lista', fr: 'Personne dans cette liste', it: 'Nessuno in questa lista', de: 'Niemand in dieser Liste' },
  followingEmpty: { es: "Aún no sigues a ningún viajero. Descubre fotógrafos en la galería y pulsa 'Seguir'.", eu: "Oraindik ez duzu bidaiaririk jarraitzen. Arakatu galeria eta sakatu 'Jarraitu'.", en: "You are not following any travelers yet. Explore the gallery and tap 'Follow'.", pt: "Ainda não segues nenhum viajante. Descobre fotógrafos na galeria e toca em 'Seguir'.", fr: "Tu ne suis encore aucun voyageur. Explore la galerie et appuie sur 'Suivre'.", it: "Non segui ancora nessun viaggiatore. Esplora la galleria e tocca 'Segui'.", de: "Du folgst noch keinem Reisenden. Entdecke die Galerie und tippe auf 'Folgen'." },
  close: { es: 'Cerrar', eu: 'Itxi', en: 'Close', pt: 'Fechar', fr: 'Fermer', it: 'Chiudi', de: 'Schließen' },
  loadError: { es: 'No pudimos cargar tus datos. Inténtalo de nuevo más tarde.', eu: 'Ezin izan ditugu zure datuak kargatu. Saiatu berriro geroago.', en: 'We could not load your data. Please try again later.', pt: 'Não foi possível carregar os teus dados. Tenta novamente mais tarde.', fr: 'Impossible de charger tes données. Réessaie plus tard.', it: 'Non siamo riusciti a caricare i tuoi dati. Riprova più tardi.', de: 'Deine Daten konnten nicht geladen werden. Bitte versuche es später erneut.' },
  levelBadge: { es: 'Nivel {level}: {levelName} ({xp} puntos)', eu: '{level}. maila: {levelName} ({xp} puntu)', en: 'Level {level}: {levelName} ({xp} points)', pt: 'Nível {level}: {levelName} ({xp} pontos)', fr: 'Niveau {level} : {levelName} ({xp} points)', it: 'Livello {level}: {levelName} ({xp} punti)', de: 'Stufe {level}: {levelName} ({xp} Punkte)' },

  conquestTitle: { es: 'Metas de conquista', eu: 'Konkista helburuak', en: 'Conquest goals', pt: 'Metas de conquista', fr: 'Objectifs de conquête', it: 'Obiettivi di conquista', de: 'Eroberungsziele' },
  continentsMetric: { es: 'Continentes', eu: 'Kontinenteak', en: 'Continents', pt: 'Continentes', fr: 'Continents', it: 'Continenti', de: 'Kontinente' },
  capitalsMetric: { es: 'Capitales del mundo', eu: 'Munduko hiriburuak', en: 'World capitals', pt: 'Capitais do mundo', fr: 'Capitales du monde', it: 'Capitali del mondo', de: 'Hauptstädte der Welt' },
  worldMetric: { es: 'Países conquistados', eu: 'Munduko Herrialdeak', en: 'Countries conquered', pt: 'Países conquistados', fr: 'Pays conquis', it: 'Paesi conquistati', de: 'Länder erobert' },
  likesMetric: { es: 'Likes totales de la comunidad', eu: 'Komunitatearen like guztiak', en: 'Total community likes', pt: 'Gostos totais da comunidade', fr: 'Total des likes de la communauté', it: 'Like totali della community', de: 'Gesamte Community-Likes' },
  countriesSuffix: { es: 'países ({pct}%)', eu: 'herrialde (% {pct})', en: 'countries ({pct}%)', pt: 'países ({pct}%)', fr: 'pays ({pct}%)', it: 'paesi ({pct}%)', de: 'Länder ({pct}%)' },
  countriesModalTitle: { es: '{total} Países del Mundo', eu: '{total} Munduko Herrialdeak', en: '{total} Countries of the World', pt: '{total} Países do Mundo', fr: '{total} Pays du Monde', it: '{total} Paesi del Mondo', de: '{total} Länder der Welt' },
  mapTitle: { es: 'Mi mapa', eu: 'Nire mapa', en: 'My map', pt: 'O meu mapa', fr: 'Ma carte', it: 'La mia mappa', de: 'Meine Karte' },
  searchPlaceholder: { es: 'Buscar país o capital', eu: 'Bilatu herrialdea edo hiriburua', en: 'Search country or capital', pt: 'Pesquisar país ou capital', fr: 'Rechercher un pays ou une capitale', it: 'Cerca paese o capitale', de: 'Land oder Hauptstadt suchen' },
  noResults: { es: 'No hay resultados para tu búsqueda', eu: 'Ez dago emaitzarik zure bilaketarako', en: 'No results for your search', pt: 'Sem resultados para a tua pesquisa', fr: 'Aucun résultat pour ta recherche', it: 'Nessun risultato per la tua ricerca', de: 'Keine Ergebnisse für deine Suche' },
  lockedHint: { es: 'Explora para desbloquear', eu: 'Esploratu desblokeatzeko', en: 'Explore to unlock', pt: 'Explora para desbloquear', fr: 'Explore pour débloquer', it: 'Esplora per sbloccare', de: 'Entdecken zum Freischalten' },
  likesHint: { es: 'Suma de likes en todas tus fotos', eu: 'Zure argazki guztien like-en batura', en: 'Sum of likes on all your photos', pt: 'Soma de gostos em todas as tuas fotos', fr: 'Somme des likes sur toutes tes photos', it: 'Somma dei like su tutte le tue foto', de: 'Summe der Likes auf all deinen Fotos' },
  checklistVisited: { es: 'Visitados', eu: 'Bisitatuak', en: 'Visited', pt: 'Visitados', fr: 'Visités', it: 'Visitati', de: 'Besucht' },
  checklistPending: { es: 'Pendientes', eu: 'Falta direnak', en: 'Pending', pt: 'Pendentes', fr: 'À visiter', it: 'Da visitare', de: 'Ausstehend' },
  exploreBtn: { es: 'Explorar en el mapa', eu: 'Esploratu mapan', en: 'Explore on the map', pt: 'Explorar no mapa', fr: 'Explorer sur la carte', it: 'Esplora sulla mappa', de: 'Auf der Karte entdecken' },
  continentsModalTitle: { es: 'Continentes', eu: 'Kontinenteak', en: 'Continents', pt: 'Continentes', fr: 'Continents', it: 'Continenti', de: 'Kontinente' },
  capitalsModalTitle: { es: 'Capitales del mundo', eu: 'Munduko hiriburuak', en: 'World capitals', pt: 'Capitais do mundo', fr: 'Capitales du monde', it: 'Capitali del mondo', de: 'Hauptstädte der Welt' },
  cont_eu: { es: 'Europa', eu: 'Europa', en: 'Europe', pt: 'Europa', fr: 'Europe', it: 'Europa', de: 'Europa' },
  cont_as: { es: 'Asia', eu: 'Asia', en: 'Asia', pt: 'Ásia', fr: 'Asie', it: 'Asia', de: 'Asien' },
  cont_af: { es: 'África', eu: 'Afrika', en: 'Africa', pt: 'África', fr: 'Afrique', it: 'Africa', de: 'Afrika' },
  cont_am: { es: 'América', eu: 'Amerika', en: 'Americas', pt: 'América', fr: 'Amériques', it: 'Americhe', de: 'Amerika' },
  cont_oc: { es: 'Oceanía', eu: 'Ozeania', en: 'Oceania', pt: 'Oceânia', fr: 'Océanie', it: 'Oceania', de: 'Ozeanien' },
  cont_an: { es: 'Antártida', eu: 'Antartika', en: 'Antarctica', pt: 'Antártida', fr: 'Antarctique', it: 'Antartide', de: 'Antarktis' },

  retosTitle: { es: 'Retos', eu: 'Erronkak', en: 'Challenges', pt: 'Desafios', fr: 'Défis', it: 'Sfide', de: 'Herausforderungen' },
  retoName_alma: { es: 'Alma de Pueblo', eu: 'Herriaren arima', en: 'Village Soul', pt: 'Alma de Aldeia', fr: 'Âme de Village', it: 'Anima del Borgo', de: 'Dorfseele' },
  retoDesc_alma: { es: 'Pueblos', eu: 'Herriak', en: 'Villages', pt: 'Aldeias', fr: 'Villages', it: 'Borghi', de: 'Dörfer' },
  retoName_hiritarra: { es: 'Cosmopolita', eu: 'Hiritarra', en: 'Urbanite', pt: 'Cosmopolita', fr: 'Cosmopolite', it: 'Cosmopolita', de: 'Kosmopolit' },
  retoDesc_hiritarra: { es: 'Ciudades', eu: 'Hiriak', en: 'Cities', pt: 'Cidades', fr: 'Villes', it: 'Città', de: 'Städte' },
  retoName_naturazalea: { es: 'Amante de la Naturaleza', eu: 'Naturazalea', en: 'Nature Lover', pt: 'Amante da Natureza', fr: 'Amoureux de la Nature', it: 'Amante della Natura', de: 'Naturfreund' },
  retoDesc_naturazalea: { es: 'Parajes naturales', eu: 'Natura-parajeak', en: 'Nature spots', pt: 'Paragens naturais', fr: 'Sites naturels', it: 'Siti naturali', de: 'Naturorte' },
  retoName_ondarezalea: { es: 'Guardián del Patrimonio', eu: 'Ondarezalea', en: 'Heritage Guardian', pt: 'Guardião do Património', fr: 'Gardien du Patrimoine', it: 'Custode del Patrimonio', de: 'Hüter des Kulturerbes' },
  retoDesc_ondarezalea: { es: 'Lugares históricos', eu: 'Ondare-lekuak', en: 'Heritage sites', pt: 'Locais históricos', fr: 'Sites historiques', it: 'Siti storici', de: 'Historische Orte' },
  retoName_kartografoa: { es: 'El Cartógrafo', eu: 'Kartografoa', en: 'Cartographer', pt: 'O Cartógrafo', fr: 'Le Cartographe', it: 'Il Cartografo', de: 'Der Kartograf' },
  retoDesc_kartografoa: { es: 'Nuevos rincones registrados', eu: 'Erregistratutako leku berriak', en: 'New spots registered', pt: 'Novos recantos registados', fr: 'Nouveaux lieux enregistrés', it: 'Nuovi luoghi registrati', de: 'Neue Orte registriert' },
  retoName_ojo: { es: 'Ojo de Fotógrafo', eu: 'Argazkilariaren begia', en: 'Photographer Eye', pt: 'Olho de Fotógrafo', fr: 'Œil de Photographe', it: 'Occhio da Fotografo', de: 'Fotografenblick' },
  retoDesc_ojo: { es: 'Fotos publicadas', eu: 'Argitaratutako argazkiak', en: 'Published photos', pt: 'Fotos publicadas', fr: 'Photos publiées', it: 'Foto pubblicate', de: 'Veröffentlichte Fotos' },
  retoName_guia: { es: 'Guía de viajes', eu: 'Bidaia-gida', en: 'Travel Guide', fr: 'Guide de voyage', it: 'Guida di viaggio', de: 'Reiseführer', pt: 'Guia de viagens' },
  retoDesc_guia: { es: 'Lugares valorados', eu: 'Balorazioak', en: 'Places reviewed', pt: 'Lugares avaliados', fr: 'Lieux évalués', it: 'Luoghi valutati', de: 'Bewertete Orte' },
  tierBronze: { es: 'Bronce', eu: 'Brontzea', en: 'Bronze', pt: 'Bronze', fr: 'Bronze', it: 'Bronzo', de: 'Bronze' },
  tierSilver: { es: 'Plata', eu: 'Zilarra', en: 'Silver', pt: 'Prata', fr: 'Argent', it: 'Argento', de: 'Silber' },
  tierGold: { es: 'Oro'.replace('Or', 'Oro'), eu: 'Urrea', en: 'Gold', pt: 'Ouro', fr: 'Or', it: 'Oro', de: 'Gold' },
  tierPlatinum: { es: 'Platino', eu: 'Platinoa', en: 'Platinum', pt: 'Platina', fr: 'Platine', it: 'Platino', de: 'Platin' },
  tierLegend: { es: 'Leyenda', eu: 'Kondaira', en: 'Legend', pt: 'Lenda', fr: 'Légende', it: 'Leggenda', de: 'Legende' },
  nextTier: { es: '{value} / {total} para {tier}', eu: '{value} / {total} {tier} lortzeko', en: '{value} / {total} to {tier}', pt: '{value} / {total} para {tier}', fr: '{value} / {total} pour {tier}', it: '{value} / {total} per {tier}', de: '{value} / {total} bis {tier}' },
  tierDone: { es: 'Reto completado', eu: 'Erronka osatuta', en: 'Challenge completed', pt: 'Desafio concluído', fr: 'Défi accompli', it: 'Sfida completata', de: 'Herausforderung abgeschlossen' },
  tierNone: { es: 'Sin medalla todavía', eu: 'Oraindik domina gabe', en: 'No medal yet', pt: 'Ainda sem medalha', fr: 'Aucune médaille encore', it: 'Nessuna medaglia ancora', de: 'Noch keine Medaille' },

  portfolioTitle: { es: 'Mi portafolio y palmarés', eu: 'Nire Argazkiak', en: 'My Photography & Awards', pt: 'O meu portfólio e prémios', fr: 'Mon portfolio et palmarès', it: 'Il mio portfolio e premi', de: 'Mein Portfolio & Auszeichnungen' },
  trophiesTitle: { es: 'Palmarés', eu: 'Sarituak', en: 'Awards', pt: 'Palmarés', fr: 'Palmarès', it: 'Palmarès', de: 'Auszeichnungen' },
  noTrophies: { es: 'Aún no tienes premios', eu: 'Saririk irabazi gabe zaude', en: 'No awards yet', pt: 'Ainda não tens prémios', fr: 'Pas encore de prix', it: 'Nessun premio ancora', de: 'Noch keine Auszeichnungen' },
  awardMonth: { es: 'Foto del Mes', eu: 'Hilabeteko argazkia', en: 'Photo of the Month', pt: 'Foto do Mês', fr: 'Photo du Mois', it: 'Foto del Mese', de: 'Foto des Monats' },
  awardYear: { es: 'Foto del Año', eu: 'Urteko argazkia', en: 'Photo of the Year', pt: 'Foto do Ano', fr: "Photo de l'Année", it: "Foto dell'Anno", de: 'Foto des Jahres' },
  medalGold: { es: 'Oro', eu: 'Urrezkoa', en: 'Gold', pt: 'Ouro', fr: 'Or', it: 'Oro', de: 'Gold' },
  medalSilver: { es: 'Plata', eu: 'Zilarrezkoa', en: 'Silver', pt: 'Prata', fr: 'Argent', it: 'Argento', de: 'Silber' },
  medalBronze: { es: 'Bronce', eu: 'Brontzezkoa', en: 'Bronze', pt: 'Bronze', fr: 'Bronze', it: 'Bronzo', de: 'Bronze' },
  masterpieceTitle: { es: 'Obra Maestra', eu: 'Obra maisua', en: 'Masterpiece', pt: 'Obra-prima', fr: "Chef-d'œuvre", it: 'Capolavoro', de: 'Meisterwerk' },
  likesCount: { es: '{n} likes', eu: '{n} like', en: '{n} likes', pt: '{n} gostos', fr: '{n} likes', it: '{n} like', de: '{n} Likes' },
  noPhotos: { es: 'Aún no has subido fotos', eu: 'Oraindik ez duzu argazkirik igo', en: 'You have not uploaded any photos yet', pt: 'Ainda não carregaste fotos', fr: "Tu n'as encore publié aucune photo", it: 'Non hai ancora caricato foto', de: 'Du hast noch keine Fotos hochgeladen' },
  sortVotes: { es: 'Más votadas', eu: 'Gehien bozkatuak', en: 'Most voted', pt: 'Mais votadas', fr: 'Plus votées', it: 'Più votate', de: 'Meistbewertet' },
  sortAwards: { es: 'Premiadas', eu: 'Sarituak', en: 'Awarded', pt: 'Premiadas', fr: 'Primées', it: 'Premiate', de: 'Prämiert' },
  sortRecent: { es: 'Recientes', eu: 'Berrienak', en: 'Recent', pt: 'Recentes', fr: 'Récentes', it: 'Recenti', de: 'Neueste' },

  rankingTitle: { es: 'Mis rincones conquistados en el ranking mundial', eu: 'Egondako lekuak rankingaren arabera', en: 'My conquered spots in the world ranking', pt: 'Os meus recantos conquistados no ranking mundial', fr: 'Mes lieux conquis dans le classement mondial', it: 'I miei luoghi conquistati nella classifica mondiale', de: 'Meine eroberten Orte im Weltranking' },
  filterAll: { es: 'Todos', eu: 'Guztiak', en: 'All', pt: 'Todos', fr: 'Tous', it: 'Tutti', de: 'Alle' },
  filterCities: { es: 'Ciudades', eu: 'Hiriak', en: 'Cities', pt: 'Cidades', fr: 'Villes', it: 'Città', de: 'Städte' },
  filterVillages: { es: 'Pueblos', eu: 'Herriak', en: 'Villages', pt: 'Aldeias', fr: 'Villages', it: 'Borghi', de: 'Dörfer' },
  filterNature: { es: 'Naturaleza', eu: 'Natura', en: 'Nature', pt: 'Natureza', fr: 'Nature', it: 'Natura', de: 'Natur' },
  filterHeritage: { es: 'Patrimonio', eu: 'Ondarea', en: 'Heritage', pt: 'Património', fr: 'Patrimoine', it: 'Patrimonio', de: 'Kulturerbe' },
  viewOnMapBtn: { es: 'Ver en el mapa', eu: 'Ikusi mapan', en: 'View on map', pt: 'Ver no mapa', fr: 'Voir sur la carte', it: 'Vedi sulla mappa', de: 'Auf der Karte sehen' },
  emptySpots: { es: 'Aún no has visitado ningún rincón', eu: 'Oraindik ez duzu lekurik bisitatu', en: 'You have not visited any spots yet', pt: 'Ainda não visitaste nenhum recanto', fr: "Tu n'as encore visité aucun lieu", it: 'Non hai ancora visitato nessun luogo', de: 'Du hast noch keine Orte besucht' },
  noMatches: { es: 'No hay rincones en esta categoría', eu: 'Kategoria honetan ez dago lekurik', en: 'No spots in this category', pt: 'Não há recantos nesta categoria', fr: 'Aucun lieu dans cette catégorie', it: 'Nessun luogo in questa categoria', de: 'Keine Orte in dieser Kategorie' },
  loadMore: { es: 'Mostrar más', eu: 'Erakutsi gehiago', en: 'Show more', pt: 'Mostrar mais', fr: 'Afficher plus', it: 'Mostra altro', de: 'Mehr anzeigen' },
  showingCounter: { es: 'Mostrando {current} de {total}', eu: '{total}-(e)tik {current} erakusten', en: 'Showing {current} of {total}', pt: 'A mostrar {current} de {total}', fr: 'Affichage de {current} sur {total}', it: 'Visualizzati {current} di {total}', de: '{current} von {total} angezeigt' },
} as const;

export type PassportKey = keyof typeof STRINGS;

export function toPassportLang(code: LangCode): PassportLang {
  if (code === 'EUS') return 'eu';
  if (code === 'ES') return 'es';
  if (code === 'FR') return 'fr';
  if (code === 'IT') return 'it';
  if (code === 'DE') return 'de';
  if (code === 'PT') return 'pt';
  return 'en';
}

export function passportLocale(lang: PassportLang): string {
  if (lang === 'es') return 'es-ES';
  if (lang === 'eu') return 'eu-ES';
  if (lang === 'fr') return 'fr-FR';
  if (lang === 'it') return 'it-IT';
  if (lang === 'de') return 'de-DE';
  if (lang === 'pt') return 'pt-PT';
  return 'en-US';
}

export function createPassportT(lang: PassportLang) {
  return (key: PassportKey, vars?: Record<string, string | number>): string => {
    const entry = STRINGS[key] as Record<string, string>;
    let text: string = entry[lang] ?? entry.en;
    if (vars) for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(String(value));
    return text;
  };
}

export type PassportT = ReturnType<typeof createPassportT>;