import { useState, useRef, useCallback, useEffect } from 'react';
import { updateSession } from '../lib/api';

interface AutosaveData {
  nodes: unknown[];
  edges: unknown[];
  theme: string;
  viewport: { x: number; y: number; zoom: number };
  edgeCounter: number;
  showOrder: boolean;
}

interface UseAutosaveOptions {
  sessionId: string | null;
  debounceMs?: number;
}

export function useAutosave({ sessionId, debounceMs = 3000 }: UseAutosaveOptions) {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const pendingData = useRef<AutosaveData | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doSave = useCallback(async () => {
    if (!sessionId || !pendingData.current) return;
    const data = pendingData.current;
    pendingData.current = null;
    setIsSaving(true);
    try {
      await updateSession(sessionId, data);
      setLastSaved(new Date());
    } catch (err) {
      console.error('Autosave error:', err);
    } finally {
      setIsSaving(false);
    }
  }, [sessionId]);

  const scheduleAutosave = useCallback(
    (data: AutosaveData) => {
      pendingData.current = data;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(doSave, debounceMs);
    },
    [doSave, debounceMs]
  );

  const saveNow = useCallback(async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    await doSave();
  }, [doSave]);

  // Flush pending save on page unload / visibility change / unmount
  useEffect(() => {
    const flush = () => {
      if (!sessionId || !pendingData.current) return;
      const data = pendingData.current;
      pendingData.current = null;
      // Use sendBeacon for reliability during unload
      const token = localStorage.getItem('token') || '';
      const blob = new Blob(
        [JSON.stringify(data)],
        { type: 'application/json' }
      );
      navigator.sendBeacon(
        `/api/sessions/${sessionId}?token=${encodeURIComponent(token)}`,
        blob
      );
    };

    const handleBeforeUnload = () => flush();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      // Also flush on unmount (navigation away)
      flush();
    };
  }, [sessionId]);

  return { isSaving, lastSaved, scheduleAutosave, saveNow };
}
