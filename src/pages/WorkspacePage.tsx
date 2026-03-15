import '@xyflow/react/dist/style.css';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeftIcon, Loader2Icon, CheckIcon } from 'lucide-react';
import { ReactFlowProvider } from '@xyflow/react';
import { ThinkingBoard, ThinkingBoardHandle } from '../components/board/ThinkingBoard';
import { useAutosave } from '../hooks/useAutosave';
import * as api from '../lib/api';
import { deserializeNodes, deserializeEdges } from '../lib/canvasSerializer';
import type { BoardTheme } from '../hooks/useBoardTheme';

interface WorkspacePageProps {
  sessionId: string;
  onBackToSessions: () => void;
}

interface CanvasData {
  nodes: unknown[];
  edges: unknown[];
  theme: BoardTheme;
  viewport: { x: number; y: number; zoom: number };
  edgeCounter: number;
  showOrder: boolean;
}

export function WorkspacePage({ sessionId, onBackToSessions }: WorkspacePageProps) {
  const [sessionData, setSessionData] = useState<api.SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const boardRef = useRef<ThinkingBoardHandle>(null);

  const { isSaving, lastSaved, scheduleAutosave, saveNow } = useAutosave({ sessionId });

  useEffect(() => {
    api.getSession(sessionId)
      .then(({ session }) => {
        setSessionData(session);
        setTitle(session.title);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sessionId]);

  const handleCanvasChange = useCallback(
    (state: CanvasData) => {
      scheduleAutosave(state);
    },
    [scheduleAutosave]
  );

  const handleTitleBlur = useCallback(async () => {
    setIsEditingTitle(false);
    const trimmed = title.trim() || 'Untitled Session';
    setTitle(trimmed);
    try {
      await api.updateSession(sessionId, { title: trimmed });
    } catch (err) {
      console.error('Title update error:', err);
    }
  }, [sessionId, title]);

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      titleInputRef.current?.blur();
    }
  };

  const handleBack = async () => {
    await saveNow();
    onBackToSessions();
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <Loader2Icon className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const initialData = sessionData
    ? {
        nodes: deserializeNodes(sessionData.nodes as unknown[]),
        edges: deserializeEdges(sessionData.edges as unknown[]),
        theme: sessionData.theme as BoardTheme,
        viewport: sessionData.viewport as { x: number; y: number; zoom: number },
        edgeCounter: sessionData.edgeCounter,
        showOrder: sessionData.showOrder,
      }
    : undefined;

  return (
    <div className="h-screen w-screen overflow-hidden bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border px-6 py-3 flex items-center justify-between shrink-0">
        <button
          onClick={handleBack}
          className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent hover:text-accent-foreground h-9 px-3 gap-2 text-muted-foreground"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Sessions
        </button>

        <div className="flex items-center gap-3">
          {isEditingTitle ? (
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleBlur}
              onKeyDown={handleTitleKeyDown}
              autoFocus
              className="font-semibold tracking-tight text-center bg-transparent border-b-2 border-primary/50 outline-none px-2 py-0.5"
            />
          ) : (
            <button
              onClick={() => setIsEditingTitle(true)}
              className="font-semibold tracking-tight hover:text-primary/80 transition-colors"
            >
              {title}
            </button>
          )}
        </div>

        <div className="w-[110px] flex items-center justify-end gap-2 text-xs text-muted-foreground">
          {isSaving ? (
            <>
              <Loader2Icon className="w-3 h-3 animate-spin" />
              Saving...
            </>
          ) : lastSaved ? (
            <>
              <CheckIcon className="w-3 h-3" />
              Saved
            </>
          ) : null}
        </div>
      </header>

      <main className="flex-1 relative w-full">
        <ReactFlowProvider>
          <ThinkingBoard
            ref={boardRef}
            sessionId={sessionId}
            initialData={initialData}
            onCanvasChange={handleCanvasChange}
          />
        </ReactFlowProvider>
      </main>
    </div>
  );
}
