import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getAttempt, startAttempt, submitAttempt } from '../api/attempts';
import QuestionCard from '../components/QuestionCard';
import Timer from '../components/Timer';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import { CardSkeleton } from '../components/ui/Skeleton';
import { getErrorMessage } from '../utils/errors';

function getAttemptStorageKey(quizId) {
  return `quizarena_active_attempt_${quizId}`;
}

function getAnswersStorageKey(attemptId) {
  return `quizarena_answers_${attemptId}`;
}

function loadSavedAnswers(attemptId) {
  try {
    const raw = window.sessionStorage.getItem(getAnswersStorageKey(attemptId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAnswersToStorage(attemptId, answers) {
  try {
    window.sessionStorage.setItem(getAnswersStorageKey(attemptId), JSON.stringify(answers));
  } catch {
    // Ignore storage errors
  }
}

function clearAttemptStorage(quizId, attemptId) {
  try {
    if (quizId) {
      window.sessionStorage.removeItem(getAttemptStorageKey(quizId));
    }
    if (attemptId) {
      window.sessionStorage.removeItem(getAnswersStorageKey(attemptId));
    }
  } catch {
    // Ignore storage errors
  }
}

const pendingStartRequests = new Map();

function startAttemptOnce(quizId) {
  const key = String(quizId);
  if (pendingStartRequests.has(key)) {
    return pendingStartRequests.get(key);
  }
  const request = startAttempt(quizId).finally(() => {
    pendingStartRequests.delete(key);
  });
  pendingStartRequests.set(key, request);
  return request;
}

export default function QuizAttemptPage() {
  const { id: quizId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [conflictAttemptId, setConflictAttemptId] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const answersRef = useRef(answers);
  const attemptRef = useRef(attempt);
  const submittingRef = useRef(false);

  const resumeExistingAttempt = useCallback(
    async (tentativeId, cancelToken = { cancelled: false }) => {
      setLoading(true);
      setError(null);
      setConflictAttemptId(null);
      try {
        const data = await getAttempt(tentativeId);
        if (cancelToken.cancelled) return;

        if (data.statut === 'CORRIGEE' || data.statut === 'EXPIREE') {
          clearAttemptStorage(quizId, tentativeId);
          navigate(`/attempt/${tentativeId}/result`, {
            replace: true,
            state: { quizId: Number(quizId) },
          });
          return;
        }
        const activeId = data.tentative_id || tentativeId;
        window.sessionStorage.setItem(getAttemptStorageKey(quizId), String(activeId));
        const restoredAnswers = loadSavedAnswers(activeId);
        const nextAttempt = {
          tentative_id: activeId,
          deadline: data.deadline,
          questions: Array.isArray(data.questions) ? data.questions : [],
        };
        attemptRef.current = nextAttempt;
        answersRef.current = restoredAnswers;
        setAttempt(nextAttempt);
        setAnswers(restoredAnswers);
        setCurrentIndex(0);
      } catch (err) {
        if (cancelToken.cancelled) return;
        if (err?.status === 404 || err?.status === 403) {
          clearAttemptStorage(quizId, tentativeId);
        }
        setError(getErrorMessage(err, 'Impossible de reprendre la tentative en cours.'));
      } finally {
        if (!cancelToken.cancelled) {
          setLoading(false);
        }
      }
    },
    [navigate, quizId]
  );

  const initAttempt = useCallback(
    async (cancelToken = { cancelled: false }) => {
      submittingRef.current = false;
      setLoading(true);
      setError(null);
      setConflictAttemptId(null);

      const savedId = window.sessionStorage.getItem(getAttemptStorageKey(quizId));
      if (savedId) {
        await resumeExistingAttempt(savedId, cancelToken);
        return;
      }

      try {
        const data = await startAttemptOnce(quizId);
        if (cancelToken.cancelled) return;

        const activeId = data.tentative_id;
        window.sessionStorage.setItem(getAttemptStorageKey(quizId), String(activeId));
        const restoredAnswers = loadSavedAnswers(activeId);
        const nextAttempt = {
          tentative_id: activeId,
          deadline: data.deadline,
          questions: Array.isArray(data.questions) ? data.questions : [],
        };
        attemptRef.current = nextAttempt;
        answersRef.current = restoredAnswers;
        setAttempt(nextAttempt);
        setAnswers(restoredAnswers);
        setCurrentIndex(0);
      } catch (err) {
        if (cancelToken.cancelled) return;
        if (err?.status === 409) {
          const foundId =
            err?.data?.tentative_id ||
            err?.data?.detail?.tentative_id ||
            window.sessionStorage.getItem(getAttemptStorageKey(quizId));
          setConflictAttemptId(foundId || null);
          setError(getErrorMessage(err, 'Une tentative est déjà en cours pour ce quiz.'));
        } else {
          setError(getErrorMessage(err, 'Impossible de démarrer ce quiz.'));
        }
      } finally {
        if (!cancelToken.cancelled) {
          setLoading(false);
        }
      }
    },
    [quizId, resumeExistingAttempt]
  );

  useEffect(() => {
    const cancelToken = { cancelled: false };
    initAttempt(cancelToken);
    return () => {
      cancelToken.cancelled = true;
    };
  }, [initAttempt]);

  const handleSelectChoice = (questionId, choiceId) => {
    const currentAttempt = attemptRef.current;
    if (!currentAttempt || submittingRef.current) return;
    const next = { ...answersRef.current, [String(questionId)]: choiceId };
    answersRef.current = next;
    saveAnswersToStorage(currentAttempt.tentative_id, next);
    setAnswers(next);
  };

  const performSubmit = useCallback(async () => {
    const currentAttempt = attemptRef.current;
    if (!currentAttempt || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setConfirmOpen(false);

    const payload = {};
    (currentAttempt.questions || []).forEach((q) => {
      const val = answersRef.current[String(q.id)];
      payload[String(q.id)] = val !== undefined ? val : null;
    });

    try {
      const result = await submitAttempt(currentAttempt.tentative_id, payload);
      clearAttemptStorage(quizId, currentAttempt.tentative_id);
      navigate(`/attempt/${currentAttempt.tentative_id}/result`, {
        replace: true,
        state: {
          quizId: Number(quizId),
          submittedResult: result,
        },
      });
    } catch (err) {
      submittingRef.current = false;
      setSubmitting(false);
      setSubmitError(getErrorMessage(err, 'Erreur lors de la soumission de vos réponses.'));
    }
  }, [navigate, quizId]);

  if (loading) {
    return (
      <PageContainer title="Préparation de l'évaluation...">
        <CardSkeleton />
      </PageContainer>
    );
  }

  if (error) {
    return (
      <PageContainer title="Démarrage impossible">
        <Card className="max-w-xl space-y-4">
          <Alert variant={conflictAttemptId ? 'warning' : 'error'}>{error}</Alert>
          <div className="flex flex-wrap gap-3">
            {conflictAttemptId && (
              <Button onClick={() => resumeExistingAttempt(conflictAttemptId)}>
                Reprendre la tentative en cours
              </Button>
            )}
            <Link to="/quizzes">
              <Button variant="secondary">Retour aux quiz</Button>
            </Link>
          </div>
        </Card>
      </PageContainer>
    );
  }

  const questions = attempt?.questions || [];
  if (questions.length === 0) {
    return (
      <PageContainer title="Aucune question">
        <Alert variant="warning">
          Ce quiz ne contient aucune question disponible pour cette tentative.
        </Alert>
      </PageContainer>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => answers[String(q.id)] !== undefined).length;
  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);

  return (
    <PageContainer
      title="Évaluation en cours"
      subtitle={`Progression : ${answeredCount} / ${questions.length} question(s) répondue(s)`}
      actions={<Timer deadline={attempt.deadline} onExpire={performSubmit} enabled={!submitting} />}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {submitError && (
          <Alert variant="error" onClose={() => setSubmitError(null)}>
            {submitError}
          </Alert>
        )}

        {/* Progress Bar & Question Navigator */}
        <div className="space-y-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-150 dark:bg-indigo-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = answers[String(q.id)] !== undefined;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Aller à la question ${idx + 1}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-semibold transition-all duration-150 ${
                    isCurrent
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                      : isAnswered
                        ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <QuestionCard
          question={currentQuestion}
          index={currentIndex}
          total={questions.length}
          selectedChoiceId={answers[String(currentQuestion.id)]}
          onSelectChoice={handleSelectChoice}
          disabled={submitting}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentIndex === 0 || submitting}
          >
            ← Précédent
          </Button>

          <div className="flex items-center gap-3">
            {currentIndex < questions.length - 1 ? (
              <Button
                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                disabled={submitting}
              >
                Suivant →
              </Button>
            ) : null}

            <Button variant="amber" loading={submitting} onClick={() => setConfirmOpen(true)}>
              Soumettre le quiz
            </Button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title="Soumettre vos réponses ?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Continuer le quiz
            </Button>
            <Button variant="amber" loading={submitting} onClick={performSubmit}>
              Confirmer la soumission
            </Button>
          </>
        }
      >
        <p>
          Vous avez répondu à{' '}
          <strong className="text-slate-900 dark:text-slate-100">
            {answeredCount} question(s) sur {questions.length}
          </strong>
          . Une fois soumis, vous ne pourrez plus modifier vos réponses.
        </p>
      </Modal>
    </PageContainer>
  );
}
