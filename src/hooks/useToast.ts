import { useCallback, useEffect, useRef, useState } from 'react';

export interface ToastAction {
  label: string;
  onClick: () => void | Promise<void>;
}

export interface ToastState {
  message: string;
  action?: ToastAction;
}

export function useToast(durationMs = 3800) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (msg: string, action?: ToastAction) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      setToast({ message: msg, action });
      const effectiveDuration = action ? Math.max(durationMs, 5500) : durationMs;
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, effectiveDuration);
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

  return {
    toast,
    toastMessage: toast?.message ?? '',
    showToast,
    dismissToast,
  };
}
