import Alert from './ui/Alert';
import Badge from './ui/Badge';
import Card from './ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from './ui/Table';

export default function ImportReport({ report }) {
  if (!report) return null;

  const total = report.total ?? 0;
  const acceptees = report.acceptees ?? 0;
  const rejets = Array.isArray(report.rejets) ? report.rejets : [];

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Rapport d&apos;importation CSV
        </h3>
        <Badge variant={rejets.length > 0 ? 'amber' : 'emerald'}>
          {rejets.length > 0 ? 'Importation partielle' : 'Importation réussie'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total analysé
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{total}</p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Acceptées
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
            {acceptees}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/40">
          <p className="text-xs font-medium uppercase tracking-wider text-rose-700 dark:text-rose-400">
            Rejetées
          </p>
          <p className="mt-1 text-2xl font-bold text-rose-700 dark:text-rose-300">
            {rejets.length}
          </p>
        </div>
      </div>

      {rejets.length === 0 ? (
        <Alert variant="success">
          Toutes les lignes du fichier CSV ont été importées sans erreur.
        </Alert>
      ) : (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            Lignes rejetées ({rejets.length})
          </h4>
          <Table className="border-rose-200 dark:border-rose-900">
            <TableHead>
              <TableRow className="bg-rose-50/80 dark:bg-rose-950/50">
                <TableHeaderCell className="w-28 text-rose-800 dark:text-rose-300">
                  Ligne
                </TableHeaderCell>
                <TableHeaderCell className="text-rose-800 dark:text-rose-300">
                  Raison du rejet
                </TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rejets.map((rejet, idx) => (
                <TableRow
                  key={`${rejet.ligne}-${idx}`}
                  className="bg-rose-50/40 hover:bg-rose-50 dark:bg-rose-950/20 dark:hover:bg-rose-950/40"
                >
                  <TableCell className="font-mono font-semibold text-rose-700 dark:text-rose-300">
                    Ligne {rejet.ligne}
                  </TableCell>
                  <TableCell className="text-rose-800 dark:text-rose-200">{rejet.raison}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
}
