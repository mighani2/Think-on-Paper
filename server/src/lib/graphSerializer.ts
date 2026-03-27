/**
 * Graph Serializer — converts React Flow nodes/edges to LLM-friendly JSON.
 *
 * Design decisions (per CONTEXT.md):
 *  - Full node content (title + complete rich text notes, no truncation)
 *  - Full edge metadata (label, direction, thickness/weight, notes)
 *  - NO spatial coordinates (x/y positions stripped)
 *  - Group membership represented (children nested inside group)
 */

// ── Output types ────────────────────────────────────────────────────────────

export interface SerializedThought {
  id: string;
  title: string;
  notes: string;
  color: string;
}

export interface SerializedGroup {
  id: string;
  title: string;
  children: SerializedThought[];
}

export interface SerializedConnection {
  from: string;
  to: string;
  label: string;
  direction: string;
  weight: number;
  notes: string;
}

export interface SerializedGraphSummary {
  total_thoughts: number;
  total_groups: number;
  total_connections: number;
}

export interface SerializedGraph {
  groups: SerializedGroup[];
  ungrouped_thoughts: SerializedThought[];
  connections: SerializedConnection[];
  summary: SerializedGraphSummary;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function toSerializedThought(node: any): SerializedThought {
  return {
    id: node.id,
    title: node.data?.label ?? '',
    notes: node.data?.notes ?? '',
    color: node.data?.color ?? '',
  };
}

// ── Public API ──────────────────────────────────────────────────────────────

/**
 * Serialize React Flow nodes and edges into an LLM-friendly structure.
 * Strips all spatial data (position, x, y).
 */
export function serializeGraph(nodes: any[], edges: any[]): SerializedGraph {
  const groupNodes = nodes.filter((n) => n.type === 'group');
  const thoughtNodes = nodes.filter((n) => n.type !== 'group');

  // Build groups with nested children
  const groups: SerializedGroup[] = groupNodes.map((g) => ({
    id: g.id,
    title: g.data?.label ?? '',
    children: thoughtNodes
      .filter((t) => t.parentId === g.id)
      .map(toSerializedThought),
  }));

  // Ungrouped thoughts have no parentId (or parentId not matching any group)
  const groupIds = new Set(groupNodes.map((g) => g.id));
  const ungrouped_thoughts: SerializedThought[] = thoughtNodes
    .filter((t) => !t.parentId || !groupIds.has(t.parentId))
    .map(toSerializedThought);

  // Connections
  const connections: SerializedConnection[] = edges.map((e) => ({
    from: e.source,
    to: e.target,
    label: e.data?.label ?? '',
    direction: e.data?.direction ?? 'forward',
    weight: e.data?.thickness ?? 1,
    notes: e.data?.notes ?? '',
  }));

  return {
    groups,
    ungrouped_thoughts,
    connections,
    summary: {
      total_thoughts: thoughtNodes.length,
      total_groups: groupNodes.length,
      total_connections: edges.length,
    },
  };
}

/**
 * Convenience wrapper — returns the serialized graph as a JSON string.
 */
export function serializeGraphToJSON(nodes: any[], edges: any[]): string {
  return JSON.stringify(serializeGraph(nodes, edges));
}

/**
 * Serialize graph into a human-readable text format for LLM consumption.
 * This helps the AI understand the domain content rather than describing structure.
 */
export function serializeGraphToString(nodes: any[], edges: any[]): string {
  const graph = serializeGraph(nodes, edges);
  const lines: string[] = [];

  lines.push('The user is thinking about the following concepts and their relationships:\n');

  // Groups with children
  for (const group of graph.groups) {
    if (group.children.length > 0) {
      const childNames = group.children.map((c) => c.title).filter(Boolean).join(', ');
      lines.push(`Topic area "${group.title}" includes: ${childNames}.`);
      // Add notes from children
      for (const child of group.children) {
        if (child.notes) {
          lines.push(`  - "${child.title}" — notes: ${child.notes}`);
        }
      }
    }
  }

  // Ungrouped thoughts
  if (graph.ungrouped_thoughts.length > 0) {
    const standaloneNames = graph.ungrouped_thoughts.map((t) => t.title).filter(Boolean);
    if (standaloneNames.length > 0) {
      lines.push(`\nStandalone concepts: ${standaloneNames.join(', ')}.`);
    }
    for (const thought of graph.ungrouped_thoughts) {
      if (thought.notes) {
        lines.push(`  - "${thought.title}" — notes: ${thought.notes}`);
      }
    }
  }

  // Connections — resolve IDs to titles
  if (graph.connections.length > 0) {
    const allNodes = [
      ...graph.groups.flatMap((g) => [{ id: g.id, title: g.title }, ...g.children]),
      ...graph.ungrouped_thoughts,
    ];
    const idToTitle = new Map(allNodes.map((n) => [n.id, n.title || n.id]));

    lines.push('\nRelationships:');
    for (const conn of graph.connections) {
      const from = idToTitle.get(conn.from) || conn.from;
      const to = idToTitle.get(conn.to) || conn.to;
      const label = conn.label || 'relates to';
      lines.push(`  - "${from}" ${label} "${to}"`);
      if (conn.notes) {
        lines.push(`    (note: ${conn.notes})`);
      }
    }
  }

  return lines.join('\n');
}
