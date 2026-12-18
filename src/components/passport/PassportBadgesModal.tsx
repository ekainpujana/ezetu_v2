import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Award, Footprints, Camera, Compass, MessageSquare,
  LayoutGrid, Globe2, Landmark, Heart, Trophy, Star, Flag,
} from 'lucide-react';
import type { LangCode, Photo, PhotoAward, Spot, Tip } from '@/lib/types';
import type { ConquestSnapshot } from '@/lib/passport-conquest';

interface PassportBadgesModalProps {
  lang: LangCode;
  visitedSpots: Spot[];
  ownPhotos: Photo[];
  awards: PhotoAward[];
  validTips: Tip[];
  reviewedCount: number;
  pioneerCount: number;
  totalLikes: number;
  snapshot: ConquestSnapshot;
  onClose: () => void;
}

interface BadgeDef {
  id: string;
  icon: typeof Award;
  ring: string;
  bg: string;
  iconColor: string;
  current: number;
  target: number;
  title: Record<LangCode, string>;
  desc: Record<LangCode, string>;
}

const MODAL_UI: Record<LangCode, {
  title: string;
  subtitle: (got: number, total: number) => string;
  unlockedTitle: string;
  lockedTitle: string;
}> = {
  ES: {
    title: 'Insignias de Conquista',
    subtitle: (g, t) => `${g} de ${t} insignias especiales conseguidas`,
    unlockedTitle: 'Conseguidas',
    lockedTitle: 'Por desbloquear',
  },
  EUS: {
    title: 'Konkista Intsigniak',
    subtitle: (g, t) => `${t} intsignia berezietatik ${g} lortuta`,
    unlockedTitle: 'Lortutakoak',
    lockedTitle: 'Lortzeko daudenak',
  },
  EN: {
    title: 'Conquest Badges',
    subtitle: (g, t) => `${g} of ${t} special milestone badges unlocked`,
    unlockedTitle: 'Unlocked',
    lockedTitle: 'Locked',
  },
  PT: {
    title: 'Insígnias de Conquista',
    subtitle: (g, t) => `${g} de ${t} insígnias especiais conquistadas`,
    unlockedTitle: 'Conquistadas',
    lockedTitle: 'Por desbloquear',
  },
  FR: {
    title: 'Badges de Conquête',
    subtitle: (g, t) => `${g} badges spéciaux obtenus sur ${t}`,
    unlockedTitle: 'Obtenus',
    lockedTitle: 'À débloquer',
  },
  DE: {
    title: 'Eroberungs-Abzeichen',
    subtitle: (g, t) => `${g} von ${t} besonderen Meilensteinen erreicht`,
    unlockedTitle: 'Erreicht',
    lockedTitle: 'Noch offen',
  },
  IT: {
    title: 'Distintivi di Conquista',
    subtitle: (g, t) => `${g} su ${t} distintivi speciali ottenuti`,
    unlockedTitle: 'Ottenuti',
    lockedTitle: 'Da sbloccare',
  },
};

const EH_PROVS = new Set(['bizkaia', 'gipuzkoa', 'araba', 'nafarroa', 'lapurdi', 'behe nafarroa', 'zuberoa']);

export function PassportBadgesModal({
  lang,
  visitedSpots,
  ownPhotos,
  awards,
  validTips,
  reviewedCount,
  pioneerCount,
  totalLikes,
  snapshot,
  onClose,
}: PassportBadgesModalProps) {
  const ui = MODAL_UI[lang] ?? MODAL_UI.ES;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const badges = useMemo<BadgeDef[]>(() => {
    const cats = new Set(visitedSpots.map((s) => s.category));
    const ehCount = new Set(
      visitedSpots
        .map((s) => s.euskal_herria?.toLowerCase().trim())
        .filter((v): v is string => Boolean(v && EH_PROVS.has(v))),
    ).size;
    const continentsCount = snapshot.continents.filter((c) => c.visited).length;
    const capitalsCount = snapshot.capitals.filter((c) => c.visited).length;

    return [
      {
        id: 'first_visit',
        icon: Footprints,
        ring: 'border-sky-400',
        bg: 'bg-sky-500/15',
        iconColor: 'text-sky-600 dark:text-sky-300',
        current: visitedSpots.length,
        target: 1,
        title: { ES: 'Primer Paso', EUS: 'Lehen Urratsa', EN: 'First Step', PT: 'Primeiro Passo', FR: 'Premier Pas', DE: 'Erster Schritt', IT: 'Primo Passo' },
        desc: { ES: 'Visita tu primer lugar en el mapa', EUS: 'Bisitatu zure lehen lekua mapan', EN: 'Visit your first place on the map', PT: 'Visita o teu primeiro local no mapa', FR: 'Visite ton premier lieu sur la carte', DE: 'Besuche deinen ersten Ort auf der Karte', IT: 'Visita il tuo primo luogo sulla mappa' },
      },
      {
        id: 'first_photo',
        icon: Camera,
        ring: 'border-teal-400',
        bg: 'bg-teal-500/15',
        iconColor: 'text-teal-600 dark:text-teal-300',
        current: ownPhotos.length,
        target: 1,
        title: { ES: 'Primera Captura', EUS: 'Lehen Argazkia', EN: 'First Shot', PT: 'Primeira Captura', FR: 'Premier Cliché', DE: 'Erstes Foto', IT: 'Primo Scatto' },
        desc: { ES: 'Publica tu primera foto real', EUS: 'Argitaratu zure lehen benetako argazkia', EN: 'Publish your first real photo', PT: 'Publica a tua primeira foto real', FR: 'Publie ta première vraie photo', DE: 'Veröffentliche dein erstes echtes Foto', IT: 'Pubblica la tua prima foto reale' },
      },
      {
        id: 'pioneer',
        icon: Compass,
        ring: 'border-amber-400',
        bg: 'bg-amber-500/15',
        iconColor: 'text-amber-600 dark:text-amber-300',
        current: pioneerCount,
        target: 1,
        title: { ES: 'Pionero', EUS: 'Aitzindaria', EN: 'Pioneer', PT: 'Pioneiro', FR: 'Pionnier', DE: 'Pionier', IT: 'Pioniere' },
        desc: { ES: 'Estrena un lugar nuevo en el mapa', EUS: 'Estreinatu leku berri bat mapan', EN: 'Unlock a new spot on the map', PT: 'Estreia um local novo no mapa', FR: 'Inaugure un nouveau lieu sur la carte', DE: 'Schalte einen neuen Ort frei', IT: 'Inaugura un nuovo luogo sulla mappa' },
      },
      {
        id: 'first_tip',
        icon: MessageSquare,
        ring: 'border-indigo-400',
        bg: 'bg-indigo-500/15',
        iconColor: 'text-indigo-600 dark:text-indigo-300',
        current: validTips.length,
        target: 1,
        title: { ES: 'Voz Viajera', EUS: 'Bidaiari Ahotsa', EN: 'Traveler Voice', PT: 'Voz Viajante', FR: 'Voix Voyageuse', DE: 'Reisestimme', IT: 'Voce Viaggiatrice' },
        desc: { ES: 'Escribe tu primer consejo para otros', EUS: 'Idatzi zure lehen aholkua besteentzat', EN: 'Write your first traveler tip', PT: 'Escreve a tua primeira dica', FR: 'Écris ton premier conseil', DE: 'Schreibe deinen ersten Tipp', IT: 'Scrivi il tuo primo consiglio' },
      },
      {
        id: 'all_categories',
        icon: LayoutGrid,
        ring: 'border-emerald-400',
        bg: 'bg-emerald-500/15',
        iconColor: 'text-emerald-600 dark:text-emerald-300',
        current: cats.size,
        target: 4,
        title: { ES: 'Explorador 4×4', EUS: 'Esploratzaile 4×4', EN: '4×4 Explorer', PT: 'Explorador 4×4', FR: 'Explorateur 4×4', DE: '4×4-Entdecker', IT: 'Esploratore 4×4' },
        desc: { ES: 'Visita ciudad, pueblo, naturaleza y patrimonio', EUS: 'Bisitatu hiria, herria, natura eta ondarea', EN: 'Visit city, village, nature & heritage', PT: 'Visita cidade, aldeia, natureza e património', FR: 'Visite ville, village, nature et patrimoine', DE: 'Besuche Stadt, Dorf, Natur & Kulturerbe', IT: 'Visita città, borgo, natura e patrimonio' },
      },
      {
        id: 'zazpiak_bat',
        icon: Flag,
        ring: 'border-rose-500',
        bg: 'bg-rose-500/15',
        iconColor: 'text-rose-600 dark:text-rose-300',
        current: ehCount,
        target: 7,
        title: { ES: 'Zazpiak Bat', EUS: 'Zazpiak Bat', EN: 'Zazpiak Bat', PT: 'Zazpiak Bat', FR: 'Zazpiak Bat', DE: 'Zazpiak Bat', IT: 'Zazpiak Bat' },
        desc: { ES: 'Visita los 7 territorios de Euskal Herria', EUS: 'Bisitatu Euskal Herriko 7 lurraldeak', EN: 'Visit all 7 Basque territories', PT: 'Visita os 7 territórios de Euskal Herria', FR: 'Visite les 7 provinces du Pays Basque', DE: 'Besuche alle 7 Gebiete des Baskenlands', IT: 'Visita i 7 territori di Euskal Herria' },
      },
      {
        id: 'three_continents',
        icon: Globe2,
        ring: 'border-cyan-400',
        bg: 'bg-cyan-500/15',
        iconColor: 'text-cyan-600 dark:text-cyan-300',
        current: continentsCount,
        target: 3,
        title: { ES: 'Saltamundos', EUS: 'Munduzale', EN: 'Continent Hopper', PT: 'Salta-Mundos', FR: 'Globe-Trotter', DE: 'Weltenbummler', IT: 'Girandolone' },
        desc: { ES: 'Visita lugares en 3 continentes distintos', EUS: 'Bisitatu lekuak 3 kontinente ezberdinetan', EN: 'Visit spots across 3 continents', PT: 'Visita locais em 3 continentes', FR: 'Visite des lieux sur 3 continents', DE: 'Besuche Orte auf 3 Kontinenten', IT: 'Visita luoghi in 3 continenti' },
      },
      {
        id: 'capitals_3',
        icon: Landmark,
        ring: 'border-violet-400',
        bg: 'bg-violet-500/15',
        iconColor: 'text-violet-600 dark:text-violet-300',
        current: capitalsCount,
        target: 3,
        title: { ES: 'Cazador de Capitales', EUS: 'Hiriburu Ehiztaria', EN: 'Capital Hunter', PT: 'Caçador de Capitais', FR: 'Chasseur de Capitales', DE: 'Hauptstadtjäger', IT: 'Cacciatore di Capitali' },
        desc: { ES: 'Visita 3 capitales del mundo', EUS: 'Bisitatu munduko 3 hiriburu', EN: 'Visit 3 world capitals', PT: 'Visita 3 capitais do mundo', FR: 'Visite 3 capitales du monde', DE: 'Besuche 3 Hauptstädte der Welt', IT: 'Visita 3 capitali del mondo' },
      },
      {
        id: 'ten_countries',
        icon: Award,
        ring: 'border-orange-400',
        bg: 'bg-orange-500/15',
        iconColor: 'text-orange-600 dark:text-orange-300',
        current: snapshot.countriesVisited,
        target: 10,
        title: { ES: 'Diez Sellos', EUS: 'Hamar Zigilu', EN: 'Ten Stamps', PT: 'Dez Carimbos', FR: 'Dix Tampons', DE: 'Zehn Stempel', IT: 'Dieci Timbri' },
        desc: { ES: 'Consigue sellos en 10 países distintos', EUS: 'Lortu zigiluak 10 herrialdetan', EN: 'Collect stamps in 10 countries', PT: 'Consegue carimbos em 10 países', FR: 'Obtiens des tampons dans 10 pays', DE: 'Sammle Stempel in 10 Ländern', IT: 'Ottieni timbri in 10 paesi' },
      },
      {
        id: 'ten_reviews',
        icon: Star,
        ring: 'border-yellow-400',
        bg: 'bg-yellow-500/15',
        iconColor: 'text-yellow-600 dark:text-yellow-300',
        current: reviewedCount,
        target: 10,
        title: { ES: 'Ojo Crítico', EUS: 'Iritzi Aditua', EN: 'Sharp Critic', PT: 'Olho Crítico', FR: 'Œil Critique', DE: 'Kritischer Blick', IT: 'Occhio Critico' },
        desc: { ES: 'Valora 10 lugares distintos', EUS: 'Baloratu 10 leku ezberdin', EN: 'Rate 10 different places', PT: 'Avalia 10 locais diferentes', FR: 'Évalue 10 lieux différents', DE: 'Bewerte 10 verschiedene Orte', IT: 'Valuta 10 luoghi diversi' },
      },
      {
        id: 'twenty_likes',
        icon: Heart,
        ring: 'border-pink-400',
        bg: 'bg-pink-500/15',
        iconColor: 'text-pink-600 dark:text-pink-300',
        current: totalLikes,
        target: 20,
        title: { ES: 'Mirada Admirada', EUS: 'Begirada Maitatua', EN: 'Crowd Favorite', PT: 'Olhar Admirado', FR: 'Regard Admiré', DE: 'Beliebter Blick', IT: 'Sguardo Ammirato' },
        desc: { ES: 'Suma 20 likes en tus fotografías', EUS: 'Lortu 20 atsegin zure argazkietan', EN: 'Reach 20 likes on your photos', PT: 'Soma 20 gostos nas tuas fotos', FR: 'Cumule 20 likes sur tes photos', DE: 'Erhalte 20 Likes für deine Fotos', IT: 'Raggiungi 20 like sulle tue foto' },
      },
      {
        id: 'awarded_photo',
        icon: Trophy,
        ring: 'border-amber-500',
        bg: 'bg-gradient-to-br from-amber-500/20 to-yellow-500/20',
        iconColor: 'text-amber-600 dark:text-amber-300',
        current: awards.length,
        target: 1,
        title: { ES: 'Salón de la Fama', EUS: 'Ospearen Aretoa', EN: 'Hall of Fame', PT: 'Salão da Fama', FR: 'Hall of Fame', DE: 'Ruhmeshalle', IT: 'Hall of Fame' },
        desc: { ES: 'Gana una Foto del Mes o del Año', EUS: 'Irabazi Hileko edo Urteko Argazki bat', EN: 'Win a Photo of the Month or Year', PT: 'Ganha uma Foto do Mês ou do Ano', FR: 'Remporte une Photo du Mois ou de l’Année', DE: 'Gewinne Foto des Monats oder Jahres', IT: 'Vinci una Foto del Mese o dell’Anno' },
      },
    ];
  }, [visitedSpots, ownPhotos.length, awards.length, validTips.length, reviewedCount, pioneerCount, totalLikes, snapshot]);

  const unlocked = badges.filter((b) => b.current >= b.target);
  const locked = badges.filter((b) => b.current < b.target);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] grid place-items-center p-3 sm:p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ui.title}
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-white dark:bg-slate2-900 border border-forest-100 dark:border-slate2-700 shadow-2xl overflow-hidden animate-popIn"
      >
        <div className="shrink-0 bg-gradient-to-r from-forest-700 via-forest-600 to-[#0284C7] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-white/15 border border-white/25 shrink-0">
              <Award className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-700 leading-tight truncate">{ui.title}</h2>
              <p className="text-xs text-white/80 truncate">{ui.subtitle(unlocked.length, badges.length)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid place-items-center w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {unlocked.length > 0 && (
            <div>
              <h3 className="text-xs font-700 uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3">
                ✓ {ui.unlockedTitle} ({unlocked.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {unlocked.map((b) => {
                  const Icon = b.icon;
                  return (
                    <div
                      key={b.id}
                      className="flex flex-col items-center text-center p-3.5 rounded-2xl bg-sand-50/70 dark:bg-slate2-850 border border-forest-100 dark:border-slate2-700 shadow-sm"
                    >
                      <div className={`grid place-items-center w-14 h-14 rounded-2xl border-2 ${b.ring} ${b.bg} ${b.iconColor} shadow-sm`}>
                        <Icon className="w-7 h-7" />
                      </div>
                      <p className="font-700 text-xs sm:text-sm text-forest-900 dark:text-sand-100 mt-2.5 leading-tight">
                        {b.title[lang] ?? b.title.ES}
                      </p>
                      <p className="text-[11px] text-forest-700/65 dark:text-sand-300/65 mt-1 leading-snug">
                        {b.desc[lang] ?? b.desc.ES}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {locked.length > 0 && (
            <div>
              <h3 className="text-xs font-700 uppercase tracking-wider text-forest-700/55 dark:text-sand-300/55 mb-3">
                {ui.lockedTitle} ({locked.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {locked.map((b) => {
                  const Icon = b.icon;
                  const pct = Math.min(100, Math.max(0, (b.current / b.target) * 100));
                  return (
                    <div
                      key={b.id}
                      className="flex flex-col items-center text-center p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate2-950/50 border border-dashed border-slate-200 dark:border-slate2-800 opacity-80"
                    >
                      <div className="grid place-items-center w-14 h-14 rounded-2xl border-2 border-slate-300 dark:border-slate2-700 bg-slate-100 dark:bg-slate2-800 text-slate-400 dark:text-slate-500">
                        <Icon className="w-7 h-7" />
                      </div>
                      <p className="font-700 text-xs sm:text-sm text-slate-700 dark:text-sand-200 mt-2.5 leading-tight">
                        {b.title[lang] ?? b.title.ES}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-sand-300/60 mt-1 leading-snug">
                        {b.desc[lang] ?? b.desc.ES}
                      </p>
                      {b.target > 1 && (
                        <div className="w-full mt-auto pt-2.5">
                          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate2-800 overflow-hidden">
                            <div className="h-full rounded-full bg-[#0284C7]" style={{ width: `${pct}%` }} />
                          </div>
                          <p className="text-[10px] font-700 text-slate-500 dark:text-slate-400 mt-1">
                            {b.current} / {b.target}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}