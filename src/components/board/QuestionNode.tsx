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

  const handleStyle = isNeuron
    ? {
        width: 10,
        height: 10,
        background: '#2dd4bf',
        border: '2px solid #fff',
        borderRadius: '50%',
        opacity: 0,
        transition: 'opacity 0.2s ease',
      }
    : {
        width: 8,
        height: 8,
        background: '#14b8a6',
        border: '2px solid white',
        borderRadius: '50%',
        opacity: 0,
        transition: 'opacity 0.15s ease',
      };

  return (
    <div className="relative group question-node-enter">
      <div
        className={`w-[200px] border-dashed border-2 transition-all duration-300
          ${isNeuron
            ? `rounded-2xl border-teal-400 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 shadow-md ${selected ? 'ring-2 ring-teal-400/50' : ''}`
            : `rounded-xl border-teal-400 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 shadow-sm ${selected ? 'ring-2 ring-teal-400' : ''}`
          }
        `}
      >
        <div className="p-3">
          {nodeData.isSkeleton ? (
            <div className="space-y-2">
              <div className="h-3 rounded shimmer-bg" />
              <div className="h-3 w-3/4 rounded shimmer-bg" />
              <div className="h-3 w-1/2 rounded shimmer-bg" />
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
      <Handle
        type="source"
        position={Position.Top}
        id="s-top"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, top: -5 }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="s-right"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, right: -5 }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="s-bottom"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, bottom: -5 }}
      />
      <Handle
        type="source"
        position={Position.Left}
        id="s-left"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, left: -5 }}
      />

      {/* Target handles */}
      <Handle
        type="target"
        position={Position.Top}
        id="t-top"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, top: -5 }}
      />
      <Handle
        type="target"
        position={Position.Right}
        id="t-right"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, right: -5 }}
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="t-bottom"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, bottom: -5 }}
      />
      <Handle
        type="target"
        position={Position.Left}
        id="t-left"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, left: -5 }}
      />
    </div>
  );
}
