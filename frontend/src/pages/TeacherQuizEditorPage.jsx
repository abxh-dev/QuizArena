import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  addQuestion,
  createQuiz,
  deleteQuestion,
  getQuiz,
  getQuizQuestions,
  updateQuiz,
} from '../api/quiz';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Select from '../components/ui/Select';
import { TableSkeleton } from '../components/ui/Skeleton';
import { getErrorMessage } from '../utils/errors';

const DIFFICULTY_OPTIONS = [
  { value: 'FACILE', label: 'Facile' },
  { value: 'MOYEN', label: 'Moyen' },
  { value: 'DIFFICILE', label: 'Difficile' },
];

const DIFFICULTY_BADGE = {
  FACILE: 'emerald',
  MOYEN: 'amber',
  DIFFICILE: 'rose',
};

function createEmptyChoices() {
  return [
    { texte: '', est_correct: true },
    { texte: '', est_correct: false },
    { texte: '', est_correct: false },
    { texte: '', est_correct: false },
  ];
}

export default function TeacherQuizEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [loadingPage, setLoadingPage] = useState(isEditing);
  const [pageError, setPageError] = useState(null);

  // Quiz form state
  const [titre, setTitre] = useState('');
  const [dureeMinutes, setDureeMinutes] = useState('15');
  const [ptsBonne, setPtsBonne] = useState('1');
  const [ptsMauvaise, setPtsMauvaise] = useState('0');
  const [nbFacile, setNbFacile] = useState('2');
  const [nbMoyen, setNbMoyen] = useState('2');
  const [nbDifficile, setNbDifficile] = useState('1');
  const [publie, setPublie] = useState(false);
  const [quizErrors, setQuizErrors] = useState({});
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState(null);

  // Questions state
  const [questions, setQuestions] = useState([]);
  const [questionToDelete, setQuestionToDelete] = useState(null);
  const [deletingQuestion, setDeletingQuestion] = useState(false);

  // Add question form state
  const [enonce, setEnonce] = useState('');
  const [difficulte, setDifficulte] = useState('FACILE');
  const [choix, setChoix] = useState(createEmptyChoices);
  const [questionErrors, setQuestionErrors] = useState({});
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [questionFeedback, setQuestionFeedback] = useState(null);

  const loadQuizData = useCallback(async () => {
    if (!isEditing) return;
    setLoadingPage(true);
    setPageError(null);
    try {
      const [quizData, questionsData] = await Promise.all([getQuiz(id), getQuizQuestions(id)]);
      setTitre(quizData.titre || '');
      setDureeMinutes(String(Math.max(1, Math.round((quizData.duree_max_sec || 60) / 60))));
      setPtsBonne(String(quizData.pts_bonne ?? 1));
      setPtsMauvaise(String(quizData.pts_mauvaise ?? 0));
      setNbFacile(String(quizData.nb_facile ?? 0));
      setNbMoyen(String(quizData.nb_moyen ?? 0));
      setNbDifficile(String(quizData.nb_difficile ?? 0));
      setPublie(Boolean(quizData.publie));
      setQuestions(Array.isArray(questionsData) ? questionsData : []);
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      setPageError(getErrorMessage(err, 'Impossible de charger ce quiz.'));
    } finally {
      setLoadingPage(false);
    }
  }, [id, isEditing, navigate]);

  useEffect(() => {
    loadQuizData();
  }, [loadQuizData]);

  const validateQuiz = () => {
    const errors = {};
    if (!titre.trim()) {
      errors.titre = 'Le titre du quiz est obligatoire.';
    }
    const mins = Number(dureeMinutes);
    if (!Number.isFinite(mins) || mins < 1) {
      errors.dureeMinutes = 'La durée doit être supérieure ou égale à 1 minute.';
    }
    const good = Number(ptsBonne);
    if (!Number.isFinite(good) || good <= 0) {
      errors.ptsBonne = 'Les points pour une bonne réponse doivent être strictement positifs.';
    }
    const bad = Number(ptsMauvaise);
    if (!Number.isFinite(bad) || bad > 0) {
      errors.ptsMauvaise = 'La pénalité doit être inférieure ou égale à 0 (ex: 0 ou -0.5).';
    }
    const f = Number(nbFacile);
    const m = Number(nbMoyen);
    const d = Number(nbDifficile);
    if (!Number.isInteger(f) || f < 0) errors.nbFacile = 'Nombre entier positif ou nul requis.';
    if (!Number.isInteger(m) || m < 0) errors.nbMoyen = 'Nombre entier positif ou nul requis.';
    if (!Number.isInteger(d) || d < 0) errors.nbDifficile = 'Nombre entier positif ou nul requis.';
    if (Number.isInteger(f) && Number.isInteger(m) && Number.isInteger(d) && f + m + d < 1) {
      errors.nbFacile = 'Le quiz doit tirer au moins 1 question au total.';
    }
    setQuizErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveQuiz = async (event) => {
    event.preventDefault();
    setQuizFeedback(null);
    if (!validateQuiz()) return;

    const payload = {
      titre: titre.trim(),
      duree_max_sec: Math.round(Number(dureeMinutes) * 60),
      pts_bonne: Number(ptsBonne),
      pts_mauvaise: Number(ptsMauvaise),
      nb_facile: Number(nbFacile),
      nb_moyen: Number(nbMoyen),
      nb_difficile: Number(nbDifficile),
      publie,
    };

    setSavingQuiz(true);
    try {
      if (isEditing) {
        await updateQuiz(id, payload);
        setQuizFeedback({ variant: 'success', text: 'Quiz mis à jour avec succès.' });
      } else {
        const created = await createQuiz(payload);
        navigate(`/teacher/quizzes/${created.id}`, { replace: true });
      }
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      setQuizFeedback({
        variant: 'error',
        text: getErrorMessage(err, 'Erreur lors de la sauvegarde du quiz.'),
      });
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleChoiceTextChange = (index, value) => {
    setChoix((prev) => prev.map((item, idx) => (idx === index ? { ...item, texte: value } : item)));
  };

  const handleSelectCorrectChoice = (index) => {
    setChoix((prev) =>
      prev.map((item, idx) => ({
        ...item,
        est_correct: idx === index,
      }))
    );
  };

  const handleAddChoiceField = () => {
    if (choix.length >= 6) return;
    setChoix((prev) => [...prev, { texte: '', est_correct: false }]);
  };

  const handleRemoveChoiceField = (index) => {
    if (choix.length <= 2) return;
    setChoix((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some((c) => c.est_correct) && next.length > 0) {
        next[0] = { ...next[0], est_correct: true };
      }
      return next;
    });
  };

  const validateQuestion = () => {
    const errors = {};
    if (!enonce.trim()) {
      errors.enonce = "L'énoncé de la question est obligatoire.";
    }
    const cleaned = choix.map((c) => ({ ...c, texte: c.texte.trim() }));
    if (cleaned.length < 2 || cleaned.length > 6) {
      errors.choix = 'Une question doit comporter entre 2 et 6 choix.';
    } else if (cleaned.some((c) => !c.texte)) {
      errors.choix = 'Chaque choix affiché doit contenir un texte.';
    } else if (cleaned.filter((c) => c.est_correct).length !== 1) {
      errors.choix = 'Sélectionnez exactement 1 bonne réponse.';
    }
    setQuestionErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddQuestion = async (event) => {
    event.preventDefault();
    setQuestionFeedback(null);
    if (!validateQuestion()) return;

    setSavingQuestion(true);
    try {
      const created = await addQuestion(id, {
        enonce: enonce.trim(),
        difficulte,
        choix: choix.map((c) => ({
          texte: c.texte.trim(),
          est_correct: Boolean(c.est_correct),
        })),
      });
      setQuestions((prev) => [...prev, created]);
      setEnonce('');
      setDifficulte('FACILE');
      setChoix(createEmptyChoices());
      setQuestionErrors({});
      setQuestionFeedback({ variant: 'success', text: 'Question ajoutée à la banque du quiz.' });
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      setQuestionFeedback({
        variant: 'error',
        text: getErrorMessage(err, "Impossible d'ajouter cette question."),
      });
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async () => {
    if (!questionToDelete) return;
    setDeletingQuestion(true);
    try {
      await deleteQuestion(questionToDelete.id);
      setQuestions((prev) => prev.filter((q) => q.id !== questionToDelete.id));
      setQuestionToDelete(null);
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      setQuestionFeedback({
        variant: 'error',
        text: getErrorMessage(err, 'Impossible de supprimer la question.'),
      });
    } finally {
      setDeletingQuestion(false);
    }
  };

  if (loadingPage) {
    return (
      <PageContainer title="Chargement du quiz...">
        <TableSkeleton rows={6} />
      </PageContainer>
    );
  }

  if (pageError) {
    return (
      <PageContainer title="Quiz introuvable">
        <Alert variant="error">
          <p>{pageError}</p>
          <div className="mt-3 flex gap-3">
            <Button variant="secondary" size="sm" onClick={loadQuizData}>
              Réessayer
            </Button>
            <Link to="/teacher/quizzes">
              <Button size="sm">Retour à mes quiz</Button>
            </Link>
          </div>
        </Alert>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title={isEditing ? titre || 'Modifier le quiz' : 'Créer un nouveau quiz'}
      subtitle={
        isEditing
          ? 'Configurez les paramètres du quiz et gérez sa banque de questions.'
          : 'Définissez d’abord les règles de l’évaluation avant d’ajouter vos questions.'
      }
      actions={
        <div className="flex flex-wrap gap-2">
          <Link to="/teacher/quizzes">
            <Button variant="secondary" size="sm">
              ← Mes quiz
            </Button>
          </Link>
          {isEditing && (
            <>
              <Link to={`/teacher/quizzes/${id}/import`}>
                <Button variant="amber" size="sm">
                  Importer CSV / OpenTDB
                </Button>
              </Link>
              <Link to={`/quiz/${id}/leaderboard`}>
                <Button variant="ghost" size="sm">
                  Leaderboard
                </Button>
              </Link>
            </>
          )}
        </div>
      }
    >
      <div className="space-y-8">
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
            Paramètres généraux
          </h2>

          {quizFeedback && (
            <Alert
              variant={quizFeedback.variant}
              className="mb-4"
              onClose={() => setQuizFeedback(null)}
            >
              {quizFeedback.text}
            </Alert>
          )}

          <form onSubmit={handleSaveQuiz} noValidate className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Titre du quiz"
                placeholder="Ex : Génie Logiciel — Examen S1"
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                error={quizErrors.titre}
                required
                className="md:col-span-2"
              />

              <Input
                label="Durée maximale (minutes)"
                type="number"
                min="1"
                step="1"
                value={dureeMinutes}
                onChange={(e) => setDureeMinutes(e.target.value)}
                error={quizErrors.dureeMinutes}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Points bonne réponse"
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={ptsBonne}
                  onChange={(e) => setPtsBonne(e.target.value)}
                  error={quizErrors.ptsBonne}
                  required
                />
                <Input
                  label="Pénalité mauvaise réponse"
                  type="number"
                  step="0.25"
                  max="0"
                  value={ptsMauvaise}
                  onChange={(e) => setPtsMauvaise(e.target.value)}
                  hint="0 ou valeur négative"
                  error={quizErrors.ptsMauvaise}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Questions faciles à tirer"
                type="number"
                min="0"
                step="1"
                value={nbFacile}
                onChange={(e) => setNbFacile(e.target.value)}
                error={quizErrors.nbFacile}
                required
              />
              <Input
                label="Questions moyennes à tirer"
                type="number"
                min="0"
                step="1"
                value={nbMoyen}
                onChange={(e) => setNbMoyen(e.target.value)}
                error={quizErrors.nbMoyen}
                required
              />
              <Input
                label="Questions difficiles à tirer"
                type="number"
                min="0"
                step="1"
                value={nbDifficile}
                onChange={(e) => setNbDifficile(e.target.value)}
                error={quizErrors.nbDifficile}
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={publie}
                  onChange={(e) => setPublie(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Publier ce quiz (visible pour les étudiants)
              </label>

              <Button type="submit" loading={savingQuiz}>
                {isEditing ? 'Enregistrer les modifications' : 'Créer le quiz et continuer'}
              </Button>
            </div>
          </form>
        </Card>

        {isEditing && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Add QCM Form */}
            <Card className="lg:col-span-5">
              <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                Ajouter une question QCM
              </h2>

              {questionFeedback && (
                <Alert
                  variant={questionFeedback.variant}
                  className="mb-4"
                  onClose={() => setQuestionFeedback(null)}
                >
                  {questionFeedback.text}
                </Alert>
              )}

              <form onSubmit={handleAddQuestion} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="question-enonce"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Énoncé de la question <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="question-enonce"
                    rows={3}
                    value={enonce}
                    onChange={(e) => setEnonce(e.target.value)}
                    placeholder="Saisissez votre question..."
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:bg-slate-900 dark:text-slate-100 ${
                      questionErrors.enonce
                        ? 'border-rose-500 dark:border-rose-400'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                  {questionErrors.enonce && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      {questionErrors.enonce}
                    </p>
                  )}
                </div>

                <Select
                  label="Difficulté"
                  value={difficulte}
                  onChange={(e) => setDifficulte(e.target.value)}
                  options={DIFFICULTY_OPTIONS}
                  required
                />

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Choix (2 à 6, cochez la bonne réponse)
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleAddChoiceField}
                      disabled={choix.length >= 6}
                    >
                      + Choix
                    </Button>
                  </div>

                  {choix.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct-choice"
                        checked={item.est_correct}
                        onChange={() => handleSelectCorrectChoice(idx)}
                        aria-label={`Marquer le choix ${idx + 1} comme bonne réponse`}
                        className="h-4 w-4 shrink-0 text-indigo-600 focus:ring-indigo-500"
                      />
                      <input
                        type="text"
                        value={item.texte}
                        onChange={(e) => handleChoiceTextChange(idx, e.target.value)}
                        placeholder={`Choix ${idx + 1}`}
                        aria-label={`Texte du choix ${idx + 1}`}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveChoiceField(idx)}
                        disabled={choix.length <= 2}
                        aria-label={`Supprimer le choix ${idx + 1}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-slate-800"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                        </svg>
                      </button>
                    </div>
                  ))}

                  {questionErrors.choix && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      {questionErrors.choix}
                    </p>
                  )}
                </div>

                <Button type="submit" loading={savingQuestion} className="w-full">
                  Ajouter la question
                </Button>
              </form>
            </Card>

            {/* Questions List */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Banque de questions ({questions.length})
                </h2>
              </div>

              {questions.length === 0 ? (
                <EmptyState
                  title="Aucune question dans ce quiz"
                  description="Ajoutez des questions manuellement via le formulaire ou importez un lot depuis CSV / Open Trivia DB."
                  action={
                    <Link to={`/teacher/quizzes/${id}/import`}>
                      <Button variant="secondary" size="sm">
                        Importer des questions
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {questions.map((question, qIndex) => (
                    <Card key={question.id} padding="p-4" className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">
                              #{qIndex + 1}
                            </span>
                            <Badge variant={DIFFICULTY_BADGE[question.difficulte] || 'slate'}>
                              {question.difficulte}
                            </Badge>
                            {question.source && <Badge variant="slate">{question.source}</Badge>}
                          </div>
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {question.enonce}
                          </p>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          onClick={() => setQuestionToDelete(question)}
                        >
                          Supprimer
                        </Button>
                      </div>

                      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {(question.choix || []).map((choice) => (
                          <li
                            key={choice.id}
                            className={`rounded-lg border px-3 py-1.5 text-xs ${
                              choice.est_correct
                                ? 'border-emerald-300 bg-emerald-50 font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300'
                            }`}
                          >
                            {choice.est_correct ? '✓ ' : ''}
                            {choice.texte}
                          </li>
                        ))}
                      </ul>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(questionToDelete)}
        onClose={() => !deletingQuestion && setQuestionToDelete(null)}
        title="Supprimer cette question ?"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setQuestionToDelete(null)}
              disabled={deletingQuestion}
            >
              Annuler
            </Button>
            <Button variant="danger" loading={deletingQuestion} onClick={handleDeleteQuestion}>
              Supprimer
            </Button>
          </>
        }
      >
        <p>Voulez-vous vraiment supprimer cette question du quiz ?</p>
      </Modal>
    </PageContainer>
  );
}
