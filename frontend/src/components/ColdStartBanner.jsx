import { useEffect, useState } from 'react';
import { checkHealth } from '../api/health';
import Spinner from './ui/Spinner';

export default function ColdStartBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) {
        setVisible(true);
      }
    }, 3000);

    checkHealth()
      .catch(() => {
        // Ignore error here; real API calls will surface connectivity errors
      })
      .finally(() => {
        active = false;
        window.clearTimeout(timer);
        setVisible(false);
      });

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-200"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2.5 text-center">
        <Spinner size="sm" />
        <span>Le serveur se réveille, cela peut prendre jusqu&apos;à 30 secondes…</span>
      </div>
    </div>
  );
}
