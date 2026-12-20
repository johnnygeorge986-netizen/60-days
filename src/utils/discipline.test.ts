import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvExport,
  buildDefaultProfile,
  buildMotivationalMessage,
  buildPersonalPresetGoals,
  computeChallengeStats,
  computeEndDate,
  diffDaysInclusive,
  evaluateDaySummary,
  getUpcomingReminders,
  isPersonalAccountEmail,
  validateImportPayload,
} from './discipline';
import {
  DailyLog,
  DateException,
  Goal,
  PERSONAL_ACCOUNT_EMAIL,
  PERSONAL_END_DATE,
  PERSONAL_START_DATE,
  UserProfile,
} from '../types';

test('personal account fxpro986@gmail.com preserves exact 5 goals, schedules, and Nov 5 2026 - Jan 5 2027 calendar', () => {
  assert.equal(isPersonalAccountEmail(PERSONAL_ACCOUNT_EMAIL), true);
  assert.equal(isPersonalAccountEmail('FXPRO986@GMAIL.COM'), true);
  assert.equal(isPersonalAccountEmail('other@example.com'), false);

  const profile = buildDefaultProfile('uid-fx', PERSONAL_ACCOUNT_EMAIL, 'FX', 'Europe/Paris') as UserProfile;
  assert.equal(profile.challengeStartDate, PERSONAL_START_DATE);
  assert.equal(profile.challengeEndDate, PERSONAL_END_DATE);
  assert.equal(diffDaysInclusive(PERSONAL_START_DATE, PERSONAL_END_DATE), 62);

  const goals = buildPersonalPresetGoals('uid-fx') as Goal[];
  assert.equal(goals.length, 5);

  const allTimes = goals.flatMap((g) => g.schedules.map((s) => s.startTime));
  assert.ok(allTimes.includes('05:30'));
  assert.ok(allTimes.includes('06:00'));
  assert.ok(allTimes.includes('08:00'));
  assert.ok(allTimes.includes('13:00'));
  assert.ok(allTimes.includes('19:00'));
  assert.ok(allTimes.includes('20:45'));

  // All goals strictly belong to uid-fx
  for (const g of goals) {
    assert.equal(g.ownerId, 'uid-fx');
    assert.equal(g.startDate, PERSONAL_START_DATE);
    assert.equal(g.endDate, PERSONAL_END_DATE);
  }
});

test('second user account is completely isolated and starts with blank customizable challenge', () => {
  const user2Profile = buildDefaultProfile('uid-2', 'test2@example.com', 'Test Deux', 'Europe/Paris') as UserProfile;
  assert.equal(user2Profile.challengeDuration, 60);
  assert.equal(user2Profile.uid, 'uid-2');

  const user2Goals: Goal[] = [
    {
      id: 'g-read',
      ownerId: 'uid-2',
      name: 'Lecture du soir',
      description: 'Lire 30 minutes',
      category: 'Lecture',
      startDate: '2026-12-01',
      endDate: computeEndDate('2026-12-01', 30),
      active: true,
      order: 0,
      schedules: [
        { id: 's1', startTime: '20:00', endTime: '20:30', days: [1, 2, 3, 4, 5], leadMinutes: 0, reminderEnabled: true },
      ],
    },
  ];
  assert.equal(user2Goals[0].endDate, '2026-12-30');

  // Verify user1 logs never pollute user2 stats
  const user1Profile = buildDefaultProfile('uid-1', PERSONAL_ACCOUNT_EMAIL, 'FX', 'Europe/Paris') as UserProfile;
  const user1Goals = buildPersonalPresetGoals('uid-1') as Goal[];
  const user1Logs: Record<string, DailyLog> = {
    '2026-12-01': {
      date: '2026-12-01',
      ownerId: 'uid-1',
      completedSlotIds: ['goal-calisthenics__slot-wakeup', 'goal-calisthenics__slot-sport'],
      skippedSlotIds: [],
      note: '',
    },
  };

  user2Profile.challengeStartDate = '2026-12-01';
  user2Profile.challengeEndDate = '2026-12-07';

  const stats1 = computeChallengeStats(user1Profile, user1Goals, user1Logs, {}, '2026-12-01');
  const stats2 = computeChallengeStats(user2Profile, user2Goals, {}, {}, '2026-12-01');

  assert.ok(stats1.completedTasks > 0);
  assert.equal(stats2.completedTasks, 0);
  assert.equal(stats2.byGoal.length, 1);
  assert.equal(stats2.byGoal[0].name, 'Lecture du soir');
});

test('rest days and date exceptions are never counted as failures', () => {
  const profile = buildDefaultProfile('uid-r', 'user@example.com', 'User', 'Europe/Paris') as UserProfile;
  profile.challengeStartDate = '2026-12-05'; // Saturday
  profile.challengeEndDate = '2026-12-07'; // Monday
  profile.restDays = [0]; // Sunday

  const goals: Goal[] = [
    {
      id: 'g1',
      ownerId: 'uid-r',
      name: 'Sport',
      description: '',
      category: 'Sport & musculation',
      startDate: '2026-12-05',
      endDate: '2026-12-07',
      active: true,
      order: 0,
      schedules: [
        { id: 's1', startTime: '06:00', endTime: '07:00', days: [0, 1, 2, 3, 4, 5, 6], leadMinutes: 0, reminderEnabled: true },
      ],
    },
  ];

  const exceptions: Record<string, DateException> = {
    '2026-12-07': { date: '2026-12-07', ownerId: 'uid-r', type: 'rest', reason: 'Voyage' },
  };
  const logs: Record<string, DailyLog> = {
    '2026-12-05': { date: '2026-12-05', ownerId: 'uid-r', completedSlotIds: ['g1__s1'], skippedSlotIds: [], note: '' },
  };

  const sat = evaluateDaySummary('2026-12-05', '2026-12-07', goals, logs, profile.restDays, exceptions);
  const sun = evaluateDaySummary('2026-12-06', '2026-12-07', goals, logs, profile.restDays, exceptions);
  const mon = evaluateDaySummary('2026-12-07', '2026-12-07', goals, logs, profile.restDays, exceptions);

  assert.equal(sat.status, 'success');
  assert.equal(sun.status, 'rest');
  assert.equal(mon.status, 'rest');

  const stats = computeChallengeStats(profile, goals, logs, exceptions, '2026-12-07');
  assert.equal(stats.disciplineRate, 100);
  assert.equal(stats.missedDays, 0);
  assert.equal(stats.restDaysCount, 2);
  assert.equal(stats.currentStreak, 1);
});

test('calendar statuses match green (success), orange (partial), red (missed), gray (future/rest)', () => {
  const goals: Goal[] = [
    {
      id: 'g1',
      ownerId: 'u',
      name: 'Routine',
      description: '',
      category: 'Travail',
      startDate: '2026-12-01',
      endDate: '2026-12-10',
      active: true,
      order: 0,
      schedules: [
        { id: 's1', startTime: '08:00', endTime: '09:00', days: [1, 2, 3, 4, 5, 6], leadMinutes: 0, reminderEnabled: true },
        { id: 's2', startTime: '14:00', endTime: '15:00', days: [1, 2, 3, 4, 5, 6], leadMinutes: 0, reminderEnabled: true },
      ],
    },
  ];
  const logs: Record<string, DailyLog> = {
    '2026-12-01': { date: '2026-12-01', ownerId: 'u', completedSlotIds: ['g1__s1', 'g1__s2'], skippedSlotIds: [], note: '' },
    '2026-12-02': { date: '2026-12-02', ownerId: 'u', completedSlotIds: ['g1__s1'], skippedSlotIds: [], note: '' },
  };
  assert.equal(evaluateDaySummary('2026-12-01', '2026-12-03', goals, logs, [0], {}).status, 'success');
  assert.equal(evaluateDaySummary('2026-12-02', '2026-12-03', goals, logs, [0], {}).status, 'partial');
  assert.equal(evaluateDaySummary('2026-12-03', '2026-12-03', goals, logs, [0], {}).status, 'missed');
  assert.equal(evaluateDaySummary('2026-12-04', '2026-12-03', goals, logs, [0], {}).status, 'future');
});

test('internal motivational notifications exclude external apps and sort upcoming reminders accurately', () => {
  const tradingMsg = buildMotivationalMessage('Trading', 'Trading', '08:00', '10:30');
  assert.match(tradingMsg.body, /money management/i);
  assert.doesNotMatch(tradingMsg.body, /whatsapp|telegram/i);

  const sportMsg = buildMotivationalMessage('Sport & Calisthenics', 'Sport & musculation', '06:00', '07:30');
  assert.match(sportMsg.body, /discipliné/i);

  const upcoming = getUpcomingReminders(
    [
      {
        slotKey: 'g1__s2',
        goalId: 'g1',
        goalName: 'Lecture',
        goalDescription: '',
        category: 'Lecture',
        slotId: 's2',
        startTime: '19:00',
        endTime: '19:30',
        leadMinutes: 0,
        reminderEnabled: true,
        completed: false,
        skipped: false,
      },
      {
        slotKey: 'g1__s1',
        goalId: 'g1',
        goalName: 'Trading',
        goalDescription: '',
        category: 'Trading',
        slotId: 's1',
        startTime: '08:00',
        endTime: '10:00',
        leadMinutes: 5,
        reminderEnabled: true,
        completed: false,
        skipped: false,
      },
    ],
    '07:45',
    0
  );
  assert.equal(upcoming.length, 2);
  assert.equal(upcoming[0].triggerTime, '07:55');
  assert.equal(upcoming[0].minutesUntil, 10);
});

test('CSV export and JSON backup validation behave strictly', () => {
  const profile = buildDefaultProfile('uid-e', PERSONAL_ACCOUNT_EMAIL, 'FX', 'Europe/Paris') as UserProfile;
  const goals = buildPersonalPresetGoals('uid-e') as Goal[];
  const csv = buildCsvExport(profile, goals, {}, {}, '2026-11-05');
  assert.ok(csv.startsWith('Date,Statut,Activites_terminees'));
  assert.ok(csv.includes('2026-11-05'));
  assert.ok(csv.includes('2027-01-05'));

  const bad = validateImportPayload({ foo: 'bar' });
  assert.equal(bad.valid, false);

  const good = validateImportPayload({
    schemaVersion: '1.0',
    exportedAt: '2026-12-20T00:00:00.000Z',
    profile,
    goals,
    logs: [],
    journal: [],
  });
  assert.equal(good.valid, true);
});
