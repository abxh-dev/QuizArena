import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { USE_MOCK } from '../api/client';
import { importCsv, importOpenTdb } from '../api/imports';
import ImportReport from '../components/ImportReport';
import PageContainer from '../components/layout/PageContainer';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { getErrorMessage } from '../utils/errors';

const OPENTDB_DIFFICULTIES = [
  { value: '', label: 'Toutes les difficultés' },
  { value: 'easy', label: 'Facile (easy)' },
  { value: 'medium', label: 'Moyen (medium)' },
  { value: 'hard', label: 'Difficile (hard)' },
];

export default function TeacherImportPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  // CSV state
  const [csvFile, setCsvFile] = useState(null);
  const [csvError, setCsvError] = useState(null);
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvReport, setCsvReport] = useState(null);

  // OpenTDB state
  const [amount, setAmount] = useState('5');
  const [difficulty, setDifficulty] = useState('');
  const [opentdbError, setOpentdbError] = useState(null);
  const [opentdbFieldError, setOpentdbFieldError] = useState(null);
  const [opentdbLoading, setOpentdbLoading] = useState(false);
  const [opentdbSuccess, setOpentdbSuccess] = useState(null);

  const handleCsvSubmit = async (event) => {
    event.preventDefault();
    setCsvError(null);
    setCsvReport(null);

    if (!csvFile) {
      setCsvError('Veuillez sélectionner un fichier CSV avant de lancer l’import.');
      return;
    }

    setCsvLoading(true);
    try {
      const report = await importCsv(id, csvFile);
      setCsvReport(report);
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      setCsvError(getErrorMessage(err, "Échec de l'importation CSV."));
    } finally {
      setCsvLoading(false);
    }
  };

  const handleOpenTdbSubmit = async (event) => {
    event.preventDefault();
    setOpentdbError(null);
    setOpentdbFieldError(null);
    setOpentdbSuccess(null);

    const parsedAmount = Number(amount);
    if (!Number.isInteger(parsedAmount) || parsedAmount < 1 || parsedAmount > 100) {
      setOpentdbFieldError('Veuillez saisir un nombre entier entre 1 et 100.');
      return;
    }

    setOpentdbLoading(true);
    try {
      const result = await importOpenTdb(id, {
        amount: parsedAmount,
        difficulty: difficulty || undefined,
      });
      setOpentdbSuccess(
        `${result?.acceptees ?? parsedAmount} question(s) importée(s) depuis Open Trivia DB.`
      );
    } catch (err) {
      if (err?.status === 403) {
        navigate('/403', { replace: true });
        return;
      }
      if (err?.status === 503) {
        setOpentdbError(
          'Service indisponible (503) : Open Trivia DB ne répond pas actuellement. Réessayez plus tard.'
        );
      } else {
        setOpentdbError(getErrorMessage(err, "Échec de l'importation Open Trivia DB."));
      }
    } finally {
      setOpentdbLoading(false);
    }
  };

  return (
    <PageContainer
      title="Importer des questions"
      subtitle="Alimentez votre quiz à partir d’un fichier CSV ou de la base publique Open Trivia DB."
      actions={
        <Link to={`/teacher/quizzes/${id}`}>
          <Button variant="secondary" size="sm">
            ← Retour au quiz
          </Button>
        </Link>
      }
    >
      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Block (a): CSV Import */}
          <Card className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                1. Import depuis un fichier CSV
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Les lignes valides seront ajoutées et les lignes invalides apparaîtront dans le
                rapport de rejets ci-dessous.
              </p>
            </div>

            {csvError && (
              <Alert variant="error" onClose={() => setCsvError(null)}>
                {csvError}
              </Alert>
            )}

            <form onSubmit={handleCsvSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="csv-file-input"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Fichier CSV <span className="text-rose-500">*</span>
                </label>
                <input
                  id="csv-file-input"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    setCsvFile(e.target.files?.[0] || null);
                    setCsvError(null);
                  }}
                  className="block w-full rounded-xl border border-slate-300 bg-white p-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:file:bg-indigo-950 dark:file:text-indigo-300"
                />
              </div>

              <Button type="submit" loading={csvLoading} className="w-full">
                Importer le fichier CSV
              </Button>
            </form>
          </Card>

          {/* Block (b): Open Trivia DB Import */}
          <Card className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                2. Import depuis Open Trivia DB
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Récupérez automatiquement des questions de culture générale et d&apos;informatique.
              </p>
            </div>

            {opentdbError && (
              <Alert variant="warning" onClose={() => setOpentdbError(null)}>
                {opentdbError}
              </Alert>
            )}

            {opentdbSuccess && (
              <Alert variant="success" onClose={() => setOpentdbSuccess(null)}>
                {opentdbSuccess}
              </Alert>
            )}

            <form onSubmit={handleOpenTdbSubmit} noValidate className="space-y-4">
              <Input
                label="Nombre de questions"
                type="number"
                min="1"
                max="100"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                hint={
                  USE_MOCK
                    ? 'Saisissez entre 1 et 50 (ou 99 en mode mock pour simuler une panne 503).'
                    : 'Entre 1 et 50 questions par lot.'
                }
                error={opentdbFieldError}
                required
              />

              <Select
                label="Difficulté (optionnelle)"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                options={OPENTDB_DIFFICULTIES}
              />

              <Button type="submit" variant="amber" loading={opentdbLoading} className="w-full">
                Importer depuis Open Trivia DB
              </Button>
            </form>
          </Card>
        </div>

        <ImportReport report={csvReport} />
      </div>
    </PageContainer>
  );
}
