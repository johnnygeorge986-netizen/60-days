import React, { useState } from 'react';
import { Bell, BellOff, Check, ChevronLeft, ChevronRight, SkipForward } from 'lucide-react';
import { DailyLog, DateException, Goal, NavTab, UserProfile } from '../../types';
import { addDays, formatDateFr, getScheduledTasksForDate } from '../../utils/discipline';

interface PlanningViewProps {
  profile: UserProfile;
  goals: Goal[];
  logsByDate: Record<string, DailyLog>;
  exceptionsByDate: Record<string, DateException>;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  highlightGoalId?: string | null;
  onToggleSlot: (dateKey: string, slotKey: string) => void;
  onSkipSlot: (dateKey: string, slotKey: string) => void;
  onSaveDayNote: (dateKey: string, note: string) => void;
  onNavigate: (tab: NavTab, goalId?: string) => void;
}

export const PlanningView: React.FC<PlanningViewProps> = ({
  profile,
  goals,
  logsByDate,
  exceptionsByDate,
  selectedDate,
  onSelectDate,
  highlightGoalId,
  onToggleSlot,
  onSkipSlot,
  onSaveDayNote,
  onNavigate,
}) => {
  const log = logsByDate[selectedDate];
  const { isRest, tasks, exception } = getScheduledTasksForDate(
    selectedDate,
    goals,
    log,
    profile.restDays,
    exceptionsByDate
  );

  const [noteDraft, setNoteDraft] = useState(log?.note ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  React.useEffect(() => {
    setNoteDraft(logsByDate[selectedDate]?.note ?? '');
    setSavedNotice(false);
  }, [selectedDate, logsByDate]);

  const completedCount = tasks.filter((t) => t.completed).length;

  const handleSaveNote = () => {
    onSaveDayNote(selectedDate, noteDraft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Date navigator */}
      <div className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
            aria-label="Jour précédent"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="px-2">
            <h2 className="font-display font-bold text-base sm:text-lg capitalize">
              {formatDateFr(selectedDate, true)}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
              {isRest ? 'Jour de repos' : `${completedCount}/${tasks.length} terminées`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
            aria-label="Jour suivant"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Choisir une date"
            value={selectedDate}
            onChange={(e) => e.target.value && onSelectDate(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono tabular-nums"
          />
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="min-h-[44px] px-4 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            Modifier mes horaires
          </button>
        </div>
      </div>

      {/* Timeline list */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
        {isRest ? (
          <div className="p-10 text-center">
            <p className="font-display font-bold text-lg text-neutral-950 dark:text-white">
              Jour de repos
            </p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              {exception?.reason || 'Aucune activité exigée aujourd’hui. Ce jour est exclu du calcul des échecs.'}
            </p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
              Aucune activité planifiée pour cette date.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="min-h-[44px] px-4 rounded-xl bg-[#16A34A] text-white text-sm font-medium cursor-pointer"
            >
              Ajouter un objectif
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {tasks.map((task) => {
              const highlighted = highlightGoalId && highlightGoalId === task.goalId;
              return (
                <li
                  key={task.slotKey}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 sm:p-5 transition ${
                    highlighted ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleSlot(selectedDate, task.slotKey)}
                      aria-label={`Valider ${task.goalName} à ${task.startTime}`}
                      aria-pressed={task.completed}
                      className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
                        task.completed
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : 'border-neutral-300 dark:border-neutral-700 text-transparent hover:border-[#16A34A]'
                      }`}
                    >
                      <Check className="w-5 h-5" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#16A34A]">
                          {task.startTime} – {task.endTime}
                        </span>
                        <span className="text-neutral-300 dark:text-neutral-700">·</span>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">
                          {task.category}
                        </span>
                      </div>
                      <h3
                        className={`text-base font-semibold mt-0.5 ${
                          task.completed
                            ? 'line-through text-neutral-400 dark:text-neutral-500'
                            : task.skipped
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-neutral-950 dark:text-white'
                        }`}
                      >
                        {task.goalName}
                        {task.skipped && !task.completed ? ' (Reportée)' : ''}
                      </h3>
                      {task.goalDescription && (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {task.goalDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:pl-4 shrink-0">
                    <span className="text-xs text-neutral-500 inline-flex items-center gap-1 mr-1">
                      {task.reminderEnabled ? (
                        <>
                          <Bell className="w-3.5 h-3.5 text-[#16A34A]" />
                          <span className="font-mono tabular-nums">-{task.leadMinutes}m</span>
                        </>
                      ) : (
                        <BellOff className="w-3.5 h-3.5 text-neutral-400" />
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSkipSlot(selectedDate, task.slotKey)}
                      className={`min-h-[40px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer ${
                        task.skipped
                          ? 'border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/30'
                          : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      {task.skipped ? 'Annuler' : 'Reporter'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Daily note */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5">
        <label htmlFor="day-note" className="block font-display font-bold text-sm mb-2">
          Note rapide du jour
        </label>
        <textarea
          id="day-note"
          rows={3}
          maxLength={500}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          placeholder="Observations, énergie du jour, point d’amélioration..."
          className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-neutral-500 font-mono tabular-nums">
            {noteDraft.length}/500
          </span>
          <div className="flex items-center gap-3">
            {savedNotice && <span className="text-xs text-[#16A34A] font-medium">Note enregistrée</span>}
            <button
              type="button"
              onClick={handleSaveNote}
              className="min-h-[40px] px-4 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-xs font-medium cursor-pointer"
            >
              Enregistrer la note
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
