import Badge from './ui/Badge';
import Card from './ui/Card';

const DIFFICULTY_BADGE = {
  FACILE: 'emerald',
  MOYEN: 'amber',
  DIFFICILE: 'rose',
};

export default function QuestionCard({
  question,
  index,
  total,
  selectedChoiceId,
  onSelectChoice,
  disabled = false,
}) {
  if (!question) return null;

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          Question {index + 1} sur {total}
        </span>
        {question.difficulte && (
          <Badge variant={DIFFICULTY_BADGE[question.difficulte] || 'slate'}>
            {question.difficulte}
          </Badge>
        )}
      </div>

      <h2 className="text-lg font-semibold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-xl">
        {question.enonce}
      </h2>

      <div
        className="space-y-3"
        role="radiogroup"
        aria-label={`Choix pour la question ${index + 1}`}
      >
        {(question.choix || []).map((choice, cIdx) => {
          const isSelected = Number(selectedChoiceId) === Number(choice.id);
          const letter = String.fromCharCode(65 + cIdx);
          return (
            <button
              key={choice.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelectChoice(question.id, choice.id)}
              className={`flex w-full items-center gap-3.5 rounded-xl border p-4 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/60'
                  : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-700 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors duration-150 ${
                  isSelected
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {letter}
              </span>
              <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {choice.texte}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
