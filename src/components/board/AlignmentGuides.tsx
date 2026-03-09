import React from 'react';

export interface GuideLine {
  type: 'horizontal' | 'vertical';
  position: number;
  from: number;
  to: number;
  isDistribution?: boolean;
}

interface AlignmentGuidesProps {
  guides: GuideLine[];
}

const GUIDE_COLOR = '#3b82f6';
const DISTRIBUTION_COLOR = '#f59e0b';

export function AlignmentGuides({ guides }: AlignmentGuidesProps) {
  if (guides.length === 0) return null;
  return (
    <svg
      className="react-flow__alignment-guides"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1000,
        overflow: 'visible'
      }}>
      {guides.map((guide, i) => {
        const color = guide.isDistribution ? DISTRIBUTION_COLOR : GUIDE_COLOR;
        const dashArray = guide.isDistribution ? '3 3' : '4 3';
        if (guide.type === 'vertical') {
          return (
            <g key={i}>
              <line
                x1={guide.position}
                y1={guide.from}
                x2={guide.position}
                y2={guide.to}
                stroke={color}
                strokeWidth={1}
                strokeDasharray={dashArray}
                opacity={0.8} />
              {guide.isDistribution && (
                <circle
                  cx={guide.position}
                  cy={(guide.from + guide.to) / 2}
                  r={3}
                  fill={color}
                  opacity={0.8} />
              )}
            </g>
          );
        }
        return (
          <g key={i}>
            <line
              x1={guide.from}
              y1={guide.position}
              x2={guide.to}
              y2={guide.position}
              stroke={color}
              strokeWidth={1}
              strokeDasharray={dashArray}
              opacity={0.8} />
            {guide.isDistribution && (
              <circle
                cx={(guide.from + guide.to) / 2}
                cy={guide.position}
                r={3}
                fill={color}
                opacity={0.8} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

// Snap threshold in pixels
const SNAP_THRESHOLD = 5;

// Skip node pairs where both nodes are far from the dragged node
const PROXIMITY_THRESHOLD = 1000;

export interface NodeRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SnapCandidate {
  value: number;  // the snap position (top-left x or y for the dragged node)
  distance: number;  // how far the dragged edge/center is from the snap target
  guide: GuideLine;
}

export function getAlignmentGuides(
  draggedNode: NodeRect,
  otherNodes: NodeRect[]
): {
  guides: GuideLine[];
  snapX: number | null;
  snapY: number | null;
} {
  const xCandidates: SnapCandidate[] = [];
  const yCandidates: SnapCandidate[] = [];

  const dLeft = draggedNode.x;
  const dRight = draggedNode.x + draggedNode.width;
  const dCenterX = draggedNode.x + draggedNode.width / 2;
  const dTop = draggedNode.y;
  const dBottom = draggedNode.y + draggedNode.height;
  const dCenterY = draggedNode.y + draggedNode.height / 2;

  // ── 1. Edge & center alignment ──
  for (const other of otherNodes) {
    if (other.id === draggedNode.id) continue;

    const oLeft = other.x;
    const oRight = other.x + other.width;
    const oCenterX = other.x + other.width / 2;
    const oTop = other.y;
    const oBottom = other.y + other.height;
    const oCenterY = other.y + other.height / 2;

    // Vertical alignments (snap X)
    const vChecks = [
      { dragged: dLeft, other: oLeft },
      { dragged: dLeft, other: oCenterX },
      { dragged: dLeft, other: oRight },
      { dragged: dCenterX, other: oLeft },
      { dragged: dCenterX, other: oCenterX },
      { dragged: dCenterX, other: oRight },
      { dragged: dRight, other: oLeft },
      { dragged: dRight, other: oCenterX },
      { dragged: dRight, other: oRight },
    ];

    for (const check of vChecks) {
      const dist = Math.abs(check.dragged - check.other);
      if (dist < SNAP_THRESHOLD) {
        const allY = [dTop, dBottom, oTop, oBottom];
        const offset = check.dragged - dLeft;
        xCandidates.push({
          value: check.other - offset,
          distance: dist,
          guide: {
            type: 'vertical',
            position: check.other,
            from: Math.min(...allY) - 20,
            to: Math.max(...allY) + 20,
          },
        });
      }
    }

    // Horizontal alignments (snap Y)
    const hChecks = [
      { dragged: dTop, other: oTop },
      { dragged: dTop, other: oCenterY },
      { dragged: dTop, other: oBottom },
      { dragged: dCenterY, other: oTop },
      { dragged: dCenterY, other: oCenterY },
      { dragged: dCenterY, other: oBottom },
      { dragged: dBottom, other: oTop },
      { dragged: dBottom, other: oCenterY },
      { dragged: dBottom, other: oBottom },
    ];

    for (const check of hChecks) {
      const dist = Math.abs(check.dragged - check.other);
      if (dist < SNAP_THRESHOLD) {
        const allX = [dLeft, dRight, oLeft, oRight];
        const offset = check.dragged - dTop;
        yCandidates.push({
          value: check.other - offset,
          distance: dist,
          guide: {
            type: 'horizontal',
            position: check.other,
            from: Math.min(...allX) - 20,
            to: Math.max(...allX) + 20,
          },
        });
      }
    }
  }

  // ── 2. Midpoint / distribution snapping ──
  for (let i = 0; i < otherNodes.length; i++) {
    const a = otherNodes[i];
    // Skip nodes far from the dragged node to avoid O(n²) perf hit
    if (
      Math.abs(a.x + a.width / 2 - dCenterX) > PROXIMITY_THRESHOLD &&
      Math.abs(a.y + a.height / 2 - dCenterY) > PROXIMITY_THRESHOLD
    ) continue;

    for (let j = i + 1; j < otherNodes.length; j++) {
      const b = otherNodes[j];
      if (
        Math.abs(b.x + b.width / 2 - dCenterX) > PROXIMITY_THRESHOLD &&
        Math.abs(b.y + b.height / 2 - dCenterY) > PROXIMITY_THRESHOLD
      ) continue;

      const aCenterX = a.x + a.width / 2;
      const bCenterX = b.x + b.width / 2;
      const aCenterY = a.y + a.height / 2;
      const bCenterY = b.y + b.height / 2;

      // Midpoint X between two nodes' centers
      const midX = (aCenterX + bCenterX) / 2;
      const midXDist = Math.abs(dCenterX - midX);
      if (midXDist < SNAP_THRESHOLD) {
        const allY = [dTop, dBottom, a.y, a.y + a.height, b.y, b.y + b.height];
        xCandidates.push({
          value: midX - draggedNode.width / 2,
          distance: midXDist,
          guide: {
            type: 'vertical',
            position: midX,
            from: Math.min(...allY) - 20,
            to: Math.max(...allY) + 20,
            isDistribution: true,
          },
        });
      }

      // Midpoint Y between two nodes' centers
      const midY = (aCenterY + bCenterY) / 2;
      const midYDist = Math.abs(dCenterY - midY);
      if (midYDist < SNAP_THRESHOLD) {
        const allX = [dLeft, dRight, a.x, a.x + a.width, b.x, b.x + b.width];
        yCandidates.push({
          value: midY - draggedNode.height / 2,
          distance: midYDist,
          guide: {
            type: 'horizontal',
            position: midY,
            from: Math.min(...allX) - 20,
            to: Math.max(...allX) + 20,
            isDistribution: true,
          },
        });
      }

      // ── Equal gap distribution (edge-to-edge) ──
      // Horizontal: equal gap between nodes arranged left-to-right
      const sortedX = [a, b].sort((n1, n2) => n1.x - n2.x);
      const gapAB = sortedX[1].x - (sortedX[0].x + sortedX[0].width);

      if (gapAB > 0) {
        const allY = [dTop, dBottom, a.y, a.y + a.height, b.y, b.y + b.height];
        const yFrom = Math.min(...allY) - 10;
        const yTo = Math.max(...allY) + 10;

        // Dragged node to the left of the leftmost
        const snapLeftOfLeft = sortedX[0].x - gapAB - draggedNode.width;
        const distLeft = Math.abs(dLeft - snapLeftOfLeft);
        if (distLeft < SNAP_THRESHOLD) {
          xCandidates.push({
            value: snapLeftOfLeft,
            distance: distLeft,
            guide: {
              type: 'vertical',
              position: snapLeftOfLeft + draggedNode.width + gapAB / 2,
              from: yFrom, to: yTo,
              isDistribution: true,
            },
          });
        }

        // Dragged node to the right of the rightmost
        const rightmostEnd = sortedX[1].x + sortedX[1].width;
        const snapRightOfRight = rightmostEnd + gapAB;
        const distRight = Math.abs(dLeft - snapRightOfRight);
        if (distRight < SNAP_THRESHOLD) {
          xCandidates.push({
            value: snapRightOfRight,
            distance: distRight,
            guide: {
              type: 'vertical',
              position: rightmostEnd + gapAB / 2,
              from: yFrom, to: yTo,
              isDistribution: true,
            },
          });
        }

        // Dragged node between them with equal gaps
        const midGapX = sortedX[0].x + sortedX[0].width + (gapAB - draggedNode.width) / 2;
        const distMid = Math.abs(dLeft - midGapX);
        if (distMid < SNAP_THRESHOLD) {
          xCandidates.push({
            value: midGapX,
            distance: distMid,
            guide: {
              type: 'vertical',
              position: midGapX + draggedNode.width / 2,
              from: yFrom, to: yTo,
              isDistribution: true,
            },
          });
        }
      }

      // Vertical: equal gap between nodes arranged top-to-bottom
      const sortedY = [a, b].sort((n1, n2) => n1.y - n2.y);
      const gapABY = sortedY[1].y - (sortedY[0].y + sortedY[0].height);

      if (gapABY > 0) {
        const allX = [dLeft, dRight, a.x, a.x + a.width, b.x, b.x + b.width];
        const xFrom = Math.min(...allX) - 10;
        const xTo = Math.max(...allX) + 10;

        // Dragged above the topmost
        const snapAboveTop = sortedY[0].y - gapABY - draggedNode.height;
        const distAbove = Math.abs(dTop - snapAboveTop);
        if (distAbove < SNAP_THRESHOLD) {
          yCandidates.push({
            value: snapAboveTop,
            distance: distAbove,
            guide: {
              type: 'horizontal',
              position: snapAboveTop + draggedNode.height + gapABY / 2,
              from: xFrom, to: xTo,
              isDistribution: true,
            },
          });
        }

        // Dragged below the bottommost
        const bottomEnd = sortedY[1].y + sortedY[1].height;
        const snapBelowBottom = bottomEnd + gapABY;
        const distBelow = Math.abs(dTop - snapBelowBottom);
        if (distBelow < SNAP_THRESHOLD) {
          yCandidates.push({
            value: snapBelowBottom,
            distance: distBelow,
            guide: {
              type: 'horizontal',
              position: bottomEnd + gapABY / 2,
              from: xFrom, to: xTo,
              isDistribution: true,
            },
          });
        }

        // Dragged between them with equal gaps
        const midGapY = sortedY[0].y + sortedY[0].height + (gapABY - draggedNode.height) / 2;
        const distMidY = Math.abs(dTop - midGapY);
        if (distMidY < SNAP_THRESHOLD) {
          yCandidates.push({
            value: midGapY,
            distance: distMidY,
            guide: {
              type: 'horizontal',
              position: midGapY + draggedNode.height / 2,
              from: xFrom, to: xTo,
              isDistribution: true,
            },
          });
        }
      }
    }
  }

  // Pick the closest snap for each axis
  const bestX = pickClosestSnap(xCandidates);
  const bestY = pickClosestSnap(yCandidates);

  // Collect all guides (not just the snapped one) so users see all alignments
  const allGuides = [
    ...xCandidates.map((c) => c.guide),
    ...yCandidates.map((c) => c.guide),
  ];

  // Deduplicate guides
  const uniqueGuides: GuideLine[] = [];
  for (const g of allGuides) {
    const existing = uniqueGuides.find(
      (u) =>
        u.type === g.type &&
        Math.abs(u.position - g.position) < 1 &&
        u.isDistribution === g.isDistribution
    );
    if (!existing) {
      uniqueGuides.push(g);
    } else {
      existing.from = Math.min(existing.from, g.from);
      existing.to = Math.max(existing.to, g.to);
    }
  }

  return {
    guides: uniqueGuides,
    snapX: bestX,
    snapY: bestY,
  };
}

/** Pick the snap candidate with the smallest distance */
function pickClosestSnap(candidates: SnapCandidate[]): number | null {
  if (candidates.length === 0) return null;
  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].distance < best.distance) {
      best = candidates[i];
    }
  }
  return best.value;
}
