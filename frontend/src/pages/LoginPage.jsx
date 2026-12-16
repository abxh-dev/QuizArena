import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { login } from '../api/auth';
import { USE_MOCK } from '../api/client';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';
import { getErrorMessage } from '../utils/errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getHomeForRole(role) {
  return role === 'ENSEIGNANT' ? '/teacher/quizzes' : '/quizzes';
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const setAuth = useAuthStore((state) => state.setAuth);
  const sessionMessage = useAuthStore((state) => state.sessionMessage);
  const clearSessionMessage = useAuthStore((state) => state.clearSessionMessage);

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [loading, setLoading] = useState(false);

  const registeredSuccess = Boolean(location.state?.registered);

  useEffect(() => {
    return () => {
      clearSessionMessage();
    };
  }, [clearSessionMessage]);

  if (token && user) {
    return <Navigate to={getHomeForRole(user.role)} replace />;
  }

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = "L'adresse e-mail est requise.";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Veuillez saisir une adresse e-mail valide.';
    }
    if (!password) {
      errors.password = 'Le mot de passe est requis.';
    } else if (password.length < 8) {
      errors.password = 'Le mot de passe doit contenir au moins 8 caractères.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError(null);
    clearSessionMessage();

    if (!validate()) return;

    setLoading(true);
    try {
      const data = await login({ email: email.trim(), password });
      setAuth({ token: data.access_token, user: data.user });
      navigate(getHomeForRole(data.user?.role), { replace: true });
    } catch (err) {
      setApiError(getErrorMessage(err, 'Impossible de vous connecter.'));
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setApiError(null);
  };

  return (
    <PageContainer className="flex items-center justify-center py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 text-amber-300 shadow-sm">
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Connexion à QuizArena
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Accédez à vos évaluations chronométrées
          </p>
        </div>

        <Card>
          <div className="space-y-4">
            {registeredSuccess && (
              <Alert variant="success">
                Compte créé avec succès ! Vous pouvez maintenant vous connecter.
              </Alert>
            )}

            {sessionMessage && (
              <Alert variant="warning" onClose={clearSessionMessage}>
                {sessionMessage}
              </Alert>
            )}

            {apiError && (
              <Alert variant="error" onClose={() => setApiError(null)}>
                {apiError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Adresse e-mail"
                type="email"
                autoComplete="email"
                placeholder="nom@universite.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />

              <Input
                label="Mot de passe"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                required
              />

              <Button type="submit" loading={loading} className="w-full" size="lg">
                Se connecter
              </Button>
            </form>

            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
              Pas encore de compte ?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                Créer un compte
              </Link>
            </p>
          </div>
        </Card>

        {USE_MOCK && (
          <Card
            padding="p-4"
            className="border-indigo-200 bg-indigo-50/50 dark:border-indigo-900 dark:bg-indigo-950/30"
          >
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              Mode Mock activé — Comptes de test
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('prof@quizarena.fr', 'password123')}
                className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-left text-xs transition-colors duration-150 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <span className="block font-semibold text-indigo-700 dark:text-indigo-300">
                  Enseignant
                </span>
                <span className="text-slate-600 dark:text-slate-400">prof@quizarena.fr</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('etudiant@quizarena.fr', 'password123')}
                className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-left text-xs transition-colors duration-150 hover:bg-amber-50 dark:border-amber-800 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <span className="block font-semibold text-amber-700 dark:text-amber-300">
                  Étudiant
                </span>
                <span className="text-slate-600 dark:text-slate-400">etudiant@quizarena.fr</span>
              </button>
            </div>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
