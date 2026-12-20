import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';

export const AuthScreen: React.FC = () => {
  const { signInWithGoogle, signInEmail, registerEmail, sendResetEmail } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!email.trim()) {
      setError('Veuillez saisir votre adresse e-mail.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await sendResetEmail(email);
        setNotice('Si un compte correspond à cet e-mail, un lien de réinitialisation a été envoyé.');
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    if (mode === 'register') {
      if (!displayName.trim()) {
        setError('Veuillez saisir votre nom ou prénom.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Les mots de passe ne correspondent pas.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await signInEmail(email, password);
      } else {
        await registerEmail(displayName, email, password);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const previewTiles = [
    'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-[#F59E0B]', 'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-neutral-700',
    'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-neutral-700',
    'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-[#F59E0B]', 'bg-[#16A34A]', 'bg-[#16A34A]', 'bg-neutral-800', 'bg-neutral-800',
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F7F6] dark:bg-[#09090B]">
      {/* Left obsidian showcase panel (below form on mobile so login is instant) */}
      <section className="order-2 lg:order-1 lg:col-span-6 bg-[#0A0A0A] text-white px-6 py-8 lg:px-14 lg:py-14 flex flex-col justify-between border-t lg:border-t-0 lg:border-r border-neutral-800">
        <div className="hidden lg:flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="60 DAYS" className="w-9 h-9 rounded-lg" />
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              60 DAYS
            </span>
          </div>
          <PWAInstallButton />
        </div>

        <div className="my-4 lg:my-0 max-w-lg">
          <p className="text-xs font-medium tracking-wide text-[#22C55E] mb-3">
            Discipline &amp; Performance
          </p>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.08] tracking-tight text-balance mb-4">
            Chaque journée compte. Chaque compte reste privé.
          </h1>
          <p className="text-[15px] leading-relaxed text-neutral-400 mb-6 lg:mb-8">
            Pilotez vos objectifs quotidiens, vos horaires précis, votre calendrier, votre journal et vos rappels internes PWA dans un espace strictement personnel et synchronisé entre tous vos appareils.
          </p>

          {/* Compact realistic schedule + matrix preview */}
          <div className="border border-neutral-800 rounded-2xl p-5 bg-[#111214]">
            <div className="flex items-center justify-between gap-3 text-xs text-neutral-400 mb-4 pb-3 border-b border-neutral-800">
              <span className="font-medium text-neutral-200 whitespace-nowrap">Programme structuré</span>
              <span className="font-mono tabular-nums whitespace-nowrap">5 objectifs · Rappels</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2.5 gap-x-4 text-xs font-mono tabular-nums mb-5">
              <div><span className="text-[#22C55E]">05:30</span> <span className="text-neutral-300 font-sans">Réveil</span></div>
              <div><span className="text-[#22C55E]">06:00</span> <span className="text-neutral-300 font-sans">Sport</span></div>
              <div><span className="text-[#22C55E]">08:00</span> <span className="text-neutral-300 font-sans">Trading AM</span></div>
              <div><span className="text-[#22C55E]">13:00</span> <span className="text-neutral-300 font-sans">Trading PM</span></div>
              <div><span className="text-[#22C55E]">19:00</span> <span className="text-neutral-300 font-sans">Lecture</span></div>
              <div><span className="text-[#22C55E]">20:45</span> <span className="text-neutral-300 font-sans">Formation</span></div>
            </div>
            <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
              {previewTiles.map((cls, i) => (
                <div key={i} className={`h-3.5 rounded-xs ${cls}`} />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-neutral-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
            Données isolées par compte
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
            Sans WhatsApp ni Telegram
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
            PWA légère installable
          </span>
        </div>
      </section>

      {/* Right auth form panel (first on mobile) */}
      <section className="order-1 lg:order-2 lg:col-span-6 flex flex-col items-center justify-center p-5 sm:p-10 lg:p-14">
        <div className="w-full max-w-md flex lg:hidden items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <img src="/icon.svg" alt="60 DAYS" className="w-8 h-8 rounded-lg" />
            <span className="font-display font-bold text-lg tracking-tight text-neutral-950 dark:text-white">
              60 DAYS
            </span>
          </div>
          <PWAInstallButton />
        </div>
        <div className="w-full max-w-md bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-neutral-950 dark:text-white tracking-tight">
              {mode === 'login' && 'Connexion'}
              {mode === 'register' && 'Créer un compte'}
              {mode === 'reset' && 'Mot de passe oublié'}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              {mode === 'login' && 'Accédez à votre espace personnel 60 DAYS.'}
              {mode === 'register' && 'Configurez votre propre programme indépendant.'}
              {mode === 'reset' && 'Recevez un lien sécurisé par e-mail.'}
            </p>
          </div>

          {mode !== 'reset' && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 mb-6" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#1C1D20] text-neutral-950 dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => { setMode('register'); setError(''); setNotice(''); }}
                className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#1C1D20] text-neutral-950 dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                Inscription
              </button>
            </div>
          )}

          {mode !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="w-full min-h-[44px] flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white text-sm font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 transition cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                Continuer avec Google
              </button>

              <div className="flex items-center gap-3 my-5">
                <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                <span className="text-xs text-neutral-500">ou par e-mail</span>
                <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Nom complet
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ex. Alexandre Martin"
                    className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Mot de passe
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('reset'); setError(''); setNotice(''); }}
                      className="text-xs text-[#16A34A] hover:underline cursor-pointer"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6 caractères minimum"
                    className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-confirm" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Confirmer le mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Répétez le mot de passe"
                    className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                </div>
              </div>
            )}

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            {notice && (
              <div role="status" className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-sm font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Chargement...'
                : mode === 'login'
                ? 'Se connecter'
                : mode === 'register'
                ? 'Créer mon compte'
                : 'Envoyer le lien'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                className="w-full text-xs text-neutral-600 dark:text-neutral-400 hover:underline py-2 cursor-pointer"
              >
                Retour à la connexion
              </button>
            )}
          </form>

          <p className="mt-6 text-[12px] leading-relaxed text-neutral-500 text-center">
            Aucun mot de passe n’est stocké en clair. Le compte personnel existant conserve automatiquement ses 5 objectifs et son calendrier.
          </p>
        </div>
      </section>
    </div>
  );
};
