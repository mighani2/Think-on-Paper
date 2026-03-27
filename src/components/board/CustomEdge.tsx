import React, { useCallback, useState } from 'react';
import '@xyflow/react/dist/style.css';
import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  Position,
  useReactFlow,
  useStore,
} from '@xyflow/react';
import { useBoardTheme } from '../../hooks/useBoardTheme';

export interface CustomEdgeData {
  label?: string;
  labelPosition?: number;
  direction?: 'forward' | 'reverse' | 'both';
  thickness?: 1 | 2 | 4;
  notes?: string;
  color?: string;
  orderNumber?: number;
  showOrder?: boolean;
  orderPosition?: number;
  orderColor?: string;
  bendOffset?: { x: number; y: number };
  [key: string]: unknown;
}

const NEURON_EDGE_COLOR = '#6366a0';
const CLEAN_EDGE_COLOR = '#1e293b';
const SELECTED_COLOR = '#3b82f6';

// Direction vector for each handle position
function getHandleDir(pos: Position): { dx: number; dy: number } {
  switch (pos) {
    case Position.Top: return { dx: 0, dy: -1 };
    case Position.Right: return { dx: 1, dy: 0 };
    case Position.Bottom: return { dx: 0, dy: 1 };
    case Position.Left: return { dx: -1, dy: 0 };
  }
}

// Build a cubic bezier that exits handles correctly and bends via offset.
// The handle (curve midpoint at t=0.5) tracks the stored offset 1:1.
function buildBendableBezier(
  sx: number, sy: number, sp: Position,
  tx: number, ty: number, tp: Position,
  bendOffset?: { x: number; y: number },
) {
  const dist = Math.sqrt((tx - sx) ** 2 + (ty - sy) ** 2);
  const baseOffset = Math.max(50, dist * 0.4);

  const sd = getHandleDir(sp);
  const td = getHandleDir(tp);

  const cp1xBase = sx + sd.dx * baseOffset;
  const cp1yBase = sy + sd.dy * baseOffset;
  const cp2xBase = tx + td.dx * baseOffset;
  const cp2yBase = ty + td.dy * baseOffset;

  // Default midpoint at t=0.5 of the unmodified cubic bezier
  const defMidX = 0.125 * sx + 0.375 * cp1xBase + 0.375 * cp2xBase + 0.125 * tx;
  const defMidY = 0.125 * sy + 0.375 * cp1yBase + 0.375 * cp2yBase + 0.125 * ty;

  const ox = bendOffset?.x || 0;
  const oy = bendOffset?.y || 0;

  // Cubic bezier midpoint shifts by 0.75 * f * offset (since both CPs shift).
  // To make midpoint track offset 1:1: 0.75 * f = 1 → f = 4/3
  const f = 4 / 3;
  const cp1x = cp1xBase + ox * f;
  const cp1y = cp1yBase + oy * f;
  const cp2x = cp2xBase + ox * f;
  const cp2y = cp2yBase + oy * f;

  // Actual midpoint on the curve at t=0.5 (= defMid + offset exactly)
  const midX = 0.125 * sx + 0.375 * cp1x + 0.375 * cp2x + 0.125 * tx;
  const midY = 0.125 * sy + 0.375 * cp1y + 0.375 * cp2y + 0.125 * ty;

  const path = `M ${sx},${sy} C ${cp1x},${cp1y} ${cp2x},${cp2y} ${tx},${ty}`;

  return { path, labelX: midX, labelY: midY, defMidX, defMidY };
}

// Build an SVG path with rounded corners from a series of orthogonal waypoints
function roundedStepPath(points: { x: number; y: number }[], r: number): string {
  if (points.length < 2) return '';

  let d = `M ${points[0].x},${points[0].y}`;

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;

    const len1 = Math.abs(dx1) + Math.abs(dy1);
    const len2 = Math.abs(dx2) + Math.abs(dy2);
    const cr = Math.max(0, Math.min(r, len1 / 2, len2 / 2));

    if (cr === 0) {
      d += ` L ${curr.x},${curr.y}`;
      continue;
    }

    const ndx1 = Math.sign(dx1);
    const ndy1 = Math.sign(dy1);
    const ndx2 = Math.sign(dx2);
    const ndy2 = Math.sign(dy2);

    d += ` L ${curr.x - ndx1 * cr},${curr.y - ndy1 * cr}`;
    d += ` Q ${curr.x},${curr.y} ${curr.x + ndx2 * cr},${curr.y + ndy2 * cr}`;
  }

  const last = points[points.length - 1];
  d += ` L ${last.x},${last.y}`;
  return d;
}

// Build a custom step path with direction-aware routing.
// The path always exits source in sp direction and enters target from tp direction,
// with a draggable middle segment and minimum gap from endpoints.
function buildCustomStepPath(
  sx: number, sy: number, sp: Position,
  tx: number, ty: number, tp: Position,
  bendOffset?: { x: number; y: number },
  borderRadius = 8,
) {
  const minGap = 20;
  const ox = bendOffset?.x || 0;
  const oy = bendOffset?.y || 0;

  const isSourceH = sp === Position.Left || sp === Position.Right;
  const isTargetH = tp === Position.Left || tp === Position.Right;

  // Snap threshold: if source and target are nearly aligned, use a straight line
  const SNAP_THRESHOLD = 10;

  // Straight-line fast path: aligned H→H or V→V connections
  if (isSourceH && isTargetH && Math.abs(sy - ty) < SNAP_THRESHOLD && !bendOffset) {
    const midY = (sy + ty) / 2;
    const path = `M ${sx},${midY} L ${tx},${midY}`;
    return {
      path,
      labelX: (sx + tx) / 2,
      labelY: midY,
      handleX: (sx + tx) / 2,
      handleY: midY,
      defHandleX: (sx + tx) / 2,
      defHandleY: midY,
      dragAxis: 'x' as const,
      waypoints: [{ x: sx, y: midY }, { x: tx, y: midY }],
    };
  }
  if (!isSourceH && !isTargetH && Math.abs(sx - tx) < SNAP_THRESHOLD && !bendOffset) {
    const midX = (sx + tx) / 2;
    const path = `M ${midX},${sy} L ${midX},${ty}`;
    return {
      path,
      labelX: midX,
      labelY: (sy + ty) / 2,
      handleX: midX,
      handleY: (sy + ty) / 2,
      defHandleX: midX,
      defHandleY: (sy + ty) / 2,
      dragAxis: 'y' as const,
      waypoints: [{ x: midX, y: sy }, { x: midX, y: ty }],
    };
  }

  // Compute an extension point that exits source in the correct direction
  const sDirX = sp === Position.Right ? 1 : sp === Position.Left ? -1 : 0;
  const sDirY = sp === Position.Bottom ? 1 : sp === Position.Top ? -1 : 0;
  const sExt = { x: sx + sDirX * minGap, y: sy + sDirY * minGap };

  // Compute an approach point that enters target from the correct direction
  const tDirX = tp === Position.Right ? 1 : tp === Position.Left ? -1 : 0;
  const tDirY = tp === Position.Bottom ? 1 : tp === Position.Top ? -1 : 0;
  const tApp = { x: tx + tDirX * minGap, y: ty + tDirY * minGap };

  let points: { x: number; y: number }[];
  let defHandleX: number;
  let defHandleY: number;
  let handleX: number;
  let handleY: number;
  let dragAxis: 'x' | 'y';

  if (isSourceH && isTargetH) {
    // H → H: source exits horizontally, target enters horizontally
    // Path: source → sExt.x → turn → tApp.y → turn → target
    const sameSide = sp === tp;
    if (sameSide) {
      defHandleX = sp === Position.Right
        ? Math.max(sExt.x, tApp.x) + minGap
        : Math.min(sExt.x, tApp.x) - minGap;
    } else {
      defHandleX = (sExt.x + tApp.x) / 2;
    }
    defHandleY = (sy + ty) / 2;
    const midX = defHandleX + ox;
    handleX = midX;
    handleY = defHandleY;
    dragAxis = 'x';
    points = [
      { x: sx, y: sy },
      { x: midX, y: sy },
      { x: midX, y: ty },
      { x: tx, y: ty },
    ];
  } else if (!isSourceH && !isTargetH) {
    // V → V: source exits vertically, target enters vertically
    const sameSide = sp === tp;
    if (sameSide) {
      defHandleY = sp === Position.Bottom
        ? Math.max(sExt.y, tApp.y) + minGap
        : Math.min(sExt.y, tApp.y) - minGap;
    } else {
      defHandleY = (sExt.y + tApp.y) / 2;
    }
    defHandleX = (sx + tx) / 2;
    const midY = defHandleY + oy;
    handleX = defHandleX;
    handleY = midY;
    dragAxis = 'y';
    points = [
      { x: sx, y: sy },
      { x: sx, y: midY },
      { x: tx, y: midY },
      { x: tx, y: ty },
    ];
  } else if (isSourceH) {
    // H → V: source exits horizontally, target enters vertically
    // Need 5 waypoints to ensure last segment approaches target vertically
    defHandleX = (sExt.x + tx) / 2;
    defHandleY = (sy + tApp.y) / 2;
    const midX = defHandleX + ox;
    handleX = midX;
    handleY = defHandleY;
    dragAxis = 'x';
    points = [
      { x: sx, y: sy },
      { x: midX, y: sy },
      { x: midX, y: tApp.y },
      { x: tx, y: tApp.y },
      { x: tx, y: ty },
    ];
  } else {
    // V → H: source exits vertically, target enters horizontally
    // Need 5 waypoints to ensure last segment approaches target horizontally
    defHandleX = (sx + tApp.x) / 2;
    defHandleY = (sExt.y + ty) / 2;
    const midY = defHandleY + oy;
    handleX = defHandleX;
    handleY = midY;
    dragAxis = 'y';
    points = [
      { x: sx, y: sy },
      { x: sx, y: midY },
      { x: tApp.x, y: midY },
      { x: tApp.x, y: ty },
      { x: tx, y: ty },
    ];
  }

  const path = roundedStepPath(points, borderRadius);

  return {
    path,
    labelX: handleX,
    labelY: handleY,
    handleX,
    handleY,
    defHandleX,
    defHandleY,
    dragAxis,
    waypoints: points,
  };
}

// Get a point at parameter t (0..1) along step path waypoints (by arc length)
function getPointOnWaypoints(points: { x: number; y: number }[], t: number): { x: number; y: number } {
  if (points.length < 2) return points[0] || { x: 0, y: 0 };

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const len = Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
    segLens.push(len);
    totalLen += len;
  }
  if (totalLen === 0) return points[0];

  let target = t * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const segT = segLens[i] > 0 ? target / segLens[i] : 0;
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * segT,
        y: points[i].y + (points[i + 1].y - points[i].y) * segT,
      };
    }
    target -= segLens[i];
  }
  return points[points.length - 1];
}

// Find closest t on waypoints to a given point
function findClosestTOnWaypoints(points: { x: number; y: number }[], px: number, py: number): number {
  let bestT = 0;
  let bestDist = Infinity;
  for (let t = 0; t <= 1; t += 0.02) {
    const p = getPointOnWaypoints(points, t);
    const d = (p.x - px) ** 2 + (p.y - py) ** 2;
    if (d < bestDist) { bestDist = d; bestT = t; }
  }
  return Math.max(0.05, Math.min(0.95, bestT));
}

export function CustomEdge({
  id,
  source,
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
  selected,
}: EdgeProps) {
  const { theme } = useBoardTheme();
  const isNeuron = theme === 'neuron';
  const { screenToFlowPosition, setEdges } = useReactFlow();
  const [isDragging, setIsDragging] = useState(false);

  // Count outgoing edges from same source to decide label placement
  const sourceOutCount = useStore((s) =>
    s.edges.filter((e) => e.source === source).length
  );

  const edgeData = (data as CustomEdgeData) || {};
  const thickness = edgeData.thickness || 2;
  const label = edgeData.label || '';
  const hasNotes = !!(edgeData.notes && edgeData.notes.trim());
  const orderNumber = edgeData.orderNumber;
  const isReverse = edgeData.direction === 'reverse';
  const EDGE_COLOR = isNeuron ? NEURON_EDGE_COLOR : CLEAN_EDGE_COLOR;
  const bendOffset = edgeData.bendOffset;
  const edgeColor = edgeData.color || (isNeuron ? NEURON_EDGE_COLOR : CLEAN_EDGE_COLOR);

  // Compute paths and positions
  let edgePath: string;
  let labelX: number;
  let labelY: number;
  let bendHandleX: number;
  let bendHandleY: number;
  let defMidX: number;
  let defMidY: number;
  let cleanDragAxis: 'x' | 'y' = 'x';
  let stepWaypoints: { x: number; y: number }[] | null = null;

  if (isNeuron) {
    const result = buildBendableBezier(
      sourceX, sourceY, sourcePosition,
      targetX, targetY, targetPosition,
      bendOffset,
    );
    edgePath = result.path;
    labelX = result.labelX;
    labelY = result.labelY;
    bendHandleX = result.labelX;
    bendHandleY = result.labelY;
    defMidX = result.defMidX;
    defMidY = result.defMidY;
  } else {
    const result = buildCustomStepPath(
      sourceX, sourceY, sourcePosition,
      targetX, targetY, targetPosition,
      bendOffset,
    );
    edgePath = result.path;
    labelX = result.labelX;
    labelY = result.labelY;
    bendHandleX = result.handleX;
    bendHandleY = result.handleY;
    defMidX = result.defHandleX;
    defMidY = result.defHandleY;
    cleanDragAxis = result.dragAxis;
    stepWaypoints = result.waypoints;
  }

  // Point on edge at parameter t (0..1)
  const getPointOnEdge = useCallback((t: number) => {
    if (stepWaypoints) {
      return getPointOnWaypoints(stepWaypoints, t);
    }
    // Quadratic bezier approximation for neuron theme
    return {
      x: (1 - t) * (1 - t) * sourceX + 2 * (1 - t) * t * labelX + t * t * targetX,
      y: (1 - t) * (1 - t) * sourceY + 2 * (1 - t) * t * labelY + t * t * targetY,
    };
  }, [sourceX, sourceY, labelX, labelY, targetX, targetY, stepWaypoints]);

  // When source has multiple outgoing edges, default label near target to avoid clustering
  const defaultLabelPos = sourceOutCount > 1 ? 0.8 : 0.5;
  const labelPos = edgeData.labelPosition ?? defaultLabelPos;
  const labelPoint = getPointOnEdge(labelPos);

  const orderPos = edgeData.orderPosition ?? 0.5;
  const badgePoint = getPointOnEdge(orderPos);

  const findClosestT = useCallback((px: number, py: number) => {
    if (stepWaypoints) {
      return findClosestTOnWaypoints(stepWaypoints, px, py);
    }
    let bestT = 0;
    let bestDist = Infinity;
    for (let t = 0; t <= 1; t += 0.02) {
      const p = getPointOnEdge(t);
      const d = (p.x - px) ** 2 + (p.y - py) ** 2;
      if (d < bestDist) { bestDist = d; bestT = t; }
    }
    return Math.max(0.05, Math.min(0.95, bestT));
  }, [getPointOnEdge, stepWaypoints]);

  // Label drag along edge
  const onLabelMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const onMouseMove = (moveEvent: MouseEvent) => {
      const flowPos = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY });
      const newT = findClosestT(flowPos.x, flowPos.y);
      setEdges((eds) => eds.map((edge) =>
        edge.id === id ? { ...edge, data: { ...edge.data, labelPosition: newT } } : edge
      ));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [id, screenToFlowPosition, findClosestT, setEdges]);

  // Order badge drag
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

  // Bend handle drag
  const onBendMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsDragging(true);

    const onMouseMove = (moveEvent: MouseEvent) => {
      const flowPos = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY });

      setEdges((eds) => eds.map((edge) => {
        if (edge.id !== id) return edge;

        let newOffset: { x: number; y: number };

        if (isNeuron) {
          newOffset = { x: flowPos.x - defMidX, y: flowPos.y - defMidY };
        } else if (cleanDragAxis === 'x') {
          newOffset = { x: flowPos.x - defMidX, y: 0 };
        } else {
          newOffset = { x: 0, y: flowPos.y - defMidY };
        }

        return { ...edge, data: { ...edge.data, bendOffset: newOffset } };
      }));
    };

    const onMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [id, isNeuron, screenToFlowPosition, setEdges, defMidX, defMidY, cleanDragAxis]);

  // Double-click to reset bend
  const onBendDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setEdges((eds) => eds.map((edge) => {
      if (edge.id !== id) return edge;
      const currentData = { ...edge.data } as CustomEdgeData;
      delete currentData.bendOffset;
      return { ...edge, data: currentData };
    }));
  }, [id, setEdges]);

  const cleanCursor = cleanDragAxis === 'x' ? 'ew-resize' : 'ns-resize';

  // Hide bend handle when edge is a straight line (no middle segment to drag)
  // For H→H with same Y: vertical segment has zero height, dragging X is useless
  // For V→V with same X: horizontal segment has zero width, dragging Y is useless
  const isStraightLine =
    (cleanDragAxis === 'x' && Math.abs(sourceY - targetY) < 2) ||
    (cleanDragAxis === 'y' && Math.abs(sourceX - targetX) < 2);

  return (
    <>
      {isNeuron && (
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
      )}

      {/* Invisible wider path for easier clicking */}
      <BaseEdge
        path={edgePath}
        style={{
          strokeWidth: 20,
          stroke: 'transparent',
          cursor: 'pointer',
        }}
      />

      {/* Neuron: glowing underlay when selected */}
      {isNeuron && selected && (
        <BaseEdge
          path={edgePath}
          style={{
            stroke: SELECTED_COLOR,
            strokeWidth: thickness + 4,
            strokeOpacity: 0.3,
            filter: 'blur(2px)',
          }}
        />
      )}

      {/* Main visible path */}
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={{
          ...style,
          stroke: selected ? SELECTED_COLOR : edgeColor,
          strokeWidth: thickness,
          strokeOpacity: selected ? 1 : isNeuron ? 0.7 : 0.65,
          ...(isNeuron
            ? {
                strokeDasharray: '4 6',
                strokeLinecap: 'round' as const,
                animation: `${isReverse ? 'signal-flow-reverse' : 'signal-flow'} ${selected ? '0.5s' : '1.5s'} linear infinite`,
              }
            : {}),
          transition: 'stroke 0.2s, stroke-opacity 0.2s',
        }}
      />

      {/* Neuron: draggable synaptic vesicle / bend handle — only on selection */}
      {isNeuron && (selected || isDragging) && (
        <EdgeLabelRenderer>
          <div
            onMouseDown={onBendMouseDown}
            onDoubleClick={onBendDoubleClick}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${bendHandleX}px, ${bendHandleY}px)`,
              pointerEvents: 'all',
              cursor: 'pointer',
              padding: '12px',
              zIndex: 10,
            }}
            className="nodrag nopan"
          >
            <div
              className="rounded-full transition-all"
              style={{
                width: isDragging ? (thickness + 3) * 2 : (thickness + 1) * 2,
                height: isDragging ? (thickness + 3) * 2 : (thickness + 1) * 2,
                backgroundColor: selected ? SELECTED_COLOR : EDGE_COLOR,
                opacity: isDragging ? 1 : 0.8,
              }}
            />
          </div>
        </EdgeLabelRenderer>
      )}

      {/* Clean: draggable bar handle on middle segment (hidden for straight lines) */}
      {!isNeuron && !isStraightLine && (
        <EdgeLabelRenderer>
          <div
            onMouseDown={onBendMouseDown}
            onDoubleClick={onBendDoubleClick}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${bendHandleX}px, ${bendHandleY}px)`,
              pointerEvents: 'all',
              cursor: cleanCursor,
              padding: '10px',
              zIndex: 10,
            }}
            className="nodrag nopan group"
          >
            <div
              className={`rounded-full transition-all ${
                cleanDragAxis === 'x' ? 'w-1.5 h-5' : 'w-5 h-1.5'
              } ${
                isDragging
                  ? 'bg-blue-400/70'
                  : selected
                    ? 'bg-blue-400/50 group-hover:bg-blue-400/70'
                    : 'bg-transparent group-hover:bg-slate-400/50'
              }`}
            />
          </div>
        </EdgeLabelRenderer>
      )}

      {/* Order number badge — draggable along edge */}
      {orderNumber && edgeData.showOrder && (
        <EdgeLabelRenderer>
          <div
            onMouseDown={onBadgeMouseDown}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${badgePoint.x}px,${badgePoint.y}px)`,
              pointerEvents: 'all',
              cursor: 'grab',
            }}
            className="nodrag nopan"
          >
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm text-white"
              style={{ backgroundColor: edgeData.orderColor || (isNeuron ? '#6366a0' : '#334155') }}
            >
              {orderNumber}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}

      {/* Label + notes indicator — draggable along edge */}
      {(label || hasNotes) && (
        <EdgeLabelRenderer>
          <div
            onMouseDown={onLabelMouseDown}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelPoint.x}px,${labelPoint.y}px)`,
              pointerEvents: 'all',
              cursor: 'grab',
              zIndex: 10,
            }}
            className="nodrag nopan"
          >
            <div className="flex items-center gap-1">
              {label && (
                <div
                  className={
                    isNeuron
                      ? 'bg-background px-2.5 py-1 rounded-full text-xs font-semibold border border-border/50 shadow-sm text-foreground/90'
                      : 'bg-background px-2 py-0.5 rounded text-xs font-medium border border-border shadow-sm text-foreground'
                  }
                >
                  {label}
                </div>
              )}
              {hasNotes && (
                <div
                  className={`rounded-full bg-amber-100 flex items-center justify-center shadow-sm ${
                    isNeuron ? 'w-5 h-5 shadow-md animate-pulse' : 'w-4 h-4'
                  }`}
                  title="Has notes"
                >
                  <svg
                    width={isNeuron ? 12 : 10}
                    height={isNeuron ? 12 : 10}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="3"
                    strokeLinecap="round"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </div>
              )}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
