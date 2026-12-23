import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSeo } from '../../hooks/useSeo';

type AuthView = 'login' | 'forgot' | 'reset';

export function AdminLoginPage() {
  const { status, login, setupFirstAdmin, requestPasswordReset, confirmPasswordReset } = useAuth();
  const [view, setView] = useState<AuthView>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useSeo({
    title: 'ISHAN Admin — Connexion sécurisée',
    description: 'Espace d’administration sécurisé de FERME ISHAN.',
  });

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setBusy(true);
    try {
      await setupFirstAdmin(email.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Impossible de créer le compte.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Identifiants incorrects.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const msg = await requestPasswordReset(email.trim());
      setInfo(msg);
      if (status.mode === 'local') {
        setView('reset');
      }
    } catch (err: any) {
      setError(err.message || 'Demande impossible.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (password.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setBusy(true);
    try {
      const msg = await confirmPasswordReset(email.trim(), resetCode.trim(), password);
      setInfo(msg);
      setPassword('');
      setResetCode('');
      setView('login');
    } catch (err: any) {
      setError(err.message || 'Réinitialisation impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-8 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A554E] hover:text-[#143D2B] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour à la boutique
          </Link>
          <p className="font-display text-2xl font-semibold text-[#143D2B] tracking-tight">
            FERME ISHAN
          </p>
          <p className="text-xs text-[#68736C] mt-1">ISHAN Admin · Espace de gestion sécurisé</p>
        </div>

        <div className="bg-white border border-[#E2E6DF] rounded-xl p-6 sm:p-8 shadow-xs">
          {status.needsSetup ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <div className="flex items-start gap-3 mb-2">
                <ShieldCheck className="w-5 h-5 text-[#143D2B] shrink-0 mt-0.5" />
                <div>
                  <h1 className="font-display text-xl font-semibold text-[#141A16]">
                    Première configuration
                  </h1>
                  <p className="text-xs text-[#4A554E] mt-1 leading-relaxed">
                    Aucun administrateur n’est encore enregistré. Créez votre accès propriétaire. Ce
                    formulaire se verrouillera automatiquement après validation.
                  </p>
                </div>
              </div>

              {error && (
                <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-3.5 py-2.5 text-xs">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="setup-email" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Adresse e-mail administrateur
                </label>
                <input
                  id="setup-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@ferme-ishan.ne"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <div>
                <label htmlFor="setup-pass" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Mot de passe (8 caractères minimum)
                </label>
                <input
                  id="setup-pass"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <div>
                <label htmlFor="setup-pass2" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Confirmer le mot de passe
                </label>
                <input
                  id="setup-pass2"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60 transition-colors"
              >
                {busy ? 'Création en cours...' : 'Créer le compte administrateur'}
              </button>
            </form>
          ) : view === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="flex items-center gap-2.5 mb-2">
                <Lock className="w-5 h-5 text-[#143D2B]" />
                <h1 className="font-display text-xl font-semibold text-[#141A16]">Connexion</h1>
              </div>

              {error && (
                <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-3.5 py-2.5 text-xs">
                  {error}
                </div>
              )}
              {info && (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] rounded-lg px-3.5 py-2.5 text-xs">
                  {info}
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Adresse e-mail
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-pass" className="text-xs font-medium text-[#4A554E]">
                    Mot de passe
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfo(null);
                      setView('forgot');
                    }}
                    className="text-xs text-[#143D2B] hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <input
                  id="login-pass"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60 transition-colors"
              >
                {busy ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>
          ) : view === 'forgot' ? (
            <form onSubmit={handleForgot} className="space-y-4">
              <div className="flex items-center gap-2.5 mb-2">
                <KeyRound className="w-5 h-5 text-[#143D2B]" />
                <h1 className="font-display text-xl font-semibold text-[#141A16]">
                  Mot de passe oublié
                </h1>
              </div>
              <p className="text-xs text-[#4A554E] leading-relaxed">
                {status.mode === 'supabase'
                  ? 'Saisissez votre adresse e-mail pour recevoir un lien sécurisé de réinitialisation.'
                  : 'Saisissez votre adresse e-mail pour générer un code de réinitialisation sécurisé dans les journaux du serveur.'}
              </p>

              {error && (
                <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-3.5 py-2.5 text-xs">
                  {error}
                </div>
              )}
              {info && (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] rounded-lg px-3.5 py-2.5 text-xs">
                  {info}
                </div>
              )}

              <div>
                <label htmlFor="forgot-email" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Adresse e-mail
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60"
              >
                {busy ? 'Envoi...' : 'Demander la réinitialisation'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfo(null);
                  setView('login');
                }}
                className="w-full text-xs text-[#4A554E] hover:text-[#141A16] py-1"
              >
                Retour à la connexion
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <h1 className="font-display text-xl font-semibold text-[#141A16]">
                Réinitialiser le mot de passe
              </h1>
              {info && (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] rounded-lg px-3.5 py-2.5 text-xs">
                  {info}
                </div>
              )}
              {error && (
                <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-3.5 py-2.5 text-xs">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reset-code" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Code de réinitialisation
                </label>
                <input
                  id="reset-code"
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm font-mono uppercase focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <div>
                <label htmlFor="reset-pass" className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Nouveau mot de passe (8 caractères min.)
                </label>
                <input
                  id="reset-pass"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6DF] text-sm focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-lg bg-[#143D2B] text-white text-sm font-semibold hover:bg-[#103122] disabled:opacity-60"
              >
                {busy ? 'Mise à jour...' : 'Valider le nouveau mot de passe'}
              </button>

              <button
                type="button"
                onClick={() => setView('login')}
                className="w-full text-xs text-[#4A554E] hover:text-[#141A16] py-1"
              >
                Retour à la connexion
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
