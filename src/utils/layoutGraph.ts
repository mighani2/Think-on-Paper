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
export const GROUP_PADDING = 40;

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
