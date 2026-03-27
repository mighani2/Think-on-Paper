import { useState } from 'react';
import { FileTextIcon, Loader2Icon } from 'lucide-react';

interface TextToGraphModalProps {
  open: boolean;
  onDismiss: () => void;
  onGenerate: (text: string, complexity: number) => void;
  onCancel: () => void;
  isGenerating: boolean;
  error: string | null;
}

const COMPLEXITY_LABELS: Record<number, { label: string; hint: string }> = {
  1: { label: 'Overview', hint: '3-5 high-level concepts' },
  2: { label: 'Summary', hint: '5-8 key ideas' },
  3: { label: 'Balanced', hint: '8-12 concepts with relationships' },
  4: { label: 'Detailed', hint: '12-18 entities with nuance' },
  5: { label: 'Exhaustive', hint: '18+ granular entities' },
};

export function TextToGraphModal({ open, onDismiss, onGenerate, onCancel, isGenerating, error }: TextToGraphModalProps) {
  const [text, setText] = useState('');
  const [complexity, setComplexity] = useState(3);

  if (!open) return null;

  const tooLong = text.length > 10000;
  const canGenerate = text.trim().length >= 20 && !tooLong && !isGenerating;
  const currentLevel = COMPLEXITY_LABELS[complexity];

  const handleGenerate = () => {
    if (!canGenerate) return;
    onGenerate(text.trim(), complexity);
  };

  const handleDismiss = () => {
    if (isGenerating) {
      onCancel();
    }
    setText('');
    setComplexity(3);
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleDismiss}
      />

      {/* Modal */}
      <div className="relative bg-card border border-border rounded-xl shadow-2xl p-6 max-w-xl w-full mx-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center">
            <FileTextIcon className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Text to Graph</h2>
            <p className="text-sm text-muted-foreground">
              Paste text and let AI structure it into a thought graph
            </p>
          </div>
        </div>

        {/* Textarea */}
        <div className="relative mb-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            readOnly={isGenerating}
            placeholder="Paste your text here... articles, notes, meeting minutes, brainstorms, research..."
            className="w-full min-h-[180px] max-h-[400px] rounded-lg border border-border bg-background p-3 text-sm text-foreground resize-y focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground/60"
          />
          <div className="absolute bottom-2 right-3 text-xs text-muted-foreground/50">
            {text.length.toLocaleString()} / 10,000
          </div>
        </div>

        {/* Complexity Slider */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-foreground">Density</label>
            <span className="text-xs font-medium text-indigo-500 dark:text-indigo-400">
              {currentLevel.label}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={complexity}
            onChange={(e) => setComplexity(Number(e.target.value))}
            disabled={isGenerating}
            className="w-full h-2 rounded-full appearance-none cursor-pointer bg-border accent-indigo-500 dark:accent-indigo-400"
          />
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-muted-foreground/60">Overview</span>
            <span className="text-[10px] text-muted-foreground/60">Exhaustive</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 text-center">
            {currentLevel.hint}
          </p>
        </div>

        {/* Warnings */}
        {text.length > 0 && text.trim().length < 20 && (
          <p className="text-xs text-amber-500 mb-3">
            Text is too short to extract meaningful concepts (minimum 20 characters)
          </p>
        )}
        {tooLong && (
          <p className="text-xs text-red-500 mb-3">
            Text exceeds 10,000 character limit ({(text.length - 10000).toLocaleString()} over)
          </p>
        )}

        {/* Error */}
        {error && (
          <p className="text-xs text-red-500 mb-3">
            {error}
          </p>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-2">
          <button
            onClick={handleDismiss}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-accent"
          >
            Cancel
          </button>
          <button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-500 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2Icon className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              'Generate Graph'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
