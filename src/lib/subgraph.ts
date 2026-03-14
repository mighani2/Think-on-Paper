import { Node, Edge } from '@xyflow/react';

/**
 * Extract the connected sub-graph (target + 1-hop neighbors) for focused LLM context.
 * Excludes advisor and question node types from the result.
 */
export function extractSubgraph(
  targetNodeId: string,
  allNodes: Node[],
  allEdges: Edge[]
): { nodes: Node[]; edges: Edge[] } {
  // 1. Find all edges connected to target node
  const connectedEdges = allEdges.filter(
    (e) => e.source === targetNodeId || e.target === targetNodeId
  );
  // 2. Collect neighbor IDs (target + 1-hop neighbors)
  const neighborIds = new Set<string>([targetNodeId]);
  for (const edge of connectedEdges) {
    neighborIds.add(edge.source);
    neighborIds.add(edge.target);
  }
  // 3. Filter nodes -- exclude advisor and question node types from LLM context
  const subNodes = allNodes.filter(
    (n) => neighborIds.has(n.id) && n.type !== 'advisor' && n.type !== 'question'
  );
  // 4. Filter edges between remaining sub-graph nodes only
  const subNodeIds = new Set(subNodes.map((n) => n.id));
  const subEdges = connectedEdges.filter(
    (e) => subNodeIds.has(e.source) && subNodeIds.has(e.target)
  );
  return { nodes: subNodes, edges: subEdges };
}

/**
 * Strip spatial data from nodes/edges before sending to the API.
 * The LLM only needs topology and content.
 */
export function prepareSubgraphForAPI(nodes: Node[], edges: Edge[]) {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type,
      data: { label: n.data?.label, notes: n.data?.notes },
      parentId: n.parentId,
    })),
    edges: edges.map((e) => ({
      source: e.source,
      target: e.target,
      data: e.data,
    })),
  };
}
