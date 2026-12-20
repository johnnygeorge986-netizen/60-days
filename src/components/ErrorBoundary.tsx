import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.includes('Missing or insufficient permissions')) {
        friendly = "Accès refusé à cette ressource. Vérifiez que vous êtes bien connecté à votre propre compte.";
      } else if (friendly.includes('Quota exceeded')) {
        friendly = "Le quota quotidien de la base de données est temporairement atteint. Il sera réinitialisé demain.";
      } else if (friendly.length > 220) {
        friendly = 'Une erreur technique empêche l’affichage de cette page.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F6] dark:bg-[#09090B] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#111214] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center text-red-600 mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-semibold text-neutral-950 dark:text-white mb-2">
              Interruption temporaire
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A0A0A] dark:bg-[#16A34A] text-white text-sm font-medium hover:opacity-90 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Recharger l’application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
