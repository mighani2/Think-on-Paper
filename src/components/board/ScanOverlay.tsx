import { Sparkles } from 'lucide-react';

export interface ScanOverlayProps {
  isVisible: boolean;
  message?: string;
}

export function ScanOverlay({ isVisible, message }: ScanOverlayProps) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 dark:bg-black/50 animate-in fade-in duration-300">
      <div className="flex items-center gap-3 px-6 py-4 rounded-xl bg-card/90 backdrop-blur-md border border-border shadow-xl">
        <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
        <span className="text-sm font-medium text-foreground">
          {message || 'Scanning for connections...'}
        </span>
      </div>
    </div>
  );
}
