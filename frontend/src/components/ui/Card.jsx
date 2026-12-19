export default function Card({ children, className = '', padding = 'p-6', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
