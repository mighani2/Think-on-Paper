import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  getBezierPath,
} from '@xyflow/react';
import { Check, X } from 'lucide-react';

export interface GhostEdgeData {
  label: string;
  rationale: string;
  isAccepting?: boolean;
  isRejecting?: boolean;
  onAccept?: (edgeId: string) => void;
  onReject?: (edgeId: string) => void;
  [key: string]: unknown;
}

export function GhostEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const edgeData = (data as GhostEdgeData) || {};
  const { label, rationale, isAccepting, isRejecting, onAccept, onReject } = edgeData;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const animationClass = isAccepting
    ? 'ghost-accepting'
    : isRejecting
      ? 'ghost-rejecting'
      : '';

  return (
    <>
      {/* Invisible wider path for easier hover targeting */}
      <BaseEdge
        path={edgePath}
        style={{
          strokeWidth: 20,
          stroke: 'transparent',
          cursor: 'pointer',
        }}
      />

      {/* Main ghost edge path */}
      <BaseEdge
        path={edgePath}
        className={animationClass}
        style={{
          stroke: 'var(--ghost-amber)',
          strokeWidth: 2,
          strokeDasharray: '8 4',
          animation: isAccepting || isRejecting
            ? undefined
            : 'ghost-pulse 2s ease-in-out infinite',
          transition: 'opacity 0.3s ease',
        }}
      />

      {/* Label and action buttons */}
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan group"
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
          }}
        >
          <div className="flex items-center gap-1.5">
            {/* Label pill */}
            <div
              className="px-2.5 py-1 rounded-full text-xs font-medium border shadow-sm max-w-[160px] truncate"
              style={{
                backgroundColor: 'var(--ghost-amber-light)',
                borderColor: 'var(--ghost-amber-border)',
                color: 'var(--ghost-amber)',
              }}
              title={rationale}
            >
              {label}
            </div>

            {/* Accept button */}
            <button
              className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110 hover:bg-emerald-600"
              onClick={(e) => {
                e.stopPropagation();
                onAccept?.(id);
              }}
              onMouseDown={(e) => e.stopPropagation()}
              title="Accept connection"
            >
              <Check className="w-3 h-3" />
            </button>

            {/* Reject button */}
            <button
              className="w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110 hover:bg-red-600"
              onClick={(e) => {
                e.stopPropagation();
                onReject?.(id);
              }}
              onMouseDown={(e) => e.stopPropagation()}
              title="Reject connection"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
