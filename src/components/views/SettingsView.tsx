import React, { useRef, useState } from 'react';
import {
  Bell,
  ChevronRight,
  Download,
  Moon,
  ShieldCheck,
  Sun,
  Target,
  Upload,
} from 'lucide-react';
import {
  DailyLog,
  DateException,
  Goal,
  JournalEntry,
  NavTab,
  NotificationRecord,
  ThemeMode,
  UserExportPayload,
  UserProfile,
} from '../../types';
import { buildCsvExport, buildJsonExport, validateImportPayload } from '../../utils/discipline';
import { PWAInstallButton } from '../PWAInstallButton';

interface SettingsViewProps {
  profile: UserProfile;
  goals: Goal[];
  logsByDate: Record<string, DailyLog>;
  journal: JournalEntry[];
  exceptionsByDate: Record<string, DateException>;
  notifications: NotificationRecord[];
  todayKey: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (tab: NavTab) => void;
  onRestoreBackup: (payload: UserExportPayload) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  goals,
  logsByDate,
  journal,
  exceptionsByDate,
  notifications,
  todayKey,
  theme,
  onToggleTheme,
  onNavigate,
  onRestoreBackup,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [restoring, setRestoring] = useState(false);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = buildCsvExport(profile, goals, logsByDate, exceptionsByDate, todayKey);
    downloadFile(csv, `60days-${todayKey}.csv`, 'text/csv;charset=utf-8;');
    setStatusMsg('Export CSV téléchargé.');
    setErrorMsg('');
  };

  const handleExportJson = () => {
    const payload = buildJsonExport(
      profile,
      goals,
      Object.values(logsByDate),
      journal,
      Object.values(exceptionsByDate),
      notifications
    );
    downloadFile(JSON.stringify(payload, null, 2), `60days-backup-${todayKey}.json`, 'application/json');
    setStatusMsg('Sauvegarde complète JSON téléchargée.');
    setErrorMsg('');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const checked = validateImportPayload(parsed);
      if (!checked.valid) {
        setErrorMsg(checked.error);
        return;
      }
      await onRestoreBackup(checked.data);
      setStatusMsg(`Données restaurées (${checked.data.goals.length} objectifs, ${checked.data.journal.length} entrées de journal).`);
    } catch {
      setErrorMsg('Impossible de lire ce fichier JSON.');
    } finally {
      setRestoring(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Main Shortcuts */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
        <button
          type="button"
          onClick={() => onNavigate('goals')}
          className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <Target className="w-5 h-5 text-[#16A34A] shrink-0" />
            <div>
              <p className="font-display font-bold text-base">Configurer mes objectifs</p>
              <p className="text-xs text-neutral-500">
                Créer vos objectifs, horaires multiples, jours de repos et durée du challenge.
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('notifications')}
          className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <Bell className="w-5 h-5 text-[#16A34A] shrink-0" />
            <div>
              <p className="font-display font-bold text-base">Mes notifications</p>
              <p className="text-xs text-neutral-500">
                Rappels internes PWA, sons et historique (sans WhatsApp ni Telegram).
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
        </button>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {theme === 'dark' ? (
              <Moon className="w-5 h-5 text-[#16A34A] shrink-0" />
            ) : (
              <Sun className="w-5 h-5 text-[#16A34A] shrink-0" />
            )}
            <div>
              <p className="font-display font-bold text-base">Apparence</p>
              <p className="text-xs text-neutral-500">
                Thème actuel : {theme === 'dark' ? 'Noir profond' : 'Blanc & Noir contrasté'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[40px] px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium cursor-pointer"
          >
            Basculer
          </button>
        </div>
      </section>

      {/* Lightweight PWA Install */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-base">Application installable ultra-légère</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Installez 60 DAYS sur Android, iPhone ou ordinateur. Sans librairie lourde : icônes optimisées (&lt; 12 Ko) et mise en cache hors-ligne.
          </p>
        </div>
        <PWAInstallButton variant="card" />
      </section>

      {/* Backup & Restore */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-base">Sauvegarde, exportation &amp; restauration</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Vos données sont synchronisées automatiquement sur tous vos appareils et ne sont jamais supprimées automatiquement.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exporter en CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[42px] px-4 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Sauvegarde JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={restoring}
            className="min-h-[42px] px-4 rounded-xl border border-[#16A34A] text-[#16A34A] text-xs font-medium inline-flex items-center gap-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {restoring ? 'Restauration...' : 'Restaurer un JSON'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {errorMsg && <p role="alert" className="text-xs text-red-600">{errorMsg}</p>}
        {statusMsg && <p role="status" className="text-xs text-[#16A34A] font-medium">{statusMsg}</p>}
      </section>

      {/* Isolation & Integrity note */}
      <section className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex items-start gap-3 text-xs text-neutral-600 dark:text-neutral-400">
        <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Toutes vos données (objectifs, horaires, logs, journal, exceptions et notifications) sont cloisonnées par identifiant utilisateur côté serveur. Aucun autre compte ne peut les consulter ni les modifier.
        </p>
      </section>
    </div>
  );
};
