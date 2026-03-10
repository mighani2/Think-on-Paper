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

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { isSaving, lastSaved, scheduleAutosave, saveNow };
}
