import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Check } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { submitReport, submitTipReport, submitSpotReport } from '@/lib/data';
import type { ReportReason, TipReportReason, LangCode } from '@/lib/types';

// Icono R4: Octágono Suizo de Moderación
export function ReportOctagonIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} shrink-0`}>
      <path
        d="M7.8 2.5h8.4L21.5 7.8v8.4L16.2 21.5H7.8L2.5 16.2V7.8L7.8 2.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="16.5" r="1.1" fill="currentColor" />
    </svg>
  );
}

type Lang2 = 'es' | 'eu' | 'en';
type ReportTargetType = 'photo' | 'tip' | 'spot';

export type SpotReportReason = 'wrong_location' | 'broad_area' | 'wrong_category' | 'fake_closed';

interface ReasonEntry {
  key: string;
  icon: string;
  label: Record<Lang2, string>;
}

const SPOT_REASONS: ReasonEntry[] = [
  { key: 'wrong_location', icon: 'pin', label: { es: 'Ubicación o pin incorrecto en el mapa', eu: 'Kokapen edo pin okerra mapan', en: 'Incorrect map pin location' } },
  { key: 'broad_area', icon: '🏞️', label: { es: 'Zona demasiado amplia (parque natural, comarca)', eu: 'Eremu zabalegia (parke naturala, eskualdea)', en: 'Too broad area (entire park or region)' } },
  { key: 'wrong_category', icon: '🏷️', label: { es: 'Categoría errónea (es pueblo, naturaleza, patrimonio...)', eu: 'Kategoria okerra (herria, natura, ondarea da...)', en: 'Incorrect category tag' } },
  { key: 'fake_closed', icon: '⛔', label: { es: 'Lugar inexistente, inaccesible o cerrado', eu: 'Leku ez-erreala, eskuraezina edo itxia', en: 'Non-existent, inaccessible or closed place' } },
];

const PHOTO_REASONS: ReasonEntry[] = [
  { key: 'ai_generated', icon: '🤖', label: { es: 'Imagen generada con IA', eu: 'Adimen Artifizialez sortutako irudia', en: 'AI-generated image' } },
  { key: 'fake_place', icon: '🗺️', label: { es: 'Lugar inventado o ficticio', eu: 'Asmatutako leku ez-erreala', en: 'Non-existent place' } },
  { key: 'wrong_place', icon: 'pin', label: { es: 'No se corresponde con este lugar', eu: 'Ez dator bat leku honekin', en: 'Wrong location tagged' } },
  { key: 'people_selfie', icon: '👤', label: { es: 'Aparecen personas o selfies', eu: 'Pertsonak edo selfie-ak agertzen dira', en: 'Contains people or selfies' } },
  { key: 'plagiarism', icon: '📸', label: { es: 'Plagio o foto robada de internet', eu: 'Beste norbaiten argazki lapurtua', en: 'Stolen photo or plagiarism' } },
];

const TIP_REASONS: ReasonEntry[] = [
  { key: 'spam', icon: '📢', label: { es: 'Spam o publicidad', eu: 'Spam-a edo publizitatea', en: 'Spam or advertising' } },
  { key: 'abuse', icon: '⚠️', label: { es: 'Lenguaje ofensivo o inapropiado', eu: 'Hizkera iraingarria edo desegokia', en: 'Offensive or abusive language' } },
  { key: 'false_info', icon: '❗', label: { es: 'Información falsa o peligrosa', eu: 'Informazio faltsua edo arriskutsua', en: 'False or dangerous travel advice' } },
];

export const REPORT_I18N = {
  spot: {
    title: { es: 'Reportar este rincón', eu: 'Txoko hau salatu', en: 'Report this spot' },
    subtitle: {
      es: 'Ayúdanos a mantener el mapa de Ezetuz riguroso y con lugares concretos.',
      eu: 'Lagundu Ezetuzen mapa zehatza eta kalitatezkoa mantentzen.',
      en: 'Help us keep Ezetuz’s map accurate with specific, real spots.',
    },
  },
  photo: {
    title: { es: 'Denunciar fotografía', eu: 'Argazkia salatu', en: 'Report photo' },
    subtitle: {
      es: 'Ayúdanos a mantener Ezetuz libre de imágenes falsas o trampas.',
      eu: 'Lagundu Ezetuz irudi faltsurik eta tranparik gabe mantentzen.',
      en: 'Help us keep Ezetuz free of fake images or spam.',
    },
  },
  tip: {
    title: { es: 'Denunciar consejo', eu: 'Aholkua salatu', en: 'Report tip' },
    subtitle: {
      es: 'Ayúdanos a mantener los consejos útiles y respetuosos.',
      eu: 'Lagundu bidaiarien aholkuak baliagarri eta errespetuzko mantentzen.',
      en: 'Help us keep traveler tips useful and respectful.',
    },
  },
  common: {
    detailsPlaceholder: {
      es: 'Detalles adicionales para los moderadores (opcional)...',
      eu: 'Moderatzaileentzako xehetasun gehiago (aukerakoa)...',
      en: 'Additional details for moderators (optional)...',
    },
    cancelBtn: { es: 'Cancelar', eu: 'Utzi', en: 'Cancel' },
    submitBtn: { es: 'Enviar reporte', eu: 'Bidali salaketa', en: 'Submit report' },
    successToast: {
      es: '✓ Reporte enviado para revisión. Gracias por cuidar la comunidad.',
      eu: '✓ Salaketa bidalita berrikusteko. Eskerrik asko komunitatea zaintzeagatik.',
      en: '✓ Report submitted for review. Thank you for protecting the community.',
    },
  },
};

function lang2(lang: LangCode): Lang2 {
  if (lang === 'EUS') return 'eu';
  if (lang === 'ES') return 'es';
  return 'en';
}

interface ReportModalProps {
  spotId?: string;
  photoId?: string;
  tipId?: string;
  onClose: () => void;
}

export function ReportModal({ spotId, photoId, tipId, onClose }: ReportModalProps) {
  const { lang, showToast } = useApp();
  const l = lang2(lang);
  const targetType: ReportTargetType = spotId ? 'spot' : tipId ? 'tip' : 'photo';
  const dict = REPORT_I18N[targetType];

  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reasons = targetType === 'spot'
    ? SPOT_REASONS
    : targetType === 'tip'
    ? TIP_REASONS
    : PHOTO_REASONS;

  const submit = async () => {
    if (!reason) return;
    setSubmitting(true);
    setError(null);
    try {
      if (targetType === 'spot') {
        await submitSpotReport(spotId!, reason, details.trim() || null);
      } else if (targetType === 'tip') {
        await submitTipReport(tipId!, reason as TipReportReason, details.trim() || null);
      } else {
        await submitReport(photoId!, reason as ReportReason, details.trim() || null);
      }
      setDone(true);
      setTimeout(() => showToast(REPORT_I18N.common.successToast[l]), 100);
    } catch {
      setError(l === 'eu' ? 'Errorea. Saiatu berriro.' : l === 'es' ? 'Error. Inténtalo de nuevo.' : 'Error. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md pointer-events-auto animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-3xl bg-sand-50 dark:bg-slate2-900 shadow-lift overflow-hidden animate-popIn pointer-events-auto">
        {/* Cabecera con el nuevo icono R4 */}
        <div className="flex items-center justify-between p-5 border-b border-forest-100 dark:border-slate2-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-terracotta-500/15 text-terracotta-600 dark:text-terracotta-400 grid place-items-center shrink-0">
              <ReportOctagonIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-700 text-forest-800 dark:text-sand-100 leading-tight">
                {dict.title[l]}
              </h2>
              <p className="text-xs text-forest-700/60 dark:text-sand-300/60 mt-0.5 leading-snug">
                {dict.subtitle[l]}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid place-items-center w-8 h-8 rounded-full hover:bg-forest-100 dark:hover:bg-slate2-800 text-forest-700 dark:text-sand-300 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {done ? (
          <div className="p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-forest-100 dark:bg-forest-900 grid place-items-center mx-auto mb-4">
              <Check className="w-7 h-7 text-forest-600 dark:text-forest-300" />
            </div>
            <p className="text-sm font-600 text-forest-800 dark:text-sand-100 leading-relaxed">
              {REPORT_I18N.common.successToast[l]}
            </p>
            <button
              onClick={onClose}
              className="mt-5 px-6 py-2 rounded-xl bg-forest-600 text-white text-sm font-600 hover:bg-forest-700 transition-colors"
            >
              {l === 'eu' ? 'Itxi' : l === 'es' ? 'Cerrar' : 'Close'}
            </button>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="space-y-2">
              {reasons.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setReason(r.key)}
                  className={`w-full flex items-start gap-3 p-3.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                    reason === r.key
                      ? 'border-terracotta-400 bg-terracotta-50 dark:bg-terracotta-900/20'
                      : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 hover:border-forest-300'
                  }`}
                >
                  {r.icon === 'pin' ? (
                    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 shrink-0 text-slate-600 dark:text-slate-300 mt-0.5" aria-hidden="true">
                      <path d="M12 21.5 6.8 12.5a6 6 0 1 1 10.4 0L12 21.5Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
                      <circle cx="12" cy="9.5" r="2.2" className="fill-[#0284C7] dark:fill-sky-400" />
                    </svg>
                  ) : (
                    <span className="text-xl shrink-0">{r.icon}</span>
                  )}
                  <span className="text-sm font-500 text-forest-800 dark:text-sand-100 leading-snug">
                    {r.label[l]}
                  </span>
                </button>
              ))}
            </div>

            <div>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value.slice(0, 500))}
                rows={3}
                placeholder={REPORT_I18N.common.detailsPlaceholder[l]}
                className="w-full px-3 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-sm text-forest-800 dark:text-sand-100 outline-none focus:border-forest-400 resize-none"
              />
              <p className="text-[11px] text-forest-700/40 dark:text-sand-300/40 text-right mt-1">{details.length}/500</p>
            </div>

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 font-600 text-sm hover:bg-forest-50 dark:hover:bg-slate2-850 transition-colors"
              >
                {REPORT_I18N.common.cancelBtn[l]}
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={!reason || submitting}
                className="flex-1 py-2.5 rounded-xl bg-terracotta-500 text-white font-600 text-sm disabled:opacity-40 hover:bg-terracotta-600 transition-colors"
              >
                {submitting ? '...' : REPORT_I18N.common.submitBtn[l]}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}