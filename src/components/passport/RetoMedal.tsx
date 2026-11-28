import { useId } from 'react';
import type { Tier } from '@/lib/passport-progress';

interface RetoMedalProps {
  tier: Tier;
  className?: string;
}

export function RetoMedal({ tier, className = 'w-10 h-10' }: RetoMedalProps) {
  const uid = useId();

  if (tier === 0) return null;

  // Nivel 4: Platino — Escudo hexagonal con gema azul hielo
  if (tier === 4) {
    return (
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} shrink-0 drop-shadow-[0_3px_8px_rgba(14,165,233,0.4)]`}>
        <defs>
          <linearGradient id={`${uid}-rim`} x1="8" y1="8" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0F9FF" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
          <linearGradient id={`${uid}-core`} x1="12" y1="14" x2="28" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#075985" />
          </linearGradient>
        </defs>
        <path d="M13 3h6l1.8 8h-5.6L13 3Z" fill="#0284C7" />
        <path d="M27 3h-6l-1.8 8h5.6L27 3Z" fill="#0369A1" />
        <path d="M20 9.5 30.5 15.5v11.5L20 37.5 9.5 27V15.5L20 9.5Z" fill={`url(#${uid}-rim)`} stroke="#E0F2FE" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M20 13 27.5 17.3v8.4L20 33.8 12.5 25.7v-8.4L20 13Z" fill={`url(#${uid}-core)`} />
        <path d="M20 16.5 24.8 23.5 20 30.5 15.2 23.5 20 16.5Z" fill="#E0F2FE" />
        <path d="M20 16.5 24.8 23.5H20V16.5Z" fill="#FFFFFF" fillOpacity="0.85" />
      </svg>
    );
  }

  // Nivel 5: Leyenda — Medallón imperial con corona dorada y núcleo esmeralda
  if (tier === 5) {
    return (
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} shrink-0 drop-shadow-[0_4px_10px_rgba(16,185,129,0.45)]`}>
        <defs>
          <linearGradient id={`${uid}-gold`} x1="8" y1="6" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`${uid}-em`} x1="12" y1="16" x2="28" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>
        {/* Corona */}
        <path d="M12.5 11.5 14.5 5.5l5.5 3.6 5.5-3.6 2 6H12.5Z" fill={`url(#${uid}-gold)`} stroke="#FEF9C3" strokeWidth="1" strokeLinejoin="round" />
        {/* Medallón */}
        <circle cx="20" cy="24.5" r="12.2" fill={`url(#${uid}-gold)`} stroke="#FEF08A" strokeWidth="1.2" />
        <circle cx="20" cy="24.5" r="8.8" fill={`url(#${uid}-em)`} stroke="#FEF9C3" strokeWidth="0.9" strokeOpacity="0.7" />
        {/* Estrella polar central */}
        <path d="M20 18.2 21.8 22.7 26.3 24.5 21.8 26.3 20 30.8 18.2 26.3 13.7 24.5 18.2 22.7 20 18.2Z" fill="#FFFFFF" />
        {/* Destellos */}
        <circle cx="6.5" cy="18" r="1.2" fill="#FDE047" />
        <circle cx="33.5" cy="18" r="1.2" fill="#FDE047" />
      </svg>
    );
  }

  // Niveles 1, 2, 3: Bronce, Plata, Oro
  const palette =
    tier === 1
      ? {
          ribbonL: '#B45309',
          ribbonR: '#78350F',
          rim1: '#FBBF24',
          rim2: '#D97706',
          rim3: '#78350F',
          core1: '#B45309',
          core2: '#78350F',
          stroke: '#FDE68A',
          star: '#FEF3C7',
          glow: 'drop-shadow-[0_3px_7px_rgba(217,119,6,0.35)]',
        }
      : tier === 2
      ? {
          ribbonL: '#475569',
          ribbonR: '#1E293B',
          rim1: '#F8FAFC',
          rim2: '#CBD5E1',
          rim3: '#64748B',
          core1: '#94A3B8',
          core2: '#475569',
          stroke: '#FFFFFF',
          star: '#FFFFFF',
          glow: 'drop-shadow-[0_3px_7px_rgba(100,116,139,0.35)]',
        }
      : {
          ribbonL: '#DC2626',
          ribbonR: '#991B1B',
          rim1: '#FEF08A',
          rim2: '#EAB308',
          rim3: '#A16207',
          core1: '#F59E0B',
          core2: '#B45309',
          stroke: '#FEF9C3',
          star: '#FFFBEB',
          glow: 'drop-shadow-[0_4px_10px_rgba(234,179,8,0.45)]',
        };

  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} shrink-0 ${palette.glow}`}>
      <defs>
        <linearGradient id={`${uid}-rim`} x1="10" y1="12" x2="30" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.rim1} />
          <stop offset="50%" stopColor={palette.rim2} />
          <stop offset="100%" stopColor={palette.rim3} />
        </linearGradient>
        <linearGradient id={`${uid}-core`} x1="13" y1="16" x2="27" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.core1} />
          <stop offset="100%" stopColor={palette.core2} />
        </linearGradient>
      </defs>
      {/* Cinta */}
      <path d="M12.5 3h6l2 9.5h-5.5L12.5 3Z" fill={palette.ribbonL} />
      <path d="M27.5 3h-6l-2 9.5h5.5L27.5 3Z" fill={palette.ribbonR} />
      {/* Aro metálico */}
      <circle cx="20" cy="24.5" r="12.2" fill={`url(#${uid}-rim)`} stroke={palette.stroke} strokeWidth="1.1" />
      <circle cx="20" cy="24.5" r="8.8" fill={`url(#${uid}-core)`} stroke={palette.stroke} strokeOpacity="0.55" strokeWidth="0.9" />
      {/* Brillo especular */}
      <path d="M13 19.8a8.8 8.8 0 0 1 7-3.6" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
      {/* Emblema central */}
      {tier === 3 ? (
        <>
          <path d="M13.5 21.5c-.9 2-.7 4.2.5 6M26.5 21.5c.9 2 .7 4.2-.5 6" stroke={palette.star} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M20 19.2l1.4 3.1 3.4.5-2.5 2.4.6 3.4L20 27l-2.9 1.6.6-3.4-2.5-2.4 3.4-.5L20 19.2Z" fill={palette.star} />
        </>
      ) : tier === 2 ? (
        <path d="M20 18.5 21.7 22.8 26 24.5l-4.3 1.7L20 30.5l-1.7-4.3L14 24.5l4.3-1.7L20 18.5Z" fill={palette.star} />
      ) : (
        <path d="M20 19.5l1.3 2.9 3.1.4-2.3 2.2.6 3.1L20 26.6l-2.7 1.5.6-3.1-2.3-2.2 3.1-.4L20 19.5Z" fill={palette.star} />
      )}
    </svg>
  );
}