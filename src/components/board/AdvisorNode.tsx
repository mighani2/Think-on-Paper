import React, { useCallback } from 'react';
import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { XIcon, RefreshCwIcon } from 'lucide-react';
import { useBoardTheme } from '../../hooks/useBoardTheme';
import { AdvisorNodeData } from '../../types/advisor';

export function AdvisorNode({ id, data, selected }: NodeProps) {
  const { theme } = useBoardTheme();
  const isNeuron = theme === 'neuron';
  const nodeData = data as AdvisorNodeData;
  const { deleteElements } = useReactFlow();

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      deleteElements({ nodes: [{ id }] });
    },
    [id, deleteElements]
  );

  const handleReask = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      window.dispatchEvent(
        new CustomEvent('advisor-reask', { detail: { nodeId: id } })
      );
    },
    [id]
  );

  const handleStyle = isNeuron
    ? {
        width: 10,
        height: 10,
        background: '#a78bfa',
        border: '2px solid #fff',
        borderRadius: '50%',
        opacity: 0,
        transition: 'opacity 0.2s ease',
      }
    : {
        width: 8,
        height: 8,
        background: '#818cf8',
        border: '2px solid white',
        borderRadius: '50%',
        opacity: 0,
        transition: 'opacity 0.15s ease',
      };

  return (
    <div className="relative group">
      <div
        className={`w-16 h-16 rounded-full flex flex-col items-center justify-center transition-all duration-300 cursor-pointer
          ${isNeuron
            ? `bg-purple-50 dark:bg-purple-950/40 shadow-[0_0_12px_rgba(139,92,246,0.5)] ${selected ? 'ring-2 ring-purple-400' : ''}`
            : `bg-white dark:bg-gray-800 ring-2 ring-indigo-400 ${selected ? 'ring-[3px] ring-indigo-500' : ''}`
          }
          ${nodeData.isLoading ? 'animate-pulse advisor-pulse' : ''}
        `}
      >
        <span className="text-2xl leading-none select-none">{nodeData.emoji}</span>
      </div>

      {/* Name label below circle */}
      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-20 text-center">
        <span className="text-[10px] text-muted-foreground font-medium truncate block">
          {nodeData.name}
        </span>
      </div>

      {/* Delete button */}
      <button
        className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110 z-10"
        onClick={handleDelete}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <XIcon className="w-2.5 h-2.5" />
      </button>

      {/* Re-ask button */}
      {nodeData.hasConnections && !nodeData.isLoading && (
        <button
          className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110 z-10
            ${isNeuron
              ? 'bg-purple-200 dark:bg-purple-800 text-purple-700 dark:text-purple-200'
              : 'bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300'
            }
          `}
          onClick={handleReask}
          onMouseDown={(e) => e.stopPropagation()}
          title="Generate new questions"
        >
          <RefreshCwIcon className="w-2.5 h-2.5" />
        </button>
      )}

      {/* Source handles */}
      <Handle
        type="source"
        position={Position.Top}
        id="s-top"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, top: -4 }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="s-right"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, right: -4 }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="s-bottom"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, bottom: 16 }}
      />
      <Handle
        type="source"
        position={Position.Left}
        id="s-left"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, left: -4 }}
      />

      {/* Target handles */}
      <Handle
        type="target"
        position={Position.Top}
        id="t-top"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, top: -4 }}
      />
      <Handle
        type="target"
        position={Position.Right}
        id="t-right"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, right: -4 }}
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="t-bottom"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, bottom: 16 }}
      />
      <Handle
        type="target"
        position={Position.Left}
        id="t-left"
        className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
        style={{ ...handleStyle, left: -4 }}
      />
    </div>
  );
}
