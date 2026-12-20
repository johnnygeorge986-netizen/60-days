import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DailyLog,
  DateException,
  Goal,
  JournalEntry,
  NotificationRecord,
  ScheduleSlot,
  UserExportPayload,
  UserProfile,
} from '../types';
import {
  buildDefaultProfile,
  buildPersonalPresetGoals,
  DATE_PATTERN,
  generateId,
  isPersonalAccountEmail,
  sanitizeId,
  TIME_PATTERN,
} from '../utils/discipline';

function clampInt(val: number, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampStr(val: string | undefined, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function sanitizeRestDays(days: number[]): number[] {
  const unique = Array.from(new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)));
  return unique.sort((a, b) => a - b).slice(0, 7);
}

function sanitizeSchedules(slots: ScheduleSlot[]): ScheduleSlot[] {
  return slots.slice(0, 7).map((s, idx) => ({
    id: sanitizeId(s.id || `slot-${idx + 1}`),
    startTime: TIME_PATTERN.test(s.startTime) ? s.startTime : '08:00',
    endTime: TIME_PATTERN.test(s.endTime) ? s.endTime : '09:00',
    days: sanitizeRestDays(s.days.length > 0 ? s.days : [1, 2, 3, 4, 5]),
    leadMinutes: clampInt(s.leadMinutes, 0, 60, 0),
    reminderEnabled: Boolean(s.reminderEnabled),
  }));
}

export interface UserWorkspaceData {
  profile: UserProfile;
  goals: Goal[];
  logsByDate: Record<string, DailyLog>;
  journal: JournalEntry[];
  exceptionsByDate: Record<string, DateException>;
  notifications: NotificationRecord[];
}

export async function ensureUserProfileAndPreset(
  uid: string,
  email: string,
  displayName: string,
  browserTimezone: string
): Promise<UserProfile> {
  const profilePath = `users/${uid}`;
  const profileRef = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  let profile: UserProfile;
  if (!existingSnap.exists()) {
    const base = buildDefaultProfile(uid, email, displayName, browserTimezone);
    const shouldSeed = isPersonalAccountEmail(email);
    const payload = {
      ...base,
      isPersonalPresetSeeded: shouldSeed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(profileRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }

    if (shouldSeed) {
      await seedPersonalPresetIdempotently(uid, true);
    }

    profile = { ...base, isPersonalPresetSeeded: shouldSeed };
  } else {
    const data = existingSnap.data() as UserProfile;
    profile = {
      ...data,
      uid: data.uid || uid,
      restDays: sanitizeRestDays(Array.isArray(data.restDays) ? data.restDays : [0]),
    };

    // Controlled reversible migration ONLY for fxpro986@gmail.com if not yet seeded AND goals are empty
    if (isPersonalAccountEmail(email) && !profile.isPersonalPresetSeeded) {
      const seededNow = await seedPersonalPresetIdempotently(uid, false);
      if (seededNow) {
        try {
          await updateDoc(profileRef, {
            isPersonalPresetSeeded: true,
            updatedAt: serverTimestamp(),
          });
          profile.isPersonalPresetSeeded = true;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, profilePath);
        }
      }
    }
  }

  return profile;
}

async function seedPersonalPresetIdempotently(uid: string, forceNewAccount: boolean): Promise<boolean> {
  const goalsPath = `users/${uid}/goals`;
  try {
    if (!forceNewAccount) {
      const existingGoals = await getDocs(
        query(collection(db, 'users', uid, 'goals'), where('ownerId', '==', uid), limit(1))
      );
      if (!existingGoals.empty) {
        // Never overwrite existing data!
        return false;
      }
    }

    const presetGoals = buildPersonalPresetGoals(uid);
    const batch = writeBatch(db);
    for (const g of presetGoals) {
      const ref = doc(db, 'users', uid, 'goals', g.id);
      batch.set(ref, {
        ...g,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Record reversible migration checkpoint
    const metaRef = doc(db, 'users', uid, 'meta', 'preset-v1');
    batch.set(metaRef, {
      id: 'preset-v1',
      ownerId: uid,
      version: '1.0',
      source: 'personal-fxpro986-preservation',
      reversible: true,
      goalCount: presetGoals.length,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, goalsPath);
  }
}

export async function loadUserWorkspace(
  uid: string,
  email: string,
  displayName: string,
  browserTimezone: string
): Promise<UserWorkspaceData> {
  const profile = await ensureUserProfileAndPreset(uid, email, displayName, browserTimezone);

  const [goalsSnap, logsSnap, journalSnap, exSnap, notifSnap] = await Promise.all([
    getDocs(query(collection(db, 'users', uid, 'goals'), where('ownerId', '==', uid), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/goals`)
    ),
    getDocs(query(collection(db, 'users', uid, 'logs'), where('ownerId', '==', uid), limit(400))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/logs`)
    ),
    getDocs(query(collection(db, 'users', uid, 'journal'), where('ownerId', '==', uid), limit(250))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/journal`)
    ),
    getDocs(query(collection(db, 'users', uid, 'exceptions'), where('ownerId', '==', uid), limit(200))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/exceptions`)
    ),
    getDocs(query(collection(db, 'users', uid, 'notifications'), where('ownerId', '==', uid), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`)
    ),
  ]);

  const goals = goalsSnap.docs
    .map((d) => d.data() as Goal)
    .sort((a, b) => a.order - b.order);

  const logsByDate: Record<string, DailyLog> = {};
  for (const d of logsSnap.docs) {
    const data = d.data() as DailyLog;
    logsByDate[data.date] = data;
  }

  const journal = journalSnap.docs
    .map((d) => d.data() as JournalEntry)
    .sort((a, b) => b.date.localeCompare(a.date));

  const exceptionsByDate: Record<string, DateException> = {};
  for (const d of exSnap.docs) {
    const data = d.data() as DateException;
    exceptionsByDate[data.date] = data;
  }

  const notifications = notifSnap.docs
    .map((d) => d.data() as NotificationRecord)
    .sort((a, b) => `${b.dateKey}T${b.scheduledFor}`.localeCompare(`${a.dateKey}T${a.scheduledFor}`));

  return { profile, goals, logsByDate, journal, exceptionsByDate, notifications };
}

export async function updateUserProfileDoc(
  uid: string,
  patch: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'email'
      | 'timezone'
      | 'challengeDuration'
      | 'challengeStartDate'
      | 'challengeEndDate'
      | 'restDays'
      | 'notificationsEnabled'
      | 'notificationSound'
      | 'defaultLeadMinutes'
      | 'theme'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  const safePatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.displayName !== undefined) safePatch.displayName = clampStr(patch.displayName, 80) || 'Athlète';
  if (patch.email !== undefined) safePatch.email = clampStr(patch.email, 120);
  if (patch.timezone !== undefined) safePatch.timezone = clampStr(patch.timezone, 80) || 'Europe/Paris';
  if (patch.challengeDuration !== undefined) safePatch.challengeDuration = clampInt(patch.challengeDuration, 1, 365, 60);
  if (patch.challengeStartDate !== undefined && DATE_PATTERN.test(patch.challengeStartDate)) {
    safePatch.challengeStartDate = patch.challengeStartDate;
  }
  if (patch.challengeEndDate !== undefined && DATE_PATTERN.test(patch.challengeEndDate)) {
    safePatch.challengeEndDate = patch.challengeEndDate;
  }
  if (patch.restDays !== undefined) safePatch.restDays = sanitizeRestDays(patch.restDays);
  if (patch.notificationsEnabled !== undefined) safePatch.notificationsEnabled = Boolean(patch.notificationsEnabled);
  if (patch.notificationSound !== undefined) safePatch.notificationSound = patch.notificationSound;
  if (patch.defaultLeadMinutes !== undefined) {
    safePatch.defaultLeadMinutes = clampInt(patch.defaultLeadMinutes, 0, 60, 0);
  }
  if (patch.theme !== undefined) safePatch.theme = patch.theme;

  try {
    await updateDoc(doc(db, 'users', uid), safePatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveGoalDoc(
  uid: string,
  goal: Omit<Goal, 'createdAt' | 'updatedAt' | 'ownerId'>,
  isNew: boolean
): Promise<Goal> {
  const goalId = sanitizeId(goal.id || generateId('goal'));
  const path = `users/${uid}/goals/${goalId}`;
  const ref = doc(db, 'users', uid, 'goals', goalId);

  const sanitized: Omit<Goal, 'createdAt' | 'updatedAt'> = {
    id: goalId,
    ownerId: uid,
    name: clampStr(goal.name, 100) || 'Nouvel objectif',
    description: clampStr(goal.description, 400),
    category: clampStr(goal.category, 50) || 'Autre',
    startDate: DATE_PATTERN.test(goal.startDate) ? goal.startDate : new Date().toISOString().slice(0, 10),
    endDate: DATE_PATTERN.test(goal.endDate) ? goal.endDate : new Date().toISOString().slice(0, 10),
    active: Boolean(goal.active),
    schedules: sanitizeSchedules(goal.schedules),
    order: clampInt(goal.order, 0, 1000, 0),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: sanitized.name,
        description: sanitized.description,
        category: sanitized.category,
        startDate: sanitized.startDate,
        endDate: sanitized.endDate,
        active: sanitized.active,
        schedules: sanitized.schedules,
        order: sanitized.order,
        updatedAt: serverTimestamp(),
      });
    }
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteGoalDoc(uid: string, goalId: string): Promise<void> {
  const safeId = sanitizeId(goalId);
  const path = `users/${uid}/goals/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'goals', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDailyLogDoc(uid: string, log: Omit<DailyLog, 'ownerId' | 'updatedAt'>): Promise<DailyLog> {
  const dateKey = log.date;
  const path = `users/${uid}/logs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'logs', dateKey);

  const sanitized: DailyLog = {
    date: dateKey,
    ownerId: uid,
    completedSlotIds: Array.from(new Set(log.completedSlotIds)).slice(0, 50),
    skippedSlotIds: Array.from(new Set(log.skippedSlotIds)).slice(0, 50),
    note: clampStr(log.note, 500),
  };

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, { ...sanitized, updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, {
        completedSlotIds: sanitized.completedSlotIds,
        skippedSlotIds: sanitized.skippedSlotIds,
        note: sanitized.note,
        updatedAt: serverTimestamp(),
      });
    }
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveJournalEntryDoc(
  uid: string,
  entry: Omit<JournalEntry, 'ownerId' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<JournalEntry> {
  const entryId = sanitizeId(entry.id || generateId('jrnl'));
  const path = `users/${uid}/journal/${entryId}`;
  const ref = doc(db, 'users', uid, 'journal', entryId);

  const sanitized: JournalEntry = {
    id: entryId,
    ownerId: uid,
    date: DATE_PATTERN.test(entry.date) ? entry.date : new Date().toISOString().slice(0, 10),
    title: clampStr(entry.title, 120) || 'Bilan du jour',
    mood: clampInt(entry.mood, 1, 5, 3),
    wins: clampStr(entry.wins, 600),
    lessons: clampStr(entry.lessons, 600),
    content: clampStr(entry.content, 3000),
  };

  try {
    if (isNew) {
      await setDoc(ref, { ...sanitized, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, {
        date: sanitized.date,
        title: sanitized.title,
        mood: sanitized.mood,
        wins: sanitized.wins,
        lessons: sanitized.lessons,
        content: sanitized.content,
        updatedAt: serverTimestamp(),
      });
    }
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteJournalEntryDoc(uid: string, entryId: string): Promise<void> {
  const safeId = sanitizeId(entryId);
  const path = `users/${uid}/journal/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'journal', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDateExceptionDoc(
  uid: string,
  exception: Omit<DateException, 'ownerId' | 'updatedAt'>
): Promise<DateException> {
  const path = `users/${uid}/exceptions/${exception.date}`;
  const ref = doc(db, 'users', uid, 'exceptions', exception.date);
  const sanitized: DateException = {
    date: exception.date,
    ownerId: uid,
    type: exception.type === 'active' ? 'active' : 'rest',
    reason: clampStr(exception.reason, 200),
  };
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { ...sanitized, updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, {
        type: sanitized.type,
        reason: sanitized.reason,
        updatedAt: serverTimestamp(),
      });
    }
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDateExceptionDoc(uid: string, dateKey: string): Promise<void> {
  const path = `users/${uid}/exceptions/${dateKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'exceptions', dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveNotificationDoc(
  uid: string,
  notif: Omit<NotificationRecord, 'ownerId' | 'createdAt'>
): Promise<NotificationRecord> {
  const notifId = sanitizeId(notif.id || generateId('ntf'));
  const path = `users/${uid}/notifications/${notifId}`;
  const sanitized: NotificationRecord = {
    id: notifId,
    ownerId: uid,
    goalId: sanitizeId(notif.goalId),
    goalName: clampStr(notif.goalName, 100) || 'Objectif',
    slotId: sanitizeId(notif.slotId),
    title: clampStr(notif.title, 140) || 'Rappel 60 DAYS',
    body: clampStr(notif.body, 400) || 'Restez discipliné.',
    scheduledFor: clampStr(notif.scheduledFor, 40) || '08:00',
    dateKey: DATE_PATTERN.test(notif.dateKey) ? notif.dateKey : new Date().toISOString().slice(0, 10),
    status: notif.status,
  };
  try {
    await setDoc(doc(db, 'users', uid, 'notifications', notifId), {
      ...sanitized,
      createdAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNotificationStatusDoc(
  uid: string,
  notifId: string,
  status: 'sent' | 'read' | 'dismissed'
): Promise<void> {
  const safeId = sanitizeId(notifId);
  const path = `users/${uid}/notifications/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', safeId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNotificationDoc(uid: string, notifId: string): Promise<void> {
  const safeId = sanitizeId(notifId);
  const path = `users/${uid}/notifications/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notifications', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function restoreFromBackupPayload(
  uid: string,
  payload: UserExportPayload
): Promise<void> {
  // Restore profile settings (never touching uid/email identity or createdAt)
  await updateUserProfileDoc(uid, {
    challengeDuration: payload.profile.challengeDuration,
    challengeStartDate: payload.profile.challengeStartDate,
    challengeEndDate: payload.profile.challengeEndDate,
    restDays: payload.profile.restDays,
    timezone: payload.profile.timezone,
    notificationsEnabled: payload.profile.notificationsEnabled,
    notificationSound: payload.profile.notificationSound,
    defaultLeadMinutes: payload.profile.defaultLeadMinutes,
  });

  // Restore goals in chunks (never overwriting another user's docs; ownerId strictly set to uid)
  for (const g of payload.goals) {
    await saveGoalDoc(uid, { ...g, id: sanitizeId(g.id) }, false).catch(async () => {
      await saveGoalDoc(uid, { ...g, id: sanitizeId(g.id) }, true);
    });
  }

  for (const l of payload.logs) {
    if (!DATE_PATTERN.test(l.date)) continue;
    await saveDailyLogDoc(uid, {
      date: l.date,
      completedSlotIds: l.completedSlotIds || [],
      skippedSlotIds: l.skippedSlotIds || [],
      note: l.note || '',
    });
  }

  for (const j of payload.journal) {
    await saveJournalEntryDoc(uid, { ...j, id: sanitizeId(j.id) }, false).catch(async () => {
      await saveJournalEntryDoc(uid, { ...j, id: sanitizeId(j.id) }, true);
    });
  }

  for (const e of payload.exceptions) {
    if (!DATE_PATTERN.test(e.date)) continue;
    await saveDateExceptionDoc(uid, {
      date: e.date,
      type: e.type,
      reason: e.reason || '',
    });
  }
}
