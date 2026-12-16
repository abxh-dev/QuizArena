export function Table({ children, className = '' }) {
  return (
    <div
      className={`overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }) {
  return (
    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-slate-200 dark:divide-slate-800">{children}</tbody>;
}

export function TableRow({ children, className = '' }) {
  return (
    <tr
      className={`transition-colors duration-150 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableHeaderCell({ children, className = '' }) {
  return <th className={`px-4 py-3.5 ${className}`}>{children}</th>;
}

export function TableCell({ children, className = '' }) {
  return (
    <td className={`px-4 py-3.5 text-slate-700 dark:text-slate-200 ${className}`}>{children}</td>
  );
}
