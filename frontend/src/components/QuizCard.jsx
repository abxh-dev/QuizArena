import { Link } from 'react-router-dom';
import { formatDuration } from '../utils/format';
import Badge from './ui/Badge';
import Button from './ui/Button';
import Card from './ui/Card';

export default function QuizCard({ quiz }) {
  const questionCount =
    (quiz.nb_facile || 0) + (quiz.nb_moyen || 0) + (quiz.nb_difficile || 0) ||
    quiz.nb_questions ||
    0;

  return (
    <Card className="flex flex-col justify-between gap-5 transition-shadow duration-150 hover:shadow-md">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{quiz.titre}</h2>
          <Badge variant="indigo">{formatDuration(quiz.duree_max_sec)}</Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="amber">{questionCount} questions</Badge>
          <Badge variant="slate">
            +{quiz.pts_bonne} pt / {quiz.pts_mauvaise} pt
          </Badge>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Répartition : {quiz.nb_facile ?? 0} facile(s) · {quiz.nb_moyen ?? 0} moyenne(s) ·{' '}
          {quiz.nb_difficile ?? 0} difficile(s)
        </p>
      </div>

      <div className="flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Link to={`/quiz/${quiz.id}/attempt`} className="flex-1">
          <Button className="w-full">Commencer</Button>
        </Link>
        <Link to={`/quiz/${quiz.id}/leaderboard`}>
          <Button variant="secondary" aria-label={`Classement de ${quiz.titre}`}>
            Classement
          </Button>
        </Link>
      </div>
    </Card>
  );
}
