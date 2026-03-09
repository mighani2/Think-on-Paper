import React, { useCallback } from 'react';
import '@xyflow/react/dist/style.css';
import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  getBezierPath,
  getSmoothStepPath,
  useReactFlow } from
'@xyflow/react';
import { useBoardTheme } from '../../hooks/useBoardTheme';
export interface CustomEdgeData {
  label?: string;
  direction?: 'forward' | 'reverse' | 'both';
  thickness?: 1 | 2 | 4;
  notes?: string;
  orderNumber?: number;
  showOrder?: boolean;
  orderPosition?: number;
  orderColor?: string;
}
const NEURON_EDGE_COLOR = '#6366a0';
const CLEAN_EDGE_COLOR = '#1e293b';
const SELECTED_COLOR = '#3b82f6';
export function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  data,
  markerEnd,
  markerStart,
  selected
}: EdgeProps) {
  const { theme } = useBoardTheme();
  const isNeuron = theme === 'neuron';
  const pathParams = {
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition
  };
  const [edgePath, labelX, labelY] = isNeuron ?
  getBezierPath(pathParams) :
  getSmoothStepPath(pathParams);
  const edgeData = data as CustomEdgeData || {};
  const thickness = edgeData.thickness || 2;
  const label = edgeData.label || '';
  const hasNotes = !!(edgeData.notes && edgeData.notes.trim());
  const orderNumber = edgeData.orderNumber;
  const isReverse = edgeData.direction === 'reverse';
  const EDGE_COLOR = isNeuron ? NEURON_EDGE_COLOR : CLEAN_EDGE_COLOR;
  const { screenToFlowPosition, setEdges } = useReactFlow();

  // Quadratic bezier through source, midpoint, target to approximate the edge curve
  const getPointOnEdge = useCallback((t: number) => ({
    x: (1 - t) * (1 - t) * sourceX + 2 * (1 - t) * t * labelX + t * t * targetX,
    y: (1 - t) * (1 - t) * sourceY + 2 * (1 - t) * t * labelY + t * t * targetY,
  }), [sourceX, sourceY, labelX, labelY, targetX, targetY]);

  const orderPos = edgeData.orderPosition ?? 0.15;
  const badgePoint = getPointOnEdge(orderPos);

  // Find closest t on the edge curve to a given flow-coordinate point
  const findClosestT = useCallback((px: number, py: number) => {
    let bestT = 0;
    let bestDist = Infinity;
    for (let t = 0; t <= 1; t += 0.02) {
      const p = getPointOnEdge(t);
      const d = (p.x - px) ** 2 + (p.y - py) ** 2;
      if (d < bestDist) { bestDist = d; bestT = t; }
    }
    return Math.max(0.05, Math.min(0.95, bestT));
  }, [getPointOnEdge]);

  const onBadgeMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    const onMouseMove = (moveEvent: MouseEvent) => {
      const flowPos = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY });
      const newT = findClosestT(flowPos.x, flowPos.y);
      setEdges((eds) => eds.map((edge) =>
        edge.id === id ? { ...edge, data: { ...edge.data, orderPosition: newT } } : edge
      ));
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [id, screenToFlowPosition, findClosestT, setEdges]);

  return (
    <>
      {isNeuron &&
      <style>{`
          @keyframes signal-flow {
            from { stroke-dashoffset: 24; }
            to { stroke-dashoffset: 0; }
          }
          @keyframes signal-flow-reverse {
            from { stroke-dashoffset: 0; }
            to { stroke-dashoffset: 24; }
          }
        `}</style>
      }

      {/* Invisible wider path for easier clicking */}
      <BaseEdge
        path={edgePath}
        style={{
          strokeWidth: 20,
          stroke: 'transparent',
          cursor: 'pointer'
        }} />


      {/* Neuron: glowing underlay when selected */}
      {isNeuron && selected &&
      <BaseEdge
        path={edgePath}
        style={{
          stroke: SELECTED_COLOR,
          strokeWidth: thickness + 4,
          strokeOpacity: 0.3,
          filter: 'blur(2px)'
        }} />

      }

      {/* Main visible path */}
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={{
          ...style,
          stroke: selected ? SELECTED_COLOR : EDGE_COLOR,
          strokeWidth: thickness,
          strokeOpacity: selected ? 1 : isNeuron ? 0.7 : 0.5,
          ...(isNeuron ?
          {
            strokeDasharray: '4 6',
            strokeLinecap: 'round' as const,
            animation: `${isReverse ? 'signal-flow-reverse' : 'signal-flow'} ${selected ? '0.5s' : '1.5s'} linear infinite`
          } :
          {}),
          transition: 'stroke 0.2s, stroke-opacity 0.2s'
        }} />


      {/* Neuron: synaptic vesicle at midpoint */}
      {isNeuron &&
      <circle
        cx={labelX}
        cy={labelY}
        r={thickness + 1}
        fill={selected ? SELECTED_COLOR : EDGE_COLOR}
        opacity={0.8}
        className="pointer-events-none" />

      }

      {/* Order number badge — draggable along edge */}
      {orderNumber && edgeData.showOrder &&
      <EdgeLabelRenderer>
          <div
          onMouseDown={onBadgeMouseDown}
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${badgePoint.x}px,${badgePoint.y}px)`,
            pointerEvents: 'all',
            cursor: 'grab',
          }}
          className="nodrag nopan">
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm text-white"
              style={{ backgroundColor: edgeData.orderColor || (isNeuron ? '#6366a0' : '#334155') }}>
              {orderNumber}
            </div>
          </div>
        </EdgeLabelRenderer>
      }

      {/* Label + notes indicator */}
      {(label || hasNotes) &&
      <EdgeLabelRenderer>
          <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY - (isNeuron ? 15 : 0)}px)`,
            pointerEvents: 'all'
          }}
          className="nodrag nopan">

            <div className="flex items-center gap-1">
              {label &&
            <div
              className={
              isNeuron ?
              'bg-card/90 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-semibold border border-border/50 shadow-sm text-foreground/90' :
              'bg-card/90 backdrop-blur-sm px-2 py-0.5 rounded text-xs font-medium border border-border shadow-sm text-foreground'
              }>

                  {label}
                </div>
            }
              {hasNotes &&
            <div
              className={`rounded-full bg-amber-400 flex items-center justify-center shadow-sm ${isNeuron ? 'w-5 h-5 shadow-md animate-pulse' : 'w-4 h-4'}`}
              title="Has notes">

                  <svg
                width={isNeuron ? 12 : 10}
                height={isNeuron ? 12 : 10}
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round">

                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </div>
            }
            </div>
          </div>
        </EdgeLabelRenderer>
      }
    </>);

}