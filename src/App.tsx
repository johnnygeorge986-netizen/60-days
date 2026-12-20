import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/views/DashboardView';
import { PlanningView } from './components/views/PlanningView';
import { CalendarView } from './components/views/CalendarView';
import { StatsView } from './components/views/StatsView';
import { JournalView } from './components/views/JournalView';
import { GoalsConfigView } from './components/views/GoalsConfigView';
import { NotificationsView } from './components/views/NotificationsView';
import { AccountView } from './components/views/AccountView';
import { SettingsView } from './components/views/SettingsView';
import {
  DailyLog,
  DateException,
  ExceptionType,
  Goal,
  JournalEntry,
  NavTab,
  NotificationRecord,
  NotificationSound,
  ThemeMode,
  UserExportPayload,
  UserProfile,
} from './types';
import {
  computeChallengeStats,
  evaluateDaySummary,
  generateId,
  getCurrentTimeInTimezone,
  getTodayKeyInTimezone,
  getUpcomingReminders,
} from './utils/discipline';
import { dispatchLocalNotification } from './utils/notifications';
import {
  deleteDateExceptionDoc,
  deleteGoalDoc,
  deleteJournalEntryDoc,
  deleteNotificationDoc,
  loadUserWorkspace,
  restoreFromBackupPayload,
  saveDailyLogDoc,
  saveDateExceptionDoc,
  saveGoalDoc,
  saveJournalEntryDoc,
  saveNotificationDoc,
  updateNotificationStatusDoc,
  updateUserProfileDoc,
} from './services/firestoreService';

const VALID_TABS: NavTab[] = [
  'dashboard',
  'planning',
  'calendar',
  'stats',
  'journal',
  'goals',
  'notifications',
  'account',
  'settings',
];

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('sixty_days_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

const WorkspaceApp: React.FC = () => {
  const { user, authReady, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [focusGoalId, setFocusGoalId] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [logsByDate, setLogsByDate] = useState<Record<string, DailyLog>>({});
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [exceptionsByDate, setExceptionsByDate] = useState<Record<string, DateException>>({});
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  const [clockTick, setClockTick] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayKeyInTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris')
  );
  const [inAppBanner, setInAppBanner] = useState<{
    title: string;
    body: string;
    goalId: string;
  } | null>(null);

  const triggeredKeysRef = useRef<Set<string>>(new Set());

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('sixty_days_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Read URL params for notification deep-links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as NavTab | null;
    const goalParam = params.get('goalId');
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }
    if (goalParam) {
      setFocusGoalId(goalParam);
    }

    if ('serviceWorker' in navigator) {
      const handler = (event: MessageEvent) => {
        if (event.data?.type === 'OPEN_GOAL') {
          setActiveTab('planning');
          if (event.data.goalId) setFocusGoalId(event.data.goalId);
          if (event.data.dateKey) setSelectedDate(event.data.dateKey);
        }
      };
      navigator.serviceWorker.addEventListener('message', handler);
      return () => navigator.serviceWorker.removeEventListener('message', handler);
    }
  }, []);

  // Load isolated workspace when authenticated user changes
  const fetchWorkspace = useCallback(async (uid: string, email: string, displayName: string) => {
    setLoadingData(true);
    setLoadError('');
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
      const data = await loadUserWorkspace(uid, email, displayName, tz);
      setProfile(data.profile);
      setGoals(data.goals);
      setLogsByDate(data.logsByDate);
      setJournal(data.journal);
      setExceptionsByDate(data.exceptionsByDate);
      setNotifications(data.notifications);
      if (data.profile.theme === 'dark' || data.profile.theme === 'light') {
        setTheme(data.profile.theme);
      }
      setSelectedDate(getTodayKeyInTimezone(data.profile.timezone));
    } catch (err) {
      setLoadError((err as Error).message || 'Impossible de charger vos données.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setGoals([]);
      setLogsByDate({});
      setJournal([]);
      setExceptionsByDate({});
      setNotifications([]);
      triggeredKeysRef.current.clear();
      return;
    }
    fetchWorkspace(
      user.uid,
      user.email || `${user.uid}@local.invalid`,
      user.displayName || user.email?.split('@')[0] || 'Athlète'
    );
  }, [authReady, user, fetchWorkspace]);

  // Minute clock tick for timezone-aware reminders
  useEffect(() => {
    const id = window.setInterval(() => setClockTick(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = useMemo(
    () => getTodayKeyInTimezone(profile?.timezone || 'Europe/Paris', clockTick),
    [profile?.timezone, clockTick]
  );

  const currentTime = useMemo(
    () => getCurrentTimeInTimezone(profile?.timezone || 'Europe/Paris', clockTick),
    [profile?.timezone, clockTick]
  );

  const todaySummary = useMemo(() => {
    if (!profile) return null;
    return evaluateDaySummary(todayKey, todayKey, goals, logsByDate, profile.restDays, exceptionsByDate);
  }, [profile, todayKey, goals, logsByDate, exceptionsByDate]);

  const stats = useMemo(() => {
    if (!profile) return null;
    return computeChallengeStats(profile, goals, logsByDate, exceptionsByDate, todayKey);
  }, [profile, goals, logsByDate, exceptionsByDate, todayKey]);

  const upcomingReminders = useMemo(() => {
    if (!profile || !todaySummary) return [];
    return getUpcomingReminders(todaySummary.tasks, currentTime, profile.defaultLeadMinutes);
  }, [profile, todaySummary, currentTime]);

  // Trigger exact-minute internal reminders once per day/slot
  useEffect(() => {
    if (!user || !profile || !profile.notificationsEnabled || upcomingReminders.length === 0) return;

    for (const reminder of upcomingReminders) {
      const fireKey = `${todayKey}__${reminder.slotKey}__${reminder.triggerTime}`;
      if (reminder.minutesUntil === 0 && !triggeredKeysRef.current.has(fireKey)) {
        triggeredKeysRef.current.add(fireKey);
        setInAppBanner({
          title: reminder.title,
          body: reminder.body,
          goalId: reminder.goalId,
        });
        dispatchLocalNotification({
          title: reminder.title,
          body: reminder.body,
          goalId: reminder.goalId,
          slotId: reminder.slotId,
          dateKey: todayKey,
          sound: profile.notificationSound,
        });
        const newNotifId = generateId('ntf');
        saveNotificationDoc(user.uid, {
          id: newNotifId,
          goalId: reminder.goalId,
          goalName: reminder.goalName,
          slotId: reminder.slotId,
          title: reminder.title,
          body: reminder.body,
          scheduledFor: reminder.triggerTime,
          dateKey: todayKey,
          status: 'sent',
        })
          .then((saved) => setNotifications((prev) => [saved, ...prev]))
          .catch(() => undefined);
      }
    }
  }, [user, profile, upcomingReminders, todayKey]);

  const handleNavigate = (tab: NavTab, goalId?: string) => {
    setActiveTab(tab);
    setFocusGoalId(goalId ?? null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleToggleTheme = async () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user && profile) {
      setProfile({ ...profile, theme: next });
      await updateUserProfileDoc(user.uid, { theme: next }).catch(() => undefined);
    }
  };

  const handleToggleSlot = async (dateKey: string, slotKey: string) => {
    if (!user) return;
    const current = logsByDate[dateKey] ?? {
      date: dateKey,
      ownerId: user.uid,
      completedSlotIds: [],
      skippedSlotIds: [],
      note: '',
    };
    const isCompleted = current.completedSlotIds.includes(slotKey);
    const nextCompleted = isCompleted
      ? current.completedSlotIds.filter((k) => k !== slotKey)
      : [...current.completedSlotIds, slotKey];
    const nextSkipped = current.skippedSlotIds.filter((k) => k !== slotKey);

    const optimistic: DailyLog = {
      ...current,
      completedSlotIds: nextCompleted,
      skippedSlotIds: nextSkipped,
    };
    setLogsByDate((prev) => ({ ...prev, [dateKey]: optimistic }));
    await saveDailyLogDoc(user.uid, optimistic);
  };

  const handleSkipSlot = async (dateKey: string, slotKey: string) => {
    if (!user) return;
    const current = logsByDate[dateKey] ?? {
      date: dateKey,
      ownerId: user.uid,
      completedSlotIds: [],
      skippedSlotIds: [],
      note: '',
    };
    const isSkipped = current.skippedSlotIds.includes(slotKey);
    const nextSkipped = isSkipped
      ? current.skippedSlotIds.filter((k) => k !== slotKey)
      : [...current.skippedSlotIds, slotKey];
    const nextCompleted = current.completedSlotIds.filter((k) => k !== slotKey);

    const optimistic: DailyLog = {
      ...current,
      completedSlotIds: nextCompleted,
      skippedSlotIds: nextSkipped,
    };
    setLogsByDate((prev) => ({ ...prev, [dateKey]: optimistic }));
    await saveDailyLogDoc(user.uid, optimistic);
  };

  const handleSaveDayNote = async (dateKey: string, note: string) => {
    if (!user) return;
    const current = logsByDate[dateKey] ?? {
      date: dateKey,
      ownerId: user.uid,
      completedSlotIds: [],
      skippedSlotIds: [],
      note: '',
    };
    const next = { ...current, note };
    setLogsByDate((prev) => ({ ...prev, [dateKey]: next }));
    await saveDailyLogDoc(user.uid, next);
  };

  const handleSetException = async (dateKey: string, type: ExceptionType, reason: string) => {
    if (!user) return;
    const saved = await saveDateExceptionDoc(user.uid, { date: dateKey, type, reason });
    setExceptionsByDate((prev) => ({ ...prev, [dateKey]: saved }));
  };

  const handleClearException = async (dateKey: string) => {
    if (!user) return;
    await deleteDateExceptionDoc(user.uid, dateKey);
    setExceptionsByDate((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
  };

  const handleSaveGoal = async (
    goalData: Omit<Goal, 'ownerId' | 'createdAt' | 'updatedAt'>,
    isNew: boolean
  ) => {
    if (!user) return;
    const saved = await saveGoalDoc(user.uid, goalData, isNew);
    setGoals((prev) => {
      const exists = prev.some((g) => g.id === saved.id);
      const list = exists ? prev.map((g) => (g.id === saved.id ? saved : g)) : [...prev, saved];
      return list.sort((a, b) => a.order - b.order);
    });
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (!user) return;
    await deleteGoalDoc(user.uid, goalId);
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  const handleToggleGoalActive = async (goal: Goal) => {
    await handleSaveGoal({ ...goal, active: !goal.active }, false);
  };

  const handleUpdateChallengeConfig = async (cfg: {
    challengeDuration: number;
    challengeStartDate: string;
    challengeEndDate: string;
    restDays: number[];
  }) => {
    if (!user || !profile) return;
    await updateUserProfileDoc(user.uid, cfg);
    setProfile({ ...profile, ...cfg });
  };

  const handleSaveJournal = async (
    entry: Omit<JournalEntry, 'ownerId' | 'createdAt' | 'updatedAt'>,
    isNew: boolean
  ) => {
    if (!user) return;
    const saved = await saveJournalEntryDoc(user.uid, entry, isNew);
    setJournal((prev) => {
      const exists = prev.some((j) => j.id === saved.id);
      const list = exists ? prev.map((j) => (j.id === saved.id ? saved : j)) : [saved, ...prev];
      return list.sort((a, b) => b.date.localeCompare(a.date));
    });
  };

  const handleDeleteJournal = async (entryId: string) => {
    if (!user) return;
    await deleteJournalEntryDoc(user.uid, entryId);
    setJournal((prev) => prev.filter((j) => j.id !== entryId));
  };

  const handleUpdateNotifPrefs = async (patch: {
    notificationsEnabled?: boolean;
    notificationSound?: NotificationSound;
    defaultLeadMinutes?: number;
  }) => {
    if (!user || !profile) return;
    await updateUserProfileDoc(user.uid, patch);
    setProfile({ ...profile, ...patch });
  };

  const handleSendTestNotification = async () => {
    if (!user || !profile) return;
    const sampleGoal = goals[0];
    const title = sampleGoal ? `Rappel test — ${sampleGoal.name}` : '60 DAYS — Rappel interne';
    const body = sampleGoal
      ? `C'est l'heure de ${sampleGoal.name} ! Reste discipliné. Chaque effort compte.`
      : 'Les notifications internes fonctionnent directement dans 60 DAYS.';
    setInAppBanner({ title, body, goalId: sampleGoal?.id || 'test-goal' });
    await dispatchLocalNotification({
      title,
      body,
      goalId: sampleGoal?.id || 'test-goal',
      slotId: 'test-slot',
      dateKey: todayKey,
      sound: profile.notificationSound,
    });
    const saved = await saveNotificationDoc(user.uid, {
      id: generateId('ntf'),
      goalId: sampleGoal?.id || 'test-goal',
      goalName: sampleGoal?.name || 'Test',
      slotId: 'test-slot',
      title,
      body,
      scheduledFor: currentTime,
      dateKey: todayKey,
      status: 'sent',
    });
    setNotifications((prev) => [saved, ...prev]);
  };

  const handleMarkNotifRead = async (notifId: string) => {
    if (!user) return;
    await updateNotificationStatusDoc(user.uid, notifId, 'read');
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, status: 'read' } : n)));
  };

  const handleDeleteNotif = async (notifId: string) => {
    if (!user) return;
    await deleteNotificationDoc(user.uid, notifId);
    setNotifications((prev) => prev.filter((n) => n.id !== notifId));
  };

  const handleUpdateAccountProfile = async (patch: { displayName?: string; timezone?: string }) => {
    if (!user || !profile) return;
    await updateUserProfileDoc(user.uid, patch);
    setProfile({ ...profile, ...patch });
  };

  const handleRestoreBackup = async (payload: UserExportPayload) => {
    if (!user) return;
    await restoreFromBackupPayload(user.uid, payload);
    await fetchWorkspace(
      user.uid,
      user.email || profile?.email || '',
      profile?.displayName || user.displayName || 'Athlète'
    );
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] text-white">
        <div className="text-center space-y-3">
          <img src="/icon.svg" alt="60 DAYS" className="w-12 h-12 mx-auto rounded-xl" />
          <p className="font-display font-bold text-lg tracking-tight">60 DAYS</p>
          <p className="text-xs text-neutral-400">Initialisation sécurisée...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (loadingData || !profile || !todaySummary || !stats) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F6] dark:bg-[#09090B] p-6">
        <div className="max-w-sm w-full text-center space-y-3">
          {loadError ? (
            <>
              <p className="text-sm text-red-600 dark:text-red-400">{loadError}</p>
              <button
                type="button"
                onClick={() =>
                  fetchWorkspace(
                    user.uid,
                    user.email || '',
                    user.displayName || 'Athlète'
                  )
                }
                className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-sm font-medium cursor-pointer"
              >
                Réessayer
              </button>
            </>
          ) : (
            <>
              <div className="w-10 h-10 mx-auto rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-[#16A34A] animate-spin" />
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Chargement de votre espace personnel...
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => n.status === 'sent').length;

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(t) => handleNavigate(t)}
      profile={profile}
      unreadNotifications={unreadCount}
      theme={theme}
      onToggleTheme={handleToggleTheme}
      onLogout={logout}
    >
      {/* In-app Notification Banner */}
      {inAppBanner && (
        <div
          role="alert"
          className="fixed top-16 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-[#0A0A0A] text-white border border-[#16A34A] rounded-2xl p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{inAppBanner.title}</p>
                <p className="text-xs text-neutral-300 mt-0.5">{inAppBanner.body}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInAppBanner(null)}
              aria-label="Fermer la notification"
              className="p-1 text-neutral-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                const gid = inAppBanner.goalId;
                setInAppBanner(null);
                handleNavigate('planning', gid);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-medium cursor-pointer"
            >
              Accéder à l’objectif
            </button>
          </div>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <DashboardView
          profile={profile}
          goals={goals}
          todayKey={todayKey}
          todaySummary={todaySummary}
          stats={stats}
          upcomingReminders={upcomingReminders}
          currentTime={currentTime}
          onToggleSlot={handleToggleSlot}
          onNavigate={handleNavigate}
        />
      )}

      {activeTab === 'planning' && (
        <PlanningView
          profile={profile}
          goals={goals}
          logsByDate={logsByDate}
          exceptionsByDate={exceptionsByDate}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          highlightGoalId={focusGoalId}
          onToggleSlot={handleToggleSlot}
          onSkipSlot={handleSkipSlot}
          onSaveDayNote={handleSaveDayNote}
          onNavigate={handleNavigate}
        />
      )}

      {activeTab === 'calendar' && (
        <CalendarView
          profile={profile}
          stats={stats}
          todayKey={todayKey}
          onToggleSlot={handleToggleSlot}
          onSetException={handleSetException}
          onClearException={handleClearException}
        />
      )}

      {activeTab === 'stats' && <StatsView stats={stats} />}

      {activeTab === 'journal' && (
        <JournalView
          entries={journal}
          todayKey={todayKey}
          onSaveEntry={handleSaveJournal}
          onDeleteEntry={handleDeleteJournal}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsConfigView
          profile={profile}
          goals={goals}
          focusGoalId={focusGoalId}
          onSaveGoal={handleSaveGoal}
          onDeleteGoal={handleDeleteGoal}
          onToggleGoalActive={handleToggleGoalActive}
          onUpdateChallengeConfig={handleUpdateChallengeConfig}
        />
      )}

      {activeTab === 'notifications' && (
        <NotificationsView
          profile={profile}
          upcomingReminders={upcomingReminders}
          history={notifications}
          onUpdatePrefs={handleUpdateNotifPrefs}
          onSendTestNotification={handleSendTestNotification}
          onMarkRead={handleMarkNotifRead}
          onDeleteNotif={handleDeleteNotif}
          onOpenGoal={handleNavigate}
        />
      )}

      {activeTab === 'account' && (
        <AccountView
          profile={profile}
          onUpdateProfile={handleUpdateAccountProfile}
          onLogout={logout}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          profile={profile}
          goals={goals}
          logsByDate={logsByDate}
          journal={journal}
          exceptionsByDate={exceptionsByDate}
          notifications={notifications}
          todayKey={todayKey}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onNavigate={handleNavigate}
          onRestoreBackup={handleRestoreBackup}
        />
      )}
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
