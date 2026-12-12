import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown, Mail, Camera, MapPin, Trophy, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { getHelpContent } from '@/data/help-terms-i18n';
import { useApp } from '@/lib/app-context';

const TAB_ICONS: Record<string, LucideIcon> = {
  foto: Camera,
  mapa: MapPin,
  rankings: Trophy,
  comunidad: Users,
};

export function HelpSupportModal({ onClose }: { onClose: () => void }) {
  const { lang } = useApp();
  const content = getHelpContent(lang);
  const [activeTab, setActiveTab] = useState(content?.tabs?.[0]?.id ?? 'foto');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const tab = content?.tabs?.find((tb) => tb.id === activeTab) ?? content?.tabs?.[0];

  // Cerrar con la tecla Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-slate-900/95 border border-slate-700/80 backdrop-blur-md rounded-3xl max-w-2xl w-full p-5 sm:p-7 text-slate-100 z-50 m-auto max-h-[85vh] overflow-y-auto shadow-lift animate-popIn pointer-events-auto">
        <button
          onClick={onClose}
          aria-label={content.title}
          className="absolute top-4 right-4 grid place-items-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="font-display text-xl sm:text-2xl font-700 leading-tight pr-10 text-sand-100">{content.title}</h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">{content.subtitle}</p>

        {/* Pestañas temáticas con color Ezetuz */}
        <div className="flex gap-1.5 mt-4 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {content?.tabs?.map((tb) => {
            const Icon = TAB_ICONS[tb.id] ?? Camera;
            const active = tb.id === activeTab;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => { setActiveTab(tb.id); setOpenIndex(0); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0284C7] text-white shadow-soft'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-slate-700/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tb.label}</span>
              </button>
            );
          })}
        </div>

        {/* Acordeón de preguntas frecuentes */}
        <div className="mt-4 space-y-2">
          {tab?.faqs?.map((item, i) => {
            const open = openIndex === i;
            return (
              <div key={item.q} className="rounded-2xl border border-slate-800 bg-white/[0.03] overflow-hidden transition-colors">
                <button
                  type="button"
                  onClick={() => setOpenIndex(open ? null : i)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5 cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-semibold leading-snug text-sand-100">{item.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180 text-sky-400' : ''}`} />
                </button>
                {open && (
                  <p className="px-4 pb-3.5 text-xs sm:text-[13px] leading-relaxed text-slate-300/90 animate-riseIn border-t border-white/[0.04] pt-2.5">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Tarjeta de contacto */}
        <div className="mt-6 rounded-2xl border border-[#0284C7]/25 bg-[#0284C7]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1">
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{content.contactText}</p>
          </div>
          <a
            href="mailto:info@ezetuz.com"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369a1] text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors shadow-soft"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>{content.contactButton}</span>
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
}