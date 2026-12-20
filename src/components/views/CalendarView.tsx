import React, { useState } from 'react';
import { Check, Coffee, X } from 'lucide-react';
import { DayStatus, DaySummary, ExceptionType, UserProfile } from '../../types';
import { ChallengeStats, formatDateFr, formatShortDateFr } from '../../utils/discipline';

interface CalendarViewProps {
  profile: UserProfile;
  stats: ChallengeStats;
  todayKey: string;
  onToggleSlot: (dateKey: string, slotKey: string) => void;
  onSetException: (dateKey: string, type: ExceptionType, reason: string) => void;
  onClearException: (dateKey: string) => void;
}

const STATUS_META: Record<DayStatus, { label: string; bg: string; border: string; text: string; short: string }> = {
  success: {
    label: 'Journée réussie',
    bg: 'bg-[#16A34A] text-white',
    border: 'border-[#16A34A]',
    text: 'text-[#16A34A]',
    short: 'OK',
  },
  partial: {
    label: 'Partiellement réussie',
    bg: 'bg-[#F59E0B] text-white',
    border: 'border-[#F59E0B]',
    text: 'text-[#F59E0B]',
    short: '½',
  },
  missed: {
    label: 'Objectifs non respectés',
    bg: 'bg-[#DC2626] text-white',
    border: 'border-[#DC2626]',
    text: 'text-[#DC2626]',
    short: '!',
  },
  rest: {
    label: 'Jour de repos',
    bg: 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300',
    border: 'border-neutral-300 dark:border-neutral-700',
    text: 'text-neutral-500',
    short: 'R',
  },
  future: {
    label: 'Journée future',
    bg: 'bg-neutral-100 dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400',
    border: 'border-neutral-200 dark:border-neutral-800',
    text: 'text-neutral-400',
    short: '·',
  },
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  profile,
  stats,
  todayKey,
  onToggleSlot,
  onSetException,
  onClearException,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    stats.daySummaries.some((d) => d.date === todayKey)
      ? todayKey
      : stats.daySummaries[0]?.date ?? todayKey
  );
  const [exceptionReason, setExceptionReason] = useState('');

  const selectedDay: DaySummary | undefined = stats.daySummaries.find((d) => d.date === selectedDate);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display font-bold text-lg">
              Calendrier personnel ({stats.totalDays} jours)
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums mt-0.5">
              {profile.challengeStartDate} → {profile.challengeEndDate}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#16A34A]" /> Vert : réussi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#F59E0B]" /> Orange : partiel
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#DC2626]" /> Rouge : manqué
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-neutral-300 dark:bg-neutral-700" /> Gris : futur / repos
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-8 lg:grid-cols-10 gap-2">
          {stats.daySummaries.map((day, idx) => {
            const meta = STATUS_META[day.status];
            const isToday = day.date === todayKey;
            const isSelected = day.date === selectedDate;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => {
                  setSelectedDate(day.date);
                  setExceptionReason(day.exception?.reason ?? '');
                }}
                aria-label={`${formatDateFr(day.date)} : ${meta.label} (${day.completedCount}/${day.totalCount})`}
                className={`min-h-[58px] p-2 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${meta.bg} ${
                  isSelected
                    ? 'ring-2 ring-offset-2 ring-neutral-950 dark:ring-white dark:ring-offset-[#111214]'
                    : meta.border
                } ${isToday && !isSelected ? 'ring-2 ring-neutral-900 dark:ring-white' : ''}`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-[10px] opacity-85 tabular-nums">J{idx + 1}</span>
                  <span className="font-mono text-[10px] font-bold">{meta.short}</span>
                </div>
                <span className="text-[11px] font-medium truncate">
                  {formatShortDateFr(day.date)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Detail */}
      {selectedDay && (
        <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
            <div>
              <h3 className="font-display font-bold text-lg capitalize">
                {formatDateFr(selectedDay.date, true)}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {STATUS_META[selectedDay.status].label}
                {!selectedDay.isRest && selectedDay.totalCount > 0 && (
                  <> · <span className="font-mono tabular-nums">{selectedDay.completedCount}/{selectedDay.totalCount} ({selectedDay.rate}%)</span></>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedDay.exception ? (
                <button
                  type="button"
                  onClick={() => onClearException(selectedDay.date)}
                  className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Retirer l’exception ({selectedDay.exception.type === 'rest' ? 'Repos' : 'Actif'})
                </button>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Motif (optionnel)"
                    maxLength={200}
                    value={exceptionReason}
                    onChange={(e) => setExceptionReason(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs w-40"
                  />
                  <button
                    type="button"
                    onClick={() => onSetException(selectedDay.date, 'rest', exceptionReason || 'Jour de repos exceptionnel')}
                    className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Coffee className="w-3.5 h-3.5" />
                    Définir repos
                  </button>
                  {selectedDay.isRest && (
                    <button
                      type="button"
                      onClick={() => onSetException(selectedDay.date, 'active', exceptionReason || 'Jour actif exceptionnel')}
                      className="min-h-[40px] px-3 rounded-xl bg-[#16A34A] text-white text-xs font-medium cursor-pointer"
                    >
                      Rendre actif
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {selectedDay.isRest ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {selectedDay.exception?.reason || 'Jour de repos habituel — non comptabilisé comme échec.'}
            </p>
          ) : selectedDay.tasks.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Aucune activité prévue pour cette journée.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {selectedDay.tasks.map((task) => (
                <li key={task.slotKey} className="flex items-center gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => onToggleSlot(selectedDay.date, task.slotKey)}
                    aria-label={`Basculer ${task.goalName} le ${selectedDay.date}`}
                    aria-pressed={task.completed}
                    className={`min-w-[42px] min-h-[42px] rounded-xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
                      task.completed
                        ? 'bg-[#16A34A] border-[#16A34A] text-white'
                        : 'border-neutral-300 dark:border-neutral-700 text-transparent hover:border-[#16A34A]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${task.completed ? 'line-through text-neutral-400' : ''}`}>
                      {task.goalName}
                    </p>
                    <p className="text-xs text-neutral-500 font-mono tabular-nums">
                      {task.startTime}–{task.endTime} · {task.category}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
