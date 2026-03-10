import { Node, Edge } from '@xyflow/react';

// Fields that are runtime-only and should not be persisted
const NODE_STRIP_FIELDS = ['measured', 'selected', 'dragging', 'resizing'];
const EDGE_STRIP_FIELDS = ['selected'];

function stripFields<T extends Record<string, unknown>>(obj: T, fields: string[]): T {
  const cleaned = { ...obj };
  for (const field of fields) {
    delete cleaned[field];
  }
  return cleaned;
}

export function serializeNodes(nodes: Node[]): unknown[] {
  return nodes.map((node) => stripFields(node, NODE_STRIP_FIELDS));
}

export function serializeEdges(edges: Edge[]): unknown[] {
  return edges.map((edge) => stripFields(edge, EDGE_STRIP_FIELDS));
}

export function deserializeNodes(raw: unknown[]): Node[] {
  if (!Array.isArray(raw)) return [];
  const nodes = raw as Node[];
  // Ensure group nodes come before their children
  const groups: Node[] = [];
  const others: Node[] = [];
  for (const node of nodes) {
    if (node.type === 'group') {
      groups.push(node);
    } else {
      others.push(node);
    }
  }
  return [...groups, ...others];
}

export function deserializeEdges(raw: unknown[]): Edge[] {
  if (!Array.isArray(raw)) return [];
  return raw as Edge[];
}
