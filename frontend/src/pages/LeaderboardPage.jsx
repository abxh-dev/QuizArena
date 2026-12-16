import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getLeaderboard } from '../api/leaderboard';
import LeaderboardTable from '../components/LeaderboardTable';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { TableSkeleton } from '../components/ui/Skeleton';
import { useAuthStore } from '../store/authStore';
import { getErrorMessage } from '../utils/errors';

export default function LeaderboardPage() {
  const { id } = useParams();
  const user = useAuthStore((state) => state.user);

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const backPath = user?.role === 'ENSEIGNANT' ? `/teacher/quizzes/${id}` : '/quizzes';

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getLeaderboard(id);
      setEntries(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Impossible de charger le classement de ce quiz.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  return (
    <PageContainer
      title={`Leaderboard — Quiz #${id}`}
      subtitle="Classement officiel des meilleurs scores enregistrés dans l’arène."
      actions={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={loadLeaderboard} disabled={loading}>
            Actualiser
          </Button>
          <Link to={backPath}>
            <Button size="sm">Retour</Button>
          </Link>
        </div>
      }
    >
      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <Alert variant="error" title="Erreur de chargement">
          <p>{error}</p>
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={loadLeaderboard}>
              Réessayer
            </Button>
          </div>
        </Alert>
      ) : entries.length === 0 ? (
        <EmptyState
          title="Aucun participant classé pour l'instant"
          description="Le classement s'affichera dès qu'un premier étudiant aura terminé ce quiz."
          action={
            <Link to={backPath}>
              <Button variant="secondary">Retour</Button>
            </Link>
          }
        />
      ) : (
        <LeaderboardTable entries={entries} currentUserEmail={user?.email} />
      )}
    </PageContainer>
  );
}
