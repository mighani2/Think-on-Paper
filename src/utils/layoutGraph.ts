import dagre from '@dagrejs/dagre';

interface LayoutNode {
  id: string;
  width?: number;
  height?: number;
  groupId?: string;
}

interface LayoutEdge {
  source: string;
  target: string;
}

interface LayoutResult {
  positions: Map<string, { x: number; y: number }>;
  graphWidth: number;
  graphHeight: number;
}

const DEFAULT_NODE_WIDTH = 180;
const DEFAULT_NODE_HEIGHT = 60;
export const GROUP_PADDING = 60;
const GROUP_HEADER_HEIGHT = 40;

// Internal layout spacing (within groups)
const INNER_NODESEP = 80;
const INNER_RANKSEP = 60;

// Top-level layout spacing (between groups — more breathing room)
const OUTER_NODESEP = 100;
const OUTER_RANKSEP = 120;

/**
 * Layout a directed graph using dagre (top-to-bottom).
 * Returns absolute positions for all nodes.
 */
export function layoutGraph(
  nodes: LayoutNode[],
  edges: LayoutEdge[],
): LayoutResult {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: 'TB',
    nodesep: 60,
    ranksep: 80,
    marginx: 20,
    marginy: 20,
  });
  g.setDefaultEdgeLabel(() => ({}));

  for (const node of nodes) {
    g.setNode(node.id, {
      width: node.width ?? DEFAULT_NODE_WIDTH,
      height: node.height ?? DEFAULT_NODE_HEIGHT,
    });
  }

  for (const edge of edges) {
    if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
      g.setEdge(edge.source, edge.target);
    }
  }

  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  for (const node of nodes) {
    const pos = g.node(node.id);
    if (pos) {
      // dagre returns center positions; convert to top-left for React Flow
      positions.set(node.id, {
        x: pos.x - (node.width ?? DEFAULT_NODE_WIDTH) / 2,
        y: pos.y - (node.height ?? DEFAULT_NODE_HEIGHT) / 2,
      });
    }
  }

  const graph = g.graph();
  return {
    positions,
    graphWidth: graph.width ?? 400,
    graphHeight: graph.height ?? 300,
  };
}

/**
 * Compute bounding boxes for groups based on their children's positions.
 * Returns group position and dimensions with padding.
 */
export function computeGroupBounds(
  groupId: string,
  childIds: string[],
  positions: Map<string, { x: number; y: number }>,
): { x: number; y: number; width: number; height: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const id of childIds) {
    const pos = positions.get(id);
    if (!pos) continue;
    minX = Math.min(minX, pos.x);
    minY = Math.min(minY, pos.y);
    maxX = Math.max(maxX, pos.x + DEFAULT_NODE_WIDTH);
    maxY = Math.max(maxY, pos.y + DEFAULT_NODE_HEIGHT);
  }

  if (minX === Infinity) {
    return { x: 0, y: 0, width: 300, height: 200 };
  }

  return {
    x: minX - GROUP_PADDING,
    y: minY - GROUP_PADDING,
    width: maxX - minX + GROUP_PADDING * 2,
    height: maxY - minY + GROUP_PADDING * 2,
  };
}

// ── Two-pass hierarchical layout ──────────────────────────────────────────────

interface GroupInput {
  id: string;
  childIds: string[];
}

interface GroupLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  childPositions: Map<string, { x: number; y: number }>;
}

export interface HierarchicalLayoutResult {
  positions: Map<string, { x: number; y: number }>;
  groupLayouts: Map<string, GroupLayout>;
  graphWidth: number;
  graphHeight: number;
}

/**
 * Two-pass hierarchical layout that prevents group overlaps.
 *
 * Pass 1: Layout each group's children internally (mini dagre per group).
 * Pass 2: Layout groups (as large rectangles) and ungrouped nodes at the top level.
 */
export function layoutGraphHierarchical(
  nodes: LayoutNode[],
  edges: LayoutEdge[],
  groups: GroupInput[],
): HierarchicalLayoutResult {
  // Build set of grouped node IDs for quick lookup
  const nodeToGroup = new Map<string, string>();
  for (const group of groups) {
    for (const childId of group.childIds) {
      nodeToGroup.set(childId, group.id);
    }
  }

  // Identify ungrouped nodes
  const ungroupedNodes = nodes.filter(n => !nodeToGroup.has(n.id));

  // ── Pass 1: Internal group layouts ──────────────────────────────────────────

  const groupLayouts = new Map<string, GroupLayout>();

  for (const group of groups) {
    const childIds = new Set(group.childIds);
    const children = nodes.filter(n => childIds.has(n.id));

    if (children.length === 0) continue;

    // Intra-group edges only
    const intraEdges = edges.filter(e => childIds.has(e.source) && childIds.has(e.target));

    const g = new dagre.graphlib.Graph();
    g.setGraph({
      rankdir: 'TB',
      nodesep: INNER_NODESEP,
      ranksep: INNER_RANKSEP,
      marginx: 20,
      marginy: 20,
    });
    g.setDefaultEdgeLabel(() => ({}));

    for (const node of children) {
      g.setNode(node.id, {
        width: node.width ?? DEFAULT_NODE_WIDTH,
        height: node.height ?? DEFAULT_NODE_HEIGHT,
      });
    }
    for (const edge of intraEdges) {
      if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
        g.setEdge(edge.source, edge.target);
      }
    }

    dagre.layout(g);

    // Convert center → top-left and find bounds
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const rawPositions = new Map<string, { x: number; y: number }>();

    for (const node of children) {
      const pos = g.node(node.id);
      if (!pos) continue;
      const w = node.width ?? DEFAULT_NODE_WIDTH;
      const h = node.height ?? DEFAULT_NODE_HEIGHT;
      const x = pos.x - w / 2;
      const y = pos.y - h / 2;
      rawPositions.set(node.id, { x, y });
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + w);
      maxY = Math.max(maxY, y + h);
    }

    // Normalize positions to (0,0) + padding + header offset
    const childPositions = new Map<string, { x: number; y: number }>();
    for (const [id, pos] of rawPositions) {
      childPositions.set(id, {
        x: pos.x - minX + GROUP_PADDING,
        y: pos.y - minY + GROUP_PADDING + GROUP_HEADER_HEIGHT,
      });
    }

    const groupWidth = (maxX - minX) + GROUP_PADDING * 2;
    const groupHeight = (maxY - minY) + GROUP_PADDING * 2 + GROUP_HEADER_HEIGHT;

    groupLayouts.set(group.id, {
      x: 0, // will be set in Pass 2
      y: 0,
      width: groupWidth,
      height: groupHeight,
      childPositions,
    });
  }

  // ── Pass 2: Top-level layout ────────────────────────────────────────────────

  const topG = new dagre.graphlib.Graph();
  topG.setGraph({
    rankdir: 'TB',
    nodesep: OUTER_NODESEP,
    ranksep: OUTER_RANKSEP,
    marginx: 20,
    marginy: 20,
  });
  topG.setDefaultEdgeLabel(() => ({}));

  // Add groups as large rectangular nodes
  for (const [groupId, gl] of groupLayouts) {
    topG.setNode(groupId, { width: gl.width, height: gl.height });
  }

  // Add ungrouped nodes
  for (const node of ungroupedNodes) {
    topG.setNode(node.id, {
      width: node.width ?? DEFAULT_NODE_WIDTH,
      height: node.height ?? DEFAULT_NODE_HEIGHT,
    });
  }

  // Add inter-group / cross-boundary edges (deduplicated by top-level entity pair)
  const addedTopEdges = new Set<string>();

  function topLevelId(nodeId: string): string {
    return nodeToGroup.get(nodeId) ?? nodeId;
  }

  for (const edge of edges) {
    const topSource = topLevelId(edge.source);
    const topTarget = topLevelId(edge.target);
    if (topSource === topTarget) continue; // intra-group edge, handled in Pass 1
    const key = `${topSource}->${topTarget}`;
    if (addedTopEdges.has(key)) continue;
    addedTopEdges.add(key);
    if (topG.hasNode(topSource) && topG.hasNode(topTarget)) {
      topG.setEdge(topSource, topTarget);
    }
  }

  dagre.layout(topG);

  // ── Combine results ─────────────────────────────────────────────────────────

  const finalPositions = new Map<string, { x: number; y: number }>();

  // Position groups and their children
  for (const [groupId, gl] of groupLayouts) {
    const topPos = topG.node(groupId);
    if (!topPos) continue;
    const groupX = topPos.x - gl.width / 2;
    const groupY = topPos.y - gl.height / 2;
    gl.x = groupX;
    gl.y = groupY;

    // Absolute positions for children = group origin + relative child position
    for (const [childId, relPos] of gl.childPositions) {
      finalPositions.set(childId, {
        x: groupX + relPos.x,
        y: groupY + relPos.y,
      });
    }
  }

  // Ungrouped node positions
  for (const node of ungroupedNodes) {
    const pos = topG.node(node.id);
    if (!pos) continue;
    finalPositions.set(node.id, {
      x: pos.x - (node.width ?? DEFAULT_NODE_WIDTH) / 2,
      y: pos.y - (node.height ?? DEFAULT_NODE_HEIGHT) / 2,
    });
  }

  const graph = topG.graph();
  return {
    positions: finalPositions,
    groupLayouts,
    graphWidth: graph.width ?? 400,
    graphHeight: graph.height ?? 300,
  };
}
