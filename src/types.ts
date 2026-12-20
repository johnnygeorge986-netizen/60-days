export type NotificationSound = 'soft' | 'energetic' | 'classic' | 'silent';
export type ThemeMode = 'light' | 'dark';
export type DayStatus = 'success' | 'partial' | 'missed' | 'rest' | 'future';
export type ExceptionType = 'rest' | 'active';

export type NavTab =
  | 'dashboard'
  | 'planning'
  | 'calendar'
  | 'stats'
  | 'journal'
  | 'goals'
  | 'notifications'
  | 'account'
  | 'settings';

export const GOAL_CATEGORIES = [
  'Sport & musculation',
  'Lecture',
  'Formation',
  'Trading',
  'Alimentation',
  'Prière',
  'Travail',
  'Études',
  'Développement personnel',
  'Autre',
] as const;

export const PERSONAL_ACCOUNT_EMAIL = 'fxpro986@gmail.com';
export const PERSONAL_START_DATE = '2026-11-05';
export const PERSONAL_END_DATE = '2027-01-05';

export interface ScheduleSlot {
  id: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  days: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  leadMinutes: number; // 0..60
  reminderEnabled: boolean;
}

export interface Goal {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  active: boolean;
  schedules: ScheduleSlot[];
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  ownerId: string;
  completedSlotIds: string[];
  skippedSlotIds: string[];
  note: string;
  updatedAt?: unknown;
}

export interface JournalEntry {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  title: string;
  mood: number; // 1..5
  wins: string;
  lessons: string;
  content: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DateException {
  date: string; // YYYY-MM-DD
  ownerId: string;
  type: ExceptionType;
  reason: string;
  updatedAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  ownerId: string;
  goalId: string;
  goalName: string;
  slotId: string;
  title: string;
  body: string;
  scheduledFor: string; // HH:MM
  dateKey: string; // YYYY-MM-DD
  status: 'sent' | 'read' | 'dismissed';
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  timezone: string;
  challengeDuration: number;
  challengeStartDate: string;
  challengeEndDate: string;
  restDays: number[]; // 0..6
  isPersonalPresetSeeded: boolean;
  notificationsEnabled: boolean;
  notificationSound: NotificationSound;
  defaultLeadMinutes: number;
  theme: ThemeMode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ScheduledTask {
  slotKey: string; // `${goalId}__${slotId}`
  goalId: string;
  goalName: string;
  goalDescription: string;
  category: string;
  slotId: string;
  startTime: string;
  endTime: string;
  leadMinutes: number;
  reminderEnabled: boolean;
  completed: boolean;
  skipped: boolean;
}

export interface DaySummary {
  date: string;
  isRest: boolean;
  exception?: DateException;
  tasks: ScheduledTask[];
  completedCount: number;
  totalCount: number;
  status: DayStatus;
  rate: number; // 0..100
}

export interface UserExportPayload {
  schemaVersion: string;
  exportedAt: string;
  profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>;
  goals: Array<Omit<Goal, 'createdAt' | 'updatedAt'>>;
  logs: Array<Omit<DailyLog, 'updatedAt'>>;
  journal: Array<Omit<JournalEntry, 'createdAt' | 'updatedAt'>>;
  exceptions: Array<Omit<DateException, 'updatedAt'>>;
  notifications: Array<Omit<NotificationRecord, 'createdAt'>>;
}
