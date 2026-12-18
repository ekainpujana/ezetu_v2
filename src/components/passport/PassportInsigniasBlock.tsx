import { useMemo, useState } from 'react';
import {
  Award, Compass, Flag, Globe2, Heart, Layers, Lock, Check,
  Sparkles, Trophy, Users,
} from 'lucide-react';
import type { Photo, PhotoAward, Spot } from '@/lib/types';
import type { PassportLang } from '@/lib/passport-strings';
import type { ConquestSnapshot } from '@/lib/passport-conquest';
import type { ContinentId } from '@/lib/world-countries';

interface PassportInsigniasBlockProps {
  lang: PassportLang;
  visitedSpots: Spot[];
  ownPhotos: Photo[];
  awards: PhotoAward[];
  followedCount: number;
  snapshot: ConquestSnapshot;
}

type GroupKey = 'geo' | 'continents' | 'community';

interface InsigniaDef {
  id: string;
  group: GroupKey;
  icon: typeof Award;
  png?: string; // Ejemplo futuro: '/badges/explorador_4x4.png'
  gradient: string;
  ring: string;
  current: number;
  target: number;
  title: Record<PassportLang, string>;
  desc: Record<PassportLang, string>;
}

const UI: Record<PassportLang, {
  title: string;
  subtitle: (got: number, total: number) => string;
  all: string;
  unlocked: string;
  groups: Record<GroupKey, string>;
  revealed: string;
}> = {
  es: {
    title: 'Insignias de Conquista',
    subtitle: (g, t) => `${g} de ${t} insignias reveladas`,
    all: 'Todas',
    unlocked: 'Conseguidas',
    groups: { geo: 'Países y Exploración', continents: 'Continentes y Planeta', community: 'Fotografía y Comunidad' },
    revealed: '¡Desbloqueada!',
  },
  eu: {
    title: 'Konkista Intsigniak',
    subtitle: (g, t) => `${t} intsigniatik ${g} lortuta`,
    all: 'Denak',
    unlocked: 'Lortuak',
    groups: { geo: 'Herrialdeak eta Esplorazioa', continents: 'Kontinenteak eta Planeta', community: 'Argazkigintza eta Komunitatea' },
    revealed: 'Lortuta!',
  },
  en: {
    title: 'Conquest Badges',
    subtitle: (g, t) => `${g} of ${t} badges revealed`,
    all: 'All',
    unlocked: 'Unlocked',
    groups: { geo: 'Countries & Exploration', continents: 'Continents & World', community: 'Photography & Community' },
    revealed: 'Unlocked!',
  },
  pt: {
    title: 'Insígnias de Conquista',
    subtitle: (g, t) => `${g} de ${t} insígnias reveladas`,
    all: 'Todas',
    unlocked: 'Conquistadas',
    groups: { geo: 'Países e Exploração', continents: 'Continentes e Planeta', community: 'Fotografia e Comunidade' },
    revealed: 'Desbloqueada!',
  },
  fr: {
    title: 'Badges de Conquête',
    subtitle: (g, t) => `${g} badges révélés sur ${t}`,
    all: 'Tous',
    unlocked: 'Obtenus',
    groups: { geo: 'Pays & Exploration', continents: 'Continents & Planète', community: 'Photo & Communauté' },
    revealed: 'Débloqué !',
  },
  de: {
    title: 'Eroberungs-Abzeichen',
    subtitle: (g, t) => `${g} von ${t} Abzeichen freigeschaltet`,
    all: 'Alle',
    unlocked: 'Erreicht',
    groups: { geo: 'Länder & Entdeckung', continents: 'Kontinente & Welt', community: 'Fotografie & Community' },
    revealed: 'Freigeschaltet!',
  },
  it: {
    title: 'Distintivi di Conquista',
    subtitle: (g, t) => `${g} su ${t} distintivi sbloccati`,
    all: 'Tutti',
    unlocked: 'Ottenuti',
    groups: { geo: 'Paesi ed Esplorazione', continents: 'Continenti e Pianeta', community: 'Fotografia e Community' },
    revealed: 'Sbloccato!',
  },
};

const EH_PROVS = new Set(['bizkaia', 'gipuzkoa', 'araba', 'nafarroa', 'lapurdi', 'behe nafarroa', 'zuberoa']);

export function PassportInsigniasBlock({
  lang,
  visitedSpots,
  ownPhotos,
  awards,
  followedCount,
  snapshot,
}: PassportInsigniasBlockProps) {
  const ui = UI[lang] ?? UI.es;
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);

  const items = useMemo<InsigniaDef[]>(() => {
    const cats = new Set(visitedSpots.map((s) => s.category));
    const continentsDone = new Set<ContinentId>(
      snapshot.continents.filter((c) => c.visited).map((c) => c.id),
    );
    const hasNorth = visitedSpots.some((s) => s.latitude > 0);
    const hasSouth = visitedSpots.some((s) => s.latitude < 0);
    const hemispheres = (hasNorth ? 1 : 0) + (hasSouth ? 1 : 0);
    const maxPhotoLikes = ownPhotos.reduce((m, p) => Math.max(m, Number(p.likes) || 0), 0);
    const ehCount = new Set(
      visitedSpots
        .map((s) => s.euskal_herria?.toLowerCase().trim())
        .filter((v): v is string => Boolean(v && EH_PROVS.has(v))),
    ).size;

    const list: InsigniaDef[] = [
      // Países y Exploración
      ...(lang === 'eu'
        ? [{
            id: 'eh_zazpi',
            group: 'geo' as const,
            icon: Flag,
            gradient: 'from-emerald-500 via-red-500 to-emerald-600',
            ring: 'ring-emerald-400/70',
            current: ehCount,
            target: 7,
            title: { es: 'Zazpiak Bat', eu: 'Zazpiak Bat', en: 'Zazpiak Bat', pt: 'Zazpiak Bat', fr: 'Zazpiak Bat', de: 'Zazpiak Bat', it: 'Zazpiak Bat' },
            desc: { es: '7 territorios', eu: 'Euskal Herriko 7 lurraldeak bisitatu', en: '7 territories', pt: '7 territórios', fr: '7 territoires', de: '7 Gebiete', it: '7 territori' },
          }]
        : []),
      {
        id: 'explorador_4x4',
        group: 'geo',
        icon: Layers,
        gradient: 'from-emerald-500 to-teal-600',
        ring: 'ring-emerald-400/70',
        current: cats.size,
        target: 4,
        title: { es: 'Explorador 4×4', eu: 'Esploratzaile 4×4', en: '4×4 Explorer', pt: 'Explorador 4×4', fr: 'Explorateur 4×4', de: '4×4-Entdecker', it: 'Esploratore 4×4' },
        desc: { es: '1 ciudad, 1 pueblo, 1 naturaleza y 1 patrimonio', eu: 'Hiri 1, herri 1, natura 1 eta ondare 1', en: '1 city, 1 village, 1 nature & 1 heritage', pt: '1 cidade, 1 aldeia, 1 natureza e 1 património', fr: '1 ville, 1 village, 1 nature et 1 patrimoine', de: '1 Stadt, 1 Dorf, 1 Natur & 1 Kulturerbe', it: '1 città, 1 borgo, 1 natura e 1 patrimonio' },
      },
      {
        id: 'countries_3',
        group: 'geo',
        icon: Flag,
        gradient: 'from-sky-500 to-blue-600',
        ring: 'ring-sky-400/70',
        current: snapshot.countriesVisited,
        target: 3,
        title: { es: '3 Países', eu: '3 Herrialde', en: '3 Countries', pt: '3 Países', fr: '3 Pays', de: '3 Länder', it: '3 Paesi' },
        desc: { es: 'Visita 3 países distintos', eu: '3 herrialde desberdin bisitatu', en: 'Visit 3 different countries', pt: 'Visita 3 países diferentes', FR: '', fr: 'Visite 3 pays différents', de: 'Besuche 3 verschiedene Länder', it: 'Visita 3 paesi diversi' } as Record<PassportLang, string>,
      },
      {
        id: 'countries_8',
        group: 'geo',
        icon: Flag,
        gradient: 'from-blue-500 to-indigo-600',
        ring: 'ring-blue-400/70',
        current: snapshot.countriesVisited,
        target: 8,
        title: { es: '8 Países', eu: '8 Herrialde', en: '8 Countries', pt: '8 Países', fr: '8 Pays', de: '8 Länder', it: '8 Paesi' },
        desc: { es: 'Visita 8 países distintos', eu: '8 herrialde desberdin bisitatu', en: 'Visit 8 different countries', pt: 'Visita 8 países diferentes', fr: 'Visite 8 pays différents', de: 'Besuche 8 verschiedene Länder', it: 'Visita 8 paesi diversi' },
      },
      {
        id: 'countries_15',
        group: 'geo',
        icon: Flag,
        gradient: 'from-amber-500 to-orange-600',
        ring: 'ring-amber-400/70',
        current: snapshot.countriesVisited,
        target: 15,
        title: { es: '15 Países', eu: '15 Herrialde', en: '15 Countries', pt: '15 Países', fr: '15 Pays', de: '15 Länder', it: '15 Paesi' },
        desc: { es: 'Visita 15 países distintos', eu: '15 herrialde desberdin bisitatu', en: 'Visit 15 different countries', pt: 'Visita 15 países diferentes', fr: 'Visite 15 pays différents', de: 'Besuche 15 verschiedene Länder', it: 'Visita 15 paesi diversi' },
      },
      {
        id: 'countries_25',
        group: 'geo',
        icon: Award,
        gradient: 'from-orange-500 to-rose-600',
        ring: 'ring-orange-400/70',
        current: snapshot.countriesVisited,
        target: 25,
        title: { es: '25 Países', eu: '25 Herrialde', en: '25 Countries', pt: '25 Países', fr: '25 Pays', de: '25 Länder', it: '25 Paesi' },
        desc: { es: 'Visita 25 países distintos', eu: '25 herrialde desberdin bisitatu', en: 'Visit 25 different countries', pt: 'Visita 25 países diferentes', fr: 'Visite 25 pays différents', de: 'Besuche 25 verschiedene Länder', it: 'Visita 25 paesi diversi' },
      },
      {
        id: 'countries_40',
        group: 'geo',
        icon: Trophy,
        gradient: 'from-yellow-400 via-amber-500 to-orange-600',
        ring: 'ring-yellow-400/80',
        current: snapshot.countriesVisited,
        target: 40,
        title: { es: '40 Países', eu: '40 Herrialde', en: '40 Countries', pt: '40 Países', fr: '40 Pays', de: '40 Länder', it: '40 Paesi' },
        desc: { es: 'Visita 40 países distintos', eu: '40 herrialde desberdin bisitatu', en: 'Visit 40 different countries', pt: 'Visita 40 países diferentes', fr: 'Visite 40 pays différents', de: 'Besuche 40 verschiedene Länder', it: 'Visita 40 paesi diversi' },
      },

      // Continentes y Planeta
      {
        id: 'cont_europe',
        group: 'continents',
        icon: Globe2,
        gradient: 'from-blue-500 to-sky-600',
        ring: 'ring-blue-400/70',
        current: continentsDone.has('europe') ? 1 : 0,
        target: 1,
        title: { es: 'Europa', eu: 'Europa', en: 'Europe', pt: 'Europa', fr: 'Europe', de: 'Europa', it: 'Europa' },
        desc: { es: 'Visita algún lugar de Europa', eu: 'Europa bisitatu', en: 'Visit Europe', pt: 'Visita a Europa', fr: 'Visite l’Europe', de: 'Besuche Europa', it: 'Visita l’Europa' },
      },
      {
        id: 'cont_africa',
        group: 'continents',
        icon: Globe2,
        gradient: 'from-emerald-500 to-green-700',
        ring: 'ring-emerald-400/70',
        current: continentsDone.has('africa') ? 1 : 0,
        target: 1,
        title: { es: 'África', eu: 'Afrika', en: 'Africa', pt: 'África', fr: 'Afrique', de: 'Afrika', it: 'Africa' },
        desc: { es: 'Visita algún lugar de África', eu: 'Afrika bisitatu', en: 'Visit Africa', pt: 'Visita África', fr: 'Visite l’Afrique', de: 'Besuche Afrika', it: 'Visita l’Africa' },
      },
      {
        id: 'cont_asia',
        group: 'continents',
        icon: Globe2,
        gradient: 'from-amber-500 to-red-600',
        ring: 'ring-amber-400/70',
        current: continentsDone.has('asia') ? 1 : 0,
        target: 1,
        title: { es: 'Asia', eu: 'Asia', en: 'Asia', pt: 'Ásia', fr: 'Asie', de: 'Asien', it: 'Asia' },
        desc: { es: 'Visita algún lugar de Asia', eu: 'Asia bisitatu', en: 'Visit Asia', pt: 'Visita a Ásia', fr: 'Visite l’Asie', de: 'Besuche Asien', it: 'Visita l’Asia' },
      },
      {
        id: 'cont_americas',
        group: 'continents',
        icon: Globe2,
        gradient: 'from-rose-500 to-pink-600',
        ring: 'ring-rose-400/70',
        current: continentsDone.has('americas') ? 1 : 0,
        target: 1,
        title: { es: 'América', eu: 'Amerika', en: 'Americas', pt: 'América', fr: 'Amériques', de: 'Amerika', it: 'Americhe' },
        desc: { es: 'Visita algún lugar de América', eu: 'Amerika bisitatu', en: 'Visit the Americas', pt: 'Visita a América', fr: 'Visite les Amériques', de: 'Besuche Amerika', it: 'Visita le Americhe' },
      },
      {
        id: 'cont_oceania',
        group: 'continents',
        icon: Globe2,
        gradient: 'from-teal-400 to-cyan-600',
        ring: 'ring-teal-400/70',
        current: continentsDone.has('oceania') ? 1 : 0,
        target: 1,
        title: { es: 'Oceanía', eu: 'Ozeania', en: 'Oceania', pt: 'Oceânia', fr: 'Océanie', de: 'Ozeanien', it: 'Oceania' },
        desc: { es: 'Visita algún lugar de Oceanía', eu: 'Ozeania bisitatu', en: 'Visit Oceania', pt: 'Visita a Oceânia', fr: 'Visite l’Océanie', de: 'Besuche Ozeanien', it: 'Visita l’Oceania' },
      },
      {
        id: 'continents_2',
        group: 'continents',
        icon: Compass,
        gradient: 'from-cyan-500 to-blue-600',
        ring: 'ring-cyan-400/70',
        current: continentsDone.size,
        target: 2,
        title: { es: '2 Continentes', eu: '2 Kontinente', en: '2 Continents', pt: '2 Continentes', fr: '2 Continents', de: '2 Kontinente', it: '2 Continenti' },
        desc: { es: 'Alcanza 2 continentes distintos', eu: '2 kontinente bisitatu', en: 'Visit 2 continents', pt: 'Visita 2 continentes', fr: 'Visite 2 continents', de: 'Besuche 2 Kontinente', it: 'Visita 2 continenti' },
      },
      {
        id: 'continents_3',
        group: 'continents',
        icon: Compass,
        gradient: 'from-indigo-500 to-violet-600',
        ring: 'ring-indigo-400/70',
        current: continentsDone.size,
        target: 3,
        title: { es: '3 Continentes', eu: '3 Kontinente', en: '3 Continents', pt: '3 Continentes', fr: '3 Continents', de: '3 Kontinente', it: '3 Continenti' },
        desc: { es: 'Alcanza 3 continentes distintos', eu: '3 kontinente bisitatu', en: 'Visit 3 continents', pt: 'Visita 3 continentes', fr: 'Visite 3 continents', de: 'Besuche 3 Kontinente', it: 'Visita 3 continenti' },
      },
      {
        id: 'continents_4',
        group: 'continents',
        icon: Compass,
        gradient: 'from-purple-500 to-fuchsia-600',
        ring: 'ring-purple-400/70',
        current: continentsDone.size,
        target: 4,
        title: { es: '4 Continentes', eu: '4 Kontinente', en: '4 Continents', pt: '4 Continentes', fr: '4 Continents', de: '4 Kontinente', it: '4 Continenti' },
        desc: { es: 'Alcanza 4 continentes distintos', eu: '4 kontinente bisitatu', en: 'Visit 4 continents', pt: 'Visita 4 continentes', fr: 'Visite 4 continents', de: 'Besuche 4 Kontinente', it: 'Visita 4 continenti' },
      },
      {
        id: 'continents_5',
        group: 'continents',
        icon: Trophy,
        gradient: 'from-yellow-400 via-amber-500 to-rose-500',
        ring: 'ring-yellow-400/80',
        current: continentsDone.size,
        target: 5,
        title: { es: '5 Continentes', eu: '5 Kontinente', en: '5 Continents', pt: '5 Continentes', fr: '5 Continents', de: '5 Kontinente', it: '5 Continenti' },
        desc: { es: 'Alcanza 5 continentes distintos', eu: '5 kontinente bisitatu', en: 'Visit 5 continents', pt: 'Visita 5 continentes', fr: 'Visite 5 continents', de: 'Besuche 5 Kontinente', it: 'Visita 5 continenti' },
      },
      {
        id: 'two_hemispheres',
        group: 'continents',
        icon: Globe2,
        gradient: 'from-emerald-400 via-sky-500 to-indigo-600',
        ring: 'ring-sky-400/80',
        current: hemispheres,
        target: 2,
        title: { es: '2 Hemisferios', eu: '2 Hemisferioak', en: '2 Hemispheres', pt: '2 Hemisférios', fr: '2 Hémisphères', de: '2 Hemisphären', it: '2 Emisferi' },
        desc: { es: 'Visita el hemisferio norte y el sur', eu: 'Ipar eta hego hemisferioak bisitatu', en: 'Visit both Northern & Southern hemispheres', pt: 'Visita os hemisférios norte e sul', fr: 'Visite les deux hémisphères', de: 'Besuche Nord- und Südhalbkugel', it: 'Visita emisfero nord e sud' },
      },

      // Fotografía y Comunidad
      {
        id: 'awarded_photo',
        group: 'community',
        icon: Trophy,
        gradient: 'from-amber-400 via-yellow-500 to-orange-500',
        ring: 'ring-amber-400/80',
        current: awards.length,
        target: 1,
        title: { es: 'Foto Premiada', eu: 'Argazki Saritua', en: 'Awarded Photo', pt: 'Foto Premiada', fr: 'Photo Primée', de: 'Prämiertes Foto', it: 'Foto Premiata' },
        desc: { es: 'Gana alguna foto del mes o del año', eu: 'Irabazi argazki sarituen bat', en: 'Win Photo of the Month or Year', pt: 'Ganha uma foto do mês ou do ano', fr: 'Remporte une photo du mois ou année', de: 'Gewinne Foto des Monats oder Jahres', it: 'Vinci una foto del mese o dell’anno' },
      },
      {
        id: 'photo_likes_10',
        group: 'community',
        icon: Sparkles,
        gradient: 'from-pink-500 to-rose-500',
        ring: 'ring-pink-400/70',
        current: maxPhotoLikes,
        target: 10,
        title: { es: 'Foto Destacada', eu: 'Argazki Nabarmena', en: 'Featured Shot', pt: 'Foto em Destaque', fr: 'Photo Vedette', de: 'Top-Foto', it: 'Scatto in Evidenza' },
        desc: { es: 'Consigue 10 likes en una misma foto', eu: 'Lortu 10 atsegin argazki berean', en: 'Reach 10 likes on a single photo', pt: 'Consegue 10 gostos numa mesma foto', fr: 'Obtiens 10 likes sur une même photo', de: 'Erhalte 10 Likes für ein Foto', it: 'Ottieni 10 like su una stessa foto' },
      },
      {
        id: 'photo_likes_25',
        group: 'community',
        icon: Heart,
        gradient: 'from-rose-500 via-pink-500 to-amber-500',
        ring: 'ring-rose-400/80',
        current: maxPhotoLikes,
        target: 25,
        title: { es: 'Foto Viral', eu: 'Argazki Birala', en: 'Viral Shot', pt: 'Foto Viral', fr: 'Photo Virale', de: 'Virales Foto', it: 'Foto Virale' },
        desc: { es: 'Consigue 25 likes en una misma foto', eu: 'Lortu 25 atsegin argazki berean', en: 'Reach 25 likes on a single photo', pt: 'Consegue 25 gostos numa mesma foto', fr: 'Obtiens 25 likes sur une même photo', de: 'Erhalte 25 Likes für ein Foto', it: 'Ottieni 25 like su una stessa foto' },
      },
      {
        id: 'follow_5',
        group: 'community',
        icon: Users,
        gradient: 'from-sky-500 to-cyan-600',
        ring: 'ring-sky-400/70',
        current: followedCount,
        target: 5,
        title: { es: 'Red Viajera', eu: 'Bidaiari Sarea', en: 'Travel Circle', pt: 'Círculo Viajante', fr: 'Cercle Voyageur', de: 'Reisekreis', it: 'Cerchia Viaggi' },
        desc: { es: 'Sigue a 5 fotógrafos o usuarios', eu: 'Jarraitu 5 erabiltzaileri', en: 'Follow 5 photographers', pt: 'Segue 5 fotógrafos', fr: 'Suis 5 photographes', de: 'Folge 5 Fotografen', it: 'Segui 5 fotografi' },
      },
      {
        id: 'follow_20',
        group: 'community',
        icon: Users,
        gradient: 'from-indigo-500 to-sky-600',
        ring: 'ring-indigo-400/70',
        current: followedCount,
        target: 20,
        title: { es: 'Comunidad Activa', eu: 'Komunitate Bizia', en: 'Community Builder', pt: 'Comunidade Ativa', fr: 'Esprit Communauté', de: 'Community-Fan', it: 'Spirito Community' },
        desc: { es: 'Sigue a 20 fotógrafos o usuarios', eu: 'Jarraitu 20 erabiltzaileri', en: 'Follow 20 photographers', pt: 'Segue 20 fotógrafos', fr: 'Suis 20 photographes', de: 'Folge 20 Fotografen', it: 'Segui 20 fotografi' },
      },
      {
        id: 'follow_50',
        group: 'community',
        icon: Users,
        gradient: 'from-violet-500 via-purple-500 to-pink-500',
        ring: 'ring-violet-400/80',
        current: followedCount,
        target: 50,
        title: { es: 'Gran Embajador', eu: 'Enbaxadore Handia', en: 'Grand Ambassador', pt: 'Grande Embaixador', fr: 'Grand Ambassadeur', de: 'Großer Botschafter', it: 'Grande Ambasciatore' },
        desc: { es: 'Sigue a 50 fotógrafos o usuarios', eu: 'Jarraitu 50 erabiltzaileri', en: 'Follow 50 photographers', pt: 'Segue 50 fotógrafos', fr: 'Suis 50 photographes', de: 'Folge 50 Fotografen', it: 'Segui 50 fotografi' },
      },
    ];

    return list;
  }, [visitedSpots, ownPhotos, awards.length, followedCount, snapshot, lang]);

  const unlockedCount = items.filter((i) => i.current >= i.target).length;
  const groups: GroupKey[] = ['geo', 'continents', 'community'];

  return (
    <section className="space-y-5">
      {/* Cabecera vitrina */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-[#102c46] to-[#0284C7] text-white shadow-soft">
        <div className="flex items-center gap-3">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-white/15 border border-white/25">
            <Award className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-700 leading-tight">{ui.title}</h2>
            <p className="text-xs text-white/80">{ui.subtitle(unlockedCount, items.length)}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-white/10">
          <button
            type="button"
            onClick={() => setOnlyUnlocked(false)}
            className={`px-3 py-1 rounded-full text-xs font-700 transition-colors cursor-pointer ${
              !onlyUnlocked ? 'bg-white text-slate-900' : 'text-white/80 hover:text-white'
            }`}
          >
            {ui.all} ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyUnlocked(true)}
            className={`px-3 py-1 rounded-full text-xs font-700 transition-colors cursor-pointer ${
              onlyUnlocked ? 'bg-white text-slate-900' : 'text-white/80 hover:text-white'
            }`}
          >
            {ui.unlocked} ({unlockedCount})
          </button>
        </div>
      </div>

      {groups.map((grp) => {
        const grpItems = items.filter((b) => b.group === grp);
        const visible = onlyUnlocked ? grpItems.filter((b) => b.current >= b.target) : grpItems;
        if (visible.length === 0) return null;
        const grpDone = grpItems.filter((b) => b.current >= b.target).length;

        return (
          <div key={grp} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70">
                {ui.groups[grp]}
              </h3>
              <span className="text-[11px] font-700 text-forest-700/50 dark:text-sand-300/50">
                {grpDone} / {grpItems.length}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {visible.map((b) => {
                const Icon = b.icon;
                const done = b.current >= b.target;
                const pct = Math.min(100, Math.max(0, (b.current / b.target) * 100));

                return (
                  <div
                    key={b.id}
                    className={`relative flex flex-col items-center text-center p-3.5 rounded-2xl border transition-all ${
                      done
                        ? 'bg-gradient-to-b from-white to-sand-50/90 dark:from-slate2-850 dark:to-slate2-900 border-amber-300/70 dark:border-amber-600/40 shadow-soft'
                        : 'bg-slate-50/75 dark:bg-slate2-950/45 border-dashed border-slate-200 dark:border-slate2-800'
                    }`}
                  >
                    {/* Medallón (listo para mostrar PNG propio o el escudo dibujado) */}
                    <div className="relative mt-1">
                      {b.png ? (
                        <img
                          src={b.png}
                          alt={b.title[lang] ?? b.title.es}
                          className={`w-14 h-14 object-contain transition-all ${
                            done ? 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.2)] scale-105' : 'grayscale opacity-35'
                          }`}
                        />
                      ) : (
                        <div
                          className={`relative grid place-items-center w-14 h-14 rounded-full transition-all ${
                            done
                              ? `bg-gradient-to-br ${b.gradient} text-white ring-4 ${b.ring} shadow-[0_8px_20px_-6px_rgba(2,132,199,0.5)]`
                              : 'bg-slate-200/70 dark:bg-slate2-800 text-slate-400 dark:text-slate-500 ring-2 ring-slate-300/60 dark:ring-slate2-700'
                          }`}
                        >
                          {done && (
                            <span className="absolute inset-1 rounded-full border border-white/40 pointer-events-none" />
                          )}
                          <Icon className="w-6 h-6" />
                        </div>
                      )}

                      <span
                        className={`absolute -bottom-1 -right-1 grid place-items-center w-5 h-5 rounded-full shadow text-white ${
                          done ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate2-700'
                        }`}
                      >
                        {done ? <Check className="w-3 h-3 stroke-[3]" /> : <Lock className="w-2.5 h-2.5" />}
                      </span>
                    </div>

                    <p className={`font-700 text-xs sm:text-sm mt-3 leading-tight ${done ? 'text-forest-900 dark:text-sand-100' : 'text-slate-600 dark:text-sand-300/80'}`}>
                      {b.title[lang] ?? b.title.es}
                    </p>
                    <p className="text-[11px] text-forest-700/65 dark:text-sand-300/60 mt-1 leading-snug">
                      {b.desc[lang] ?? b.desc.es}
                    </p>

                    {done ? (
                      <span className="mt-auto pt-2.5 text-[10px] font-700 uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        ✓ {ui.revealed}
                      </span>
                    ) : (
                      <div className="w-full mt-auto pt-2.5">
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate2-800 overflow-hidden">
                          <div className="h-full rounded-full bg-[#0284C7]" style={{ width: `${pct}%` }} />
                        </div>
                        {b.target > 1 && (
                          <p className="text-[10px] font-700 text-slate-500 dark:text-slate-400 mt-1">
                            {b.current} / {b.target}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}