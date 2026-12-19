import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { deleteQuiz, getQuizzes } from '../api/quiz';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { CardSkeleton } from '../components/ui/Skeleton';
import { getErrorMessage } from '../utils/errors';
import { formatDuration } from '../utils/format';

export default function TeacherQuizzesPage() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quizToDelete, setQuizToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getQuizzes();
      setQuizzes(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      setError(getErrorMessage(err, 'Impossible de charger vos quiz.'));
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const handleConfirmDelete = async () => {
    if (!quizToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteQuiz(quizToDelete.id);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizToDelete.id));
      setQuizToDelete(null);
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      setActionError(getErrorMessage(err, 'Impossible de supprimer ce quiz.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageContainer
      title="Mes quiz"
      subtitle="Créez, configurez et publiez vos évaluations chronométrées."
      actions={
        <Link to="/teacher/quizzes/new">
          <Button>
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
            </svg>
            Créer un quiz
          </Button>
        </Link>
      }
    >
      {actionError && (
        <Alert variant="error" className="mb-6" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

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
          title="Aucun quiz créé pour le moment"
          description="Commencez par créer votre premier quiz, puis ajoutez des questions manuellement, par CSV ou via Open Trivia DB."
          action={
            <Link to="/teacher/quizzes/new">
              <Button>Créer mon premier quiz</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => (
            <Card key={quiz.id} className="flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {quiz.titre}
                  </h2>
                  <Badge variant={quiz.publie ? 'emerald' : 'slate'}>
                    {quiz.publie ? 'Publié' : 'Brouillon'}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="indigo">Durée : {formatDuration(quiz.duree_max_sec)}</Badge>
                  <Badge variant="amber">{quiz.nb_questions ?? 0} questions en banque</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  <div>
                    <span className="block text-slate-400">Barème</span>
                    <span className="font-medium">
                      +{quiz.pts_bonne} / {quiz.pts_mauvaise}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Tirage</span>
                    <span className="font-medium">
                      {quiz.nb_facile}F · {quiz.nb_moyen}M · {quiz.nb_difficile}D
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Link to={`/teacher/quizzes/${quiz.id}`} className="flex-1">
                  <Button variant="secondary" size="sm" className="w-full">
                    Éditer
                  </Button>
                </Link>
                <Link to={`/teacher/quizzes/${quiz.id}/import`}>
                  <Button variant="ghost" size="sm">
                    Importer
                  </Button>
                </Link>
                <Link to={`/quiz/${quiz.id}/leaderboard`}>
                  <Button variant="ghost" size="sm">
                    Classement
                  </Button>
                </Link>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setQuizToDelete(quiz)}
                  aria-label={`Supprimer le quiz ${quiz.titre}`}
                >
                  Supprimer
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(quizToDelete)}
        onClose={() => !deleting && setQuizToDelete(null)}
        title="Supprimer ce quiz ?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setQuizToDelete(null)} disabled={deleting}>
              Annuler
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
              Confirmer la suppression
            </Button>
          </>
        }
      >
        <p>
          Vous êtes sur le point de supprimer définitivement{' '}
          <strong className="text-slate-900 dark:text-slate-100">{quizToDelete?.titre}</strong> et
          toutes ses questions associées. Cette action est irréversible.
        </p>
      </Modal>
    </PageContainer>
  );
}
