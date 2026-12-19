import { useCountdown } from '../hooks/useCountdown';
import { formatCountdown } from '../utils/format';

export default function Timer({ deadline, onExpire, enabled = true }) {
  const { remainingSeconds, isUrgent, isExpired } = useCountdown(deadline, {
    onExpire,
    enabled,
  });

  if (remainingSeconds === null) return null;

  return (
    <div
      role="timer"
      aria-live={isUrgent ? 'assertive' : 'off'}
      className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-sm transition-colors duration-150 ${
        isUrgent
          ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
          : 'border-indigo-200 bg-indigo-50/80 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
      }`}
    >
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-xl ${
          isUrgent
            ? 'bg-rose-600 text-white animate-pulse'
            : 'bg-indigo-600 text-white dark:bg-indigo-500'
        }`}
      >
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </span>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
          {isExpired ? 'Temps écoulé' : isUrgent ? 'Dépêchez-vous !' : 'Temps restant'}
        </p>
        <p className="font-mono text-xl font-bold tabular-nums leading-tight">
          {formatCountdown(remainingSeconds)}
        </p>
      </div>
    </div>
  );
}
