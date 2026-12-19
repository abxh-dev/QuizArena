import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getAttempt } from '../api/attempts';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { TableSkeleton } from '../components/ui/Skeleton';
import { getErrorMessage } from '../utils/errors';
import { formatScore } from '../utils/format';

export default function AttemptResultPage() {
  const { id } = useParams();
  const location = useLocation();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadResult = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAttempt(id);
      setResult(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Impossible de charger le résultat de cette tentative.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadResult();
  }, [loadResult]);

  if (loading) {
    return (
      <PageContainer title="Calcul des résultats...">
        <TableSkeleton rows={5} />
      </PageContainer>
    );
  }

  if (error) {
    return (
      <PageContainer title="Résultat indisponible">
        <Alert variant="error">
          <p>{error}</p>
          <div className="mt-3 flex gap-3">
            <Button variant="secondary" size="sm" onClick={loadResult}>
              Réessayer
            </Button>
            <Link to="/quizzes">
              <Button size="sm">Retour aux quiz</Button>
            </Link>
          </div>
        </Alert>
      </PageContainer>
    );
  }

  const quizId = result?.quiz_id || location.state?.quizId;
  const statut = result?.statut || location.state?.submittedResult?.statut || 'CORRIGEE';
  const score = result?.score ?? location.state?.submittedResult?.score ?? 0;
  const details = Array.isArray(result?.details) ? result.details : [];
  const isExpired = statut === 'EXPIREE';

  return (
    <PageContainer
      title="Résultat de l'évaluation"
      subtitle="Consultez votre score final et le détail de la correction."
      actions={
        <div className="flex flex-wrap gap-2">
          {quizId && (
            <Link to={`/quiz/${quizId}/leaderboard`}>
              <Button variant="amber">Voir le leaderboard</Button>
            </Link>
          )}
          <Link to="/quizzes">
            <Button variant="secondary">Retour aux quiz</Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {isExpired && (
          <Alert variant="warning" title="Temps imparti dépassé (EXPIREE)">
            Votre tentative a expiré avant ou au moment de la soumission. Les réponses enregistrées
            ont été prises en compte selon les règles du serveur.
          </Alert>
        )}

        <Card className="flex flex-col items-start justify-between gap-4 border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-amber-50/50 dark:border-indigo-900 dark:from-indigo-950/50 dark:to-amber-950/20 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Score obtenu
            </p>
            <p className="text-4xl font-extrabold text-indigo-700 dark:text-indigo-300">
              {formatScore(score)} <span className="text-lg font-semibold">pts</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={isExpired ? 'rose' : 'emerald'}>{statut}</Badge>
          </div>
        </Card>

        {details.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Correction détaillée ({details.length} questions)
            </h2>

            <div className="space-y-3">
              {details.map((item, idx) => {
                const givenText =
                  item.choix_donne_texte ?? item.reponse_donnee ?? item.given_answer ?? null;
                const correctText =
                  item.bonne_reponse_texte ?? item.bonne_reponse ?? item.correct_answer ?? '—';
                const isCorrect = Boolean(item.est_correct);

                return (
                  <Card key={item.question_id || idx} padding="p-5" className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <span className="mr-2 text-indigo-600 dark:text-indigo-400">
                          Q{idx + 1}.
                        </span>
                        {item.enonce}
                      </p>
                      <Badge variant={isCorrect ? 'emerald' : givenText ? 'rose' : 'slate'}>
                        {isCorrect
                          ? 'Bonne réponse'
                          : givenText
                            ? 'Mauvaise réponse'
                            : 'Sans réponse'}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                      <div
                        className={`rounded-xl border p-3 ${
                          isCorrect
                            ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/40'
                            : 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30'
                        }`}
                      >
                        <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                          Votre réponse
                        </span>
                        <span className="mt-0.5 block font-medium text-slate-900 dark:text-slate-100">
                          {givenText || 'Aucune réponse sélectionnée'}
                        </span>
                      </div>

                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
                        <span className="block text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          Bonne réponse attendue
                        </span>
                        <span className="mt-0.5 block font-medium text-emerald-900 dark:text-emerald-200">
                          {correctText}
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
