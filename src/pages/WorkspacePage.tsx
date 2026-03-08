import '@xyflow/react/dist/style.css';
import React from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { ReactFlowProvider } from '@xyflow/react';
import { ThinkingBoard } from '../components/board/ThinkingBoard';
interface WorkspacePageProps {
  onBackToHome: () => void;
}
export function WorkspacePage({ onBackToHome }: WorkspacePageProps) {
  return (
    <div className="h-screen w-screen overflow-hidden bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border px-6 py-3 flex items-center justify-between shrink-0">
        <button
          onClick={onBackToHome}
          className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent hover:text-accent-foreground h-9 px-3 gap-2 text-muted-foreground">

          <ArrowLeftIcon className="w-4 h-4" />
          Back to Home
        </button>
        <div className="font-semibold tracking-tight">Think on Paper</div>
        <div className="w-[110px]" />
      </header>

      <main className="flex-1 relative w-full">
        <ReactFlowProvider>
          <ThinkingBoard />
        </ReactFlowProvider>
      </main>
    </div>);

}