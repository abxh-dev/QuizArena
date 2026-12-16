import { Link } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { useAuthStore } from '../store/authStore';

export default function NotFoundPage() {
  const user = useAuthStore((state) => state.user);
  const fallback = user ? (user.role === 'ENSEIGNANT' ? '/teacher/quizzes' : '/quizzes') : '/login';

  return (
    <PageContainer className="flex items-center justify-center py-14">
      <Card className="w-full max-w-lg text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Erreur 404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
          Page introuvable
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          L&apos;adresse demandée n&apos;existe pas ou a été déplacée.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={fallback}>
            <Button>Retour à l&apos;accueil</Button>
          </Link>
        </div>
      </Card>
    </PageContainer>
  );
}
