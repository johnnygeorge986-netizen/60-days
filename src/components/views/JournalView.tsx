import React, { useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { JournalEntry } from '../../types';
import { formatDateFr, generateId } from '../../utils/discipline';

interface JournalViewProps {
  entries: JournalEntry[];
  todayKey: string;
  onSaveEntry: (entry: Omit<JournalEntry, 'ownerId' | 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

const MOOD_LABELS: Record<number, string> = {
  1: 'Difficile',
  2: 'Tendu',
  3: 'Correct',
  4: 'Solide',
  5: 'Excellent',
};

export const JournalView: React.FC<JournalViewProps> = ({
  entries,
  todayKey,
  onSaveEntry,
  onDeleteEntry,
}) => {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<{
    isNew: boolean;
    id: string;
    date: string;
    title: string;
    mood: number;
    wins: string;
    lessons: string;
    content: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filtered = entries.filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      e.title.toLowerCase().includes(q) ||
      e.content.toLowerCase().includes(q) ||
      e.wins.toLowerCase().includes(q) ||
      e.lessons.toLowerCase().includes(q) ||
      e.date.includes(q)
    );
  });

  const openNew = () => {
    setError('');
    setEditing({
      isNew: true,
      id: generateId('jrnl'),
      date: todayKey,
      title: '',
      mood: 4,
      wins: '',
      lessons: '',
      content: '',
    });
  };

  const openEdit = (entry: JournalEntry) => {
    setError('');
    setEditing({
      isNew: false,
      id: entry.id,
      date: entry.date,
      title: entry.title,
      mood: entry.mood,
      wins: entry.wins,
      lessons: entry.lessons,
      content: entry.content,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      setError('Veuillez donner un titre à cette entrée.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSaveEntry(
        {
          id: editing.id,
          date: editing.date,
          title: editing.title,
          mood: editing.mood,
          wins: editing.wins,
          lessons: editing.lessons,
          content: editing.content,
        },
        editing.isNew
      );
      setEditing(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher dans mon journal..."
            aria-label="Rechercher dans mon journal"
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111214] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          />
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-sm font-medium cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Nouvelle entrée
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">
              {editing.isNew ? 'Nouvelle entrée de journal' : 'Modifier l’entrée'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Fermer l’éditeur"
              className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="jrnl-title" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Titre
              </label>
              <input
                id="jrnl-title"
                type="text"
                maxLength={120}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="Ex. Bilan d’une journée disciplinée"
                className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />
            </div>
            <div>
              <label htmlFor="jrnl-date" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Date
              </label>
              <input
                id="jrnl-date"
                type="date"
                value={editing.date}
                onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
              État d’esprit / Discipline ressentie
            </span>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setEditing({ ...editing, mood: m })}
                  className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium transition cursor-pointer ${
                    editing.mood === m
                      ? 'bg-[#16A34A] border-[#16A34A] text-white'
                      : 'border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  {m}/5 · {MOOD_LABELS[m]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="jrnl-wins" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Victoires du jour
              </label>
              <textarea
                id="jrnl-wins"
                rows={2}
                maxLength={600}
                value={editing.wins}
                onChange={(e) => setEditing({ ...editing, wins: e.target.value })}
                placeholder="Ce que j’ai accompli avec rigueur..."
                className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />
            </div>
            <div>
              <label htmlFor="jrnl-lessons" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Leçons &amp; axes d’amélioration
              </label>
              <textarea
                id="jrnl-lessons"
                rows={2}
                maxLength={600}
                value={editing.lessons}
                onChange={(e) => setEditing({ ...editing, lessons: e.target.value })}
                placeholder="Ce que je peux améliorer demain..."
                className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="jrnl-content" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Réflexion libre
            </label>
            <textarea
              id="jrnl-content"
              rows={4}
              maxLength={3000}
              value={editing.content}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              placeholder="Notez vos pensées, votre ressenti trading/sport/études..."
              className="w-full p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {error}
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
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-10 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {entries.length === 0
              ? 'Votre journal personnel est vide. Documentez vos victoires et vos apprentissages.'
              : 'Aucune entrée ne correspond à votre recherche.'}
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                    {formatDateFr(entry.date, true)} · {entry.mood}/5 ({MOOD_LABELS[entry.mood] || 'Correct'})
                  </p>
                  <h3 className="font-display font-bold text-lg text-neutral-950 dark:text-white mt-0.5">
                    {entry.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    aria-label={`Modifier "${entry.title}"`}
                    className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`Supprimer "${entry.title}"`}
                    className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {(entry.wins || entry.lessons) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 text-sm">
                  {entry.wins && (
                    <div>
                      <p className="text-xs font-medium text-[#16A34A] mb-1">Victoires</p>
                      <p className="text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">{entry.wins}</p>
                    </div>
                  )}
                  {entry.lessons && (
                    <div>
                      <p className="text-xs font-medium text-neutral-500 mb-1">Leçons</p>
                      <p className="text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">{entry.lessons}</p>
                    </div>
                  )}
                </div>
              )}

              {entry.content && (
                <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed whitespace-pre-wrap">
                  {entry.content}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
