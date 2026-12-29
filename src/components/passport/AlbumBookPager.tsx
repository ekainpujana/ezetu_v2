import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LangCode } from '@/lib/types';

interface AlbumBookPagerProps {
  page: number;
  totalPages: number;
  pageLabel?: string;
  onPageChange: (nextPage: number) => void;
  lang: LangCode;
  children: ReactNode;
}

const PAGE_COPY: Record<LangCode, { pageOf: (p: number, t: number) => string; prev: string; next: string }> = {
  ES: { pageOf: (p, t) => `Hoja ${p} de ${t}`, prev: 'Anterior', next: 'Siguiente' },
  EUS: { pageOf: (p, t) => `${p}. orria / ${t}`, prev: 'Aurrekoa', next: 'Hurrengoa' },
  EN: { pageOf: (p, t) => `Page ${p} of ${t}`, prev: 'Prev', next: 'Next' },
  PT: { pageOf: (p, t) => `Folha ${p} de ${t}`, prev: 'Anterior', next: 'Seguinte' },
  FR: { pageOf: (p, t) => `Page ${p} sur ${t}`, prev: 'Précédent', next: 'Suivant' },
  DE: { pageOf: (p, t) => `Seite ${p} von ${t}`, prev: 'Zurück', next: 'Weiter' },
  IT: { pageOf: (p, t) => `Pagina ${p} di ${t}`, prev: 'Indietro', next: 'Avanti' },
};

export function AlbumBookPager({
  page,
  totalPages,
  pageLabel,
  onPageChange,
  lang,
  children,
}: AlbumBookPagerProps) {
  const copy = PAGE_COPY[lang] ?? PAGE_COPY.ES;
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.max(0, Math.min(safeTotal - 1, page));

  const [anim, setAnim] = useState<{ dir: 'next' | 'prev'; key: number } | null>(null);
  const prevPageRef = useRef(safePage);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // Dispara también el paso de hoja 3D cuando se pulsa una pestaña de continente/categoría arriba
  useEffect(() => {
    if (safePage === prevPageRef.current) return;
    const dir = safePage > prevPageRef.current ? 'next' : 'prev';
    prevPageRef.current = safePage;
    setAnim({ dir, key: Date.now() + Math.random() });
  }, [safePage]);

  const goTo = (target: number) => {
    const clamped = Math.max(0, Math.min(safeTotal - 1, target));
    if (clamped === safePage) return;
    const dir = clamped > safePage ? 'next' : 'prev';
    prevPageRef.current = clamped;
    setAnim({ dir, key: Date.now() + Math.random() });
    onPageChange(clamped);
  };

  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) goTo(safePage + 1);
      else goTo(safePage - 1);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative rounded-2xl bg-[#fffcf4] dark:bg-slate2-850/90 border border-amber-200/90 dark:border-slate2-700 shadow-[0_8px_24px_rgba(15,23,42,0.12),4px_4px_0_rgba(217,119,6,0.14)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45),4px_4px_0_rgba(15,41,66,0.6)] overflow-hidden"
        style={{ perspective: '1500px' }}
      >
        {/* Lomo cosido del álbum a la izquierda */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-3.5 sm:w-4 bg-gradient-to-r from-amber-900/15 via-amber-800/5 to-transparent dark:from-black/45 dark:via-black/15 dark:to-transparent border-r border-amber-900/10 dark:border-white/5 z-10 flex flex-col justify-evenly items-center py-4"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="w-1.5 h-1.5 rounded-full bg-amber-900/25 dark:bg-white/15" />
          ))}
        </div>

        {/* Contenido animado de la hoja */}
        <div
          key={anim ? `page-${anim.key}` : 'page-init'}
          className={`relative pl-6 pr-4 sm:pl-7 sm:pr-5 py-4 sm:py-5 ${
            anim ? (anim.dir === 'next' ? 'animate-ezetu-book-in-next' : 'animate-ezetu-book-in-prev') : ''
          }`}
        >
          {children}
        </div>

        {/* Hoja física volando al pasar página */}
        {anim && (
          <div
            key={`sheet-${anim.key}`}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-20 rounded-2xl bg-gradient-to-r from-amber-100/90 via-[#fbf5e3] to-amber-50/95 dark:from-slate2-900 dark:via-slate2-850 dark:to-slate2-800 border-l-2 border-amber-300/60 dark:border-sky-400/25 shadow-2xl ${
              anim.dir === 'next' ? 'animate-ezetu-sheet-next' : 'animate-ezetu-sheet-prev'
            }`}
          />
        )}
      </div>

      {/* Barra inferior de paso de hoja */}
      {safeTotal > 1 && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => goTo(safePage - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate2-850 border border-amber-200/80 dark:border-slate2-700 text-xs font-700 text-forest-800 dark:text-sand-100 disabled:opacity-35 hover:bg-white dark:hover:bg-slate2-800 transition-colors cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{copy.prev}</span>
          </button>

          <div className="flex flex-col items-center gap-1 min-w-0">
            {safeTotal <= 7 && (
              <div className="flex items-center gap-1.5">
                {Array.from({ length: safeTotal }, (_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={copy.pageOf(idx + 1, safeTotal)}
                    onClick={() => goTo(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safePage
                        ? 'w-5 bg-[#0284C7]'
                        : 'w-2 bg-amber-300/80 dark:bg-slate2-700 hover:bg-amber-400'
                    }`}
                  />
                ))}
              </div>
            )}
            <span className="text-[11px] font-700 text-forest-800/75 dark:text-sand-300/80 tabular-nums truncate">
              {copy.pageOf(safePage + 1, safeTotal)}
              {pageLabel ? ` · ${pageLabel}` : ''}
            </span>
          </div>

          <button
            type="button"
            disabled={safePage >= safeTotal - 1}
            onClick={() => goTo(safePage + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/85 dark:bg-slate2-850 border border-amber-200/80 dark:border-slate2-700 text-xs font-700 text-forest-800 dark:text-sand-100 disabled:opacity-35 hover:bg-white dark:hover:bg-slate2-800 transition-colors cursor-pointer disabled:cursor-default"
          >
            <span>{copy.next}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}