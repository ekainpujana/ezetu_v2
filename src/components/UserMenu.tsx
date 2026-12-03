import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ChevronDown, Globe, Sun, Moon, Monitor, Mail, Lock, Eye, EyeOff, CircleHelp as HelpCircle, FileText, LogOut, LogIn, X, Award, ChevronRight, Check, Camera, Shield, User, LifeBuoy } from 'lucide-react';
import { WishlistIcon } from './WishlistBadge';
import { useApp } from '@/lib/app-context';
import { fetchPhotosByAuthor, updateAuthorNameInSupabase } from '@/lib/data';
import { computeXp, levelProgress } from '@/lib/passport-progress';
import { toPassportLang } from '@/lib/passport-strings';
import { loadPioneerSpotIds } from '@/lib/pioneer-spots';
import { LANGS } from '@/lib/i18n';
import type { LangCode, Photo } from '@/lib/types';
import { avatarText } from '@/lib/translations';
import { useUserAvatar, saveUserAvatar, removeUserAvatar, downscaleAvatarFile } from '@/lib/user-avatar';
import { FlagIcon } from './FlagIcon';
import { modStrings } from '@/lib/moderation';
import { HelpSupportModal } from './HelpSupportModal';
import { TermsPrivacyModal } from './TermsPrivacyModal';
import { ContactAdminModal } from './ContactAdminModal';

export function UserMenu() {
  const { t, lang, setLang, themeMode, setThemeMode, setTab, setWishlistOpen, savedSpotIds,
    visitedSpotIds, userReviews, userPhotos,
    isAdmin, setModerationOpen, pendingReportCount, user, isAuthenticated, setAuthOpen, logout, updateUserName, showToast } = useApp();
  const [fetchedPhotos, setFetchedPhotos] = useState<Photo[]>([]);
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarUrl = useUserAvatar();
  const avatar = avatarText(lang);
  const ms = modStrings(lang);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) { setFetchedPhotos([]); return; }
    const authorName = user?.name?.trim() || user?.email?.split('@')[0];
    if (!authorName) { setFetchedPhotos([]); return; }
    let cancelled = false;
    fetchPhotosByAuthor(authorName)
      .then((photos) => { if (!cancelled) setFetchedPhotos(photos); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isAuthenticated, user?.name, user?.email]);

  const progress = useMemo(() => {
    const seen = new Set(userPhotos.map((p) => p.id));
    const allOwnPhotos = [...userPhotos, ...fetchedPhotos.filter((p) => !seen.has(p.id))];
    const totalLikes = allOwnPhotos.reduce((sum, p) => sum + (p.likes || 0), 0);
    const xp = computeXp({
      visits: visitedSpotIds.size,
      reviews: Object.keys(userReviews).length,
      photos: allOwnPhotos.length,
      photoLikes: totalLikes,
      pioneerSpots: loadPioneerSpotIds().length,
    });
    return levelProgress(xp);
  }, [visitedSpotIds.size, userReviews, userPhotos, fetchedPhotos]);

  const passLang = toPassportLang(lang);
  const level = progress.level.level;
  const levelLabel = progress.level.names[passLang];

  const userName = user?.name?.trim() || user?.email?.split('@')[0] || t('guest');
  const userEmail = user?.email || 'explorer@ezetu.world';
  const avatarInitial = userName.charAt(0).toUpperCase();

  const themeModes: { value: 'light' | 'dark' | 'auto'; icon: typeof Sun; label: string }[] = [
    { value: 'light', icon: Sun, label: t('lightMode') },
    { value: 'dark', icon: Moon, label: t('darkMode') },
    { value: 'auto', icon: Monitor, label: t('autoMode') },
  ];

  const handleAvatarFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      saveUserAvatar(await downscaleAvatarFile(file));
      setAvatarError(false);
    } catch {
      setAvatarError(true);
    }
  };

  const handleNameUpdate = async () => {
    const clean = newName.trim();
    if (clean.length < 2) return;
    setSavingName(true);
    try {
      await updateAuthorNameInSupabase(clean);
      updateUserName(clean);
      setNameOpen(false);
      setNewName('');
      showToast(lang === 'EUS' ? 'Izena eguneratu da' : lang === 'EN' ? 'Name updated' : 'Nombre actualizado', '✓');
    } catch {
      showToast(lang === 'EUS' ? 'Errorea izena aldatzean' : 'Error al cambiar el nombre', '⚠️');
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordUpdate = () => {
    if (pw1 && pw1 === pw2) {
      setPasswordOpen(false);
      setPw1('');
      setPw2('');
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    setOpen(false);
    setLoggingOut(false);
  };

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        {/* Selector de idioma visible para visitantes */}
        <div className="relative">
          <button
            onClick={() => setLangOpen((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 text-xs font-600 text-forest-800 dark:text-sand-100 hover:border-forest-300 transition-colors shadow-soft"
            aria-label={t('language')}
          >
            <FlagIcon
              code={LANGS.find((l) => l.code === lang)?.flag}
              isEH={lang === 'EUS'}
              className="w-4 h-3"
            />
            <span className="hidden sm:inline">{lang}</span>
            <ChevronDown className={`w-3 h-3 text-forest-700/60 dark:text-sand-300/60 transition-transform ${langOpen ? 'rotate-180' : ''}`} />
          </button>

          {langOpen && (
            <div className="absolute right-0 mt-1 w-40 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate-900 shadow-lift overflow-hidden z-[2200] animate-popIn">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => { setLang(l.code as LangCode); setLangOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs transition-colors ${
                    lang === l.code
                      ? 'bg-forest-50 dark:bg-slate2-800 text-forest-800 dark:text-sand-100 font-600'
                      : 'text-forest-700/80 dark:text-sand-300/80 hover:bg-forest-50/60 dark:hover:bg-slate2-800/60'
                  }`}
                >
                  <FlagIcon code={l.flag} isEH={l.flag === 'IK'} className="w-4 h-3" />
                  <span className="flex-1 text-left">{l.label}</span>
                  {lang === l.code && <Check className="w-3 h-3 text-forest-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Botón de Iniciar sesión */}
        <button
          onClick={() => setAuthOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-600 hover:bg-forest-700 text-white text-sm font-600 shadow-soft transition-colors whitespace-nowrap"
        >
          <LogIn className="w-4 h-4" />
          <span className="hidden sm:inline">{t('login')}</span>
        </button>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      {/* Avatar trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-900 hover:border-forest-300 dark:hover:border-slate2-700 transition-colors"
        aria-label={userName}
      >
        <span className="grid place-items-center w-7 h-7 rounded-full bg-gradient-to-br from-forest-500 to-forest-700 text-white text-xs font-700 shadow-soft overflow-hidden shrink-0">
          {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : avatarInitial}
        </span>
        <span className="hidden xl:inline text-xs font-600 text-forest-800 dark:text-sand-100 max-w-[100px] truncate">
          {userName}
        </span>
        <span className="hidden lg:flex items-center gap-0.5">
          <span className="grid place-items-center min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta-500 text-white text-[9px] font-700 leading-none">
            {level}
          </span>
          <ChevronDown className={`w-3 h-3 text-forest-700/60 dark:text-sand-300/60 transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="fixed left-3 right-3 top-16 ml-auto max-w-[380px] max-h-[calc(100dvh-5.5rem)] sm:absolute sm:left-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[340px] sm:max-w-none sm:max-h-[80vh] overflow-y-auto rounded-2xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate-900 shadow-lift z-[2100] animate-popIn origin-top-right no-scrollbar">
          {/* HEADER: user info */}
          <div className="relative bg-gradient-to-br from-forest-600 to-forest-800 dark:from-slate2-800 dark:to-slate2-950 text-white px-4 pt-4 pb-3 rounded-t-2xl">
            <button
              onClick={() => setOpen(false)}
              className="absolute top-3 right-3 grid place-items-center w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="relative shrink-0">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={avatar.changePhoto}
                  title={avatar.changePhoto}
                  className="group relative grid place-items-center w-11 h-11 rounded-full bg-white/20 text-white font-700 text-lg backdrop-blur overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : avatarInitial}
                  <span className="absolute inset-0 grid place-items-center bg-black/45 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                    <Camera className="w-4 h-4" />
                  </span>
                </button>
                <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 grid place-items-center min-w-[16px] h-4 px-1 rounded-full bg-terracotta-500 text-white text-[9px] font-700 ring-2 ring-forest-700 dark:ring-slate2-900">
                  {level}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFile}
                  className="hidden"
                />
              </div>
              <div className="min-w-0">
                <p className="font-700 text-sm truncate">{userName}</p>
                <p className="text-xs text-white/70 flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  {levelLabel} · {t('level')} {level}
                </p>
                {avatarUrl && (
                  <button
                    onClick={removeUserAvatar}
                    className="mt-1 text-[11px] font-600 text-white/80 underline underline-offset-2 hover:text-white transition-colors"
                  >
                    {avatar.removePhoto}
                  </button>
                )}
                {avatarError && (
                  <p role="alert" className="mt-1 text-[11px] text-terracotta-200">{avatar.uploadFailed}</p>
                )}
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => { setTab('passport'); setOpen(false); }}
                className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors text-xs font-600"
              >
                <ChevronRight className="w-3 h-3" />
                {t('viewPassport')}
              </button>
              <button
                onClick={() => { setWishlistOpen(true); setOpen(false); }}
                className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors text-xs font-600"
              >
                <WishlistIcon className="w-3.5 h-3.5" variant="mono" />
                {t('savedWishlist')} ({savedSpotIds.length})
              </button>
            </div>
          </div>

          {/* PREFERENCES */}
          <div className="px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider font-700 text-forest-600/60 dark:text-sand-400/60 mb-2.5">{t('preferences')}</p>

            {/* Language */}
            <div className="mb-3">
              <label className="text-xs font-600 text-forest-700/80 dark:text-sand-300/80 flex items-center gap-1.5 mb-1.5">
                <Globe className="w-3.5 h-3.5" />
                {t('language')}
              </label>
              <div className="relative">
                <button
                  onClick={() => setLangOpen((v) => !v)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-forest-100 dark:border-slate2-800 bg-forest-50 dark:bg-slate2-800 text-sm text-forest-800 dark:text-sand-100 hover:border-forest-300 dark:hover:border-slate2-700 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <FlagIcon
                      code={LANGS.find((l) => l.code === lang)?.flag}
                      isEH={lang === 'EUS'}
                      className="w-4 h-3"
                    />
                    {LANGS.find((l) => l.code === lang)?.label}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-forest-700/60 dark:text-sand-300/60 transition-transform ${langOpen ? 'rotate-180' : ''}`} />
                </button>
                {langOpen && (
                  <div className="mt-1 rounded-lg border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate-900 shadow-lift overflow-hidden">
                    {LANGS.map((l) => (
                      <button
                        key={l.code}
                        onClick={() => { setLang(l.code as LangCode); setLangOpen(false); }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${
                          lang === l.code
                            ? 'bg-forest-50 dark:bg-slate2-800 text-forest-800 dark:text-sand-100 font-600'
                            : 'text-forest-700/80 dark:text-sand-300/80 hover:bg-forest-50/60 dark:hover:bg-slate2-800/60'
                        }`}
                      >
                        <FlagIcon code={l.flag} isEH={l.flag === 'IK'} className="w-4 h-3" />
                        <span className="flex-1 text-left">{l.label}</span>
                        {lang === l.code && <Check className="w-3.5 h-3.5 text-forest-500" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Theme mode */}
            <div>
              <label className="text-xs font-600 text-forest-700/80 dark:text-sand-300/80 flex items-center gap-1.5 mb-1.5">
                <Sun className="w-3.5 h-3.5" />
                {t('visualMode')}
              </label>
              <div className="flex gap-1 p-0.5 rounded-lg bg-forest-50/50 dark:bg-slate2-900/60 border border-forest-100 dark:border-slate2-800">
                {themeModes.map((tm) => {
                  const Icon = tm.icon;
                  const active = themeMode === tm.value;
                  return (
                    <button
                      key={tm.value}
                      onClick={() => setThemeMode(tm.value)}
                      className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-xs font-600 transition-all ${
                        active ? 'bg-forest-600 text-white shadow-soft' : 'text-forest-700/60 dark:text-sand-300/60 hover:text-forest-800 dark:hover:text-sand-100'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span className="hidden sm:inline">{tm.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECURITY */}
          <div className="px-4 py-3 border-t border-forest-100/60 dark:border-slate2-800/60">
            <p className="text-[10px] uppercase tracking-wider font-700 text-forest-600/60 dark:text-sand-400/60 mb-2.5">{t('security')}</p>

            {/* Email display */}
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="grid place-items-center w-8 h-8 rounded-lg bg-forest-50 dark:bg-slate2-800 text-forest-600 dark:text-sand-300 shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-forest-700/50 dark:text-sand-300/50">{t('email')}</p>
                <p className="text-xs font-600 text-forest-800 dark:text-sand-100 truncate">{userEmail}</p>
              </div>
            </div>

            {/* Change username */}
            <button
              onClick={() => { setNewName(userName); setNameOpen((v) => !v); }}
              className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-forest-50/60 dark:hover:bg-slate2-800/60 transition-colors"
            >
              <div className="grid place-items-center w-8 h-8 rounded-lg bg-forest-50 dark:bg-slate2-800 text-forest-600 dark:text-sand-300 shrink-0">
                <User className="w-4 h-4" />
              </div>
              <span className="text-xs font-600 text-forest-800 dark:text-sand-100 flex-1 text-left">
                {lang === 'EUS' ? 'Izena aldatu' : lang === 'EN' ? 'Change name' : lang === 'PT' ? 'Alterar nome' : lang === 'FR' ? 'Changer le nom' : lang === 'DE' ? 'Namen ändern' : lang === 'IT' ? 'Cambia nome' : 'Cambiar nombre'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-forest-700/60 dark:text-sand-300/60 transition-transform ${nameOpen ? 'rotate-180' : ''}`} />
            </button>
            {nameOpen && (
              <div className="mt-2 mb-2 space-y-2 px-2 animate-riseIn">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value.slice(0, 40))}
                  placeholder={t('authName')}
                  className="w-full px-3 py-2 rounded-lg border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-900/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400 dark:focus:border-slate2-600"
                />
                <button
                  onClick={handleNameUpdate}
                  disabled={savingName || newName.trim().length < 2 || newName.trim() === userName}
                  className="w-full py-2 rounded-lg bg-forest-600 text-white text-sm font-600 hover:bg-forest-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {savingName ? '...' : t('update')}
                </button>
              </div>
            )}

            {/* Change password */}
            <button
              onClick={() => setPasswordOpen((v) => !v)}
              className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-forest-50/60 dark:hover:bg-slate2-800/60 transition-colors"
            >
              <div className="grid place-items-center w-8 h-8 rounded-lg bg-forest-50 dark:bg-slate2-800 text-forest-600 dark:text-sand-300 shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <span className="text-xs font-600 text-forest-800 dark:text-sand-100 flex-1 text-left">{t('changePassword')}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-forest-700/60 dark:text-sand-300/60 transition-transform ${passwordOpen ? 'rotate-180' : ''}`} />
            </button>
            {passwordOpen && (
              <div className="mt-2 space-y-2 px-2 animate-riseIn">
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={pw1}
                    onChange={(e) => setPw1(e.target.value)}
                    placeholder={t('newPassword')}
                    className="w-full px-3 py-2 pr-9 rounded-lg border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-900/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400 dark:focus:border-slate2-600"
                  />
                  <button
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-forest-700/50 dark:text-sand-300/50"
                  >
                    {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  placeholder={t('confirmPassword')}
                  className="w-full px-3 py-2 rounded-lg border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-900/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400 dark:focus:border-slate2-600"
                />
                <button
                  onClick={handlePasswordUpdate}
                  disabled={!pw1 || pw1 !== pw2}
                  className="w-full py-2 rounded-lg bg-forest-600 text-white text-sm font-600 hover:bg-forest-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {t('update')}
                </button>
              </div>
            )}
          </div>

          {/* MODERATION PANEL (solo administrador autorizado) */}
          {isAdmin && (
            <div className="px-4 py-3 border-t border-forest-100/60 dark:border-slate2-800/60">
              <button
                onClick={() => { setModerationOpen(true); setOpen(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-forest-600 text-white text-xs font-700 hover:bg-forest-700 transition-colors"
              >
                <Shield className="w-4 h-4" />
                <span className="flex-1 text-left">🛡️ {ms.moderationPanel}</span>
                <span className="px-1.5 min-w-[20px] h-5 grid place-items-center rounded-full bg-terracotta-500 text-white text-[10px] font-700">
                  {pendingReportCount}
                </span>
              </button>
            </div>
          )}

          {/* FOOTER */}
          <div className="px-4 py-3 border-t border-forest-100/60 dark:border-slate2-800/60">
            <button
              type="button"
              onClick={() => { setOpen(false); setContactOpen(true); }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 mb-2 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-[#0284C7] dark:text-sky-300 border border-[#0284C7]/25 text-xs font-600 transition-colors"
            >
              <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'EUS'
                  ? 'Akats baten berri eman / Kontaktatu'
                  : lang === 'EN'
                    ? 'Report a bug / Contact admin'
                    : 'Avisar de un fallo / Contactar'}
              </span>
            </button>
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => { setOpen(false); setHelpOpen(true); }}
                className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-forest-50 dark:bg-slate2-800 text-xs font-600 text-forest-700 dark:text-sand-300 hover:bg-forest-100 dark:hover:bg-slate2-700 transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {t('helpSupport')}
              </button>
              <button
                onClick={() => { setOpen(false); setTermsOpen(true); }}
                className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-forest-50 dark:bg-slate2-800 text-xs font-600 text-forest-700 dark:text-sand-300 hover:bg-forest-100 dark:hover:bg-slate2-700 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                {t('termsPrivacy')}
              </button>
            </div>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-red-200 dark:border-red-900/50 text-sm font-600 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              {t('logout')}
            </button>
          </div>
        </div>
      )}

      {helpOpen && <HelpSupportModal onClose={() => setHelpOpen(false)} />}
      {termsOpen && <TermsPrivacyModal onClose={() => setTermsOpen(false)} />}
      {contactOpen && <ContactAdminModal initialTopic="bug" contextInfo="UserMenu" onClose={() => setContactOpen(false)} />}
    </div>
  );
}