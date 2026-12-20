import React from 'react';
import { ChallengeStats } from '../../utils/discipline';

interface StatsViewProps {
  stats: ChallengeStats;
}

export const StatsView: React.FC<StatsViewProps> = ({ stats }) => {
  const totalEvaluated = stats.successDays + stats.partialDays + stats.missedDays;
  const ringRadius = 56;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference - (stats.disciplineRate / 100) * circumference;

  const barColor = (status: string) => {
    if (status === 'success') return '#16A34A';
    if (status === 'partial') return '#F59E0B';
    if (status === 'missed') return '#DC2626';
    return '#71717A';
  };

  return (
    <div className="space-y-6">
      {/* Top Row: Ring + Day Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 flex items-center gap-6">
          <div className="relative w-32 h-32 shrink-0">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                className="text-neutral-100 dark:text-neutral-800"
                strokeWidth="12"
              />
              <circle
                cx="70"
                cy="70"
                r={ringRadius}
                fill="none"
                stroke="#16A34A"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold tabular-nums">{stats.disciplineRate}%</span>
              <span className="text-[11px] text-neutral-500">Discipline</span>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-neutral-500">Activités terminées</p>
              <p className="font-mono font-bold tabular-nums">{stats.completedTasks} / {stats.totalScheduledTasks}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Meilleure série</p>
              <p className="font-mono font-bold tabular-nums text-[#16A34A]">{stats.bestStreak} jours</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Repos (exclus des échecs)</p>
              <p className="font-mono font-bold tabular-nums">{stats.restDaysCount} jours</p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6">
          <h2 className="font-display font-bold text-base mb-4">Bilan des journées écoulées</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-neutral-500">Réussies (vert)</p>
              <p className="font-display text-2xl font-bold tabular-nums text-[#16A34A] mt-1">{stats.successDays}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Partielles (orange)</p>
              <p className="font-display text-2xl font-bold tabular-nums text-[#F59E0B] mt-1">{stats.partialDays}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Manquées (rouge)</p>
              <p className="font-display text-2xl font-bold tabular-nums text-[#DC2626] mt-1">{stats.missedDays}</p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Futures (gris)</p>
              <p className="font-display text-2xl font-bold tabular-nums text-neutral-500 mt-1">{stats.futureDaysCount}</p>
            </div>
          </div>

          {totalEvaluated > 0 && (
            <div className="h-3 rounded-full overflow-hidden flex mt-5 bg-neutral-100 dark:bg-neutral-800">
              <div className="bg-[#16A34A]" style={{ width: `${(stats.successDays / totalEvaluated) * 100}%` }} />
              <div className="bg-[#F59E0B]" style={{ width: `${(stats.partialDays / totalEvaluated) * 100}%` }} />
              <div className="bg-[#DC2626]" style={{ width: `${(stats.missedDays / totalEvaluated) * 100}%` }} />
            </div>
          )}
        </section>
      </div>

      {/* Weekly Chart */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6">
        <h2 className="font-display font-bold text-base mb-5">Régularité hebdomadaire (7 derniers jours)</h2>
        <div className="grid grid-cols-7 gap-3 items-end h-44">
          {stats.weeklySeries.map((d) => (
            <div key={d.date} className="flex flex-col items-center justify-end h-full gap-2">
              <span className="text-xs font-mono tabular-nums text-neutral-500">
                {d.status === 'rest' ? 'Repos' : `${d.completed}/${d.total}`}
              </span>
              <div className="w-full max-w-[44px] h-28 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-end overflow-hidden">
                <div
                  className="w-full rounded-lg transition-all"
                  style={{
                    height: `${d.status === 'rest' ? 30 : Math.max(d.rate, d.status === 'missed' ? 8 : 0)}%`,
                    backgroundColor: barColor(d.status),
                  }}
                />
              </div>
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Breakdown by Goal & Category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6">
          <h2 className="font-display font-bold text-base mb-4">Performance par objectif</h2>
          {stats.byGoal.length === 0 ? (
            <p className="text-sm text-neutral-500">Aucun objectif enregistré.</p>
          ) : (
            <div className="space-y-4">
              {stats.byGoal.map((g) => (
                <div key={g.goalId}>
                  <div className="flex items-center justify-between text-sm mb-1.5 gap-3">
                    <span className="font-medium truncate">{g.name}</span>
                    <span className="font-mono text-xs tabular-nums text-neutral-500 shrink-0">
                      {g.completed}/{g.total} · {g.rate}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${g.rate}%`,
                        backgroundColor: g.rate >= 80 ? '#16A34A' : g.rate >= 50 ? '#F59E0B' : '#DC2626',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6">
          <h2 className="font-display font-bold text-base mb-4">Performance par catégorie</h2>
          {stats.byCategory.length === 0 ? (
            <p className="text-sm text-neutral-500">Aucune donnée disponible.</p>
          ) : (
            <div className="space-y-4">
              {stats.byCategory.map((c) => (
                <div key={c.category}>
                  <div className="flex items-center justify-between text-sm mb-1.5 gap-3">
                    <span className="font-medium truncate">{c.category}</span>
                    <span className="font-mono text-xs tabular-nums text-neutral-500 shrink-0">
                      {c.completed}/{c.total} · {c.rate}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div className="h-full bg-[#0A0A0A] dark:bg-[#22C55E] rounded-full" style={{ width: `${c.rate}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
