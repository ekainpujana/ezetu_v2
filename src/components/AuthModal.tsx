import { useEffect, useState } from 'react';
import { X, Mail, Lock, User as UserIcon, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { supabase, hasSupabase } from '@/lib/supabase';
import type { LangCode } from '@/lib/types';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

const RECOVERY_TEXT: Record<LangCode, {
  forgotLink: string;
  forgotTitle: string;
  forgotHint: string;
  sendLink: string;
  backToLogin: string;
  resetSentTitle: string;
  resetSentBody: (email: string) => string;
  resetTitle: string;
  newPassLabel: string;
  confirmPassLabel: string;
  savePassBtn: string;
  mismatch: string;
  tooShort: string;
  updatedToast: string;
  confirmEmailLabel: string;
  emailMismatch: string;
}> = {
  ES: {
    forgotLink: '¿Has olvidado tu contraseña?',
    forgotTitle: 'Recuperar contraseña',
    forgotHint: 'Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña.',
    sendLink: 'Enviar enlace',
    backToLogin: 'Volver a iniciar sesión',
    resetSentTitle: 'Revisa tu correo',
    resetSentBody: (e) => `Si existe una cuenta con ${e}, recibirás un enlace para restablecer tu contraseña (revisa también spam).`,
    resetTitle: 'Nueva contraseña',
    newPassLabel: 'Nueva contraseña',
    confirmPassLabel: 'Confirmar contraseña',
    savePassBtn: 'Guardar nueva contraseña',
    mismatch: 'Las contraseñas no coinciden.',
    tooShort: 'La contraseña debe tener al menos 6 caracteres.',
    updatedToast: 'Contraseña actualizada correctamente',
    confirmEmailLabel: 'Repite tu correo electrónico',
    emailMismatch: 'Los correos electrónicos no coinciden.',
  },
  EUS: {
    forgotLink: 'Pasahitza ahaztu duzu?',
    forgotTitle: 'Pasahitza berreskuratu',
    forgotHint: 'Idatzi zure helbide elektronikoa eta pasahitz berria sortzeko esteka bidaliko dizugu.',
    sendLink: 'Bidali esteka',
    backToLogin: 'Itzuli saioa hastera',
    resetSentTitle: 'Begiratu zure posta',
    resetSentBody: (e) => `${e} helbidearekin konturik badago, pasahitza aldatzeko esteka jasoko duzu (begiratu spam-a ere).`,
    resetTitle: 'Pasahitz berria',
    newPassLabel: 'Pasahitz berria',
    confirmPassLabel: 'Berretsi pasahitza',
    savePassBtn: 'Gorde pasahitz berria',
    mismatch: 'Pasahitzak ez datoz bat.',
    tooShort: 'Pasahitzak gutxienez 6 karaktere izan behar ditu.',
    updatedToast: 'Pasahitza ongi eguneratu da',
    confirmEmailLabel: 'Errepikatu helbide elektronikoa',
    emailMismatch: 'Helbide elektronikoak ez datoz bat.',
  },
  EN: {
    forgotLink: 'Forgot your password?',
    forgotTitle: 'Reset password',
    forgotHint: 'Enter your email and we will send you a link to set a new password.',
    sendLink: 'Send reset link',
    backToLogin: 'Back to sign in',
    resetSentTitle: 'Check your email',
    resetSentBody: (e) => `If an account exists for ${e}, you will receive a password reset link shortly (check spam too).`,
    resetTitle: 'Set new password',
    newPassLabel: 'New password',
    confirmPassLabel: 'Confirm password',
    savePassBtn: 'Save new password',
    mismatch: 'Passwords do not match.',
    tooShort: 'Password must be at least 6 characters.',
    updatedToast: 'Password updated successfully',
    confirmEmailLabel: 'Confirm email',
    emailMismatch: 'Email addresses do not match.',
  },
  PT: {
    forgotLink: 'Esqueceste-te da palavra-passe?',
    forgotTitle: 'Recuperar palavra-passe',
    forgotHint: 'Escreve o teu e-mail e enviamos-te um link para criares uma nova palavra-passe.',
    sendLink: 'Enviar link',
    backToLogin: 'Voltar a iniciar sessão',
    resetSentTitle: 'Verifica o teu e-mail',
    resetSentBody: (e) => `Se existir uma conta com ${e}, receberás um link para redefinir a palavra-passe.`,
    resetTitle: 'Nova palavra-passe',
    newPassLabel: 'Nova palavra-passe',
    confirmPassLabel: 'Confirmar palavra-passe',
    savePassBtn: 'Guardar nova palavra-passe',
    mismatch: 'As palavras-passe não coincidem.',
    tooShort: 'A palavra-passe deve ter pelo menos 6 caracteres.',
    updatedToast: 'Palavra-passe atualizada',
    confirmEmailLabel: 'Repete o teu e-mail',
    emailMismatch: 'Os e-mails não coincidem.',
  },
  FR: {
    forgotLink: 'Mot de passe oublié ?',
    forgotTitle: 'Réinitialiser le mot de passe',
    forgotHint: 'Saisissez votre e-mail et nous vous enverrons un lien pour créer un nouveau mot de passe.',
    sendLink: 'Envoyer le lien',
    backToLogin: 'Retour à la connexion',
    resetSentTitle: 'Vérifiez votre e-mail',
    resetSentBody: (e) => `Si un compte existe pour ${e}, vous recevrez un lien de réinitialisation.`,
    resetTitle: 'Nouveau mot de passe',
    newPassLabel: 'Nouveau mot de passe',
    confirmPassLabel: 'Confirmer le mot de passe',
    savePassBtn: 'Enregistrer le mot de passe',
    mismatch: 'Les mots de passe ne correspondent pas.',
    tooShort: 'Le mot de passe doit contenir au moins 6 caractères.',
    updatedToast: 'Mot de passe mis à jour',
    confirmEmailLabel: 'Confirmer l’e-mail',
    emailMismatch: 'Les adresses e-mail ne correspondent pas.',
  },
  IT: {
    forgotLink: 'Hai dimenticato la password?',
    forgotTitle: 'Recupera password',
    forgotHint: 'Inserisci la tua email e ti invieremo un link per impostare una nuova password.',
    sendLink: 'Invia link',
    backToLogin: 'Torna ad accedi',
    resetSentTitle: 'Controlla la tua email',
    resetSentBody: (e) => `Se esiste un account per ${e}, riceverai un link per reimpostare la password.`,
    resetTitle: 'Nuova password',
    newPassLabel: 'Nuova password',
    confirmPassLabel: 'Conferma password',
    savePassBtn: 'Salva nuova password',
    mismatch: 'Le password non corrispondono.',
    tooShort: 'La password deve avere almeno 6 caratteri.',
    updatedToast: 'Password aggiornata',
    confirmEmailLabel: 'Ripeti la tua email',
    emailMismatch: 'Le email non corrispondono.',
  },
  DE: {
    forgotLink: 'Passwort vergessen?',
    forgotTitle: 'Passwort zurücksetzen',
    forgotHint: 'Gib deine E-Mail ein und wir senden dir einen Link für ein neues Passwort.',
    sendLink: 'Link senden',
    backToLogin: 'Zurück zur Anmeldung',
    resetSentTitle: 'Prüfe deine E-Mails',
    resetSentBody: (e) => `Falls ein Konto für ${e} existiert, erhältst du in Kürze einen Link zum Zurücksetzen.`,
    resetTitle: 'Neues Passwort',
    newPassLabel: 'Neues Passwort',
    confirmPassLabel: 'Passwort bestätigen',
    savePassBtn: 'Passwort speichern',
    mismatch: 'Passwörter stimmen nicht überein.',
    tooShort: 'Das Passwort muss mindestens 6 Zeichen lang sein.',
    updatedToast: 'Passwort aktualisiert',
    confirmEmailLabel: 'E-Mail bestätigen',
    emailMismatch: 'Die E-Mail-Adressen stimmen nicht überein.',
  },
};

export function AuthModal({ onClose }: { onClose: () => void }) {
  const { t, lang, login, showToast, passwordRecovery, setPasswordRecovery } = useApp();
  const rt = RECOVERY_TEXT[lang] ?? RECOVERY_TEXT.ES;

  const [mode, setMode] = useState<AuthMode>(() => (passwordRecovery ? 'reset' : 'signup'));
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (passwordRecovery) setMode('reset');
  }, [passwordRecovery]);

  const handleClose = () => {
    if (passwordRecovery) setPasswordRecovery(false);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'reset') {
      if (password.length < 6) { setError(rt.tooShort); return; }
      if (password !== confirmPassword) { setError(rt.mismatch); return; }
      setLoading(true);
      try {
        if (hasSupabase) {
          const { data, error: err } = await supabase.auth.updateUser({ password });
          if (err) throw err;
          if (data.user) {
            login({
              id: data.user.id,
              email: data.user.email ?? '',
              name: (data.user.user_metadata?.name as string) || data.user.email?.split('@')[0] || 'Explorer',
            });
          }
        }
        setPasswordRecovery(false);
        showToast(rt.updatedToast, '✓');
        onClose();
      } catch (err: any) {
        setError(String(err?.message || err?.error_description || err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'forgot') {
      if (!email) return;
      setLoading(true);
      try {
        if (hasSupabase) {
          const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `${window.location.origin}/?lang=${lang}`,
          });
          if (err) throw err;
        }
        setResetSentTo(email.trim());
      } catch (err: any) {
        setError(String(err?.message || err?.error_description || err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email || !password) return;
    if (mode === 'signup' && email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setError(rt.emailMismatch);
      return;
    }
    setLoading(true);
    try {
      if (hasSupabase) {
        if (mode === 'signup') {
          const { data, error: err } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { name: name || email.split('@')[0], language: lang },
              emailRedirectTo: `${window.location.origin}/?lang=${lang}`,
            },
          });
          if (err) throw err;
          if (data.session && data.user) {
            login({ id: data.user.id, email, name: name || email.split('@')[0] });
            handleClose();
          } else {
            setPendingEmail(email);
          }
        } else {
          const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
          if (err) throw err;
          if (data.user) {
            if (data.user.user_metadata?.language !== lang) {
              supabase.auth.updateUser({ data: { language: lang } }).catch(() => {});
            }
            login({ id: data.user.id, email: data.user.email ?? email, name: (data.user.user_metadata?.name as string) ?? email.split('@')[0] });
            handleClose();
          }
        }
      } else {
        login({ id: `mock-${Date.now()}`, email, name: name || email.split('@')[0] });
        handleClose();
      }
    } catch (err: any) {
      const msg = String(err?.message || err?.error_description || err);
      if (msg.toLowerCase().includes('email not confirmed')) {
        setError(
          lang === 'EUS'
            ? 'Egiaztatu zure posta elektronikoa sartu aurretik.'
            : lang === 'EN'
            ? 'Please confirm your email address before signing in.'
            : lang === 'PT'
            ? 'Confirma o teu e-mail antes de entrar.'
            : 'Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.',
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const headerTitle =
    mode === 'signup' ? t('createAccount')
    : mode === 'forgot' ? rt.forgotTitle
    : mode === 'reset' ? rt.resetTitle
    : t('login');

  return (
    <div className="fixed inset-0 z-[99999] grid place-items-center p-4 animate-fadeIn">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate2-900 rounded-3xl shadow-2xl border border-forest-100 dark:border-slate2-800 overflow-hidden animate-popIn">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-forest-600 to-forest-800 dark:from-slate2-800 dark:to-slate2-950 text-white px-6 pt-6 pb-5">
          <button
            onClick={handleClose}
            className="absolute top-3 right-3 grid place-items-center w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-white shadow-soft p-1.5 shrink-0">
              <img src="/favicon.svg" alt="Ezetuz" className="w-full h-full object-contain" />
            </span>
            <div>
              <h2 className="font-display text-xl font-700">{headerTitle}</h2>
              <p className="text-xs text-white/70">Ezetuz</p>
            </div>
          </div>
        </div>

        {pendingEmail ? (
          <div className="px-6 py-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 grid place-items-center mx-auto">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-700 text-forest-800 dark:text-sand-100">
                {lang === 'EUS' ? 'Begiratu zure posta elektronikoa' : lang === 'EN' ? 'Check your email' : lang === 'PT' ? 'Verifica o teu e-mail' : 'Revisa tu correo'}
              </h3>
              <p className="text-sm text-forest-700/75 dark:text-sand-300/75 mt-1.5 leading-relaxed">
                {lang === 'EUS'
                  ? `Aktibazio-esteka bat bidali dugu ${pendingEmail} helbidera. Sakatu esteka zure kontua aktibatzeko.`
                  : lang === 'EN'
                  ? `We sent an activation link to ${pendingEmail}. Open it to activate your account.`
                  : lang === 'PT'
                  ? `Enviámos um link de ativação para ${pendingEmail}. Abre-o para ativar a tua conta.`
                  : `Hemos enviado un enlace de activación a ${pendingEmail}. Ábrelo para activar tu cuenta (revisa también spam).`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-xl bg-forest-600 text-white text-sm font-700 hover:bg-forest-700 transition-colors"
            >
              {t('close')}
            </button>
          </div>
        ) : resetSentTo ? (
          <div className="px-6 py-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 grid place-items-center mx-auto">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-700 text-forest-800 dark:text-sand-100">{rt.resetSentTitle}</h3>
              <p className="text-sm text-forest-700/75 dark:text-sand-300/75 mt-1.5 leading-relaxed">
                {rt.resetSentBody(resetSentTo)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-xl bg-forest-600 text-white text-sm font-700 hover:bg-forest-700 transition-colors"
            >
              {t('close')}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="px-6 py-5 space-y-4">
            {mode === 'forgot' && (
              <p className="text-xs text-forest-700/75 dark:text-sand-300/75 leading-relaxed">{rt.forgotHint}</p>
            )}

            {mode === 'signup' && (
              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 mb-1.5 block">{t('authName')}</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forest-500/50" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('authName')}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-800/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400"
                  />
                </div>
              </div>
            )}

            {mode !== 'reset' && (
              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 mb-1.5 block">{t('authEmail')}</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forest-500/50" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('authEmail')}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-800/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400"
                  />
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 mb-1.5 block">{rt.confirmEmailLabel}</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forest-500/50" />
                  <input
                    type="email"
                    required
                    autoComplete="off"
                    value={confirmEmail}
                    onChange={(e) => setConfirmEmail(e.target.value)}
                    placeholder={rt.confirmEmailLabel}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-800/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400"
                  />
                </div>
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 mb-1.5 block">
                  {mode === 'reset' ? rt.newPassLabel : t('authPassword')}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forest-500/50" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'reset' ? rt.newPassLabel : t('authPassword')}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-800/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-forest-500/50"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {mode === 'signin' && (
                  <div className="flex justify-end mt-1.5">
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(''); }}
                      className="text-xs font-600 text-forest-600 dark:text-forest-300 hover:underline"
                    >
                      {rt.forgotLink}
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === 'reset' && (
              <div>
                <label className="text-xs font-600 text-forest-700/70 dark:text-sand-300/70 mb-1.5 block">{rt.confirmPassLabel}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forest-500/50" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={rt.confirmPassLabel}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-forest-50/50 dark:bg-slate2-800/60 text-sm text-forest-800 dark:text-sand-100 placeholder:text-forest-700/40 dark:placeholder:text-sand-400/40 focus:outline-none focus:border-forest-400"
                  />
                </div>
              </div>
            )}

            {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-forest-600 text-white text-sm font-700 hover:bg-forest-700 disabled:opacity-50 transition-colors shadow-soft"
            >
              {loading
                ? '…'
                : mode === 'signup' ? t('createAccount')
                : mode === 'forgot' ? rt.sendLink
                : mode === 'reset' ? rt.savePassBtn
                : t('signIn')}
            </button>

            {mode === 'forgot' ? (
              <button
                type="button"
                onClick={() => { setMode('signin'); setError(''); }}
                className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-600 text-forest-600 dark:text-forest-300 hover:text-forest-800 dark:hover:text-sand-100 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {rt.backToLogin}
              </button>
            ) : mode !== 'reset' && (
              <button
                type="button"
                onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); }}
                className="w-full text-center text-xs font-600 text-forest-600 dark:text-forest-300 hover:text-forest-800 dark:hover:text-sand-100 transition-colors"
              >
                {mode === 'signup' ? t('haveAccount') : t('noAccount')}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}