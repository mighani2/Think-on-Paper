import React, { useCallback } from 'react';
import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { XIcon } from 'lucide-react';
import { useBoardTheme } from '../../hooks/useBoardTheme';
import { QuestionNodeData } from '../../types/advisor';

export function QuestionNode({ id, data, selected }: NodeProps) {
  const { theme } = useBoardTheme();
  const isNeuron = theme === 'neuron';
  const nodeData = data as QuestionNodeData;
  const { deleteElements } = useReactFlow();

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      deleteElements({ nodes: [{ id }] });
    },
    [id, deleteElements]
  );

  return (
    <div className="relative group question-node-enter">
      <div
        className={`w-[200px] border-dashed border-2 transition-all duration-300
          ${nodeData.isSkeleton ? 'skeleton-pulse' : ''}
          ${isNeuron
            ? `rounded-2xl border-teal-400 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 shadow-md ${selected ? 'ring-2 ring-teal-400/50' : ''}`
            : `rounded-xl border-teal-400 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 shadow-sm ${selected ? 'ring-2 ring-teal-400' : ''}`
          }
        `}
      >
        <div className="p-3">
          {nodeData.isSkeleton ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-xs font-medium text-teal-500 dark:text-teal-400">Thinking</span>
                <span className="thinking-dots flex gap-0.5">
                  <span className="w-1 h-1 rounded-full bg-teal-400 dark:bg-teal-400" />
                  <span className="w-1 h-1 rounded-full bg-teal-400 dark:bg-teal-400" />
                  <span className="w-1 h-1 rounded-full bg-teal-400 dark:bg-teal-400" />
                </span>
              </div>
              <div className="h-3 rounded shimmer-bg" />
              <div className="h-3 w-3/4 rounded shimmer-bg" />
            </div>
          ) : (
            <p className="text-sm text-foreground whitespace-pre-wrap break-words leading-relaxed">
              {nodeData.text}
            </p>
          )}
        </div>
      </div>

      {/* Delete button */}
      <button
        className="absolute -top-2 -right-2 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110 z-10"
        onClick={handleDelete}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <XIcon className="w-2.5 h-2.5" />
      </button>

      {/* Source handles */}
      {(['Top', 'Right', 'Bottom', 'Left'] as const).map((pos) => (
        <Handle
          key={`s-${pos}`}
          type="source"
          position={Position[pos]}
          id={`s-${pos.toLowerCase()}`}
          className="question-handle"
          style={{
            [pos === 'Top' ? 'top' : pos === 'Bottom' ? 'bottom' : pos === 'Left' ? 'left' : 'right']: -5,
          }}
        />
      ))}

      {/* Target handles */}
      {(['Top', 'Right', 'Bottom', 'Left'] as const).map((pos) => (
        <Handle
          key={`t-${pos}`}
          type="target"
          position={Position[pos]}
          id={`t-${pos.toLowerCase()}`}
          className="question-handle"
          style={{
            [pos === 'Top' ? 'top' : pos === 'Bottom' ? 'bottom' : pos === 'Left' ? 'left' : 'right']: -5,
          }}
        />
      ))}
    </div>
  );
}
