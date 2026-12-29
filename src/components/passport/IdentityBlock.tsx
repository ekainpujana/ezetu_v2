import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Trash2, Info, Users, Footprints, Heart } from 'lucide-react';
import { useUserAvatar, saveUserAvatar, removeUserAvatar, downscaleAvatarFile } from '@/lib/user-avatar';
import { type LevelProgress, type PassportLang } from '@/lib/passport-progress';
import { PASSPORT_OWNER, type SocialProfile } from '@/lib/passport-social';
import { useFollowedUsers, toUserProfile } from '@/lib/followed-users';
import { setUserFollowed } from '@/lib/follow-actions';
import { fetchMyFollowers } from '@/lib/data';
import { useApp } from '@/lib/app-context';
import { socialText } from '@/lib/translations';
import { type PassportT, passportLocale } from '@/lib/passport-strings';
import { AnimatedBar } from './AnimatedBar';
import { LevelGuideModal } from './LevelGuideModal';
import { SocialListModal } from './SocialListModal';

interface IdentityBlockProps {
  t: PassportT;
  lang: PassportLang;
  xp: number;
  progress: LevelProgress;
  totalLikes: number;
  onViewProfile: (name: string) => void;
}

const LIKES_LABEL: Record<PassportLang, (n: number) => string> = {
  es: (n) => (n === 1 ? 'Like' : 'Likes'),
  eu: () => 'Like',
  en: (n) => (n === 1 ? 'Like' : 'Likes'),
  pt: (n) => (n === 1 ? 'Gosto' : 'Gostos'),
  fr: () => 'J’aime',
  de: (n) => (n === 1 ? 'Like' : 'Likes'),
  it: () => 'Mi piace',
};

function hueFor(text: string): number {
  return [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
}

export function IdentityBlock({ t, lang, xp, progress, totalLikes, onViewProfile }: IdentityBlockProps) {
  const avatarUrl = useUserAvatar();
  const fileRef = useRef<HTMLInputElement>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [social, setSocial] = useState<'followers' | 'following' | null>(null);
  const [followerNames, setFollowerNames] = useState<string[]>([]);
  const followedUsers = useFollowedUsers();
  const { showToast, lang: appLang, user, spotsRefreshKey } = useApp();
  const text = socialText(appLang);

  const displayName = user?.name?.trim() || user?.email?.split('@')[0] || PASSPORT_OWNER.name;
  const displayHandle = user?.email ? user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_') : PASSPORT_OWNER.handle;

  useEffect(() => {
    if (!user?.id) {
      setFollowerNames([]);
      return;
    }
    let alive = true;
    fetchMyFollowers(displayName).then((names) => {
      if (alive) setFollowerNames(names);
    });
    return () => { alive = false; };
  }, [user?.id, displayName, spotsRefreshKey]);

  const following = useMemo<SocialProfile[]>(
    () => followedUsers.map((u) => ({ name: u.name, handle: u.username, hue: hueFor(u.id) })),
    [followedUsers],
  );

  const followers = useMemo<SocialProfile[]>(
    () =>
      followerNames.map((name) => {
        const p = toUserProfile(name);
        return { name: p.name, handle: p.username, hue: hueFor(p.name) };
      }),
    [followerNames],
  );

  const unfollow = async (handle: string) => {
    const target = followedUsers.find((u) => u.username === handle);
    if (!target) return;
    const ok = await setUserFollowed(target, false);
    showToast(ok ? text.unfollowedToast(target.name) : text.followFailed);
  };

  const onPickAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      saveUserAvatar(await downscaleAvatarFile(file));
    } catch { /* unreadable image: keep the current avatar */ }
  };

  const levelName = progress.level.names[lang];
  const nextName = progress.nextLevel?.names[lang];
  const initials = displayName.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <section className="mb-4 sm:mb-5 rounded-3xl bg-white dark:bg-slate2-850 border border-forest-100 dark:border-slate2-800 shadow-soft p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0 group">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden grid place-items-center bg-forest-600 text-white font-display text-xl sm:text-2xl font-700 ring-4 ring-forest-100 dark:ring-slate2-800">
              {avatarUrl ? <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" /> : initials}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              aria-label={t('changePhoto')}
              title={t('changePhoto')}
              className="absolute -bottom-1 -right-1 grid place-items-center w-8 h-8 rounded-full bg-terracotta-500 text-white shadow-soft hover:bg-terracotta-600 hover:scale-105 transition-all"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickAvatar} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-700 text-forest-800 dark:text-sand-100 truncate">{displayName}</h2>
            <p className="text-xs sm:text-sm text-forest-700/70 dark:text-sand-300/70 truncate">@{displayHandle}</p>
            {avatarUrl && (
              <button onClick={removeUserAvatar} className="mt-1 inline-flex items-center gap-1 text-[11px] text-forest-700/70 dark:text-sand-300/70 hover:text-terracotta-600 transition-colors">
                <Trash2 className="w-3 h-3" />
                {t('removePhoto')}
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0 sm:pl-5 sm:border-l sm:border-forest-100 dark:sm:border-slate2-800">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 text-[10px] font-700 uppercase tracking-wider">
                {t('levelLabel', { n: progress.level.level })}
              </span>
              <p className="font-display text-lg font-700 text-forest-800 dark:text-sand-100 truncate">{levelName}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base sm:text-lg font-700 text-forest-700 dark:text-forest-300">{t('xpCurrent', { xp })}</span>
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                title={t('levelHelp')}
                aria-label={t('levelHelp')}
                className="grid place-items-center w-6 h-6 rounded-full bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-600 dark:text-sand-300 hover:border-forest-300 dark:hover:border-slate2-700 hover:text-forest-800 dark:hover:text-white transition-colors cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <AnimatedBar pct={progress.pct} className="mt-2.5 h-2.5 rounded-full bg-forest-100 dark:bg-slate2-800 overflow-hidden" fillClassName="h-full rounded-full bg-gradient-to-r from-forest-500 to-terracotta-500" />
          <p className="mt-1.5 text-xs text-forest-700/70 dark:text-sand-300/70">
            {progress.nextLevel && nextName
              ? t('xpNext', { n: progress.xpToNext, level: nextName })
              : t('xpMax')}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSocial('followers')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-800 dark:text-sand-100 font-600 text-xs hover:border-forest-300 dark:hover:border-slate2-700 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-forest-600 dark:text-forest-300" />
              <span className="font-700">{followers.length}</span>
              {t('followersBtn')}
            </button>
            <button
              onClick={() => setSocial('following')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-800 dark:text-sand-100 font-600 text-xs hover:border-forest-300 dark:hover:border-slate2-700 transition-colors"
            >
              <Footprints className="w-3.5 h-3.5 text-terracotta-600 dark:text-terracotta-300" />
              {t('followingBtn')} ({following.length})
            </button>
            <span
              title={t('likesHint')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-forest-50 dark:bg-slate2-900 border border-forest-100 dark:border-slate2-800 text-forest-800 dark:text-sand-100 font-600 text-xs"
            >
              <Heart className="w-3.5 h-3.5 text-terracotta-500 fill-terracotta-500" />
              <span className="font-700">{totalLikes.toLocaleString(passportLocale(lang))}</span>
              <span>{LIKES_LABEL[lang](totalLikes)}</span>
            </span>
          </div>
        </div>
      </div>

      {guideOpen && <LevelGuideModal t={t} lang={lang} onClose={() => setGuideOpen(false)} />}
      {social === 'followers' && (
        <SocialListModal t={t} title={t('followersTitle')} profiles={followers} emptyMessage={t('emptyList')} onViewProfile={onViewProfile} onClose={() => setSocial(null)} />
      )}
      {social === 'following' && (
        <SocialListModal t={t} title={t('followingTitle')} profiles={following} emptyMessage={t('followingEmpty')} onViewProfile={onViewProfile} onUnfollow={unfollow} onClose={() => setSocial(null)} />
      )}
    </section>
  );
}