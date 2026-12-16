import { useEffect, useRef, useState } from 'react';

function computeRemainingSeconds(deadlineIso) {
  if (!deadlineIso) return null;
  const deadlineMs = new Date(deadlineIso).getTime();
  if (Number.isNaN(deadlineMs)) return null;
  const diffMs = deadlineMs - Date.now();
  return Math.max(0, Math.ceil(diffMs / 1000));
}

export function useCountdown(deadlineIso, { onExpire, enabled = true } = {}) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    computeRemainingSeconds(deadlineIso)
  );
  const onExpireRef = useRef(onExpire);
  const hasExpiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    hasExpiredRef.current = false;
    setRemainingSeconds(computeRemainingSeconds(deadlineIso));
  }, [deadlineIso]);

  useEffect(() => {
    if (!enabled || !deadlineIso) return undefined;

    const tick = () => {
      const next = computeRemainingSeconds(deadlineIso);
      setRemainingSeconds(next);

      if (next === 0 && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        onExpireRef.current?.();
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 500);
    return () => window.clearInterval(intervalId);
  }, [deadlineIso, enabled]);

  return {
    remainingSeconds,
    isUrgent: remainingSeconds !== null && remainingSeconds < 60,
    isExpired: remainingSeconds === 0,
  };
}
