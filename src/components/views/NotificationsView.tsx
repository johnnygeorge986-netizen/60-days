import React, { useState } from 'react';
import { Bell, BellRing, Check, ExternalLink, Info, Trash2, Volume2 } from 'lucide-react';
import { NavTab, NotificationRecord, NotificationSound, UserProfile } from '../../types';
import {
  getBrowserNotificationPermission,
  playNotificationSound,
  requestBrowserNotificationPermission,
  SOUND_OPTIONS,
} from '../../utils/notifications';
import { UpcomingReminder } from '../../utils/discipline';

interface NotificationsViewProps {
  profile: UserProfile;
  upcomingReminders: UpcomingReminder[];
  history: NotificationRecord[];
  onUpdatePrefs: (patch: {
    notificationsEnabled?: boolean;
    notificationSound?: NotificationSound;
    defaultLeadMinutes?: number;
  }) => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  onMarkRead: (notifId: string) => Promise<void>;
  onDeleteNotif: (notifId: string) => Promise<void>;
  onOpenGoal: (tab: NavTab, goalId?: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  profile,
  upcomingReminders,
  history,
  onUpdatePrefs,
  onSendTestNotification,
  onMarkRead,
  onDeleteNotif,
  onOpenGoal,
}) => {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const [testFeedback, setTestFeedback] = useState('');

  const handleRequestPermission = async () => {
    const res = await requestBrowserNotificationPermission();
    setPermission(res);
  };

  const handleTest = async () => {
    await onSendTestNotification();
    setTestFeedback('Notification de test envoyée.');
    setTimeout(() => setTestFeedback(''), 3000);
  };

  const permissionLabel =
    permission === 'granted'
      ? 'Autorisées dans ce navigateur'
      : permission === 'denied'
      ? 'Bloquées par le navigateur'
      : permission === 'unsupported'
      ? 'Non supportées par ce navigateur'
      : 'En attente d’autorisation';

  return (
    <div className="space-y-6">
      {/* Main Internal Notification Settings */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-lg">Rappels internes 60 DAYS</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Notifications directes dans l’application selon votre fuseau horaire ({profile.timezone}). Aucune intégration WhatsApp ou Telegram.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdatePrefs({ notificationsEnabled: !profile.notificationsEnabled })}
            aria-pressed={profile.notificationsEnabled}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-medium transition whitespace-nowrap cursor-pointer ${
              profile.notificationsEnabled
                ? 'bg-[#16A34A] text-white'
                : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
            }`}
          >
            {profile.notificationsEnabled ? 'Rappels activés' : 'Rappels désactivés'}
          </button>
        </div>

        {/* Browser permission status + Test */}
        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BellRing className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium">{permissionLabel}</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Activez les notifications natives pour recevoir les rappels sur Android, bureau ou PWA installée.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {permission === 'default' && (
              <button
                type="button"
                onClick={handleRequestPermission}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#0A0A0A] dark:bg-white text-white dark:text-black text-xs font-medium cursor-pointer"
              >
                Autoriser
              </button>
            )}
            <button
              type="button"
              onClick={handleTest}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#16A34A] text-[#16A34A] text-xs font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
            >
              Tester un rappel
            </button>
          </div>
        </div>
        {testFeedback && (
          <p role="status" className="text-xs text-[#16A34A] font-medium">
            {testFeedback}
          </p>
        )}

        {/* Sound & Default lead time */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          <div>
            <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
              Son des rappels
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SOUND_OPTIONS.map((opt) => {
                const active = profile.notificationSound === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      playNotificationSound(opt.value);
                      onUpdatePrefs({ notificationSound: opt.value });
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'border-[#16A34A] bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{opt.label}</span>
                      <Volume2 className={`w-3.5 h-3.5 ${active ? 'text-[#16A34A]' : 'text-neutral-400'}`} />
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5">{opt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="default-lead" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
              Délai de rappel par défaut
            </label>
            <select
              id="default-lead"
              value={profile.defaultLeadMinutes}
              onChange={(e) => onUpdatePrefs({ defaultLeadMinutes: Number(e.target.value) })}
              className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
            >
              <option value={0}>À l’heure exacte de l’activité</option>
              <option value={5}>5 minutes avant</option>
              <option value={10}>10 minutes avant</option>
              <option value={15}>15 minutes avant</option>
              <option value={30}>30 minutes avant</option>
            </select>

            <div className="mt-4 p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 flex items-start gap-2.5 text-xs text-neutral-600 dark:text-neutral-400">
              <Info className="w-4 h-4 shrink-0 text-neutral-500 mt-0.5" />
              <p className="leading-relaxed">
                Les rappels fonctionnent en temps réel lorsque l’application est ouverte ou active en arrière-plan. Sur navigateur fermé (Android/iOS), les notifications push dépendent des autorisations du système d’exploitation et d’un serveur Push VAPID dédié (configuration documentée dans le récapitulatif).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Today */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6">
        <h3 className="font-display font-bold text-base mb-4">
          Rappels programmés aujourd’hui ({upcomingReminders.length})
        </h3>
        {upcomingReminders.length === 0 ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Aucun rappel restant aujourd’hui.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {upcomingReminders.map((r) => (
              <li key={r.slotKey} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-mono tabular-nums text-[#16A34A] font-semibold">
                    {r.triggerTime} · {r.goalName}
                  </p>
                  <p className="text-sm text-neutral-800 dark:text-neutral-200 mt-0.5">{r.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenGoal('planning', r.goalId)}
                  className="min-h-[38px] px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Ouvrir l’objectif
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Notification History */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6">
        <h3 className="font-display font-bold text-base mb-4 flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#16A34A]" />
          Historique des notifications ({history.length})
        </h3>
        {history.length === 0 ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Aucune notification enregistrée pour le moment.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {history.map((n) => (
              <li key={n.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono tabular-nums">
                    <span>{n.dateKey} · {n.scheduledFor}</span>
                    <span>·</span>
                    <span>{n.status === 'read' ? 'Lu' : 'Envoyé'}</span>
                  </div>
                  <p className="text-sm font-semibold mt-0.5">{n.title}</p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">{n.body}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenGoal('planning', n.goalId)}
                    className="min-h-[38px] px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Voir l’objectif
                  </button>
                  {n.status !== 'read' && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      aria-label="Marquer comme lu"
                      className="min-w-[38px] min-h-[38px] rounded-lg border border-neutral-300 dark:border-neutral-700 flex items-center justify-center text-[#16A34A] cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteNotif(n.id)}
                    aria-label="Supprimer la notification"
                    className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
