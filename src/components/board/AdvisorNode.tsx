import React, { useCallback } from 'react';
import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { XIcon, RefreshCwIcon } from 'lucide-react';
import { useBoardTheme } from '../../hooks/useBoardTheme';
import { AdvisorNodeData } from '../../types/advisor';
import { AdvisorAvatar } from './AdvisorAvatar';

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
        width: 12,
        height: 12,
        background: '#a78bfa',
        border: '2px solid #fff',
        borderRadius: '50%',
        opacity: 0,
        transition: 'opacity 0.2s ease',
      }
    : {
        width: 10,
        height: 10,
        background: '#818cf8',
        border: '2px solid white',
        borderRadius: '50%',
        opacity: 0,
        transition: 'opacity 0.15s ease',
      };

  return (
    <div className="relative group">
      <div
        className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer overflow-hidden
          ${isNeuron
            ? `bg-gradient-to-br from-violet-50 to-purple-100 dark:from-violet-950/60 dark:to-purple-900/40 shadow-[0_0_20px_rgba(139,92,246,0.35)] ${selected ? 'ring-2 ring-violet-400 shadow-[0_0_24px_rgba(139,92,246,0.5)]' : 'ring-1 ring-violet-300/50'}`
            : `bg-gradient-to-br from-violet-50 to-indigo-50 dark:from-violet-950/40 dark:to-indigo-950/30 ring-2 ring-violet-300 ${selected ? 'ring-[3px] ring-violet-500 shadow-lg' : 'shadow-md'}`
          }
        `}
      >
        <AdvisorAvatar persona={nodeData.name} isLoading={nodeData.isLoading} size={80} />
      </div>

      {/* Name label below circle */}
      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 whitespace-nowrap text-center">
        <span className={`text-[11px] font-semibold ${isNeuron ? 'text-violet-600/80 dark:text-violet-300/80' : 'text-foreground/70'}`}>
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
        style={{ ...handleStyle, bottom: -4 }}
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
        style={{ ...handleStyle, bottom: -4 }}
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
