import { useEffect, useRef } from 'react';

type UseMealsResyncParams = {
  onResync: () => void | Promise<void>;
  debounceMs?: number;
};

export function useMealsResync({
  onResync,
  debounceMs = 800,
}: UseMealsResyncParams) {
  const callbackRef = useRef(onResync);
  callbackRef.current = onResync;

  const lastRunRef = useRef(0);

  useEffect(() => {
    const trigger = () => {
      const now = Date.now();
      if (now - lastRunRef.current < debounceMs) return;
      lastRunRef.current = now;
      void callbackRef.current();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        trigger();
      }
    };

    const handleFocus = () => {
      trigger();
    };

    const handleOnline = () => {
      trigger();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [debounceMs]);
}