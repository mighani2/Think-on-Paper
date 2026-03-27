import { useState, useCallback, useEffect, useRef } from 'react';

type ToastType = 'error' | 'success';

interface ToastState {
  message: string;
  visible: boolean;
  fading: boolean;
  type: ToastType;
}

const TOAST_BG: Record<ToastType, string> = {
  error: 'bg-red-600',
  success: 'bg-emerald-600',
};

export function useToast(duration = 4000) {
  const [toast, setToast] = useState<ToastState>({
    message: '',
    visible: false,
    fading: false,
    type: 'error',
  });
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const showToast = useCallback(
    (message: string, customDuration?: number, type: ToastType = 'error') => {
      // Clear any existing timers
      if (timerRef.current) clearTimeout(timerRef.current);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);

      setToast({ message, visible: true, fading: false, type });

      const dur = customDuration ?? duration;
      // Start fade-out 300ms before removal
      fadeTimerRef.current = setTimeout(() => {
        setToast((prev) => ({ ...prev, fading: true }));
      }, dur - 300);

      timerRef.current = setTimeout(() => {
        setToast({ message: '', visible: false, fading: false, type: 'error' });
      }, dur);
    },
    [duration]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, []);

  const toastElement = toast.visible ? (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] ${TOAST_BG[toast.type]} text-white px-4 py-2 rounded-lg shadow-lg text-sm transition-opacity duration-300
        ${toast.fading ? 'opacity-0' : 'opacity-100'}
      `}
      style={{ animation: !toast.fading ? 'fadeSlideIn 300ms ease-out' : undefined }}
    >
      {toast.message}
    </div>
  ) : null;

  return { showToast, toastElement };
}

export function Toast({
  message,
  visible,
  fading,
}: {
  message: string;
  visible: boolean;
  fading: boolean;
}) {
  if (!visible) return null;
  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm transition-opacity duration-300
        ${fading ? 'opacity-0' : 'opacity-100'}
      `}
      style={{ animation: !fading ? 'fadeSlideIn 300ms ease-out' : undefined }}
    >
      {message}
    </div>
  );
}
