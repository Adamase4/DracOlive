import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(durationMs = 3400) {
  const [toastMessage, setToastMessage] = useState<string>('');
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (msg: string) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setToastMessage(msg);
      timerRef.current = window.setTimeout(() => {
        setToastMessage('');
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { toastMessage, showToast };
}
