import React from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  Clock,
  Flame,
  Plus,
  Target,
} from 'lucide-react';
import { DaySummary, Goal, NavTab, UserProfile } from '../../types';
import { ChallengeStats, formatDateFr, UpcomingReminder } from '../../utils/discipline';

interface DashboardViewProps {
  profile: UserProfile;
  goals: Goal[];
  todayKey: string;
  todaySummary: DaySummary;
  stats: ChallengeStats;
  upcomingReminders: UpcomingReminder[];
  currentTime: string;
  onToggleSlot: (dateKey: string, slotKey: string) => void;
  onNavigate: (tab: NavTab, goalId?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  goals,
  todayKey,
  todaySummary,
  stats,
  upcomingReminders,
  currentTime,
  onToggleSlot,
  onNavigate,
}) => {
  const remainingTasks = todaySummary.tasks.filter((t) => !t.completed && !t.skipped);
  const nextTask = remainingTasks.find((t) => t.startTime >= currentTime) ?? remainingTasks[0];

  const barColor = (status: string) => {
    if (status === 'success') return '#16A34A';
    if (status === 'partial') return '#F59E0B';
    if (status === 'missed') return '#DC2626';
    return '#71717A';
  };

  return (
    <div className="space-y-6">
      {/* Greeting & primary summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {formatDateFr(todayKey, true)} · {profile.timezone}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white mt-0.5">
            Bonjour, {profile.displayName}
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 font-mono tabular-nums">
            Challenge {profile.challengeStartDate} → {profile.challengeEndDate} · {stats.totalDays} jours
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('goals')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-sm font-medium hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Configurer mes objectifs
        </button>
      </div>

      {/* Empty account onboarding banner */}
      {goals.length === 0 && (
        <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center text-[#16A34A] mb-4">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-bold text-neutral-950 dark:text-white mb-2">
            Créez votre premier programme
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-md mx-auto mb-6">
            Votre compte personnel est prêt et totalement indépendant. Ajoutez vos objectifs, choisissez vos horaires, vos jours de repos et la durée de votre challenge.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition cursor-pointer"
          >
            Créer mes objectifs
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Taux de discipline</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-neutral-950 dark:text-white mt-2">
            {stats.disciplineRate}%
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 font-mono tabular-nums">
            {stats.completedTasks}/{stats.totalScheduledTasks} activités
          </p>
        </div>

        <div className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Progression globale</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-neutral-950 dark:text-white mt-2">
            {stats.globalProgress}%
          </p>
          <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 mt-2.5 overflow-hidden">
            <div
              className="h-full bg-[#16A34A] rounded-full transition-all"
              style={{ width: `${stats.globalProgress}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Série en cours</p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-neutral-950 dark:text-white">
              {stats.currentStreak}
            </p>
            <span className="text-xs text-[#16A34A] font-medium inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              jours
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 font-mono tabular-nums">
            Record : {stats.bestStreak} j
          </p>
        </div>

        <div className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Aujourd’hui</p>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-neutral-950 dark:text-white mt-2">
            {todaySummary.completedCount}/{todaySummary.totalCount}
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            {todaySummary.isRest
              ? 'Jour de repos'
              : `${remainingTasks.length} restante${remainingTasks.length > 1 ? 's' : ''}`}
          </p>
        </div>
      </section>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Today's checklist */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-base text-neutral-950 dark:text-white">
                Objectifs du jour
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Validation en un seul clic
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planning')}
              className="text-xs font-medium text-[#16A34A] hover:underline whitespace-nowrap cursor-pointer"
            >
              Voir tout le planning
            </button>
          </div>

          {todaySummary.isRest ? (
            <div className="p-8 text-center">
              <p className="font-medium text-neutral-900 dark:text-white">Jour de repos programmé</p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                {todaySummary.exception?.reason || 'Les jours de repos ne sont jamais comptabilisés comme des échecs.'}
              </p>
            </div>
          ) : todaySummary.tasks.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Aucune activité prévue aujourd’hui.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {todaySummary.tasks.map((task) => (
                <li key={task.slotKey} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition">
                  <button
                    type="button"
                    onClick={() => onToggleSlot(todayKey, task.slotKey)}
                    aria-label={
                      task.completed
                        ? `Marquer "${task.goalName}" (${task.startTime}) comme non terminé`
                        : `Valider "${task.goalName}" (${task.startTime})`
                    }
                    aria-pressed={task.completed}
                    className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center border transition shrink-0 cursor-pointer ${
                      task.completed
                        ? 'bg-[#16A34A] border-[#16A34A] text-white'
                        : 'border-neutral-300 dark:border-neutral-700 text-transparent hover:border-[#16A34A]'
                    }`}
                  >
                    <Check className="w-5 h-5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        task.completed
                          ? 'line-through text-neutral-400 dark:text-neutral-500'
                          : 'text-neutral-950 dark:text-white'
                      }`}
                    >
                      {task.goalName}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      <span className="font-mono tabular-nums">{task.startTime}–{task.endTime}</span>
                      {' · '}
                      <span>{task.category}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('goals', task.goalId)}
                    className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white px-2 py-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap cursor-pointer"
                  >
                    Détails
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right column: next activity + weekly SVG chart + upcoming notifications */}
        <div className="lg:col-span-5 space-y-6">
          {/* Next Activity Spotlight */}
          <section className="bg-[#0A0A0A] text-white rounded-2xl p-5 border border-neutral-800">
            <p className="text-xs text-[#22C55E] font-medium mb-2">Prochaine activité</p>
            {nextTask ? (
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold truncate">{nextTask.goalName}</h3>
                  <p className="text-xs text-neutral-400 mt-1 font-mono tabular-nums">
                    {nextTask.startTime} – {nextTask.endTime} · {nextTask.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSlot(todayKey, nextTask.slotKey)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Valider
                </button>
              </div>
            ) : (
              <p className="text-sm text-neutral-300">
                {todaySummary.isRest
                  ? 'Profitez de votre récupération aujourd’hui.'
                  : todaySummary.totalCount > 0
                  ? 'Toutes les activités du jour sont terminées. Discipline exemplaire !'
                  : 'Aucune activité programmée.'}
              </p>
            )}
          </section>

          {/* Compact Weekly Bar Chart (Pure crisp SVG, zero bloat) */}
          <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base text-neutral-950 dark:text-white">
                7 derniers jours
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('stats')}
                className="text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
              >
                Statistiques
              </button>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-32 pt-2">
              {stats.weeklySeries.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-mono tabular-nums text-neutral-500">
                    {day.status === 'rest' ? 'R' : `${day.rate}%`}
                  </span>
                  <div className="w-full max-w-[28px] h-20 rounded-md bg-neutral-100 dark:bg-neutral-800 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-md transition-all"
                      style={{
                        height: `${day.status === 'rest' ? 35 : Math.max(day.rate, day.status === 'missed' ? 8 : 0)}%`,
                        backgroundColor: barColor(day.status),
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                    {day.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Upcoming Internal Notifications */}
          <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-base text-neutral-950 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#16A34A]" />
                Rappels à venir
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
              >
                Gérer
              </button>
            </div>
            {!profile.notificationsEnabled ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Les notifications internes sont actuellement désactivées.
              </p>
            ) : upcomingReminders.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Aucun rappel en attente pour le reste de la journée.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {upcomingReminders.slice(0, 4).map((r) => (
                  <li key={r.slotKey} className="flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-neutral-900 dark:text-white truncate">{r.goalName}</p>
                      <p className="text-neutral-500 dark:text-neutral-400 truncate flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="font-mono tabular-nums">{r.triggerTime}</span>
                        <span>· {r.minutesUntil <= 0 ? 'Imminent' : `Dans ${r.minutesUntil} min`}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('goals', r.goalId)}
                      className="text-[#16A34A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Ouvrir
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
