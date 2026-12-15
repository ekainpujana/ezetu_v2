import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Send, Check, LifeBuoy } from 'lucide-react';
import { useApp } from '@/lib/app-context';
import { submitSupportMessage, type SupportTopic } from '@/lib/data';
import type { LangCode } from '@/lib/types';

interface ContactAdminModalProps {
  initialTopic?: SupportTopic;
  initialPlaceQuery?: string;
  contextInfo?: string;
  onClose: () => void;
}

const TOPICS: { id: SupportTopic; labels: Record<LangCode, string> }[] = [
  {
    id: 'missing_place',
    labels: {
      ES: 'No encuentro un lugar',
      EUS: 'Ez dut lekua aurkitzen',
      EN: "Can't find a place",
      FR: 'Lieu introuvable',
      IT: 'Luogo non trovato',
      DE: 'Ort nicht gefunden',
      PT: 'Não encontro um local',
    },
  },
  {
    id: 'upload_issue',
    labels: {
      ES: 'Problema al subir foto / lugar',
      EUS: 'Arazoa argazkia edo lekua igotzean',
      EN: 'Upload / registration issue',
      FR: 'Problème lors de l’envoi',
      IT: 'Problema di caricamento',
      DE: 'Upload-Problem',
      PT: 'Problema ao carregar',
    },
  },
  {
    id: 'bug',
    labels: {
      ES: 'Fallo o bug en la web',
      EUS: 'Akatsa edo bug-a webean',
      EN: 'Website bug or glitch',
      FR: 'Bug sur le site',
      IT: 'Bug sul sito',
      DE: 'Fehler auf der Website',
      PT: 'Erro ou bug no site',
    },
  },
  {
    id: 'other',
    labels: {
      ES: 'Sugerencia / Otro',
      EUS: 'Iradokizuna / Beste bat',
      EN: 'Suggestion / Other',
      FR: 'Suggestion / Autre',
      IT: 'Suggerimento / Altro',
      DE: 'Vorschlag / Sonstiges',
      PT: 'Sugestão / Outro',
    },
  },
];

const COPY = {
  title: {
    ES: 'Contactar con el administrador',
    EUS: 'Administratzailearekin harremanetan jarri',
    EN: 'Contact the administrator',
    FR: 'Contacter l’administrateur',
    IT: 'Contatta l’amministratore',
    DE: 'Administrator kontaktieren',
    PT: 'Contactar o administrador',
  },
  subtitle: {
    ES: 'Cuéntanos qué lugar falta o qué fallo has encontrado y lo revisaremos.',
    EUS: 'Kontatu zein leku falta den edo zer akats ikusi duzun eta berrikusiko dugu.',
    EN: 'Tell us which place is missing or what issue you noticed and we will review it.',
    FR: 'Indiquez-nous le lieu manquant ou le problème rencontré.',
    IT: 'Dicci quale luogo manca o quale problema hai riscontrato.',
    DE: 'Sag uns, welcher Ort fehlt oder welchen Fehler du entdeckt hast.',
    PT: 'Diz-nos que local falta ou que erro encontraste.',
  },
  topicLabel: {
    ES: 'Motivo', EUS: 'Arrazoia', EN: 'Topic', FR: 'Sujet', IT: 'Motivo', DE: 'Thema', PT: 'Motivo',
  },
  placeLabel: {
    ES: 'Nombre del lugar y país/zona (opcional)',
    EUS: 'Lekuaren izena eta herrialdea/eremua (aukerakoa)',
    EN: 'Place name & country/region (optional)',
    FR: 'Nom du lieu et pays/région (optionnel)',
    IT: 'Nome del luogo e paese/regione (opzionale)',
    DE: 'Ortsname & Land/Region (optional)',
    PT: 'Nome do local e país/região (opcional)',
  },
  placePlaceholder: {
    ES: 'Ej: Iruña-Veleia, Araba / Cala Macarella, Menorca...',
    EUS: 'Adib: Iruña-Veleia, Araba / Rubjerg Knude...',
    EN: 'e.g. Ephesus, Turkey / Matira Beach...',
    FR: 'ex: Étretat, Normandie...',
    IT: 'es: Civita di Bagnoregio...',
    DE: 'z. B. Kreidefelsen Rügen...',
    PT: 'ex: Ponta da Piedade, Lagos...',
  },
  messageLabel: {
    ES: 'Explica brevemente el problema',
    EUS: 'Azaldu labur-labur arazoa',
    EN: 'Briefly describe the issue',
    FR: 'Décrivez brièvement le problème',
    IT: 'Descrivi brevemente il problema',
    DE: 'Beschreibe kurz das Problem',
    PT: 'Descreve brevemente o problema',
  },
  messagePlaceholder: {
    ES: 'Qué estabas buscando o haciendo y qué ocurrió...',
    EUS: 'Zer bilatzen edo egiten ari zinen eta zer gertatu den...',
    EN: 'What you were looking for or doing and what happened...',
    FR: 'Ce que vous faisiez et ce qui s’est passé...',
    IT: 'Cosa stavi cercando o facendo e cosa è successo...',
    DE: 'Was du gesucht oder getan hast und was passiert ist...',
    PT: 'O que estavas a procurar ou a fazer e o que aconteceu...',
  },
  emailLabel: {
    ES: 'Tu correo de contacto (opcional)',
    EUS: 'Zure harremanetarako posta (aukerakoa)',
    EN: 'Your contact email (optional)',
    FR: 'Votre e-mail de contact (optionnel)',
    IT: 'La tua email di contatto (opzionale)',
    DE: 'Deine Kontakt-E-Mail (optional)',
    PT: 'O teu e-mail de contacto (opcional)',
  },
  send: {
    ES: 'Enviar al administrador', EUS: 'Bidali administratzaileari', EN: 'Send to admin',
    FR: 'Envoyer', IT: 'Invia', DE: 'Senden', PT: 'Enviar',
  },
  cancel: {
    ES: 'Cancelar', EUS: 'Utzi', EN: 'Cancel', FR: 'Annuler', IT: 'Annulla', DE: 'Abbrechen', PT: 'Cancelar',
  },
  close: {
    ES: 'Cerrar', EUS: 'Itxi', EN: 'Close', FR: 'Fermer', IT: 'Chiudi', DE: 'Schließen', PT: 'Fechar',
  },
  sent: {
    ES: '¡Mensaje enviado! El administrador lo revisará pronto.',
    EUS: 'Mezua bidalita! Administratzaileak laster berrikusiko du.',
    EN: 'Message sent! The administrator will review it soon.',
    FR: 'Message envoyé ! L’administrateur va le vérifier.',
    IT: 'Messaggio inviato! L’amministratore lo verificherà presto.',
    DE: 'Nachricht gesendet! Der Administrator prüft sie bald.',
    PT: 'Mensagem enviada! O administrador irá rever em breve.',
  },
  error: {
    ES: 'No se pudo enviar. Inténtalo de nuevo en unos segundos.',
    EUS: 'Ezin izan da bidali. Saiatu berriro segundo batzuen buruan.',
    EN: 'Could not send. Please try again in a few seconds.',
    FR: 'Envoi impossible. Réessayez dans un instant.',
    IT: 'Invio non riuscito. Riprova tra qualche secondo.',
    DE: 'Konnte nicht gesendet werden. Bitte gleich erneut versuchen.',
    PT: 'Não foi possível enviar. Tenta novamente.',
  },
} satisfies Record<string, Record<LangCode, string>>;

export function ContactAdminModal({
  initialTopic = 'bug',
  initialPlaceQuery = '',
  contextInfo = '',
  onClose,
}: ContactAdminModalProps) {
  const { lang, user, showToast } = useApp();
  const [topic, setTopic] = useState<SupportTopic>(initialTopic);
  const [placeQuery, setPlaceQuery] = useState(initialPlaceQuery);
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async () => {
    if (!message.trim() && !placeQuery.trim()) return;
    setSubmitting(true);
    setError(null);
    const deviceType = typeof window !== 'undefined' && window.innerWidth < 768 ? 'móvil' : 'escritorio';
    const fullContext = [contextInfo, deviceType, lang].filter(Boolean).join(' · ');

    try {
      await submitSupportMessage({
        topic,
        placeQuery: placeQuery.trim() || null,
        message: message.trim() || `Lugar solicitado: ${placeQuery.trim()}`,
        userEmail: contactEmail.trim() || user?.email || null,
        userName: user?.name || null,
        contextInfo: fullContext || null,
      });
      setDone(true);
      showToast(COPY.sent[lang], '✓');
    } catch {
      setError(COPY.error[lang]);
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-sand-50 dark:bg-slate2-900 shadow-lift border border-forest-100 dark:border-slate2-800 animate-popIn">
        <div className="flex items-center justify-between p-5 border-b border-forest-100 dark:border-slate2-800">
          <div className="flex items-center gap-2.5 pr-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-[#0284C7] dark:text-sky-400 grid place-items-center shrink-0">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-700 text-forest-800 dark:text-sand-100 leading-tight">
                {COPY.title[lang]}
              </h2>
              <p className="text-xs text-forest-700/60 dark:text-sand-300/60 mt-0.5 leading-snug">
                {COPY.subtitle[lang]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid place-items-center w-8 h-8 rounded-full hover:bg-forest-100 dark:hover:bg-slate2-800 text-forest-700 dark:text-sand-300 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {done ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 grid place-items-center mx-auto">
              <Check className="w-7 h-7" />
            </div>
            <p className="text-sm font-600 text-forest-800 dark:text-sand-100 leading-relaxed">
              {COPY.sent[lang]}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-forest-600 text-white text-sm font-600 hover:bg-forest-700 transition-colors"
            >
              {COPY.close[lang]}
            </button>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div>
              <label className="text-[11px] font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60 block mb-2">
                {COPY.topicLabel[lang]}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {TOPICS.map((tp) => (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => setTopic(tp.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-600 text-left transition-all ${
                      topic === tp.id
                        ? 'border-[#0284C7] bg-sky-500/10 text-[#0284C7] dark:text-sky-300'
                        : 'border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-forest-700/80 dark:text-sand-300/80 hover:border-forest-300'
                    }`}
                  >
                    {tp.labels[lang]}
                  </button>
                ))}
              </div>
            </div>

            {(topic === 'missing_place' || topic === 'upload_issue' || placeQuery.trim() !== '') && (
              <div>
                <label className="text-[11px] font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60 block mb-1.5">
                  {COPY.placeLabel[lang]}
                </label>
                <input
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value.slice(0, 120))}
                  placeholder={COPY.placePlaceholder[lang]}
                  className="w-full px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-sm text-forest-800 dark:text-sand-100 outline-none focus:border-[#0284C7]"
                />
              </div>
            )}

            <div>
              <label className="text-[11px] font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60 block mb-1.5">
                {COPY.messageLabel[lang]}
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 600))}
                rows={3}
                placeholder={COPY.messagePlaceholder[lang]}
                className="w-full px-3 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-sm text-forest-800 dark:text-sand-100 outline-none focus:border-[#0284C7] resize-none"
              />
              <p className="text-[11px] text-forest-700/40 dark:text-sand-300/40 text-right mt-0.5">{message.length}/600</p>
            </div>

            {!user?.email && (
              <div>
                <label className="text-[11px] font-700 uppercase tracking-wider text-forest-700/60 dark:text-sand-300/60 block mb-1.5">
                  {COPY.emailLabel[lang]}
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value.slice(0, 100))}
                  placeholder="email@ejemplo.com"
                  className="w-full px-3 py-2 rounded-xl border border-forest-100 dark:border-slate2-800 bg-white dark:bg-slate2-850 text-sm text-forest-800 dark:text-sand-100 outline-none focus:border-[#0284C7]"
                />
              </div>
            )}

            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-forest-100 dark:border-slate2-800 text-forest-700 dark:text-sand-300 text-sm font-600 hover:bg-forest-50 dark:hover:bg-slate2-850 transition-colors"
              >
                {COPY.cancel[lang]}
              </button>
              <button
                type="button"
                disabled={submitting || (!message.trim() && !placeQuery.trim())}
                onClick={handleSubmit}
                className="flex-1 py-2.5 rounded-xl bg-[#0284C7] hover:bg-sky-700 disabled:opacity-40 text-white text-sm font-600 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? '...' : COPY.send[lang]}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}