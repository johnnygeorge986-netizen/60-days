import {
  DailyLog,
  DateException,
  DayStatus,
  DaySummary,
  Goal,
  JournalEntry,
  NotificationRecord,
  PERSONAL_ACCOUNT_EMAIL,
  PERSONAL_END_DATE,
  PERSONAL_START_DATE,
  ScheduledTask,
  UserExportPayload,
  UserProfile,
} from '../types';

export const WEEKDAY_LABELS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;
export const WEEKDAY_LABELS_FULL = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
] as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 96);
  return cleaned || `id-${Date.now()}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}-${Date.now().toString(36)}-${rand}`);
}

export function isPersonalAccountEmail(email: string | null | undefined): boolean {
  return (email || '').trim().toLowerCase() === PERSONAL_ACCOUNT_EMAIL;
}

/**
 * Computes YYYY-MM-DD in the user's configured IANA timezone.
 */
export function getTodayKeyInTimezone(timezone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value ?? String(now.getUTCFullYear());
    const m = parts.find((p) => p.type === 'month')?.value ?? String(now.getUTCMonth() + 1).padStart(2, '0');
    const d = parts.find((p) => p.type === 'day')?.value ?? String(now.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

/**
 * Computes HH:MM in the user's configured IANA timezone.
 */
export function getCurrentTimeInTimezone(timezone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const h = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const m = parts.find((p) => p.type === 'minute')?.value ?? '00';
    return `${h === '24' ? '00' : h}:${m}`;
  } catch {
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
}

export function timeToMinutes(hhmm: string): number {
  if (!TIME_PATTERN.test(hhmm)) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseDateKeyUTC(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function formatDateKeyUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKeyUTC(dateKey);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return formatDateKeyUTC(dt);
}

export function getWeekday(dateKey: string): number {
  return parseDateKeyUTC(dateKey).getUTCDay(); // 0=Sun..6=Sat
}

export function diffDaysInclusive(startDate: string, endDate: string): number {
  const s = parseDateKeyUTC(startDate).getTime();
  const e = parseDateKeyUTC(endDate).getTime();
  if (e < s) return 0;
  return Math.round((e - s) / 86400000) + 1;
}

export function computeEndDate(startDate: string, durationDays: number): string {
  const safeDuration = Math.max(1, Math.min(365, Math.round(durationDays)));
  return addDays(startDate, safeDuration - 1);
}

export function generateDateRange(startDate: string, endDate: string): string[] {
  if (!DATE_PATTERN.test(startDate) || !DATE_PATTERN.test(endDate)) return [];
  const days = diffDaysInclusive(startDate, endDate);
  const capped = Math.min(days, 366);
  const out: string[] = [];
  for (let i = 0; i < capped; i++) {
    out.push(addDays(startDate, i));
  }
  return out;
}

export function formatDateFr(dateKey: string, includeWeekday = false): string {
  if (!DATE_PATTERN.test(dateKey)) return dateKey;
  const dt = parseDateKeyUTC(dateKey);
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'UTC',
    weekday: includeWeekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export function formatShortDateFr(dateKey: string): string {
  if (!DATE_PATTERN.test(dateKey)) return dateKey;
  const dt = parseDateKeyUTC(dateKey);
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
  }).format(dt);
}

/**
 * Preserved exact personal program for fxpro986@gmail.com
 * (5 goals, schedule slots 05h30, 06h00, 08h00, 13h00, 19h00, 20h45,
 *  calendar 2026-11-05 -> 2027-01-05).
 */
export function buildPersonalPresetGoals(ownerId: string): Array<Omit<Goal, 'createdAt' | 'updatedAt'>> {
  return [
    {
      id: 'goal-calisthenics',
      ownerId,
      name: 'Sport & Calisthenics',
      description: 'Réveil et préparation à 05h30, suivis de la séance complète de calisthenics et musculation à 06h00.',
      category: 'Sport & musculation',
      startDate: PERSONAL_START_DATE,
      endDate: PERSONAL_END_DATE,
      active: true,
      order: 0,
      schedules: [
        {
          id: 'slot-wakeup',
          startTime: '05:30',
          endTime: '05:55',
          days: [1, 2, 3, 4, 5, 6],
          leadMinutes: 0,
          reminderEnabled: true,
        },
        {
          id: 'slot-sport',
          startTime: '06:00',
          endTime: '07:30',
          days: [1, 2, 3, 4, 5, 6],
          leadMinutes: 0,
          reminderEnabled: true,
        },
      ],
    },
    {
      id: 'goal-trading',
      ownerId,
      name: 'Trading',
      description: 'Exécution rigoureuse du plan de trading et respect strict du money management sur deux sessions.',
      category: 'Trading',
      startDate: PERSONAL_START_DATE,
      endDate: PERSONAL_END_DATE,
      active: true,
      order: 1,
      schedules: [
        {
          id: 'slot-trading-am',
          startTime: '08:00',
          endTime: '10:30',
          days: [1, 2, 3, 4, 5],
          leadMinutes: 5,
          reminderEnabled: true,
        },
        {
          id: 'slot-trading-pm',
          startTime: '13:00',
          endTime: '15:00',
          days: [1, 2, 3, 4, 5],
          leadMinutes: 5,
          reminderEnabled: true,
        },
      ],
    },
    {
      id: 'goal-lecture',
      ownerId,
      name: 'Lecture',
      description: '30 minutes de lecture concentrée pour nourrir la vision et le développement personnel.',
      category: 'Lecture',
      startDate: PERSONAL_START_DATE,
      endDate: PERSONAL_END_DATE,
      active: true,
      order: 2,
      schedules: [
        {
          id: 'slot-lecture',
          startTime: '19:00',
          endTime: '19:30',
          days: [1, 2, 3, 4, 5, 6],
          leadMinutes: 0,
          reminderEnabled: true,
        },
      ],
    },
    {
      id: 'goal-formation',
      ownerId,
      name: 'Formation',
      description: 'Session d’apprentissage actif, prise de notes et consolidation des compétences clés.',
      category: 'Formation',
      startDate: PERSONAL_START_DATE,
      endDate: PERSONAL_END_DATE,
      active: true,
      order: 3,
      schedules: [
        {
          id: 'slot-formation',
          startTime: '20:45',
          endTime: '21:45',
          days: [1, 2, 3, 4, 5, 6],
          leadMinutes: 5,
          reminderEnabled: true,
        },
      ],
    },
    {
      id: 'goal-discipline-bilan',
      ownerId,
      name: 'Discipline alimentaire & Bilan',
      description: 'Respect du plan alimentaire de la journée, hydratation et validation du journal personnel du soir.',
      category: 'Alimentation',
      startDate: PERSONAL_START_DATE,
      endDate: PERSONAL_END_DATE,
      active: true,
      order: 4,
      schedules: [
        {
          id: 'slot-bilan',
          startTime: '21:45',
          endTime: '22:00',
          days: [1, 2, 3, 4, 5, 6],
          leadMinutes: 0,
          reminderEnabled: true,
        },
      ],
    },
  ];
}

export function buildDefaultProfile(
  uid: string,
  email: string,
  displayName: string,
  timezone: string
): Omit<UserProfile, 'createdAt' | 'updatedAt'> {
  const isPersonal = isPersonalAccountEmail(email);
  const today = getTodayKeyInTimezone(timezone);
  const duration = isPersonal ? diffDaysInclusive(PERSONAL_START_DATE, PERSONAL_END_DATE) : 60;
  return {
    uid,
    displayName: (displayName || email.split('@')[0] || 'Athlète').slice(0, 80),
    email: email.slice(0, 120),
    timezone: (timezone || 'Europe/Paris').slice(0, 80),
    challengeDuration: Math.min(365, Math.max(1, duration)),
    challengeStartDate: isPersonal ? PERSONAL_START_DATE : today,
    challengeEndDate: isPersonal ? PERSONAL_END_DATE : computeEndDate(today, 60),
    restDays: [0], // Sunday rest day by default
    isPersonalPresetSeeded: false,
    notificationsEnabled: true,
    notificationSound: 'classic',
    defaultLeadMinutes: 0,
    theme: 'light',
  };
}

export function isDateRestDay(
  dateKey: string,
  restDays: number[],
  exceptionsByDate: Record<string, DateException>
): boolean {
  const ex = exceptionsByDate[dateKey];
  if (ex) return ex.type === 'rest';
  const dow = getWeekday(dateKey);
  return restDays.includes(dow);
}

export function getScheduledTasksForDate(
  dateKey: string,
  goals: Goal[],
  log: DailyLog | undefined,
  restDays: number[],
  exceptionsByDate: Record<string, DateException>
): { isRest: boolean; tasks: ScheduledTask[]; exception?: DateException } {
  const exception = exceptionsByDate[dateKey];
  const isRest = isDateRestDay(dateKey, restDays, exceptionsByDate);
  if (isRest) {
    return { isRest: true, tasks: [], exception };
  }

  const dow = getWeekday(dateKey);
  const completed = new Set(log?.completedSlotIds ?? []);
  const skipped = new Set(log?.skippedSlotIds ?? []);
  const tasks: ScheduledTask[] = [];

  const sortedGoals = [...goals].sort((a, b) => a.order - b.order);
  for (const goal of sortedGoals) {
    if (!goal.active) continue;
    if (dateKey < goal.startDate || dateKey > goal.endDate) continue;
    for (const slot of goal.schedules) {
      if (!slot.days.includes(dow)) continue;
      const slotKey = `${goal.id}__${slot.id}`;
      tasks.push({
        slotKey,
        goalId: goal.id,
        goalName: goal.name,
        goalDescription: goal.description,
        category: goal.category,
        slotId: slot.id,
        startTime: slot.startTime,
        endTime: slot.endTime,
        leadMinutes: slot.leadMinutes,
        reminderEnabled: slot.reminderEnabled,
        completed: completed.has(slotKey),
        skipped: skipped.has(slotKey),
      });
    }
  }

  tasks.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  return { isRest: false, tasks, exception };
}

export function evaluateDaySummary(
  dateKey: string,
  todayKey: string,
  goals: Goal[],
  logsByDate: Record<string, DailyLog>,
  restDays: number[],
  exceptionsByDate: Record<string, DateException>
): DaySummary {
  const log = logsByDate[dateKey];
  const { isRest, tasks, exception } = getScheduledTasksForDate(
    dateKey,
    goals,
    log,
    restDays,
    exceptionsByDate
  );
  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;

  let status: DayStatus;
  if (dateKey > todayKey) {
    status = 'future';
  } else if (isRest || totalCount === 0) {
    status = 'rest';
  } else if (completedCount === totalCount) {
    status = 'success';
  } else if (completedCount > 0) {
    status = 'partial';
  } else {
    status = 'missed';
  }

  const rate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : isRest ? 100 : 0;

  return {
    date: dateKey,
    isRest,
    exception,
    tasks,
    completedCount,
    totalCount,
    status,
    rate,
  };
}

export interface ChallengeStats {
  totalDays: number;
  elapsedActiveDays: number;
  restDaysCount: number;
  futureDaysCount: number;
  successDays: number;
  partialDays: number;
  missedDays: number;
  completedTasks: number;
  totalScheduledTasks: number;
  disciplineRate: number; // 0..100
  globalProgress: number; // 0..100 elapsed challenge days
  currentStreak: number;
  bestStreak: number;
  weeklySeries: Array<{ label: string; date: string; rate: number; status: DayStatus; completed: number; total: number }>;
  byCategory: Array<{ category: string; completed: number; total: number; rate: number }>;
  byGoal: Array<{ goalId: string; name: string; category: string; completed: number; total: number; rate: number }>;
  daySummaries: DaySummary[];
}

export function computeChallengeStats(
  profile: UserProfile,
  goals: Goal[],
  logsByDate: Record<string, DailyLog>,
  exceptionsByDate: Record<string, DateException>,
  todayKey: string
): ChallengeStats {
  const dates = generateDateRange(profile.challengeStartDate, profile.challengeEndDate);
  const daySummaries = dates.map((date) =>
    evaluateDaySummary(date, todayKey, goals, logsByDate, profile.restDays, exceptionsByDate)
  );

  let successDays = 0;
  let partialDays = 0;
  let missedDays = 0;
  let restDaysCount = 0;
  let futureDaysCount = 0;
  let completedTasks = 0;
  let totalScheduledTasks = 0;

  const categoryMap = new Map<string, { completed: number; total: number }>();
  const goalMap = new Map<string, { goalId: string; name: string; category: string; completed: number; total: number }>();

  for (const g of goals) {
    goalMap.set(g.id, { goalId: g.id, name: g.name, category: g.category, completed: 0, total: 0 });
  }

  for (const day of daySummaries) {
    if (day.status === 'future') {
      futureDaysCount++;
      continue;
    }
    if (day.status === 'rest') {
      restDaysCount++;
      continue;
    }
    if (day.status === 'success') successDays++;
    else if (day.status === 'partial') partialDays++;
    else if (day.status === 'missed') missedDays++;

    completedTasks += day.completedCount;
    totalScheduledTasks += day.totalCount;

    for (const task of day.tasks) {
      const cat = categoryMap.get(task.category) ?? { completed: 0, total: 0 };
      cat.total += 1;
      if (task.completed) cat.completed += 1;
      categoryMap.set(task.category, cat);

      const gStat = goalMap.get(task.goalId);
      if (gStat) {
        gStat.total += 1;
        if (task.completed) gStat.completed += 1;
      }
    }
  }

  // Current streak (consecutive non-rest elapsed days that are 'success', ignoring rest days)
  let currentStreak = 0;
  const elapsedSummaries = daySummaries.filter((d) => d.date <= todayKey);
  for (let i = elapsedSummaries.length - 1; i >= 0; i--) {
    const d = elapsedSummaries[i];
    if (d.status === 'rest') continue;
    if (d.status === 'success') {
      currentStreak++;
    } else if (i === elapsedSummaries.length - 1 && d.date === todayKey && d.status !== 'missed') {
      // Allow today still in progress without breaking yesterday's streak
      continue;
    } else {
      break;
    }
  }

  // Best streak
  let bestStreak = 0;
  let running = 0;
  for (const d of elapsedSummaries) {
    if (d.status === 'rest') continue;
    if (d.status === 'success') {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  // Last 7 days series ending on todayKey
  const weeklySeries: ChallengeStats['weeklySeries'] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dKey = addDays(todayKey, -offset);
    const summary = evaluateDaySummary(dKey, todayKey, goals, logsByDate, profile.restDays, exceptionsByDate);
    weeklySeries.push({
      label: WEEKDAY_LABELS_SHORT[getWeekday(dKey)],
      date: dKey,
      rate: summary.status === 'rest' ? 100 : summary.rate,
      status: summary.status,
      completed: summary.completedCount,
      total: summary.totalCount,
    });
  }

  const elapsedActiveDays = successDays + partialDays + missedDays;
  const disciplineRate =
    totalScheduledTasks > 0 ? Math.round((completedTasks / totalScheduledTasks) * 100) : 0;

  const totalDays = dates.length;
  const elapsedTotalDays = dates.filter((d) => d <= todayKey).length;
  const globalProgress = totalDays > 0 ? Math.min(100, Math.round((elapsedTotalDays / totalDays) * 100)) : 0;

  const byCategory = Array.from(categoryMap.entries())
    .map(([category, v]) => ({
      category,
      completed: v.completed,
      total: v.total,
      rate: v.total > 0 ? Math.round((v.completed / v.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const byGoal = Array.from(goalMap.values())
    .map((g) => ({
      ...g,
      rate: g.total > 0 ? Math.round((g.completed / g.total) * 100) : 0,
    }))
    .sort((a, b) => b.rate - a.rate);

  return {
    totalDays,
    elapsedActiveDays,
    restDaysCount,
    futureDaysCount,
    successDays,
    partialDays,
    missedDays,
    completedTasks,
    totalScheduledTasks,
    disciplineRate,
    globalProgress,
    currentStreak,
    bestStreak,
    weeklySeries,
    byCategory,
    byGoal,
    daySummaries,
  };
}

/**
 * Generates contextual motivational reminder text without external messaging platforms.
 */
export function buildMotivationalMessage(goalName: string, category: string, startTime: string, endTime: string): {
  title: string;
  body: string;
} {
  const lowerName = goalName.toLowerCase();
  const lowerCat = category.toLowerCase();
  const durationMin = Math.max(0, timeToMinutes(endTime) - timeToMinutes(startTime));

  if (lowerName.includes('réveil') || startTime === '05:30') {
    return {
      title: `Réveil & préparation — ${startTime}`,
      body: `C'est l'heure de se préparer pour ${goalName}. Reste discipliné dès la première minute.`,
    };
  }
  if (lowerCat.includes('sport') || lowerName.includes('calisthenics')) {
    return {
      title: `C'est l'heure de ${goalName} !`,
      body: `Reste discipliné. Chaque effort compte. (${startTime} – ${endTime})`,
    };
  }
  if (lowerCat.includes('trading') || lowerName.includes('trading')) {
    return {
      title: `Session ${goalName} — ${startTime}`,
      body: `Ta session de trading commence maintenant. Respecte ton plan et ton money management.`,
    };
  }
  if (lowerCat.includes('lecture') || lowerName.includes('lecture')) {
    return {
      title: `Temps de ${goalName} — ${startTime}`,
      body: `Il est temps de lire pendant ${durationMin || 30} minutes. Investis dans ton développement personnel.`,
    };
  }
  if (lowerCat.includes('formation') || lowerName.includes('formation')) {
    return {
      title: `Session ${goalName} — ${startTime}`,
      body: `Concentre-toi sans distraction sur ta formation. Chaque session bâtit ta maîtrise.`,
    };
  }
  if (lowerCat.includes('prière')) {
    return {
      title: `Rappel ${goalName} — ${startTime}`,
      body: `Prends un moment de recentrage et de constance pour ${goalName}.`,
    };
  }
  return {
    title: `Rappel : ${goalName}`,
    body: `Prévu de ${startTime} à ${endTime}. Reste constant et coche ta progression dans 60 DAYS.`,
  };
}

export interface UpcomingReminder {
  slotKey: string;
  goalId: string;
  goalName: string;
  category: string;
  slotId: string;
  triggerTime: string; // HH:MM (startTime - leadMinutes)
  startTime: string;
  endTime: string;
  title: string;
  body: string;
  minutesUntil: number;
}

export function getUpcomingReminders(
  todayTasks: ScheduledTask[],
  currentTimeHHMM: string,
  defaultLeadMinutes: number
): UpcomingReminder[] {
  const nowMin = timeToMinutes(currentTimeHHMM);
  return todayTasks
    .filter((t) => t.reminderEnabled && !t.completed && !t.skipped)
    .map((t) => {
      const lead = t.leadMinutes >= 0 ? t.leadMinutes : defaultLeadMinutes;
      const triggerMin = Math.max(0, timeToMinutes(t.startTime) - lead);
      const msg = buildMotivationalMessage(t.goalName, t.category, t.startTime, t.endTime);
      return {
        slotKey: t.slotKey,
        goalId: t.goalId,
        goalName: t.goalName,
        category: t.category,
        slotId: t.slotId,
        triggerTime: minutesToTime(triggerMin),
        startTime: t.startTime,
        endTime: t.endTime,
        title: msg.title,
        body: msg.body,
        minutesUntil: triggerMin - nowMin,
      };
    })
    .filter((r) => r.minutesUntil >= -5)
    .sort((a, b) => a.minutesUntil - b.minutesUntil);
}

/**
 * Generates clean CSV export of the user's schedule logs and summary.
 */
export function buildCsvExport(
  profile: UserProfile,
  goals: Goal[],
  logsByDate: Record<string, DailyLog>,
  exceptionsByDate: Record<string, DateException>,
  todayKey: string
): string {
  const stats = computeChallengeStats(profile, goals, logsByDate, exceptionsByDate, todayKey);
  const escape = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
  const lines = [
    ['Date', 'Statut', 'Activites_terminees', 'Activites_prevues', 'Taux_%', 'Repos', 'Note'].join(','),
  ];

  for (const d of stats.daySummaries) {
    const note = logsByDate[d.date]?.note ?? '';
    lines.push(
      [
        d.date,
        d.status,
        String(d.completedCount),
        String(d.totalCount),
        String(d.rate),
        d.isRest ? 'oui' : 'non',
        escape(note),
      ].join(',')
    );
  }
  return lines.join('\n');
}

export function buildJsonExport(
  profile: UserProfile,
  goals: Goal[],
  logs: DailyLog[],
  journal: JournalEntry[],
  exceptions: DateException[],
  notifications: NotificationRecord[]
): UserExportPayload {
  const stripMeta = <T extends object>(obj: T) => {
    const clone = { ...obj } as Record<string, unknown>;
    delete clone.createdAt;
    delete clone.updatedAt;
    return clone;
  };
  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    profile: stripMeta(profile) as Omit<UserProfile, 'createdAt' | 'updatedAt'>,
    goals: goals.map((g) => stripMeta(g) as Omit<Goal, 'createdAt' | 'updatedAt'>),
    logs: logs.map((l) => stripMeta(l) as Omit<DailyLog, 'updatedAt'>),
    journal: journal.map((j) => stripMeta(j) as Omit<JournalEntry, 'createdAt' | 'updatedAt'>),
    exceptions: exceptions.map((e) => stripMeta(e) as Omit<DateException, 'updatedAt'>),
    notifications: notifications.map((n) => stripMeta(n) as Omit<NotificationRecord, 'createdAt'>),
  };
}

export function validateImportPayload(raw: unknown): { valid: true; data: UserExportPayload } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Le fichier JSON est invalide.' };
  }
  const obj = raw as Partial<UserExportPayload>;
  if (!obj.profile || typeof obj.profile !== 'object') {
    return { valid: false, error: 'Profil utilisateur manquant dans la sauvegarde.' };
  }
  if (!Array.isArray(obj.goals) || !Array.isArray(obj.logs) || !Array.isArray(obj.journal)) {
    return { valid: false, error: 'Structure de sauvegarde incomplète (goals, logs ou journal manquants).' };
  }
  if (!DATE_PATTERN.test(obj.profile.challengeStartDate || '') || !DATE_PATTERN.test(obj.profile.challengeEndDate || '')) {
    return { valid: false, error: 'Dates de challenge invalides dans la sauvegarde.' };
  }
  return {
    valid: true,
    data: {
      schemaVersion: String(obj.schemaVersion || '1.0'),
      exportedAt: String(obj.exportedAt || new Date().toISOString()),
      profile: obj.profile,
      goals: obj.goals.slice(0, 100),
      logs: obj.logs.slice(0, 400),
      journal: obj.journal.slice(0, 500),
      exceptions: Array.isArray(obj.exceptions) ? obj.exceptions.slice(0, 200) : [],
      notifications: Array.isArray(obj.notifications) ? obj.notifications.slice(0, 200) : [],
    },
  };
}
