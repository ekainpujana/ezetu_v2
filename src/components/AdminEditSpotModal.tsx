import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Save, Trash2, ShieldCheck, Compass } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { updateSpotAsAdmin, deleteSpotAsAdmin, reverseGeocodePlace, stripRegionTranslations } from '@/lib/data';
import { canonicalProvince } from '@/lib/geo';
import { CategoryIcon } from './CategoryIcon';
import type { Category, Spot, Translations } from '@/lib/types';

interface AdminEditSpotModalProps {
  spot: Spot;
  onClose: () => void;
  onDeleted: () => void;
}

const EH_OPTIONS = ['', 'Bizkaia', 'Gipuzkoa', 'Araba', 'Nafarroa', 'Lapurdi', 'Behe Nafarroa', 'Zuberoa'];

export function AdminEditSpotModal({ spot, onClose, onDeleted }: AdminEditSpotModalProps) {
  const { bumpSpotsRefresh, showToast } = useApp();
  const baseTr: Translations =
    spot.translations && typeof spot.translations === 'object' ? { ...spot.translations } : {};

  const [name, setName] = useState(spot.name);
  const [nameEs, setNameEs] = useState(baseTr.name_es ?? '');
  const [nameEu, setNameEu] = useState(baseTr.name_eu ?? '');
  const [nameEn, setNameEn] = useState(baseTr.name_en ?? '');
  const [nameFr, setNameFr] = useState(baseTr.name_fr ?? '');
  const [nameDe, setNameDe] = useState(baseTr.name_de ?? '');
  const [nameIt, setNameIt] = useState(baseTr.name_it ?? '');
  const [namePt, setNamePt] = useState(baseTr.name_pt ?? '');
  const [category, setCategory] = useState<Category>(spot.category);
  const [country, setCountry] = useState(spot.country ?? '');
  const [countryCode, setCountryCode] = useState(spot.country_code ?? '');
  const [province, setProvince] = useState(spot.province ?? '');
  const [euskalHerria, setEuskalHerria] = useState(spot.euskal_herria ?? '');
  const [latitude, setLatitude] = useState(String(spot.latitude));
  const [longitude, setLongitude] = useState(String(spot.longitude));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  const handleDetectFromCoords = async () => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError('Introduce coordenadas válidas antes de detectar');
      return;
    }
    setDetecting(true);
    setError(null);
    try {
      const info = await reverseGeocodePlace(lat, lng, 'ES');
      if (info) {
        if (info.country) setCountry(info.country);
        if (info.country_code) setCountryCode(info.country_code);
        if (info.region) setProvince(info.region);
        setEuskalHerria(info.euskal_herria ?? '');
        showToast('Región detectada por coordenadas', '📍');
      } else {
        setError('No se pudo detectar la región para esas coordenadas');
      }
    } finally {
      setDetecting(false);
    }
  };

  const handleSave = async () => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!name.trim()) {
      setError('El nombre no puede estar vacío');
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError('Coordenadas no válidas');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const nextProv = province.trim() ? canonicalProvince(province.trim()) : null;
      const oldProv = spot.province ? canonicalProvince(spot.province) : null;
      const provChangedOrHasStale =
        nextProv !== oldProv ||
        Object.keys(baseTr).some((k) => k.startsWith('region_') && baseTr[k]?.toLowerCase() !== nextProv?.toLowerCase());

      const nextTr: Record<string, string> = provChangedOrHasStale
        ? stripRegionTranslations(baseTr)
        : { ...baseTr };

      if (nameEs.trim()) nextTr.name_es = nameEs.trim();
      else delete nextTr.name_es;
      if (nameEu.trim()) nextTr.name_eu = nameEu.trim();
      else delete nextTr.name_eu;
      if (nameEn.trim()) nextTr.name_en = nameEn.trim();
      else delete nextTr.name_en;
      if (nameFr.trim()) nextTr.name_fr = nameFr.trim();
      else delete nextTr.name_fr;
      if (nameDe.trim()) nextTr.name_de = nameDe.trim();
      else delete nextTr.name_de;
      if (nameIt.trim()) nextTr.name_it = nameIt.trim();
      else delete nextTr.name_it;
      if (namePt.trim()) nextTr.name_pt = namePt.trim();
      else delete nextTr.name_pt;

      await updateSpotAsAdmin(spot.id, {
        name: name.trim(),
        category,
        latitude: lat,
        longitude: lng,
        country: country.trim() || spot.country,
        country_code: countryCode.trim().toUpperCase() || spot.country_code,
        province: nextProv,
        euskal_herria: euskalHerria || null,
        translations: nextTr,
      });

      bumpSpotsRefresh();
      showToast('Lugar actualizado correctamente', '✓');
      onClose();
    } catch (e) {
      setError((e as Error).message || 'Error al guardar cambios');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteSpotAsAdmin(spot.id);
      bumpSpotsRefresh();
      showToast('Lugar eliminado de Supabase', '🗑️');
      onClose();
      onDeleted();
    } catch (e) {
      setError((e as Error).message || 'Error al eliminar');
    } finally {
      setBusy(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => !busy && onClose()} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 shadow-2xl animate-popIn">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900">
          <h2 className="font-display text-lg font-700 text-forest-800 dark:text-sand-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-500" />
            Editar lugar (Admin)
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="grid place-items-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate2-800 text-slate-600 dark:text-sand-200 hover:bg-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Nombre principal */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-[11px] font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70">
                Nombre principal
              </label>
              <button
                type="button"
                onClick={() => {
                  setNameEs('');
                  setNameEu('');
                  setNameEn('');
                  setNameFr('');
                  setNameDe('');
                  setNameIt('');
                  setNamePt('');
                }}
                className="text-[11px] font-600 text-[#0284C7] dark:text-sky-300 hover:underline"
              >
                Usar principal en todos los idiomas
              </button>
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-sand-50 dark:bg-slate2-850 text-sm font-600 text-forest-900 dark:text-sand-100 outline-none focus:border-forest-500"
            />
          </div>

          {/* Nombres por idioma (opcionales — si quedan vacíos usan el Nombre principal) */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre ES</label>
                <input
                  value={nameEs}
                  onChange={(e) => setNameEs(e.target.value)}
                  placeholder={name}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre EUS</label>
                <input
                  value={nameEu}
                  onChange={(e) => setNameEu(e.target.value)}
                  placeholder={name}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre EN</label>
                <input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder={name}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre FR</label>
                <input
                  value={nameFr}
                  onChange={(e) => setNameFr(e.target.value)}
                  placeholder={name}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre DE</label>
                <input
                  value={nameDe}
                  onChange={(e) => setNameDe(e.target.value)}
                  placeholder={name}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre IT</label>
                <input
                  value={nameIt}
                  onChange={(e) => setNameIt(e.target.value)}
                  placeholder={name}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre PT</label>
                <input
                  value={namePt}
                  onChange={(e) => setNamePt(e.target.value)}
                  placeholder={name}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
            </div>
          </div>
              <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre EUS</label>
              <input
                value={nameEu}
                onChange={(e) => setNameEu(e.target.value)}
                placeholder={name}
                className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre EN</label>
              <input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder={name}
                className="w-full px-2.5 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
              />
            </div>
          </div>

          {/* Categoría */}
          <div>
            <label className="block text-[11px] font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70 mb-1.5">
              Tipo de lugar
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                { id: 'city', label: 'Ciudad' },
                { id: 'village', label: 'Pueblo' },
                { id: 'nature', label: 'Naturaleza' },
                { id: 'heritage', label: 'Patrimonio' },
              ] as const).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border-2 text-xs font-600 transition-all cursor-pointer ${
                    category === c.id
                      ? c.id === 'heritage'
                        ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                        : 'border-terracotta-400 bg-terracotta-50 dark:bg-terracotta-900/20 text-terracotta-700 dark:text-terracotta-300'
                      : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-forest-700/70 dark:text-sand-300/70'
                  }`}
                >
                  <CategoryIcon category={c.id} className="w-4 h-4" />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Coordenadas + Botón detectar región */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70 mb-1">
                  Latitud
                </label>
                <input
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-sm font-mono text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70 mb-1">
                  Longitud
                </label>
                <input
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-sm font-mono text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={detecting || busy}
              onClick={handleDetectFromCoords}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-sky-300/70 dark:border-sky-700/60 bg-sky-50/70 dark:bg-sky-950/25 text-[#0284C7] dark:text-sky-300 text-xs font-700 hover:bg-sky-100/70 dark:hover:bg-sky-950/40 disabled:opacity-50 transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{detecting ? 'Detectando país y región...' : 'Detectar país y región por coordenadas'}</span>
            </button>
          </div>

          {/* Provincia + Euskal Herria */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70 mb-1">
                Provincia / Región
              </label>
              <input
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-sm text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-700 uppercase tracking-wider text-forest-700/70 dark:text-sand-300/70 mb-1">
                Euskal Herria (opcional)
              </label>
              <select
                value={euskalHerria}
                onChange={(e) => setEuskalHerria(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-sm text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
              >
                {EH_OPTIONS.map((opt) => (
                  <option key={opt || 'none'} value={opt}>
                    {opt || '— No pertenece —'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* País + Código ISO */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">País</label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Código</label>
              <input
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                maxLength={2}
                className="w-full px-3 py-1.5 rounded-xl border border-forest-100 dark:border-slate2-700 bg-white dark:bg-slate2-850 text-xs uppercase text-forest-900 dark:text-sand-100 outline-none focus:border-forest-400"
              />
            </div>
          </div>

          {error && <p className="text-xs font-600 text-red-600 dark:text-red-400">{error}</p>}

          {/* Confirmación de borrado */}
          {confirmDelete && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-600 text-red-700 dark:text-red-300">
                ¿Eliminar este lugar y sus fotos para siempre?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate2-800 text-xs font-600 text-slate-600 dark:text-sand-300"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-700 hover:bg-red-700 disabled:opacity-50"
                >
                  {busy ? 'Borrando...' : 'Sí, eliminar'}
                </button>
              </div>
            </div>
          )}

          {/* Botones inferiores */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-forest-100 dark:border-slate2-800">
            {!confirmDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-700 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Eliminar lugar
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="ml-auto inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-sm font-700 shadow-soft disabled:opacity-50 transition-colors"
            >
              <Save className="w-4 h-4" />
              {busy ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}