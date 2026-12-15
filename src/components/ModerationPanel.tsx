import { useEffect, useMemo, useState } from 'react';
import { X, MapPin, Pencil, Trash2, LifeBuoy, Plus, Mail, Sparkles } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { REASON_LABELS, modStrings } from '@/lib/moderation';
import type { ModerationReport } from '@/lib/moderation';
import type { Category, LangCode } from '@/lib/types';
import {
  fetchSpotReports, fetchPhotoReports, fetchTipReports, fetchSupportMessages, deleteSupportMessage, sendSupportReplyEmail,
  fetchCustomPlaces, insertCustomPlace, deleteCustomPlace, reverseGeocodePlace, backfillMissingSpotTranslations, backfillExistingPhotoHashes, stripRegionTranslations, useSpots,
  updateSpotAsAdmin, deleteSpotAsAdmin, deletePhotoAsAdmin, deleteTipAsAdmin, deleteRemoteReport,
  type SpotReportRow, type PhotoReportRow, type TipReportRow, type SupportMessageRow, type CustomPlaceRow,
} from '@/lib/data';

const REPLY_LANGS: LangCode[] = ['EUS', 'ES', 'EN', 'FR', 'DE', 'IT', 'PT'];

function extractSupportLang(contextInfo: string | null | undefined): LangCode | null {
  if (!contextInfo) return null;
  const tokens = contextInfo.split('·').map((x) => x.trim().toUpperCase());
  const found = tokens.find((x) => REPLY_LANGS.includes(x as LangCode));
  return (found as LangCode) ?? null;
}

function detectSupportLang(contextInfo: string | null | undefined, fallback: LangCode): LangCode {
  return extractSupportLang(contextInfo) ?? fallback;
}

function buildPlaceEnabledEmail(l: LangCode, placeQuery?: string | null, userName?: string | null): { subject: string; message: string } {
  const hi = userName?.trim() ? ` ${userName.trim()}` : '';
  const fallbackPlace: Record<LangCode, string> = {
    EUS: 'lekua', ES: 'el lugar', EN: 'the place', FR: 'le lieu', DE: 'der Ort', IT: 'il luogo', PT: 'o local',
  };
  const place = placeQuery?.trim() || fallbackPlace[l];
  const map: Record<LangCode, { subject: string; message: string }> = {
    EUS: {
      subject: `Ezetuz · «${place}» prest dago!`,
      message: `Kaixo${hi}!\n\n«${place}» dagoeneko gehituta dago Ezetuzeko bilatzailean, zure argazkiarekin estreinatu eta +100 Aitzindari puntu lortu ditzazun.\n\nMila esker Ezetuz hazten laguntzeagatik!`,
    },
    ES: {
      subject: `Ezetuz · ¡«${place}» ya está disponible!`,
      message: `¡Hola${hi}!\n\nYa tienes habilitado «${place}» en el buscador de Ezetuz para que puedas estrenarlo con tu foto y sumar +100 puntos de Pionero.\n\n¡Muchas gracias por ayudar a hacer crecer Ezetuz!`,
    },
    EN: {
      subject: `Ezetuz · "${place}" is now available!`,
      message: `Hi${hi}!\n\n"${place}" is now available in the Ezetuz search so you can be the first to upload a photo and earn +100 Pioneer points.\n\nThank you for helping Ezetuz grow!`,
    },
    FR: {
      subject: `Ezetuz · « ${place} » est maintenant disponible !`,
      message: `Bonjour${hi} !\n\n« ${place} » est désormais disponible dans la recherche d'Ezetuz pour que vous puissiez être le premier à y publier une photo et gagner +100 points de Pionnier.\n\nMerci d'aider Ezetuz à grandir !`,
    },
    DE: {
      subject: `Ezetuz · „${place}“ ist jetzt verfügbar!`,
      message: `Hallo${hi}!\n\n„${place}“ ist jetzt in der Ezetuz-Suche verfügbar, damit du ihn mit deinem Foto einweihen und +100 Pionier-Punkte sammeln kannst.\n\nVielen Dank für deine Unterstützung!`,
    },
    IT: {
      subject: `Ezetuz · "${place}" è ora disponibile!`,
      message: `Ciao${hi}!\n\n"${place}" è ora disponibile nella ricerca di Ezetuz così puoi inaugurarlo con la tua foto e ottenere +100 punti Pioniere.\n\nGrazie per aiutare Ezetuz a crescere!`,
    },
    PT: {
      subject: `Ezetuz · "${place}" já está disponível!`,
      message: `Olá${hi}!\n\n"${place}" já está disponível na pesquisa do Ezetuz para que possas estreá-lo com a tua foto e somar +100 pontos de Pioneiro.\n\nMuito obrigado por ajudares o Ezetuz a crescer!`,
    },
  };
  return map[l] ?? map.ES;
}

function buildGeneralReplyEmail(l: LangCode, userName?: string | null): { subject: string; message: string } {
  const hi = userName?.trim() ? ` ${userName.trim()}` : '';
  const map: Record<LangCode, { subject: string; message: string }> = {
    EUS: { subject: 'Ezetuz · Zure mezuari erantzuna', message: `Kaixo${hi}!\n\nEskerrik asko Ezetuzekin harremanetan jartzeagatik.\n\n` },
    ES: { subject: 'Ezetuz · Respuesta a tu mensaje', message: `¡Hola${hi}!\n\nMuchas gracias por escribirnos a Ezetuz.\n\n` },
    EN: { subject: 'Ezetuz · Reply to your message', message: `Hi${hi}!\n\nThank you for reaching out to Ezetuz.\n\n` },
    FR: { subject: 'Ezetuz · Réponse à votre message', message: `Bonjour${hi} !\n\nMerci de nous avoir contactés sur Ezetuz.\n\n` },
    DE: { subject: 'Ezetuz · Antwort auf deine Nachricht', message: `Hallo${hi}!\n\nVielen Dank für deine Nachricht an Ezetuz.\n\n` },
    IT: { subject: 'Ezetuz · Risposta al tuo messaggio', message: `Ciao${hi}!\n\nGrazie per averci contattato su Ezetuz.\n\n` },
    PT: { subject: 'Ezetuz · Resposta à tua mensagem', message: `Olá${hi}!\n\nObrigado por entrares em contacto com o Ezetuz.\n\n` },
  };
  return map[l] ?? map.ES;
}
import { localizedSpotName } from '@/lib/utils';
import { canonicalProvince } from '@/lib/geo';
import { ReportOctagonIcon } from './ReportModal';

const RESOLVED_REMOTE_KEY = 'ezetu_resolved_remote_reports';

function loadResolvedRemoteIds(): Set<string> {
  try {
    const raw = localStorage.getItem(RESOLVED_REMOTE_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function parseCoords(raw: string): { lat: number; lng: number } | null {
  const m = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

export function ModerationPanel() {
  const {
    lang, moderationReports, deleteReportedItem, dismissReport, banUser,
    setModerationOpen, showToast, setFocusedSpotId, setTab: setAppTab, bumpSpotsRefresh,
  } = useApp();
  const [tab, setTab] = useState<'photo' | 'tip' | 'spot' | 'support'>('photo');
  const [remotePhotoReports, setRemotePhotoReports] = useState<PhotoReportRow[]>([]);
  const [remoteTipReports, setRemoteTipReports] = useState<TipReportRow[]>([]);
  const [remoteSpotReports, setRemoteSpotReports] = useState<SpotReportRow[]>([]);
  const [supportMessages, setSupportMessages] = useState<SupportMessageRow[]>([]);
  const [customPlaces, setCustomPlaces] = useState<CustomPlaceRow[]>([]);
  const [resolvedRemoteIds, setResolvedRemoteIds] = useState<Set<string>>(() => loadResolvedRemoteIds());
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    category: Category;
    province: string;
    euskal_herria: string;
    latitude: string;
    longitude: string;
  }>({
    name: '',
    category: 'village',
    province: '',
    euskal_herria: '',
    latitude: '',
    longitude: '',
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [translatingAll, setTranslatingAll] = useState<string | null>(null);
  const [hashingPhotos, setHashingPhotos] = useState<string | null>(null);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyLang, setReplyLang] = useState<LangCode>('ES');
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const openReplyBox = (m: SupportMessageRow) => {
    if (replyingId === m.id) {
      setReplyingId(null);
      return;
    }
    const detected = detectSupportLang(m.context_info, lang);
    const tpl = m.topic === 'missing_place'
      ? buildPlaceEnabledEmail(detected, m.place_query, m.user_name)
      : buildGeneralReplyEmail(detected, m.user_name);
    setReplyingId(m.id);
    setReplyLang(detected);
    setReplySubject(tpl.subject);
    setReplyBody(tpl.message);
  };

  const handleSendReply = async (m: SupportMessageRow) => {
    if (!m.user_email || !replySubject.trim() || !replyBody.trim()) return;
    setSendingReply(true);
    try {
      await sendSupportReplyEmail({
        to: m.user_email,
        subject: replySubject,
        message: replyBody,
        lang: replyLang,
      });
      setReplyingId(null);
      showToast(`Email enviado a ${m.user_email}`, '✉️');
    } catch (err) {
      showToast((err as Error)?.message || 'Error al enviar email', '⚠️');
    } finally {
      setSendingReply(false);
    }
  };

  const [customOpen, setCustomOpen] = useState(false);
  const [customDetecting, setCustomDetecting] = useState(false);
  const [customSaving, setCustomSaving] = useState(false);
  const [customForm, setCustomForm] = useState<{
    name: string;
    coords: string;
    country: string;
    country_code: string;
    region: string;
    euskal_herria: string;
    category_hint: Category;
  }>({
    name: '',
    coords: '',
    country: '',
    country_code: '',
    region: '',
    euskal_herria: '',
    category_hint: 'nature',
  });

  const { spots, refresh: refreshSpots } = useSpots();

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      fetchPhotoReports(), fetchTipReports(), fetchSpotReports(), fetchSupportMessages(), fetchCustomPlaces(),
    ]).then(([ph, tp, sp, sup, cp]) => {
      if (!alive) return;
      if (ph.status === 'fulfilled') setRemotePhotoReports(ph.value);
      if (tp.status === 'fulfilled') setRemoteTipReports(tp.value);
      if (sp.status === 'fulfilled') setRemoteSpotReports(sp.value);
      if (sup.status === 'fulfilled') setSupportMessages(sup.value);
      if (cp.status === 'fulfilled') setCustomPlaces(cp.value);
    });
    return () => { alive = false; };
  }, []);

  const spotsById = useMemo(() => new Map(spots.map((sp) => [sp.id, sp])), [spots]);
  const s = useMemo(() => modStrings(lang), [lang]);
  const tabSpotsLabel =
    (s as Record<string, string>).tabSpots ??
    (lang === 'EUS' ? 'Salatutako lekuak' : lang === 'EN' ? 'Reported Spots' : lang === 'PT' ? 'Locais denunciados' : 'Lugares denunciados');

  const pending = moderationReports.filter((r) => r.status === 'pending');

  const photoReports = useMemo<ModerationReport[]>(() => {
    const localPhotos = pending.filter((r) => r.type === 'photo');
    const remoteMapped: ModerationReport[] = remotePhotoReports
      .filter((row) => !resolvedRemoteIds.has(row.id))
      .map((row) => {
        const sp = row.photo?.spot ?? (row.photo?.spot_id ? spotsById.get(row.photo.spot_id) : undefined);
        const name = sp ? localizedSpotName(sp, lang) : row.photo_id;
        return {
          id: row.id,
          type: 'photo',
          status: 'pending',
          reason: row.reason,
          reporterComment: row.details,
          targetId: row.photo_id,
          imageUrl: row.photo?.image_url ?? null,
          spotName: name,
          author: row.photo?.author ?? row.device_id.slice(0, 12),
          tipText: null,
          createdAt: row.created_at,
        };
      });
    return [...remoteMapped, ...localPhotos];
  }, [pending, remotePhotoReports, resolvedRemoteIds, spotsById, lang]);

  const tipReports = useMemo<ModerationReport[]>(() => {
    const localTips = pending.filter((r) => r.type === 'tip');
    const remoteMapped: ModerationReport[] = remoteTipReports
      .filter((row) => !resolvedRemoteIds.has(row.id))
      .map((row) => {
        const sp = row.tip?.spot_id ? spotsById.get(row.tip.spot_id) : undefined;
        const name = sp ? localizedSpotName(sp, lang) : '—';
        return {
          id: row.id,
          type: 'tip',
          status: 'pending',
          reason: row.reason,
          reporterComment: row.details,
          targetId: row.tip_id,
          imageUrl: null,
          spotName: name,
          author: row.tip?.author ?? row.device_id.slice(0, 12),
          tipText: row.tip?.content ?? row.tip_id,
          createdAt: row.created_at,
        };
      });
    return [...remoteMapped, ...localTips];
  }, [pending, remoteTipReports, resolvedRemoteIds, spotsById, lang]);

  const spotReports = useMemo<ModerationReport[]>(() => {
    const localSpots = pending
      .filter((r) => r.type === 'spot')
      .map((r) => {
        const sp = spotsById.get(r.targetId);
        const name = sp ? localizedSpotName(sp, lang) : r.spotName;
        return { ...r, spotName: name };
      });
    const remoteMapped: ModerationReport[] = remoteSpotReports
      .filter((row) => !resolvedRemoteIds.has(row.id))
      .map((row) => {
        const sp = spotsById.get(row.spot_id);
        const name = sp ? localizedSpotName(sp, lang) : row.spot_id;
        return {
          id: row.id,
          type: 'spot',
          status: 'pending',
          reason: row.reason,
          reporterComment: row.details,
          targetId: row.spot_id,
          imageUrl: null,
          spotName: name,
          author: row.device_id.slice(0, 12),
          tipText: null,
          createdAt: row.created_at,
        };
      });
    return [...remoteMapped, ...localSpots];
  }, [pending, remoteSpotReports, resolvedRemoteIds, spotsById, lang]);

  const visible = tab === 'photo' ? photoReports : tab === 'tip' ? tipReports : spotReports;

  const reasonLabel = (reason: string) =>
    REASON_LABELS[lang as LangCode]?.[reason] ?? REASON_LABELS.ES?.[reason] ?? reason;

  const markRemoteResolved = (id: string) => {
    setResolvedRemoteIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      try { localStorage.setItem(RESOLVED_REMOTE_KEY, JSON.stringify([...next])); } catch { /* ignore */ }
      return next;
    });
  };

  const removeReportEverywhere = async (r: ModerationReport) => {
    if (moderationReports.some((m) => m.id === r.id)) {
      dismissReport(r.id);
      return;
    }
    const table = r.type === 'spot' ? 'spot_reports' : r.type === 'tip' ? 'tip_reports' : 'photo_reports';
    try {
      await deleteRemoteReport(table, r.id);
    } catch {
      /* fallback local si aún no hay sesión de admin */
    }
    if (r.type === 'spot') setRemoteSpotReports((prev) => prev.filter((x) => x.id !== r.id));
    if (r.type === 'photo') setRemotePhotoReports((prev) => prev.filter((x) => x.id !== r.id));
    if (r.type === 'tip') setRemoteTipReports((prev) => prev.filter((x) => x.id !== r.id));
    markRemoteResolved(r.id);
  };

  const handleDelete = async (r: ModerationReport) => {
    if (r.type === 'spot') return;
    setBusyId(r.id);
    try {
      if (r.type === 'photo') await deletePhotoAsAdmin(r.targetId);
      else await deleteTipAsAdmin(r.targetId);
    } catch { /* fallback local */ }
    deleteReportedItem(r.id, r.type, r.targetId);
    await removeReportEverywhere(r);
    await refreshSpots();
    bumpSpotsRefresh();
    setBusyId(null);
    showToast(s.deletedToast, '🗑️');
  };

  const handleBan = async (r: ModerationReport) => {
    banUser(r.author, r.id);
    await removeReportEverywhere(r);
    showToast(s.bannedToast, '🚫');
  };

  const handleDismiss = async (r: ModerationReport) => {
    await removeReportEverywhere(r);
    showToast(s.dismissedToast, '✓');
  };

  const handleViewSpot = (spotId: string) => {
    setFocusedSpotId(spotId);
    setAppTab('map');
    setModerationOpen(false);
  };

  const handleResolveSupport = async (id: string) => {
    setBusyId(id);
    try {
      await deleteSupportMessage(id);
      setSupportMessages((prev) => prev.filter((m) => m.id !== id));
      showToast(s.dismissedToast, '✓');
    } catch {
      showToast('Error: inicia sesión con tu cuenta admin para resolver', '⚠️');
    } finally {
      setBusyId(null);
    }
  };

  const openCustomFromSupport = (placeName?: string | null) => {
    setCustomForm({
      name: placeName?.trim() ?? '',
      coords: '',
      country: '',
      country_code: '',
      region: '',
      euskal_herria: '',
      category_hint: 'nature',
    });
    setCustomOpen(true);
  };

  const autoFillFromCoords = async (coordsInput: string) => {
    const parsed = parseCoords(coordsInput);
    if (!parsed) return;
    setCustomDetecting(true);
    try {
      const info = await reverseGeocodePlace(parsed.lat, parsed.lng, 'ES');
      if (info) {
        setCustomForm((f) => ({
          ...f,
          name: f.name || info.name,
          country: info.country,
          country_code: info.country_code,
          region: info.region,
          euskal_herria: info.euskal_herria ?? '',
        }));
      }
    } finally {
      setCustomDetecting(false);
    }
  };

  const handleSaveCustomPlace = async () => {
    const parsed = parseCoords(customForm.coords);
    if (!customForm.name.trim() || !parsed || !customForm.country.trim() || !customForm.country_code.trim() || !customForm.region.trim()) {
      showToast('Completa nombre, coordenadas válidas, país, código y región', '⚠️');
      return;
    }
    setCustomSaving(true);
    try {
      const created = await insertCustomPlace({
        name: customForm.name,
        country: customForm.country,
        country_code: customForm.country_code,
        region: customForm.region,
        euskal_herria: customForm.euskal_herria || null,
        latitude: parsed.lat,
        longitude: parsed.lng,
        category_hint: customForm.category_hint,
      });
      setCustomPlaces((prev) => [created, ...prev]);
      setCustomOpen(false);
      showToast(`«${created.name}» ya aparece en el buscador`, '📍');
    } catch {
      showToast('Error al guardar: asegúrate de estar conectado como admin', '⚠️');
    } finally {
      setCustomSaving(false);
    }
  };

  const handleDeleteCustomPlace = async (id: string) => {
    setBusyId(id);
    try {
      await deleteCustomPlace(id);
      setCustomPlaces((prev) => prev.filter((c) => c.id !== id));
      showToast('Eliminado del buscador', '🗑️');
    } catch {
      showToast('Error al eliminar', '⚠️');
    } finally {
      setBusyId(null);
    }
  };

  const handleBackfillPhotoHashes = async () => {
    if (hashingPhotos) return;
    setHashingPhotos('...');
    try {
      const count = await backfillExistingPhotoHashes((d, tot) => setHashingPhotos(`${d}/${tot}`));
      showToast(`Huellas indexadas en ${count} fotos`, '🖼️');
    } catch {
      showToast('Error al indexar huellas', '⚠️');
    } finally {
      setHashingPhotos(null);
    }
  };

  const handleBackfillTranslations = async () => {
    if (translatingAll) return;
    setTranslatingAll('...');
    try {
      const count = await backfillMissingSpotTranslations(spots, (d, tot) => setTranslatingAll(`${d}/${tot}`));
      await refreshSpots();
      bumpSpotsRefresh();
      showToast(`Traducciones completadas en ${count} lugares`, '🌐');
    } catch {
      showToast('Error al completar traducciones', '⚠️');
    } finally {
      setTranslatingAll(null);
    }
  };

  const startEditSpot = (r: ModerationReport) => {
    const sp = spotsById.get(r.targetId);
    setConfirmDeleteId(null);
    setEditingReportId(r.id);
    setEditForm({
      name: sp?.name ?? r.spotName,
      category: sp?.category ?? 'village',
      province: sp?.province ?? '',
      euskal_herria: sp?.euskal_herria ?? '',
      latitude: sp ? String(sp.latitude) : '',
      longitude: sp ? String(sp.longitude) : '',
    });
  };

  const detectReportSpotRegion = async () => {
    const lat = Number(editForm.latitude);
    const lng = Number(editForm.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const info = await reverseGeocodePlace(lat, lng, 'ES');
    if (info) {
      setEditForm((f) => ({
        ...f,
        province: info.region || f.province,
        euskal_herria: info.euskal_herria ?? '',
      }));
    }
  };

  const handleSaveSpotEdit = async (r: ModerationReport) => {
    const lat = Number(editForm.latitude);
    const lng = Number(editForm.longitude);
    if (!editForm.name.trim() || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      showToast('Revisa el nombre y las coordenadas', '⚠️');
      return;
    }
    setBusyId(r.id);
    try {
      const sp = spotsById.get(r.targetId);
      const nextProv = editForm.province.trim() ? canonicalProvince(editForm.province.trim()) : null;
      const oldProv = sp?.province ? canonicalProvince(sp.province) : null;
      const baseTr = sp?.translations && typeof sp.translations === 'object' ? { ...sp.translations } : {};
      const nextTr = nextProv !== oldProv ? stripRegionTranslations(baseTr) : baseTr;

      await updateSpotAsAdmin(r.targetId, {
        name: editForm.name,
        category: editForm.category,
        latitude: lat,
        longitude: lng,
        province: nextProv,
        euskal_herria: editForm.euskal_herria || null,
        translations: nextTr,
      });
      await removeReportEverywhere(r);
      await refreshSpots();
      bumpSpotsRefresh();
      setEditingReportId(null);
      showToast(lang === 'EUS' ? 'Lekua eguneratu da' : 'Lugar actualizado en Supabase', '✓');
    } catch {
      showToast('Error: inicia sesión con tu cuenta admin para editar', '⚠️');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteSpot = async (r: ModerationReport) => {
    setBusyId(r.id);
    try {
      await deleteSpotAsAdmin(r.targetId);
      setRemoteSpotReports((prev) => prev.filter((x) => x.spot_id !== r.targetId));
      markRemoteResolved(r.id);
      await refreshSpots();
      bumpSpotsRefresh();
      setConfirmDeleteId(null);
      showToast(lang === 'EUS' ? 'Lekua ezabatu da' : 'Lugar eliminado del mapa y Supabase', '🗑️');
    } catch {
      showToast('Error: inicia sesión con tu cuenta admin para eliminar', '⚠️');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[10005] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-md" onClick={() => setModerationOpen(false)} />
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl bg-white dark:bg-slate2-900 shadow-lift border border-forest-100 dark:border-slate2-800 overflow-hidden animate-popIn">
        {/* Header */}
        <div className="sticky top-0 shrink-0 bg-gradient-to-br from-forest-600 to-forest-800 dark:from-slate2-800 dark:to-slate2-950 text-white px-5 py-4">
          <button
            onClick={() => setModerationOpen(false)}
            className="absolute top-3.5 right-3.5 grid place-items-center w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <h2 className="font-display text-xl font-700 flex items-center gap-2">
            🛡️ {s.title}
          </h2>
        </div>

        {/* Filter tabs */}
        <div className="shrink-0 px-4 pt-3 pb-2 border-b border-forest-100 dark:border-slate2-800 flex flex-wrap gap-2">
          <button
            onClick={() => setTab('photo')}
            className={`flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-600 transition-all ${
              tab === 'photo'
                ? 'bg-forest-600 text-white shadow-soft'
                : 'bg-forest-50 dark:bg-slate2-850 text-forest-700/70 dark:text-sand-300/70 hover:bg-forest-100 dark:hover:bg-slate2-800'
            }`}
          >
            📸 {s.tabPhotos} ({photoReports.length})
          </button>
          <button
            onClick={() => setTab('tip')}
            className={`flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-600 transition-all ${
              tab === 'tip'
                ? 'bg-forest-600 text-white shadow-soft'
                : 'bg-forest-50 dark:bg-slate2-850 text-forest-700/70 dark:text-sand-300/70 hover:bg-forest-100 dark:hover:bg-slate2-800'
            }`}
          >
            💬 {s.tabTips} ({tipReports.length})
          </button>
          <button
            onClick={() => setTab('spot')}
            className={`flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-600 transition-all ${
              tab === 'spot'
                ? 'bg-forest-600 text-white shadow-soft'
                : 'bg-forest-50 dark:bg-slate2-850 text-forest-700/70 dark:text-sand-300/70 hover:bg-forest-100 dark:hover:bg-slate2-800'
            }`}
          >
            <ReportOctagonIcon className="w-4 h-4" /> {tabSpotsLabel} ({spotReports.length})
          </button>
          <button
            onClick={() => setTab('support')}
            className={`flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-600 transition-all ${
              tab === 'support'
                ? 'bg-[#0284C7] text-white shadow-soft'
                : 'bg-forest-50 dark:bg-slate2-850 text-forest-700/70 dark:text-sand-300/70 hover:bg-forest-100 dark:hover:bg-slate2-800'
            }`}
          >
            <LifeBuoy className="w-4 h-4" /> {lang === 'EUS' ? 'Oharrak' : lang === 'EN' ? 'Support' : 'Avisos'} ({supportMessages.length})
          </button>
        </div>

        {/* Cards */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'support' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-xs text-forest-700/70 dark:text-sand-300/70">
                  Habilita un lugar en el buscador para que el usuario pueda estrenarlo (+100 pts) sin publicarlo tú antes.
                </p>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!!hashingPhotos}
                    onClick={handleBackfillPhotoHashes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-700 hover:bg-amber-700 disabled:opacity-50 transition-colors shrink-0"
                  >
                    🖼️ {hashingPhotos ? `Indexando ${hashingPhotos}...` : 'Indexar huellas'}
                  </button>
                  <button
                    type="button"
                    disabled={!!translatingAll}
                    onClick={handleBackfillTranslations}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-forest-600 text-white text-xs font-700 hover:bg-forest-700 disabled:opacity-50 transition-colors shrink-0"
                  >
                    🌐 {translatingAll ? `Traduciendo ${translatingAll}...` : 'Completar traducciones'}
                  </button>
                  <button
                    type="button"
                    onClick={() => (customOpen ? setCustomOpen(false) : openCustomFromSupport(''))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0284C7] text-white text-xs font-700 hover:bg-sky-700 transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Habilitar lugar en buscador
                  </button>
                </div>
              </div>

              {customOpen && (
                <div className="rounded-2xl border-2 border-[#0284C7]/40 bg-sky-50/70 dark:bg-sky-950/25 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-700 uppercase tracking-wider text-[#0284C7] dark:text-sky-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Nuevo lugar solo en el buscador
                    </h3>
                    <button type="button" onClick={() => setCustomOpen(false)} className="text-xs font-600 text-slate-500 hover:text-slate-700">
                      Cerrar
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-700 uppercase text-forest-700/70 dark:text-sand-300/70 mb-1">Nombre del lugar</label>
                      <input
                        value={customForm.name}
                        onChange={(e) => setCustomForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Ej. Cala Macarelleta"
                        className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs text-forest-900 dark:text-sand-100 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-700 uppercase text-forest-700/70 dark:text-sand-300/70 mb-1">
                        Coordenadas Google Maps {customDetecting ? '(detectando...)' : ''}
                      </label>
                      <input
                        value={customForm.coords}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomForm((f) => ({ ...f, coords: val }));
                          if (parseCoords(val)) autoFillFromCoords(val);
                        }}
                        placeholder="Ej. 39.9377, 3.9327"
                        className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs font-mono text-forest-900 dark:text-sand-100 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-700 uppercase text-forest-700/70 dark:text-sand-300/70 mb-1">País</label>
                      <input
                        value={customForm.country}
                        onChange={(e) => setCustomForm((f) => ({ ...f, country: e.target.value }))}
                        placeholder="Ej. Spain"
                        className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs text-forest-900 dark:text-sand-100 outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/70 dark:text-sand-300/70 mb-1">Código (ISO)</label>
                        <input
                          value={customForm.country_code}
                          onChange={(e) => setCustomForm((f) => ({ ...f, country_code: e.target.value.toUpperCase() }))}
                          placeholder="ES"
                          maxLength={2}
                          className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs uppercase text-forest-900 dark:text-sand-100 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/70 dark:text-sand-300/70 mb-1">Categoría</label>
                        <select
                          value={customForm.category_hint}
                          onChange={(e) => setCustomForm((f) => ({ ...f, category_hint: e.target.value as Category }))}
                          className="w-full px-2 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs text-forest-900 dark:text-sand-100 outline-none"
                        >
                          <option value="nature">Naturaleza</option>
                          <option value="village">Pueblo</option>
                          <option value="city">Ciudad</option>
                          <option value="heritage">Patrimonio</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-700 uppercase text-forest-700/70 dark:text-sand-300/70 mb-1">Provincia / Región</label>
                      <input
                        value={customForm.region}
                        onChange={(e) => setCustomForm((f) => ({ ...f, region: e.target.value }))}
                        placeholder="Ej. Islas Baleares"
                        className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs text-forest-900 dark:text-sand-100 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-700 uppercase text-forest-700/70 dark:text-sand-300/70 mb-1">Euskal Herria (opcional)</label>
                      <input
                        value={customForm.euskal_herria}
                        onChange={(e) => setCustomForm((f) => ({ ...f, euskal_herria: e.target.value }))}
                        placeholder="Bizkaia / Gipuzkoa / ..."
                        className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs text-forest-900 dark:text-sand-100 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setCustomOpen(false)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate2-700 text-xs font-600 text-slate-600 dark:text-sand-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={customSaving}
                      onClick={handleSaveCustomPlace}
                      className="px-4 py-1.5 rounded-xl bg-[#0284C7] text-white text-xs font-700 hover:bg-sky-700 disabled:opacity-50"
                    >
                      {customSaving ? 'Guardando...' : 'Guardar en el buscador'}
                    </button>
                  </div>
                </div>
              )}

              {supportMessages.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-2xl mb-2">✓</p>
                  <p className="text-sm font-600 text-forest-700/70 dark:text-sand-300/70">{s.empty}</p>
                </div>
              ) : (
                supportMessages.map((m) => (
                  <div key={m.id} className="rounded-2xl border border-forest-100 dark:border-slate2-800 bg-sand-50/60 dark:bg-slate2-850/60 p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-[#0284C7] dark:text-sky-300 text-[11px] font-700">
                          {m.topic === 'missing_place' ? 'Lugar no encontrado' : m.topic === 'upload_issue' ? 'Problema de subida' : m.topic === 'bug' ? 'Fallo / Bug' : 'Sugerencia / Otro'}
                        </span>
                        {extractSupportLang(m.context_info) && (
                          <span className="px-2 py-0.5 rounded-full bg-forest-600/15 text-forest-700 dark:text-sand-200 text-[11px] font-700">
                            🌐 {extractSupportLang(m.context_info)}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-forest-700/50 dark:text-sand-300/50">
                        {new Date(m.created_at).toLocaleString()}
                      </span>
                    </div>
                    {m.place_query && (
                      <p className="text-xs font-700 text-forest-800 dark:text-sand-100">
                        Lugar buscado: {m.place_query}
                      </p>
                    )}
                    <p className="text-sm text-forest-800 dark:text-sand-100 bg-white dark:bg-slate2-900 rounded-xl p-3 border border-forest-100/70 dark:border-slate2-800">
                      {m.message}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-forest-700/60 dark:text-sand-300/60">
                      <span>
                        {[m.user_name, m.user_email, m.context_info].filter(Boolean).join(' · ') || m.device_id.slice(0, 12)}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openCustomFromSupport(m.place_query)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-500/15 text-[#0284C7] dark:text-sky-300 text-xs font-700 hover:bg-sky-500/25 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Habilitar en buscador
                        </button>
                        {m.user_email && (
                          <button
                            type="button"
                            onClick={() => openReplyBox(m)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-700 hover:bg-amber-500/25 transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Responder email
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => handleResolveSupport(m.id)}
                          className="px-3 py-1.5 rounded-xl bg-forest-600 text-white text-xs font-700 hover:bg-forest-700 disabled:opacity-50 transition-colors"
                        >
                          ✓ {s.dismissBtn}
                        </button>
                      </div>
                    </div>

                    {replyingId === m.id && m.user_email && (
                      <div className="mt-2 pt-3 border-t border-forest-100 dark:border-slate2-800 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1">
                            {REPLY_LANGS.map((l) => (
                              <button
                                key={l}
                                type="button"
                                onClick={() => {
                                  setReplyLang(l);
                                  const tpl = m.topic === 'missing_place'
                                    ? buildPlaceEnabledEmail(l, m.place_query, m.user_name)
                                    : buildGeneralReplyEmail(l, m.user_name);
                                  setReplySubject(tpl.subject);
                                  setReplyBody(tpl.message);
                                }}
                                className={`px-2 py-1 rounded-lg text-[11px] font-700 transition-colors ${
                                  replyLang === l
                                    ? 'bg-[#0284C7] text-white'
                                    : 'bg-white dark:bg-slate2-900 border border-forest-100 dark:border-slate2-700 text-forest-700/70 dark:text-sand-300/70'
                                }`}
                              >
                                {l}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const tpl = buildPlaceEnabledEmail(replyLang, m.place_query, m.user_name);
                                setReplySubject(tpl.subject);
                                setReplyBody(tpl.message);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-[#0284C7] dark:text-sky-300 text-[11px] font-700 hover:bg-sky-500/25"
                            >
                              📍 Lugar habilitado
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const tpl = buildGeneralReplyEmail(replyLang, m.user_name);
                                setReplySubject(tpl.subject);
                                setReplyBody(tpl.message);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-200/70 dark:bg-slate2-800 text-slate-700 dark:text-sand-200 text-[11px] font-700"
                            >
                              💬 Respuesta libre
                            </button>
                          </div>
                        </div>

                        <input
                          value={replySubject}
                          onChange={(e) => setReplySubject(e.target.value)}
                          placeholder="Asunto"
                          className="w-full px-3 py-1.5 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs font-600 text-forest-900 dark:text-sand-100 outline-none"
                        />
                        <textarea
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          rows={4}
                          className="w-full px-3 py-2 rounded-xl border border-forest-200 dark:border-slate2-700 bg-white dark:bg-slate2-900 text-xs text-forest-900 dark:text-sand-100 outline-none resize-y"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyingId(null)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate2-700 text-xs font-600 text-slate-600 dark:text-sand-300"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={sendingReply || !replySubject.trim() || !replyBody.trim()}
                            onClick={() => handleSendReply(m)}
                            className="px-4 py-1.5 rounded-xl bg-[#0284C7] hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-700 transition-colors"
                          >
                            {sendingReply ? 'Enviando...' : '✉️ Enviar desde info@ezetuz.com'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}

              {customPlaces.length > 0 && (
                <div className="pt-2 border-t border-forest-100 dark:border-slate2-800 space-y-2">
                  <p className="text-[11px] font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60">
                    Lugares habilitados en el buscador ({customPlaces.length})
                  </p>
                  <div className="space-y-1.5">
                    {customPlaces.map((cp) => (
                      <div key={cp.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-xs">
                        <div className="min-w-0">
                          <span className="font-700 text-forest-800 dark:text-sand-100">{cp.name}</span>
                          <span className="text-forest-700/60 dark:text-sand-300/60"> · {cp.region} ({cp.country_code}) · {cp.category_hint}</span>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === cp.id}
                          onClick={() => handleDeleteCustomPlace(cp.id)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
                          title="Quitar del buscador"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : visible.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-2xl mb-3">✓</p>
              <p className="text-sm font-600 text-forest-700/70 dark:text-sand-300/70">{s.empty}</p>
            </div>
          ) : (
            visible.map((r) => (
              <div key={r.id} className="rounded-2xl border border-forest-100 dark:border-slate2-800 bg-sand-50/60 dark:bg-slate2-850/60 p-3.5">
                <div className="flex gap-3">
                  {r.type === 'photo' && r.imageUrl ? (
                    <img
                      src={r.imageUrl}
                      alt=""
                      className="w-20 h-20 rounded-xl object-cover shrink-0 bg-forest-100 dark:bg-slate2-800"
                      draggable={false}
                    />
                  ) : r.type === 'spot' ? (
                    <div className="w-12 h-12 rounded-xl bg-terracotta-500/15 text-terracotta-600 dark:text-terracotta-400 grid place-items-center shrink-0">
                      <ReportOctagonIcon className="w-6 h-6" />
                    </div>
                  ) : r.type === 'photo' ? (
                    <div className="w-20 h-20 rounded-xl bg-forest-100 dark:bg-slate2-800 grid place-items-center shrink-0 text-xs text-forest-700/50 dark:text-sand-300/50">
                      📸
                    </div>
                  ) : (
                    <blockquote className="flex-1 text-sm text-forest-800 dark:text-sand-100 italic bg-white dark:bg-slate2-850 border-l-4 border-terracotta-400 rounded-r-xl px-3 py-2.5">
                      “{r.tipText}”
                    </blockquote>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="px-2 py-0.5 rounded-full bg-terracotta-100 dark:bg-terracotta-900/30 text-terracotta-700 dark:text-terracotta-300 text-[11px] font-700">
                        {reasonLabel(r.reason)}
                      </span>
                    </div>
                    <p className="text-xs text-forest-700/80 dark:text-sand-300/80">
                      <span className="font-600">{s.spot}:</span> {r.spotName}
                    </p>
                    {r.type === 'spot' ? (
                      <p className="text-[10px] font-mono text-forest-700/50 dark:text-sand-300/50 truncate mt-0.5">
                        ID: {r.targetId}
                      </p>
                    ) : (
                      <p className="text-xs text-forest-700/80 dark:text-sand-300/80 truncate">
                        <span className="font-600">{s.by}:</span> {r.author}
                      </p>
                    )}
                    {r.reporterComment && (
                      <p className="text-[11px] text-forest-700/60 dark:text-sand-300/60 mt-1 italic">
                        {s.comment}: “{r.reporterComment}”
                      </p>
                    )}
                  </div>
                </div>

                {/* Formulario rápido de edición de lugar */}
                {r.type === 'spot' && editingReportId === r.id && (
                  <div className="mt-3 p-3 rounded-xl bg-white dark:bg-slate2-900 border border-forest-200 dark:border-slate2-700 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Nombre</label>
                        <input
                          value={editForm.name}
                          onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-forest-100 dark:border-slate2-700 bg-sand-50 dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Categoría</label>
                        <select
                          value={editForm.category}
                          onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value as Category }))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-forest-100 dark:border-slate2-700 bg-sand-50 dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none"
                        >
                          <option value="city">Ciudad (city)</option>
                          <option value="village">Pueblo (village)</option>
                          <option value="nature">Naturaleza (nature)</option>
                          <option value="heritage">Patrimonio (heritage)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Latitud</label>
                        <input
                          value={editForm.latitude}
                          onChange={(e) => setEditForm((f) => ({ ...f, latitude: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-forest-100 dark:border-slate2-700 bg-sand-50 dark:bg-slate2-850 text-xs font-mono text-forest-900 dark:text-sand-100 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Longitud</label>
                        <input
                          value={editForm.longitude}
                          onChange={(e) => setEditForm((f) => ({ ...f, longitude: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-forest-100 dark:border-slate2-700 bg-sand-50 dark:bg-slate2-850 text-xs font-mono text-forest-900 dark:text-sand-100 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Provincia / Región</label>
                        <input
                          value={editForm.province}
                          onChange={(e) => setEditForm((f) => ({ ...f, province: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-forest-100 dark:border-slate2-700 bg-sand-50 dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-700 uppercase text-forest-700/60 dark:text-sand-300/60 mb-1">Euskal Herria (opcional)</label>
                        <input
                          value={editForm.euskal_herria}
                          onChange={(e) => setEditForm((f) => ({ ...f, euskal_herria: e.target.value }))}
                          placeholder="Bizkaia / Lapurdi..."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-forest-100 dark:border-slate2-700 bg-sand-50 dark:bg-slate2-850 text-xs text-forest-900 dark:text-sand-100 outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 justify-between pt-1">
                      <button
                        type="button"
                        onClick={detectReportSpotRegion}
                        className="px-2.5 py-1.5 rounded-lg border border-sky-300/70 dark:border-sky-700/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-700 hover:bg-sky-50 dark:hover:bg-sky-950/30"
                      >
                        📍 Detectar región por coords
                      </button>
                      <div className="flex gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => setEditingReportId(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate2-700 text-xs font-600 text-slate-600 dark:text-sand-300"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleSaveSpotEdit(r)}
                        className="px-3 py-1.5 rounded-lg bg-forest-600 text-white text-xs font-700 hover:bg-forest-700 disabled:opacity-50"
                      >
                        {busyId === r.id ? 'Guardando...' : 'Guardar cambios'}
                      </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Confirmación antes de borrar el lugar */}
                {r.type === 'spot' && confirmDeleteId === r.id && (
                  <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-600 text-red-700 dark:text-red-300">
                      ¿Eliminar este lugar de forma permanente?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate2-800 text-xs font-600 text-slate-600 dark:text-sand-300"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleDeleteSpot(r)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-700 hover:bg-red-700 disabled:opacity-50"
                      >
                        {busyId === r.id ? 'Borrando...' : 'Sí, eliminar'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {r.type === 'spot' ? (
                    <>
                      <button
                        onClick={() => handleViewSpot(r.targetId)}
                        className="flex-1 min-w-[100px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-forest-600 text-white text-xs font-700 hover:bg-forest-700 transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        {lang === 'EUS' ? 'Mapan' : lang === 'EN' ? 'Map' : 'Mapa'}
                      </button>
                      <button
                        onClick={() => startEditSpot(r)}
                        className="flex-1 min-w-[100px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-700 hover:bg-amber-500/25 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        {lang === 'EUS' ? 'Editatu' : lang === 'EN' ? 'Edit' : 'Editar'}
                      </button>
                      <button
                        onClick={() => { setEditingReportId(null); setConfirmDeleteId(r.id); }}
                        className="flex-1 min-w-[100px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-700 hover:bg-red-700 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {lang === 'EUS' ? 'Ezabatu' : lang === 'EN' ? 'Delete' : 'Eliminar'}
                      </button>
                      <button
                        onClick={() => handleDismiss(r)}
                        className="flex-1 min-w-[100px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate2-800 text-slate-600 dark:text-sand-300 text-xs font-700 hover:bg-slate-200 dark:hover:bg-slate2-700 transition-colors"
                      >
                        ✓ {s.dismissBtn}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleDelete(r)}
                        className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-700 hover:bg-red-700 transition-colors"
                      >
                        🗑️ {s.deleteBtn}
                      </button>
                      <button
                        onClick={() => handleBan(r)}
                        className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-red-300 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs font-700 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      >
                        🚫 {s.banBtn}
                      </button>
                      <button
                        onClick={() => handleDismiss(r)}
                        className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate2-800 text-slate-600 dark:text-sand-300 text-xs font-700 hover:bg-slate-200 dark:hover:bg-slate2-700 transition-colors"
                      >
                        ✓ {s.dismissBtn}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}