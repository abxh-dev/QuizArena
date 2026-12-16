import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';
import { getErrorMessage } from '../utils/errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const navigate = useNavigate();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('ETUDIANT');
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (token && user) {
    return <Navigate to={user.role === 'ENSEIGNANT' ? '/teacher/quizzes' : '/quizzes'} replace />;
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
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Les deux mots de passe ne correspondent pas.';
    }
    if (!['ETUDIANT', 'ENSEIGNANT'].includes(role)) {
      errors.role = 'Veuillez sélectionner un rôle.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError(null);

    if (!validate()) return;

    setLoading(true);
    try {
      await register({ email: email.trim(), password, role });
      navigate('/login', {
        replace: true,
        state: { registered: true, email: email.trim() },
      });
    } catch (err) {
      setApiError(getErrorMessage(err, "Impossible de finaliser l'inscription."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer className="flex items-center justify-center py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Créer un compte QuizArena
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Choisissez votre profil pour rejoindre l&apos;arène
          </p>
        </div>

        <Card>
          <div className="space-y-4">
            {apiError && (
              <Alert variant="error" onClose={() => setApiError(null)}>
                {apiError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Vous êtes <span className="text-rose-500">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Rôle">
                  {[
                    {
                      value: 'ETUDIANT',
                      title: 'Étudiant',
                      desc: 'Passer des quiz chronométrés',
                    },
                    {
                      value: 'ENSEIGNANT',
                      title: 'Enseignant',
                      desc: 'Créer et gérer des quiz',
                    },
                  ].map((option) => {
                    const selected = role === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setRole(option.value)}
                        className={`rounded-xl border p-3 text-left transition-all duration-150 ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/60'
                            : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                        }`}
                      >
                        <span
                          className={`block text-sm font-semibold ${
                            selected
                              ? 'text-indigo-700 dark:text-indigo-300'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {option.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                          {option.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.role && (
                  <p
                    role="alert"
                    className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    {fieldErrors.role}
                  </p>
                )}
              </div>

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
                autoComplete="new-password"
                hint="Minimum 8 caractères"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                required
              />

              <Input
                label="Confirmer le mot de passe"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={fieldErrors.confirmPassword}
                required
              />

              <Button type="submit" loading={loading} className="w-full" size="lg">
                Créer mon compte
              </Button>
            </form>

            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
              Déjà inscrit ?{' '}
              <Link
                to="/login"
                className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                Se connecter
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}
