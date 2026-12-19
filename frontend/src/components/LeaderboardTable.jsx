import { formatDateTime, formatScore } from '../utils/format';
import Badge from './ui/Badge';
import Card from './ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from './ui/Table';

const PODIUM_STYLES = {
  1: {
    ring: 'border-amber-300 bg-gradient-to-b from-amber-50 to-white dark:border-amber-700 dark:from-amber-950/50 dark:to-slate-900',
    badge: 'bg-amber-400 text-slate-950',
    label: '1er — Or',
  },
  2: {
    ring: 'border-slate-300 bg-gradient-to-b from-slate-100 to-white dark:border-slate-700 dark:from-slate-800/70 dark:to-slate-900',
    badge: 'bg-slate-300 text-slate-900 dark:bg-slate-600 dark:text-white',
    label: '2e — Argent',
  },
  3: {
    ring: 'border-orange-300 bg-gradient-to-b from-orange-50 to-white dark:border-orange-800 dark:from-orange-950/40 dark:to-slate-900',
    badge: 'bg-orange-400 text-slate-950',
    label: '3e — Bronze',
  },
};

function MedalIcon({ rank }) {
  const colors = {
    1: 'text-amber-500',
    2: 'text-slate-400',
    3: 'text-orange-500',
  };
  return (
    <svg
      className={`h-6 w-6 ${colors[rank] || 'text-indigo-500'}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  );
}

export default function LeaderboardTable({ entries = [], currentUserEmail = null }) {
  const podium = entries.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Arena Podium Top 3 */}
      {podium.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {podium.map((entry) => {
            const rank = entry.rang;
            const style = PODIUM_STYLES[rank] || PODIUM_STYLES[3];
            const isMe =
              currentUserEmail && entry.etudiant?.toLowerCase() === currentUserEmail.toLowerCase();

            return (
              <Card
                key={`${rank}-${entry.etudiant}`}
                className={`relative flex flex-col justify-between gap-3 border-2 ${style.ring} ${
                  isMe ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-950' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}
                  >
                    {style.label}
                  </span>
                  <MedalIcon rank={rank} />
                </div>

                <div>
                  <p className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                    {entry.etudiant}
                  </p>
                  {isMe && (
                    <Badge variant="indigo" className="mt-1">
                      Vous
                    </Badge>
                  )}
                </div>

                <div className="flex items-baseline justify-between border-t border-slate-200/70 pt-3 dark:border-slate-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateTime(entry.submitted_at)}
                  </span>
                  <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                    {formatScore(entry.score)} <span className="text-xs font-semibold">pts</span>
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Full Leaderboard Table */}
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell className="w-24">Rang</TableHeaderCell>
            <TableHeaderCell>Étudiant</TableHeaderCell>
            <TableHeaderCell className="text-right">Score</TableHeaderCell>
            <TableHeaderCell className="text-right">Soumis le</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {entries.map((entry) => {
            const isTop3 = entry.rang <= 3;
            const isMe =
              currentUserEmail && entry.etudiant?.toLowerCase() === currentUserEmail.toLowerCase();

            return (
              <TableRow
                key={`${entry.rang}-${entry.etudiant}`}
                className={
                  isMe
                    ? 'bg-indigo-50/80 font-semibold hover:bg-indigo-50 dark:bg-indigo-950/50 dark:hover:bg-indigo-950/70'
                    : isTop3
                      ? 'bg-amber-50/30 dark:bg-amber-950/10'
                      : ''
                }
              >
                <TableCell>
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${
                      entry.rang === 1
                        ? 'bg-amber-400 text-slate-950'
                        : entry.rang === 2
                          ? 'bg-slate-300 text-slate-900 dark:bg-slate-600 dark:text-white'
                          : entry.rang === 3
                            ? 'bg-orange-400 text-slate-950'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    #{entry.rang}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-900 dark:text-slate-100">{entry.etudiant}</span>
                    {isMe && <Badge variant="indigo">Vous</Badge>}
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                  {formatScore(entry.score)} pts
                </TableCell>
                <TableCell className="text-right text-xs text-slate-500 dark:text-slate-400">
                  {formatDateTime(entry.submitted_at)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
