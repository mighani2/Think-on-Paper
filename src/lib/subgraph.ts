import { Node, Edge } from '@xyflow/react';

/** Check if a node has real user content (not an empty placeholder) */
function hasContent(n: Node): boolean {
  const label = (n.data?.label as string) || '';
  const trimmed = label.trim().toLowerCase();
  // Filter out empty nodes and default placeholder text
  if (!trimmed || trimmed === 'new thought...' || trimmed === 'new thought' || trimmed === 'type a thought...') {
    return false;
  }
  return true;
}

/**
 * Extract the connected sub-graph (target + 1-hop neighbors) for focused LLM context.
 * Excludes advisor and question node types and empty placeholder nodes.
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
  // 3. Filter nodes -- exclude advisor, question, and empty placeholder nodes
  const subNodes = allNodes.filter(
    (n) => neighborIds.has(n.id) && n.type !== 'advisor' && n.type !== 'question' && hasContent(n)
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

/**
 * Extract all nodes inside a group and edges between them.
 * Includes the group itself and any edges connecting group members to outside nodes.
 * Excludes advisor and question node types.
 */
export function extractGroupSubgraph(
  groupId: string,
  allNodes: Node[],
  allEdges: Edge[]
): { nodes: Node[]; edges: Edge[] } {
  // Collect the group node + all children parented to it
  const groupNode = allNodes.find((n) => n.id === groupId);
  const childNodes = allNodes.filter(
    (n) => n.parentId === groupId && n.type !== 'advisor' && n.type !== 'question'
      && hasContent(n) // Skip empty/placeholder nodes
  );
  const memberIds = new Set<string>(childNodes.map((n) => n.id));
  if (groupNode) memberIds.add(groupId);

  // Only include edges where BOTH endpoints are group members
  // This avoids pulling in unrelated external nodes
  const subEdges = allEdges.filter(
    (e) => memberIds.has(e.source) && memberIds.has(e.target)
  );

  const subNodes = allNodes.filter(
    (n) => memberIds.has(n.id) && n.type !== 'advisor' && n.type !== 'question'
  );

  return { nodes: subNodes, edges: subEdges };
}

/**
 * Extract ancestors of a target node by following inbound edges recursively.
 * Traverses up to 3 levels deep. Excludes advisor and question node types.
 */
export function extractAncestors(
  targetNodeId: string,
  allNodes: Node[],
  allEdges: Edge[]
): { nodes: Node[]; edges: Edge[] } {
  const visited = new Set<string>();
  const collectedNodeIds = new Set<string>([targetNodeId]);
  const collectedEdges: Edge[] = [];

  // BFS inbound traversal, max 3 levels
  let frontier = [targetNodeId];
  for (let depth = 0; depth < 3 && frontier.length > 0; depth++) {
    const nextFrontier: string[] = [];
    for (const nodeId of frontier) {
      if (visited.has(nodeId)) continue;
      visited.add(nodeId);

      // Find inbound edges (edges where target === nodeId)
      const inbound = allEdges.filter((e) => e.target === nodeId);
      for (const edge of inbound) {
        collectedEdges.push(edge);
        if (!collectedNodeIds.has(edge.source)) {
          collectedNodeIds.add(edge.source);
          nextFrontier.push(edge.source);
        }
      }
    }
    frontier = nextFrontier;
  }

  // Filter nodes — exclude advisor and question types
  const nodes = allNodes.filter(
    (n) => collectedNodeIds.has(n.id) && n.type !== 'advisor' && n.type !== 'question'
  );

  // Only keep edges where both endpoints are in the filtered nodes
  const finalNodeIds = new Set(nodes.map((n) => n.id));
  const edges = collectedEdges.filter(
    (e) => finalNodeIds.has(e.source) && finalNodeIds.has(e.target)
  );

  return { nodes, edges };
}

/**
 * Prepare the full canvas for the scan API endpoint.
 * Filters out advisor/question nodes and ghost edges — only user-created content.
 * Same output shape as prepareSubgraphForAPI.
 */
export function prepareFullCanvasForAPI(nodes: Node[], edges: Edge[]) {
  const filteredNodes = nodes.filter(
    (n) => n.type !== 'advisor' && n.type !== 'question'
  );
  const filteredEdges = edges.filter(
    (e) => e.type !== 'ghost'
  );
  const nodeIds = new Set(filteredNodes.map((n) => n.id));
  const validEdges = filteredEdges.filter(
    (e) => nodeIds.has(e.source) && nodeIds.has(e.target)
  );

  return {
    nodes: filteredNodes.map((n) => ({
      id: n.id,
      type: n.type,
      data: { label: n.data?.label, notes: n.data?.notes },
      parentId: n.parentId,
    })),
    edges: validEdges.map((e) => ({
      source: e.source,
      target: e.target,
      data: e.data,
    })),
  };
}
