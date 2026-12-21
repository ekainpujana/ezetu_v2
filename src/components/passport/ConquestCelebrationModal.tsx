import { useEffect, useMemo, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, ChevronRight, RotateCw, BookOpen, Stamp, Landmark } from 'lucide-react';
import type { LangCode } from '@/lib/types';
import type { ConquestRow } from '@/lib/passport-conquest';
import type { ContinentId } from '@/lib/world-countries';
import { supabase } from '@/lib/supabase';
import { FlagIcon } from '../FlagIcon';

export interface CelebrationItem {
  kind: 'country' | 'capital';
  row: ConquestRow;
  continentPrev: number;
  continentCurr: number;
  continentTotal: number;
  worldCurr: number;
  worldTotal: number;
}

interface ConquestCelebrationModalProps {
  lang: LangCode;
  item: CelebrationItem;
  remainingCount: number;
  onNext: () => void;
  onOpenPassport: () => void;
  onCloseAll: () => void;
}

const STAMP_EXTS = ['webp', 'jpg'] as const;
const SUPABASE_STAMPS_PUBLIC_URL = 'https://rbleiikyergtuxqldxfh.supabase.co/storage/v1/object/public/stamps';
const SUPABASE_POSTCARDS_PUBLIC_URL = 'https://rbleiikyergtuxqldxfh.supabase.co/storage/v1/object/public/postcards';

const CONFETTI_COLORS = ['#38a2e5', '#f59e0b', '#10b981', '#f97316', '#fde047', '#ffffff'];

const COPY: Record<LangCode, {
  newCountryBadge: string;
  newCapitalBadge: string;
  countryTitle: string;
  capitalTitle: string;
  countrySubtitle: (name: string) => string;
  capitalSubtitle: (city: string, country: string) => string;
  tiltHint: string;
  flipHint: string;
  flipBtn: string;
  progressLabel: (scope: string, curr: number, total: number) => string;
  worldTotalLabel: (curr: number, total: number) => string;
  nextBtn: (left: number) => string;
  passportBtn: string;
  continueBtn: string;
  postcardBackTitle: string;
  postcardBackStamped: string;
  continents: Record<ContinentId, string>;
}> = {
  ES: {
    newCountryBadge: 'Nuevo país conquistado',
    newCapitalBadge: 'Nueva capital iluminada',
    countryTitle: '¡Sello Oficial Estampado!',
    capitalTitle: '¡Postal Desbloqueada!',
    countrySubtitle: (n) => `${n} ya forma parte de tu pasaporte`,
    capitalSubtitle: (city, country) => `${city} (${country}) brilla ahora en tu álbum`,
    tiltHint: 'Mueve el ratón o el dedo sobre el sello ✨',
    flipHint: 'Toca la postal para girarla ↻',
    flipBtn: 'Girar postal',
    progressLabel: (s, c, t) => `${s}: ${c} / ${t}`,
    worldTotalLabel: (c, t) => `Mundo: ${c} de ${t}`,
    nextBtn: (l) => `Siguiente logro (${l})`,
    passportBtn: 'Ver mi Pasaporte',
    continueBtn: 'Seguir explorando',
    postcardBackTitle: 'CORREO DE EXPLORADOR',
    postcardBackStamped: 'CONQUISTADA HOY',
    continents: { europe: 'Europa', americas: 'América', asia: 'Asia', africa: 'África', oceania: 'Oceanía', antarctica: 'Antártida' },
  },
  EUS: {
    newCountryBadge: 'Herrialde berria konkistatuta',
    newCapitalBadge: 'Hiriburu berria argituta',
    countryTitle: 'Zigilu Ofiziala Lortuta!',
    capitalTitle: 'Postala Desblokeatuta!',
    countrySubtitle: (n) => `${n} zure pasaportean dago jada`,
    capitalSubtitle: (city, country) => `${city} (${country}) distiratsu dago orain`,
    tiltHint: 'Mugitu sagua edo hatza zigiluaren gainean ✨',
    flipHint: 'Sakatu postala biratzeko ↻',
    flipBtn: 'Postala biratu',
    progressLabel: (s, c, t) => `${s}: ${c} / ${t}`,
    worldTotalLabel: (c, t) => `Mundua: ${t}tik ${c}`,
    nextBtn: (l) => `Hurrengo lorpena (${l})`,
    passportBtn: 'Ikusi Pasaportea',
    continueBtn: 'Esploratzen jarraitu',
    postcardBackTitle: 'ESPLORATZAILE POSTA',
    postcardBackStamped: 'GAUR LORTUTA',
    continents: { europe: 'Europa', americas: 'Amerika', asia: 'Asia', africa: 'Afrika', oceania: 'Ozeania', antarctica: 'Antartika' },
  },
  EN: {
    newCountryBadge: 'New country conquered',
    newCapitalBadge: 'New capital illuminated',
    countryTitle: 'Official Stamp Unlocked!',
    capitalTitle: 'Postcard Illuminated!',
    countrySubtitle: (n) => `${n} is now stamped in your passport`,
    capitalSubtitle: (city, country) => `${city} (${country}) now glows in your album`,
    tiltHint: 'Move your cursor or finger over the stamp ✨',
    flipHint: 'Tap the postcard to flip it ↻',
    flipBtn: 'Flip postcard',
    progressLabel: (s, c, t) => `${s}: ${c} / ${t}`,
    worldTotalLabel: (c, t) => `World: ${c} of ${t}`,
    nextBtn: (l) => `Next reward (${l})`,
    passportBtn: 'Open Passport',
    continueBtn: 'Keep exploring',
    postcardBackTitle: 'EXPLORER AIRMAIL',
    postcardBackStamped: 'STAMPED TODAY',
    continents: { europe: 'Europe', americas: 'Americas', asia: 'Asia', africa: 'Africa', oceania: 'Oceania', antarctica: 'Antarctica' },
  },
  PT: {
    newCountryBadge: 'Novo país conquistado',
    newCapitalBadge: 'Nova capital iluminada',
    countryTitle: 'Carimbo Oficial Conquistado!',
    capitalTitle: 'Postal Desbloqueado!',
    countrySubtitle: (n) => `${n} já faz parte do teu passaporte`,
    capitalSubtitle: (city, country) => `${city} (${country}) brilha agora no teu álbum`,
    tiltHint: 'Move o rato ou o dedo sobre o carimbo ✨',
    flipHint: 'Toca no postal para o virar ↻',
    flipBtn: 'Virar postal',
    progressLabel: (s, c, t) => `${s}: ${c} / ${t}`,
    worldTotalLabel: (c, t) => `Mundo: ${c} de ${t}`,
    nextBtn: (l) => `Próxima conquista (${l})`,
    passportBtn: 'Ver Passaporte',
    continueBtn: 'Continuar a explorar',
    postcardBackTitle: 'CORREIO EXPLORADOR',
    postcardBackStamped: 'CONQUISTADA HOJE',
    continents: { europe: 'Europa', americas: 'América', asia: 'Ásia', africa: 'África', oceania: 'Oceânia', antarctica: 'Antártida' },
  },
  FR: {
    newCountryBadge: 'Nouveau pays conquis',
    newCapitalBadge: 'Nouvelle capitale illuminée',
    countryTitle: 'Tampon Officiel Obtenu !',
    capitalTitle: 'Carte Postale Révélée !',
    countrySubtitle: (n) => `${n} est désormais dans ton passeport`,
    capitalSubtitle: (city, country) => `${city} (${country}) s’illumine dans ton album`,
    tiltHint: 'Passe la souris ou le doigt sur le tampon ✨',
    flipHint: 'Touche la carte pour la retourner ↻',
    flipBtn: 'Retourner la carte',
    progressLabel: (s, c, t) => `${s} : ${c} / ${t}`,
    worldTotalLabel: (c, t) => `Monde : ${c} sur ${t}`,
    nextBtn: (l) => `Récompense suivante (${l})`,
    passportBtn: 'Voir mon Passeport',
    continueBtn: 'Continuer à explorer',
    postcardBackTitle: 'POSTE EXPLORATEUR',
    postcardBackStamped: 'OBTENUE AUJOURD’HUI',
    continents: { europe: 'Europe', americas: 'Amériques', asia: 'Asie', africa: 'Afrique', oceania: 'Océanie', antarctica: 'Antarctique' },
  },
  DE: {
    newCountryBadge: 'Neues Land erobert',
    newCapitalBadge: 'Neue Hauptstadt erleuchtet',
    countryTitle: 'Offizieller Stempel erhalten!',
    capitalTitle: 'Postkarte freigeschaltet!',
    countrySubtitle: (n) => `${n} ist jetzt in deinem Reisepass`,
    capitalSubtitle: (city, country) => `${city} (${country}) leuchtet jetzt in deinem Album`,
    tiltHint: 'Bewege Maus oder Finger über den Stempel ✨',
    flipHint: 'Tippe auf die Postkarte zum Drehen ↻',
    flipBtn: 'Karte drehen',
    progressLabel: (s, c, t) => `${s}: ${c} / ${t}`,
    worldTotalLabel: (c, t) => `Welt: ${c} von ${t}`,
    nextBtn: (l) => `Nächster Erfolg (${l})`,
    passportBtn: 'Zum Reisepass',
    continueBtn: 'Weiter entdecken',
    postcardBackTitle: 'ENTDECKERPOST',
    postcardBackStamped: 'HEUTE ERHALTEN',
    continents: { europe: 'Europa', americas: 'Amerika', asia: 'Asien', africa: 'Afrika', oceania: 'Ozeanien', antarctica: 'Antarktis' },
  },
  IT: {
    newCountryBadge: 'Nuovo paese conquistato',
    newCapitalBadge: 'Nuova capitale illuminata',
    countryTitle: 'Timbro Ufficiale Ottenuto!',
    capitalTitle: 'Cartolina Sbloccata!',
    countrySubtitle: (n) => `${n} è ora nel tuo passaporto`,
    capitalSubtitle: (city, country) => `${city} (${country}) ora splende nel tuo album`,
    tiltHint: 'Muovi il mouse o il dito sul timbro ✨',
    flipHint: 'Tocca la cartolina per girarla ↻',
    flipBtn: 'Gira cartolina',
    progressLabel: (s, c, t) => `${s}: ${c} / ${t}`,
    worldTotalLabel: (c, t) => `Mondo: ${c} su ${t}`,
    nextBtn: (l) => `Prossimo traguardo (${l})`,
    passportBtn: 'Vedi Passaporto',
    continueBtn: 'Continua a esplorare',
    postcardBackTitle: 'POSTA ESPLORATORE',
    postcardBackStamped: 'CONQUISTATA OGGI',
    continents: { europe: 'Europa', americas: 'Americhe', asia: 'Asia', africa: 'Africa', oceania: 'Oceania', antarctica: 'Antartide' },
  },
};

const STAMP_SILHOUETTE_PATH = (() => {
  const parts: string[] = ['M 0 0'];
  for (let x = 0; x < 120; x += 12) parts.push(`L ${x + 3} 0 A 3 3 0 0 0 ${x + 9} 0 L ${x + 12} 0`);
  for (let y = 0; y < 180; y += 12) parts.push(`L 120 ${y + 3} A 3 3 0 0 0 120 ${y + 9} L 120 ${y + 12}`);
  for (let x = 120; x > 0; x -= 12) parts.push(`L ${x - 3} 180 A 3 3 0 0 0 ${x - 9} 180 L ${x - 12} 180`);
  for (let y = 180; y > 0; y -= 12) parts.push(`L 0 ${y - 3} A 3 3 0 0 0 0 ${y - 9} L 0 ${y - 12}`);
  parts.push('Z');
  return parts.join(' ');
})();

export function ConquestCelebrationModal({
  lang,
  item,
  remainingCount,
  onNext,
  onOpenPassport,
  onCloseAll,
}: ConquestCelebrationModalProps) {
  const c = COPY[lang] ?? COPY.ES;
  const { kind, row, continentPrev, continentCurr, continentTotal, worldCurr, worldTotal } = item;

  const [extIndex, setExtIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [barPct, setBarPct] = useState(() =>
    continentTotal > 0 ? (continentPrev / continentTotal) * 100 : 0,
  );

  // Animar la barra de progreso desde el valor anterior al nuevo tras el impacto
  useEffect(() => {
    const targetPct = continentTotal > 0 ? (continentCurr / continentTotal) * 100 : 0;
    const timer = window.setTimeout(() => setBarPct(targetPct), 380);
    return () => window.clearTimeout(timer);
  }, [continentCurr, continentTotal]);

  // Vibración háptica sutil en móviles cuando cae el sello
  useEffect(() => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        const timer = window.setTimeout(() => navigator.vibrate([16, 45, 28]), 230);
        return () => window.clearTimeout(timer);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseAll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCloseAll]);

  const confettiParticles = useMemo(() => {
    return Array.from({ length: 26 }, (_, i) => {
      const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.14;
      const dist = 95 + (i % 4) * 36;
      const tx = `${Math.round(Math.cos(angle) * dist)}px`;
      const ty = `${Math.round(Math.sin(angle) * dist)}px`;
      const rot = `${(i % 2 === 0 ? 1 : -1) * (120 + i * 18)}deg`;
      const delay = `${0.19 + (i % 5) * 0.03}s`;
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const size = i % 3 === 0 ? 'w-2.5 h-2.5 rounded-full' : 'w-2 h-3 rounded-sm';
      return {
        key: i,
        color,
        size,
        style: {
          '--tx': tx,
          '--ty': ty,
          '--rot': rot,
          '--delay': delay,
          backgroundColor: color,
        } as CSSProperties,
      };
    });
  }, []);

  const showFallback = extIndex >= STAMP_EXTS.length;
  const bucket = kind === 'country' ? 'stamps' : 'postcards';
  const fallbackBase = kind === 'country' ? SUPABASE_STAMPS_PUBLIC_URL : SUPABASE_POSTCARDS_PUBLIC_URL;
  const fileName = !showFallback ? `${row.id.toLowerCase()}.${STAMP_EXTS[extIndex]}` : '';
  const assetSrc = !showFallback
    ? (supabase
        ? supabase.storage.from(bucket).getPublicUrl(fileName).data.publicUrl
        : `${fallbackBase}/${fileName}`)
    : '';

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(lang === 'EUS' ? 'eu-ES' : lang.toLowerCase(), {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date()).toUpperCase();
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [lang]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100000] grid place-items-center p-4 animate-fadeIn">
      <div
        className="absolute inset-0 bg-[#040b14]/85 backdrop-blur-md"
        onClick={onCloseAll}
      />

      {/* Foco de luz radial detrás del premio */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[460px] h-[460px] rounded-full opacity-90 blur-2xl"
        style={{
          background: kind === 'country'
            ? 'radial-gradient(circle, rgba(2,132,199,0.38) 0%, rgba(245,158,11,0.18) 45%, transparent 72%)'
            : 'radial-gradient(circle, rgba(251,191,36,0.42) 0%, rgba(249,115,22,0.18) 45%, transparent 72%)',
        }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={kind === 'country' ? c.countryTitle : c.capitalTitle}
        className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#0f2942] via-[#0a1d31] to-[#071525] border border-amber-300/35 shadow-[0_24px_70px_rgba(0,0,0,0.7)] text-white overflow-hidden animate-ezetu-impact"
      >
        <button
          type="button"
          onClick={onCloseAll}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 z-20 grid place-items-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Cabecera épica */}
        <div className="px-6 pt-6 pb-2 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-800 uppercase tracking-wider bg-amber-400/15 border border-amber-300/40 text-amber-200">
            {kind === 'country' ? <Stamp className="w-3.5 h-3.5" /> : <Landmark className="w-3.5 h-3.5" />}
            <span>{kind === 'country' ? c.newCountryBadge : c.newCapitalBadge}</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          </span>

          <h2 className="font-display text-2xl sm:text-[26px] font-800 mt-3 leading-tight bg-gradient-to-r from-white via-amber-100 to-sky-200 bg-clip-text text-transparent">
            {kind === 'country' ? c.countryTitle : c.capitalTitle}
          </h2>
          <p className="text-xs sm:text-sm text-sky-100/80 mt-1">
            {kind === 'country' ? c.countrySubtitle(row.name) : c.capitalSubtitle(row.name, row.sub)}
          </p>
        </div>

        {/* Escenario central interactivo (Sello o Postal + Onda + Confeti) */}
        <div className="relative py-5 px-6 flex flex-col items-center justify-center overflow-hidden">
          {/* Onda expansiva en el impacto */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-40 h-40 rounded-full border-2 border-amber-300/80 animate-ezetu-shockwave"
          />

          {/* Confeti radial */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
            {confettiParticles.map((p) => (
              <span
                key={p.key}
                style={p.style}
                className={`absolute ${p.size} animate-ezetu-confetti shadow-sm`}
              />
            ))}
          </div>

          {kind === 'country' ? (
            /* === SELLO DE PAÍS CON EFECTO 3D HOLOGRÁFICO === */
            <div
              onPointerMove={handlePointerMove}
              onPointerLeave={resetTilt}
              className="relative z-10 cursor-grab active:cursor-grabbing py-1"
              style={{
                perspective: '900px',
              }}
            >
              <div
                className="relative w-40 sm:w-44 aspect-[2/3] transition-transform duration-150 ease-out animate-ezetu-stamp-slam"
                style={{
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.04 : 1})`,
                  transformStyle: 'preserve-3d',
                }}
              >
                {!showFallback ? (
                  <img
                    src={assetSrc}
                    alt={row.name}
                    onError={() => setExtIndex((prev) => prev + 1)}
                    className="w-full h-full object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)]"
                  />
                ) : (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <svg viewBox="0 0 120 180" className="w-full h-full text-sky-100 drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]">
                      <path d={STAMP_SILHOUETTE_PATH} fill="currentColor" />
                    </svg>
                    <div className="absolute inset-4 border-2 border-dashed border-sky-700/40 flex flex-col items-center justify-center gap-2 text-sky-900">
                      <span className="text-[9px] font-800 tracking-[0.22em] uppercase opacity-70">EZETUZ</span>
                      <FlagIcon code={row.id} isEH={row.ikurrina} className="w-10 h-7 shadow" />
                      <span className="font-mono text-2xl font-800 tracking-wider leading-none">{row.id}</span>
                    </div>
                  </div>
                )}

                {/* Brillo diagonal inicial + reflejo holográfico al mover */}
                <div className="pointer-events-none absolute inset-2 overflow-hidden rounded-xl">
                  <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-ezetu-shimmer-sweep" />
                  {tilt.active && (
                    <div
                      className="absolute inset-0 transition-opacity duration-150"
                      style={{
                        background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.34), transparent 58%)`,
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* === POSTAL DE CAPITAL ILUMINADA + GIRO 3D === */
            <div
              onPointerMove={handlePointerMove}
              onPointerLeave={resetTilt}
              onClick={() => setFlipped((f) => !f)}
              className="relative z-10 cursor-pointer"
              style={{ perspective: '1000px' }}
            >
              <div
                className="relative w-72 sm:w-80 aspect-[3/2] transition-transform duration-500 ease-out animate-ezetu-postcard-reveal"
                style={{
                  transform: `rotateX(${tilt.rx * 0.7}deg) rotateY(${flipped ? 180 + tilt.ry * 0.7 : tilt.ry * 0.7}deg)`,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Cara Frontal */}
                <div
                  className="absolute inset-0 rounded-2xl overflow-hidden border-2 border-amber-200/70 shadow-[0_16px_36px_rgba(0,0,0,0.65)] bg-[#0f2942]"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="w-full h-full bg-gradient-to-br from-[#1b3a5c] via-[#8c3d1e] to-[#f59e0b] p-4 flex flex-col justify-between relative">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 opacity-45"
                      style={{
                        background: 'radial-gradient(circle at 75% 25%, rgba(253,224,71,0.75), transparent 55%)',
                      }}
                    />
                    <div className="relative flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/35 backdrop-blur-sm text-[10px] font-700 tracking-wider uppercase text-amber-100">
                        <FlagIcon code={row.id} isEH={row.ikurrina} className="w-4 h-3" />
                        {row.sub}
                      </span>
                      <span className="font-mono text-xs font-800 px-2 py-0.5 rounded-md border border-white/40 text-white/90">
                        {row.id}
                      </span>
                    </div>
                    <div className="relative text-left">
                      <div className="font-display text-2xl sm:text-3xl font-800 text-white drop-shadow-md leading-none">
                        {row.name}
                      </div>
                    </div>
                  </div>

                  {!showFallback && (
                    <img
                      src={assetSrc}
                      alt={row.name}
                      decoding="async"
                      onLoad={() => setImgLoaded(true)}
                      onError={() => {
                        setImgLoaded(false);
                        setExtIndex((prev) => prev + 1);
                      }}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                    />
                  )}

                  {!showFallback && (
                    <img
                      src={assetSrc}
                      alt={row.name}
                      decoding="async"
                      onLoad={() => setImgLoaded(true)}
                      onError={() => {
                        setImgLoaded(false);
                        setExtIndex((prev) => prev + 1);
                      }}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                    />
                  )}
                </div>

                  <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-ezetu-shimmer-sweep" />
                    {tilt.active && (
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.28), transparent 60%)`,
                        }}
                      />
                    )}
                  </div>
                </div>

                {/* Reverso de la Postal */}
                <div
                  className="absolute inset-0 rounded-2xl bg-[#fbf5e6] text-[#1c2b3a] border-2 border-amber-300/80 p-4 shadow-[0_16px_36px_rgba(0,0,0,0.65)] flex flex-col justify-between"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-left">
                      <span className="text-[9px] font-800 tracking-[0.22em] text-sky-800/70 uppercase">
                        {c.postcardBackTitle}
                      </span>
                      <div className="font-display text-lg font-800 text-[#0f2942] leading-tight mt-0.5">
                        {row.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-600 text-slate-600 mt-0.5">
                        <FlagIcon code={row.id} isEH={row.ikurrina} className="w-4 h-3" />
                        <span>{row.sub}</span>
                      </div>
                    </div>

                    <div className="w-12 h-14 border-2 border-dashed border-sky-700/45 rounded-md grid place-items-center bg-sky-50/60 shrink-0">
                      <span className="font-mono text-sm font-800 text-sky-900">{row.id}</span>
                    </div>
                  </div>

                  <div className="border-t border-amber-900/15 pt-2.5 flex items-center justify-between text-[10px] font-700 text-amber-900/75">
                    <span>★ {c.postcardBackStamped}</span>
                    <span className="font-mono">{todayFormatted}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Nombre del país / capital + pista interactiva */}
          <div className="relative z-10 mt-3 flex flex-col items-center gap-1.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15">
              <FlagIcon code={row.id} isEH={row.ikurrina} className="w-5 h-3.5 shadow-sm" />
              <span className="font-display text-base font-700 text-white">
                {row.name}
              </span>
            </div>

            {kind === 'country' ? (
              <span className="text-[11px] text-sky-200/70">{c.tiltHint}</span>
            ) : (
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="inline-flex items-center gap-1 text-[11px] text-amber-200/85 hover:text-amber-100 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>{c.flipBtn} · {c.flipHint}</span>
              </button>
            )}
          </div>
        </div>

        {/* Barra de progreso en directo + botones */}
        <div className="px-6 pb-6 pt-2 space-y-4">
          <div className="p-3 rounded-2xl bg-white/8 border border-white/10">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-700 text-sky-100">
                {c.progressLabel(c.continents[row.continent], continentCurr, continentTotal)}
              </span>
              <span className="font-700 text-amber-300">
                {c.worldTotalLabel(worldCurr, worldTotal)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300 transition-all duration-700 ease-out"
                style={{ width: `${Math.min(100, Math.max(3, barPct))}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            {remainingCount > 0 ? (
              <button
                type="button"
                onClick={onNext}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-800 text-sm shadow-lg hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>{c.nextBtn(remainingCount)}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenPassport}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#0284C7] to-emerald-500 text-white font-700 text-sm shadow-lg hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{c.passportBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCloseAll}
              className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-sky-100 font-600 text-sm transition-colors cursor-pointer"
            >
              {c.continueBtn}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}