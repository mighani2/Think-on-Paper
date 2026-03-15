/**
 * Computes the shortest-path distance (in hops) between two nodes
 * using BFS over an undirected adjacency list built from edges.
 *
 * Returns 0 if sourceId === targetId, -1 if nodes are not connected.
 */
export function computeGraphDistance(
  nodes: Array<{ id: string }>,
  edges: Array<{ source: string; target: string }>,
  sourceId: string,
  targetId: string,
): number {
  if (sourceId === targetId) return 0;

  // Build undirected adjacency list
  const adj = new Map<string, string[]>();
  for (const node of nodes) {
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    adj.get(edge.source)?.push(edge.target);
    adj.get(edge.target)?.push(edge.source);
  }

  // BFS
  const visited = new Set<string>();
  const queue: Array<{ id: string; dist: number }> = [{ id: sourceId, dist: 0 }];
  visited.add(sourceId);

  while (queue.length > 0) {
    const { id, dist } = queue.shift()!;
    const neighbors = adj.get(id) || [];
    for (const neighbor of neighbors) {
      if (neighbor === targetId) return dist + 1;
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push({ id: neighbor, dist: dist + 1 });
      }
    }
  }

  return -1;
}
