import { useCallback, useEffect, useState } from 'react';
import { getQuizzes } from '../api/quiz';
import QuizCard from '../components/QuizCard';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';
import { getErrorMessage } from '../utils/errors';

export default function StudentQuizzesPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getQuizzes();
      const list = Array.isArray(data) ? data : [];
      setQuizzes(list.filter((q) => q.publie !== false));
    } catch (err) {
      setError(getErrorMessage(err, 'Impossible de charger les quiz disponibles.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  return (
    <PageContainer
      title="Quiz disponibles"
      subtitle="Choisissez une évaluation chronométrée et mesurez-vous au classement de l’arène."
    >
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : error ? (
        <Alert variant="error" title="Erreur de chargement">
          <p>{error}</p>
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={loadQuizzes}>
              Réessayer
            </Button>
          </div>
        </Alert>
      ) : quizzes.length === 0 ? (
        <EmptyState
          title="Aucun quiz disponible pour le moment"
          description="Revenez bientôt : votre enseignant n’a pas encore publié d’évaluation."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => (
            <QuizCard key={quiz.id} quiz={quiz} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
