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

              {guide.isDistribution &&
              <>
                  <circle
                  cx={guide.position}
                  cy={(guide.from + guide.to) / 2}
                  r={3}
                  fill={color}
                  opacity={0.8} />

                </>
              }
            </g>);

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

            {guide.isDistribution &&
            <>
                <circle
                cx={(guide.from + guide.to) / 2}
                cy={guide.position}
                r={3}
                fill={color}
                opacity={0.8} />

              </>
            }
          </g>);

      })}
    </svg>);

}
// Snap threshold in pixels
const SNAP_THRESHOLD = 5;
interface NodeRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
export function getAlignmentGuides(
draggedNode: NodeRect,
otherNodes: NodeRect[])
: {
  guides: GuideLine[];
  snapX: number | null;
  snapY: number | null;
} {
  const guides: GuideLine[] = [];
  let snapX: number | null = null;
  let snapY: number | null = null;
  const dLeft = draggedNode.x;
  const dRight = draggedNode.x + draggedNode.width;
  const dCenterX = draggedNode.x + draggedNode.width / 2;
  const dTop = draggedNode.y;
  const dBottom = draggedNode.y + draggedNode.height;
  const dCenterY = draggedNode.y + draggedNode.height / 2;
  // ── 1. Edge & center alignment (existing) ──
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
    {
      dragged: dLeft,
      other: oLeft
    },
    {
      dragged: dLeft,
      other: oCenterX
    },
    {
      dragged: dLeft,
      other: oRight
    },
    {
      dragged: dCenterX,
      other: oLeft
    },
    {
      dragged: dCenterX,
      other: oCenterX
    },
    {
      dragged: dCenterX,
      other: oRight
    },
    {
      dragged: dRight,
      other: oLeft
    },
    {
      dragged: dRight,
      other: oCenterX
    },
    {
      dragged: dRight,
      other: oRight
    }];

    for (const check of vChecks) {
      if (Math.abs(check.dragged - check.other) < SNAP_THRESHOLD) {
        const allY = [dTop, dBottom, oTop, oBottom];
        guides.push({
          type: 'vertical',
          position: check.other,
          from: Math.min(...allY) - 20,
          to: Math.max(...allY) + 20
        });
        if (snapX === null) {
          const offset = check.dragged - dLeft;
          snapX = check.other - offset;
        }
      }
    }
    // Horizontal alignments (snap Y)
    const hChecks = [
    {
      dragged: dTop,
      other: oTop
    },
    {
      dragged: dTop,
      other: oCenterY
    },
    {
      dragged: dTop,
      other: oBottom
    },
    {
      dragged: dCenterY,
      other: oTop
    },
    {
      dragged: dCenterY,
      other: oCenterY
    },
    {
      dragged: dCenterY,
      other: oBottom
    },
    {
      dragged: dBottom,
      other: oTop
    },
    {
      dragged: dBottom,
      other: oCenterY
    },
    {
      dragged: dBottom,
      other: oBottom
    }];

    for (const check of hChecks) {
      if (Math.abs(check.dragged - check.other) < SNAP_THRESHOLD) {
        const allX = [dLeft, dRight, oLeft, oRight];
        guides.push({
          type: 'horizontal',
          position: check.other,
          from: Math.min(...allX) - 20,
          to: Math.max(...allX) + 20
        });
        if (snapY === null) {
          const offset = check.dragged - dTop;
          snapY = check.other - offset;
        }
      }
    }
  }
  // ── 2. Midpoint / distribution snapping ──
  // Check all pairs of other nodes for center midpoints
  for (let i = 0; i < otherNodes.length; i++) {
    for (let j = i + 1; j < otherNodes.length; j++) {
      const a = otherNodes[i];
      const b = otherNodes[j];
      const aCenterX = a.x + a.width / 2;
      const bCenterX = b.x + b.width / 2;
      const aCenterY = a.y + a.height / 2;
      const bCenterY = b.y + b.height / 2;
      // Midpoint X between two nodes' centers
      const midX = (aCenterX + bCenterX) / 2;
      if (Math.abs(dCenterX - midX) < SNAP_THRESHOLD) {
        const allY = [dTop, dBottom, a.y, a.y + a.height, b.y, b.y + b.height];
        guides.push({
          type: 'vertical',
          position: midX,
          from: Math.min(...allY) - 20,
          to: Math.max(...allY) + 20,
          isDistribution: true
        });
        if (snapX === null) {
          snapX = midX - draggedNode.width / 2;
        }
      }
      // Midpoint Y between two nodes' centers
      const midY = (aCenterY + bCenterY) / 2;
      if (Math.abs(dCenterY - midY) < SNAP_THRESHOLD) {
        const allX = [dLeft, dRight, a.x, a.x + a.width, b.x, b.x + b.width];
        guides.push({
          type: 'horizontal',
          position: midY,
          from: Math.min(...allX) - 20,
          to: Math.max(...allX) + 20,
          isDistribution: true
        });
        if (snapY === null) {
          snapY = midY - draggedNode.height / 2;
        }
      }
      // ── Equal gap distribution (edge-to-edge) ──
      // Horizontal: equal gap between nodes arranged left-to-right
      const sortedX = [a, b].sort((n1, n2) => n1.x - n2.x);
      const gapBetweenAB = sortedX[1].x - (sortedX[0].x + sortedX[0].width);
      if (gapBetweenAB > 0) {
        // Check if dragged node to the left of the leftmost creates equal gap
        const snapLeftOfLeft = sortedX[0].x - gapBetweenAB - draggedNode.width;
        if (
        Math.abs(dLeft - snapLeftOfLeft) < SNAP_THRESHOLD &&
        snapX === null)
        {
          snapX = snapLeftOfLeft;
          const allY = [dTop, dBottom, a.y, a.y + a.height, b.y, b.y + b.height];
          guides.push({
            type: 'vertical',
            position: snapLeftOfLeft + draggedNode.width + gapBetweenAB / 2,
            from: Math.min(...allY) - 10,
            to: Math.max(...allY) + 10,
            isDistribution: true
          });
        }
        // Check if dragged node to the right of the rightmost creates equal gap
        const rightmostEnd = sortedX[1].x + sortedX[1].width;
        const snapRightOfRight = rightmostEnd + gapBetweenAB;
        if (
        Math.abs(dLeft - snapRightOfRight) < SNAP_THRESHOLD &&
        snapX === null)
        {
          snapX = snapRightOfRight;
          const allY = [dTop, dBottom, a.y, a.y + a.height, b.y, b.y + b.height];
          guides.push({
            type: 'vertical',
            position: rightmostEnd + gapBetweenAB / 2,
            from: Math.min(...allY) - 10,
            to: Math.max(...allY) + 10,
            isDistribution: true
          });
        }
        // Check if dragged node between them creates equal gaps
        const midGapX =
        sortedX[0].x +
        sortedX[0].width +
        (gapBetweenAB - draggedNode.width) / 2;
        if (Math.abs(dLeft - midGapX) < SNAP_THRESHOLD && snapX === null) {
          snapX = midGapX;
          const allY = [dTop, dBottom, a.y, a.y + a.height, b.y, b.y + b.height];
          guides.push({
            type: 'vertical',
            position: midGapX + draggedNode.width / 2,
            from: Math.min(...allY) - 10,
            to: Math.max(...allY) + 10,
            isDistribution: true
          });
        }
      }
      // Vertical: equal gap between nodes arranged top-to-bottom
      const sortedY = [a, b].sort((n1, n2) => n1.y - n2.y);
      const gapBetweenABY = sortedY[1].y - (sortedY[0].y + sortedY[0].height);
      if (gapBetweenABY > 0) {
        // Dragged above the topmost
        const snapAboveTop = sortedY[0].y - gapBetweenABY - draggedNode.height;
        if (Math.abs(dTop - snapAboveTop) < SNAP_THRESHOLD && snapY === null) {
          snapY = snapAboveTop;
          const allX = [dLeft, dRight, a.x, a.x + a.width, b.x, b.x + b.width];
          guides.push({
            type: 'horizontal',
            position: snapAboveTop + draggedNode.height + gapBetweenABY / 2,
            from: Math.min(...allX) - 10,
            to: Math.max(...allX) + 10,
            isDistribution: true
          });
        }
        // Dragged below the bottommost
        const bottomEnd = sortedY[1].y + sortedY[1].height;
        const snapBelowBottom = bottomEnd + gapBetweenABY;
        if (
        Math.abs(dTop - snapBelowBottom) < SNAP_THRESHOLD &&
        snapY === null)
        {
          snapY = snapBelowBottom;
          const allX = [dLeft, dRight, a.x, a.x + a.width, b.x, b.x + b.width];
          guides.push({
            type: 'horizontal',
            position: bottomEnd + gapBetweenABY / 2,
            from: Math.min(...allX) - 10,
            to: Math.max(...allX) + 10,
            isDistribution: true
          });
        }
        // Dragged between them with equal gaps
        const midGapY =
        sortedY[0].y +
        sortedY[0].height +
        (gapBetweenABY - draggedNode.height) / 2;
        if (Math.abs(dTop - midGapY) < SNAP_THRESHOLD && snapY === null) {
          snapY = midGapY;
          const allX = [dLeft, dRight, a.x, a.x + a.width, b.x, b.x + b.width];
          guides.push({
            type: 'horizontal',
            position: midGapY + draggedNode.height / 2,
            from: Math.min(...allX) - 10,
            to: Math.max(...allX) + 10,
            isDistribution: true
          });
        }
      }
    }
  }
  // Deduplicate guides
  const uniqueGuides: GuideLine[] = [];
  for (const g of guides) {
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
    snapX,
    snapY
  };
}