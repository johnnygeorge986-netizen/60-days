import React, { useState } from 'react';
import { Bell, BellOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { GOAL_CATEGORIES, Goal, ScheduleSlot, UserProfile } from '../../types';
import { computeEndDate, generateId, WEEKDAY_LABELS_SHORT } from '../../utils/discipline';

interface GoalsConfigViewProps {
  profile: UserProfile;
  goals: Goal[];
  focusGoalId?: string | null;
  onSaveGoal: (goal: Omit<Goal, 'ownerId' | 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onToggleGoalActive: (goal: Goal) => Promise<void>;
  onUpdateChallengeConfig: (config: {
    challengeDuration: number;
    challengeStartDate: string;
    challengeEndDate: string;
    restDays: number[];
  }) => Promise<void>;
}

const DURATION_PRESETS = [7, 30, 60, 90];

export const GoalsConfigView: React.FC<GoalsConfigViewProps> = ({
  profile,
  goals,
  focusGoalId,
  onSaveGoal,
  onDeleteGoal,
  onToggleGoalActive,
  onUpdateChallengeConfig,
}) => {
  const [duration, setDuration] = useState(profile.challengeDuration);
  const [startDate, setStartDate] = useState(profile.challengeStartDate);
  const [customDuration, setCustomDuration] = useState(String(profile.challengeDuration));
  const [restDays, setRestDays] = useState<number[]>(profile.restDays);
  const [configSaved, setConfigSaved] = useState(false);

  const [editing, setEditing] = useState<{
    isNew: boolean;
    id: string;
    name: string;
    description: string;
    category: string;
    startDate: string;
    endDate: string;
    active: boolean;
    order: number;
    schedules: ScheduleSlot[];
  } | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    setDuration(profile.challengeDuration);
    setCustomDuration(String(profile.challengeDuration));
    setStartDate(profile.challengeStartDate);
    setRestDays(profile.restDays);
  }, [profile]);

  React.useEffect(() => {
    if (focusGoalId) {
      const target = goals.find((g) => g.id === focusGoalId);
      if (target) {
        setEditing({
          isNew: false,
          id: target.id,
          name: target.name,
          description: target.description,
          category: target.category,
          startDate: target.startDate,
          endDate: target.endDate,
          active: target.active,
          order: target.order,
          schedules: target.schedules.map((s) => ({ ...s, days: [...s.days] })),
        });
      }
    }
  }, [focusGoalId, goals]);

  const toggleRestDay = (day: number) => {
    setRestDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSaveChallenge = async () => {
    const safeDur = Math.max(1, Math.min(365, Math.round(Number(customDuration) || duration)));
    const endDate = computeEndDate(startDate, safeDur);
    await onUpdateChallengeConfig({
      challengeDuration: safeDur,
      challengeStartDate: startDate,
      challengeEndDate: endDate,
      restDays,
    });
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  };

  const openNewGoal = () => {
    setFormError('');
    setEditing({
      isNew: true,
      id: generateId('goal'),
      name: '',
      description: '',
      category: GOAL_CATEGORIES[0],
      startDate: profile.challengeStartDate,
      endDate: profile.challengeEndDate,
      active: true,
      order: goals.length,
      schedules: [
        {
          id: generateId('slot'),
          startTime: '08:00',
          endTime: '08:30',
          days: [1, 2, 3, 4, 5],
          leadMinutes: profile.defaultLeadMinutes,
          reminderEnabled: true,
        },
      ],
    });
  };

  const openEditGoal = (g: Goal) => {
    setFormError('');
    setEditing({
      isNew: false,
      id: g.id,
      name: g.name,
      description: g.description,
      category: g.category,
      startDate: g.startDate,
      endDate: g.endDate,
      active: g.active,
      order: g.order,
      schedules: g.schedules.map((s) => ({ ...s, days: [...s.days] })),
    });
  };

  const addScheduleSlot = () => {
    if (!editing || editing.schedules.length >= 7) return;
    setEditing({
      ...editing,
      schedules: [
        ...editing.schedules,
        {
          id: generateId('slot'),
          startTime: '18:00',
          endTime: '18:30',
          days: [1, 2, 3, 4, 5],
          leadMinutes: profile.defaultLeadMinutes,
          reminderEnabled: true,
        },
      ],
    });
  };

  const updateSlot = (slotIdx: number, patch: Partial<ScheduleSlot>) => {
    if (!editing) return;
    const next = editing.schedules.map((s, i) => (i === slotIdx ? { ...s, ...patch } : s));
    setEditing({ ...editing, schedules: next });
  };

  const toggleSlotDay = (slotIdx: number, day: number) => {
    if (!editing) return;
    const current = editing.schedules[slotIdx].days;
    const nextDays = current.includes(day)
      ? current.filter((d) => d !== day)
      : [...current, day].sort((a, b) => a - b);
    updateSlot(slotIdx, { days: nextDays });
  };

  const removeSlot = (slotIdx: number) => {
    if (!editing || editing.schedules.length <= 1) return;
    setEditing({
      ...editing,
      schedules: editing.schedules.filter((_, i) => i !== slotIdx),
    });
  };

  const handleSubmitGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim()) {
      setFormError('Veuillez saisir un nom pour cet objectif.');
      return;
    }
    if (editing.endDate < editing.startDate) {
      setFormError('La date de fin doit être postérieure ou égale à la date de début.');
      return;
    }
    if (editing.schedules.some((s) => s.days.length === 0)) {
      setFormError('Sélectionnez au moins un jour de répétition par horaire.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await onSaveGoal(
        {
          id: editing.id,
          name: editing.name,
          description: editing.description,
          category: editing.category,
          startDate: editing.startDate,
          endDate: editing.endDate,
          active: editing.active,
          order: editing.order,
          schedules: editing.schedules,
        },
        editing.isNew
      );
      setEditing(null);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Challenge Duration & Rest Days */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display font-bold text-lg">Durée du challenge &amp; jours de repos</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Le calendrier personnel est généré automatiquement. Les jours de repos ne sont jamais comptabilisés comme des échecs.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <span className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
              Durée du challenge
            </span>
            <div className="flex flex-wrap gap-2 mb-3">
              {DURATION_PRESETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDuration(d);
                    setCustomDuration(String(d));
                  }}
                  className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium cursor-pointer transition ${
                    Number(customDuration) === d
                      ? 'bg-[#0A0A0A] dark:bg-[#16A34A] border-[#0A0A0A] dark:border-[#16A34A] text-white'
                      : 'border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  {d} jours
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cfg-start" className="block text-xs text-neutral-500 mb-1">Date de début</label>
                <input
                  id="cfg-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="cfg-dur" className="block text-xs text-neutral-500 mb-1">Durée personnalisée (j)</label>
                <input
                  id="cfg-dur"
                  type="number"
                  min={1}
                  max={365}
                  value={customDuration}
                  onChange={(e) => setCustomDuration(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
              Jours de repos hebdomadaires
            </span>
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_LABELS_SHORT.map((label, idx) => {
                const isRest = restDays.includes(idx);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleRestDay(idx)}
                    aria-pressed={isRest}
                    className={`min-h-[42px] min-w-[52px] px-3 rounded-xl border text-xs font-medium transition cursor-pointer ${
                      isRest
                        ? 'bg-neutral-900 dark:bg-neutral-200 text-white dark:text-neutral-950 border-neutral-900 dark:border-neutral-200'
                        : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-neutral-500 mt-3 font-mono tabular-nums">
              Fin calculée : {computeEndDate(startDate, Number(customDuration) || duration)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {configSaved && <span className="text-xs text-[#16A34A] font-medium">Calendrier mis à jour</span>}
          <button
            type="button"
            onClick={handleSaveChallenge}
            className="min-h-[42px] px-5 rounded-xl bg-[#16A34A] text-white text-sm font-medium hover:bg-[#15803D] transition cursor-pointer"
          >
            Enregistrer le programme
          </button>
        </div>
      </section>

      {/* Goals header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg">Mes objectifs ({goals.length})</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Ajoutez plusieurs horaires par objectif avec rappel interne automatique.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewGoal}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouvel objectif
        </button>
      </div>

      {/* Goal Editor Form */}
      {editing && (
        <form
          onSubmit={handleSubmitGoal}
          className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base">
              {editing.isNew ? 'Créer un objectif' : 'Modifier l’objectif'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Fermer le formulaire"
              className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-name" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Nom de l’objectif
              </label>
              <input
                id="goal-name"
                type="text"
                maxLength={100}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="Ex. Lecture, Sport, Trading..."
                className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />
            </div>
            <div>
              <label htmlFor="goal-cat" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Catégorie
              </label>
              <select
                id="goal-cat"
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="goal-desc" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Description
            </label>
            <textarea
              id="goal-desc"
              rows={2}
              maxLength={400}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Décrivez précisément l’engagement quotidien..."
              className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-start" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Date de début
              </label>
              <input
                id="goal-start"
                type="date"
                value={editing.startDate}
                onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="goal-end" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Date de fin
              </label>
              <input
                id="goal-end"
                type="date"
                value={editing.endDate}
                onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Multiple Schedule Slots */}
          <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Horaires &amp; répétitions ({editing.schedules.length}/7)
              </span>
              {editing.schedules.length < 7 && (
                <button
                  type="button"
                  onClick={addScheduleSlot}
                  className="text-xs font-medium text-[#16A34A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter un horaire
                </button>
              )}
            </div>

            {editing.schedules.map((slot, idx) => (
              <div
                key={slot.id}
                className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">Début</label>
                    <input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => updateSlot(idx, { startTime: e.target.value })}
                      className="min-h-[40px] px-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111214] text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">Fin</label>
                    <input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => updateSlot(idx, { endTime: e.target.value })}
                      className="min-h-[40px] px-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111214] text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-500 mb-1">Rappel avant (min)</label>
                    <select
                      value={slot.leadMinutes}
                      onChange={(e) => updateSlot(idx, { leadMinutes: Number(e.target.value) })}
                      className="min-h-[40px] px-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111214] text-xs"
                    >
                      <option value={0}>À l’heure pile</option>
                      <option value={5}>5 min avant</option>
                      <option value={10}>10 min avant</option>
                      <option value={15}>15 min avant</option>
                      <option value={30}>30 min avant</option>
                    </select>
                  </div>
                  <div className="flex items-end gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => updateSlot(idx, { reminderEnabled: !slot.reminderEnabled })}
                      className={`min-h-[40px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                        slot.reminderEnabled
                          ? 'border-[#16A34A] text-[#16A34A] bg-emerald-50 dark:bg-emerald-950/30'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-500'
                      }`}
                    >
                      {slot.reminderEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                      Rappel
                    </button>
                    {editing.schedules.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        aria-label="Supprimer cet horaire"
                        className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_LABELS_SHORT.map((lbl, dIdx) => {
                    const active = slot.days.includes(dIdx);
                    return (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => toggleSlotDay(idx, dIdx)}
                        aria-pressed={active}
                        className={`min-h-[36px] min-w-[44px] px-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-white dark:bg-[#111214] border border-neutral-300 dark:border-neutral-700 text-neutral-500'
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {formError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[42px] px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-xl bg-[#16A34A] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Sauvegarde...' : 'Enregistrer l’objectif'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Goals List */}
      {goals.length === 0 ? (
        <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-10 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
            Aucun objectif configuré pour le moment. Cliquez sur « Nouvel objectif » pour créer votre programme personnel.
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {goals.map((g) => (
            <article
              key={g.id}
              className={`bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 transition ${
                g.active ? '' : 'opacity-60'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>{g.category}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{g.startDate} → {g.endDate}</span>
                    <span>·</span>
                    <span>{g.active ? 'Actif' : 'En pause'}</span>
                  </div>
                  <h3 className="font-display font-bold text-lg mt-0.5">{g.name}</h3>
                  {g.description && (
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">{g.description}</p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                    {g.schedules.map((s) => (
                      <span key={s.id} className="inline-flex items-center gap-1.5">
                        <span className="text-[#16A34A] font-semibold">{s.startTime}–{s.endTime}</span>
                        <span className="font-sans text-neutral-500">
                          ({s.days.map((d) => WEEKDAY_LABELS_SHORT[d]).join(', ')})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleGoalActive(g)}
                    className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    {g.active ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditGoal(g)}
                    aria-label={`Modifier "${g.name}"`}
                    className="min-w-[40px] min-h-[40px] rounded-xl border border-neutral-300 dark:border-neutral-700 flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteGoal(g.id)}
                    aria-label={`Supprimer "${g.name}"`}
                    className="min-w-[40px] min-h-[40px] rounded-xl border border-red-200 dark:border-red-900 text-red-600 flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
