import React, { useState } from 'react';
import { Lock, LogOut, MailCheck, ShieldCheck, User } from 'lucide-react';
import { UserProfile } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { getCommonTimezones } from '../../utils/notifications';
import { isPersonalAccountEmail } from '../../utils/discipline';

interface AccountViewProps {
  profile: UserProfile;
  onUpdateProfile: (patch: { displayName?: string; timezone?: string }) => Promise<void>;
  onLogout: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  profile,
  onUpdateProfile,
  onLogout,
}) => {
  const { user, changeDisplayName, changePassword, resendVerification } = useAuth();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [verifyMsg, setVerifyMsg] = useState('');

  const isPasswordProvider = Boolean(user?.providerData?.some((p) => p.providerId === 'password'));
  const timezones = getCommonTimezones();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    if (!displayName.trim()) {
      setProfileErr('Le nom ne peut pas être vide.');
      return;
    }
    try {
      await onUpdateProfile({ displayName: displayName.trim(), timezone });
      await changeDisplayName(displayName.trim());
      setProfileMsg('Informations personnelles mises à jour.');
    } catch (err) {
      setProfileErr((err as Error).message);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword.length < 6) {
      setPwdErr('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr('Les mots de passe ne correspondent pas.');
      return;
    }
    try {
      await changePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg('Mot de passe modifié avec succès.');
    } catch (err) {
      setPwdErr((err as Error).message);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Identity Overview */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-[#0A0A0A] text-[#22C55E] font-display font-bold text-xl flex items-center justify-center shrink-0">
            {(profile.displayName || profile.email || '60').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-xl truncate">{profile.displayName}</h2>
            <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 truncate">{profile.email}</p>
            <p className="text-xs text-[#16A34A] inline-flex items-center gap-1 mt-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isPersonalAccountEmail(profile.email)
                ? 'Compte personnel principal préservé'
                : 'Espace personnel strictement isolé'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[42px] px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </button>
      </section>

      {/* Email Verification Notice if needed */}
      {user && !user.emailVerified && (
        <section className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <p>Votre adresse e-mail n’est pas encore vérifiée. Pensez à confirmer le lien reçu dans votre boîte mail.</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await resendVerification();
              setVerifyMsg('E-mail de vérification renvoyé.');
            }}
            className="min-h-[36px] px-3 rounded-lg bg-amber-600 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            {verifyMsg || 'Renvoyer le lien'}
          </button>
        </section>
      )}

      {/* Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
      >
        <h3 className="font-display font-bold text-base flex items-center gap-2">
          <User className="w-4 h-4 text-[#16A34A]" />
          Informations personnelles
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="acc-name" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Nom complet
            </label>
            <input
              id="acc-name"
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
            />
          </div>
          <div>
            <label htmlFor="acc-tz" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Fuseau horaire (rappels &amp; calendrier)
            </label>
            <select
              id="acc-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
            >
              {timezones.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
        </div>

        {profileErr && <p role="alert" className="text-xs text-red-600">{profileErr}</p>}
        {profileMsg && <p role="status" className="text-xs text-[#16A34A] font-medium">{profileMsg}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-sm font-medium cursor-pointer"
          >
            Enregistrer
          </button>
        </div>
      </form>

      {/* Password Form */}
      <section className="bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#16A34A]" />
          Sécurité &amp; mot de passe
        </h3>

        {isPasswordProvider ? (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="acc-pwd1" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                  Nouveau mot de passe
                </label>
                <input
                  id="acc-pwd1"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="6 caractères minimum"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                />
              </div>
              <div>
                <label htmlFor="acc-pwd2" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                  Confirmer le mot de passe
                </label>
                <input
                  id="acc-pwd2"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                />
              </div>
            </div>
            {pwdErr && <p role="alert" className="text-xs text-red-600">{pwdErr}</p>}
            {pwdMsg && <p role="status" className="text-xs text-[#16A34A] font-medium">{pwdMsg}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-sm font-medium cursor-pointer"
              >
                Mettre à jour le mot de passe
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Ce compte utilise l’authentification sécurisée Google. Le mot de passe est géré directement depuis votre compte Google.
          </p>
        )}
      </section>
    </div>
  );
};
