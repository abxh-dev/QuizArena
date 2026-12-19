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
  const expiredDeadlineRef = useRef(null);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    setRemainingSeconds(computeRemainingSeconds(deadlineIso));
  }, [deadlineIso]);

  useEffect(() => {
    if (!enabled || !deadlineIso) return undefined;

    const tick = () => {
      const next = computeRemainingSeconds(deadlineIso);
      setRemainingSeconds(next);

      if (next === 0 && expiredDeadlineRef.current !== deadlineIso) {
        expiredDeadlineRef.current = deadlineIso;
        onExpireRef.current?.();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };

    const handleFocus = () => {
      tick();
    };

    tick();
    const intervalId = window.setInterval(tick, 500);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [deadlineIso, enabled]);

  return {
    remainingSeconds,
    isUrgent: remainingSeconds !== null && remainingSeconds < 60,
    isExpired: remainingSeconds === 0,
  };
}
