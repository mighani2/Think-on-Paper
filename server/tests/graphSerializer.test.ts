import { describe, it, expect } from 'vitest';
import { serializeGraph, type SerializedGraph } from '../src/lib/graphSerializer.js';

// Mock React Flow node/edge data matching ThoughtNode, GroupNode, CustomEdge shapes

const makeThought = (
  id: string,
  label: string,
  opts: { notes?: string; color?: string; parentId?: string } = {},
) => ({
  id,
  type: 'thought',
  position: { x: 100, y: 200 },
  data: {
    label,
    notes: opts.notes ?? '',
    color: opts.color ?? '#fef3c7',
  },
  ...(opts.parentId ? { parentId: opts.parentId } : {}),
});

const makeGroup = (id: string, label: string, locked = false) => ({
  id,
  type: 'group',
  position: { x: 0, y: 0 },
  data: { label, locked },
});

const makeEdge = (
  id: string,
  source: string,
  target: string,
  opts: { label?: string; direction?: string; thickness?: number; notes?: string } = {},
) => ({
  id,
  source,
  target,
  data: {
    label: opts.label ?? '',
    direction: opts.direction ?? 'forward',
    thickness: opts.thickness ?? 1,
    notes: opts.notes ?? '',
  },
});

describe('Graph Serializer', () => {
  it('Test 1: empty graph returns valid SerializedGraph with empty arrays and zero counts', () => {
    const result = serializeGraph([], []);
    expect(result.groups).toEqual([]);
    expect(result.ungrouped_thoughts).toEqual([]);
    expect(result.connections).toEqual([]);
    expect(result.summary).toEqual({
      total_thoughts: 0,
      total_groups: 0,
      total_connections: 0,
    });
  });

  it('Test 2: single ungrouped thought serializes with id, title, notes, color -- no x/y', () => {
    const nodes = [makeThought('t1', 'My Thought', { notes: 'some notes', color: '#bfdbfe' })];
    const result = serializeGraph(nodes, []);

    expect(result.ungrouped_thoughts).toHaveLength(1);
    expect(result.ungrouped_thoughts[0]).toEqual({
      id: 't1',
      title: 'My Thought',
      notes: 'some notes',
      color: '#bfdbfe',
    });
    expect(result.groups).toHaveLength(0);
  });

  it('Test 3: group node with 2 child nodes serializes as group containing children array', () => {
    const nodes = [
      makeGroup('g1', 'My Group', true),
      makeThought('t1', 'Child 1', { parentId: 'g1' }),
      makeThought('t2', 'Child 2', { parentId: 'g1' }),
    ];
    const result = serializeGraph(nodes, []);

    expect(result.groups).toHaveLength(1);
    expect(result.groups[0].id).toBe('g1');
    expect(result.groups[0].title).toBe('My Group');
    expect(result.groups[0].children).toHaveLength(2);
    expect(result.groups[0].children[0].id).toBe('t1');
    expect(result.groups[0].children[1].id).toBe('t2');
  });

  it('Test 4: edge serializes with from, to, label, direction, weight, notes', () => {
    const nodes = [makeThought('t1', 'A'), makeThought('t2', 'B')];
    const edges = [
      makeEdge('e1', 't1', 't2', {
        label: 'causes',
        direction: 'forward',
        thickness: 2,
        notes: 'causal link',
      }),
    ];
    const result = serializeGraph(nodes, edges);

    expect(result.connections).toHaveLength(1);
    expect(result.connections[0]).toEqual({
      from: 't1',
      to: 't2',
      label: 'causes',
      direction: 'forward',
      weight: 2,
      notes: 'causal link',
    });
  });

  it('Test 5: mixed graph produces correct summary counts', () => {
    const nodes = [
      makeGroup('g1', 'Group 1'),
      makeThought('t1', 'Child', { parentId: 'g1' }),
      makeThought('t2', 'Ungrouped'),
    ];
    const edges = [makeEdge('e1', 't1', 't2')];
    const result = serializeGraph(nodes, edges);

    expect(result.summary).toEqual({
      total_thoughts: 2,
      total_groups: 1,
      total_connections: 1,
    });
  });

  it('Test 6: nodes with parentId are inside parent group children, not in ungrouped_thoughts', () => {
    const nodes = [
      makeGroup('g1', 'Group'),
      makeThought('t1', 'Grouped', { parentId: 'g1' }),
      makeThought('t2', 'Free'),
    ];
    const result = serializeGraph(nodes, []);

    expect(result.ungrouped_thoughts).toHaveLength(1);
    expect(result.ungrouped_thoughts[0].id).toBe('t2');
    expect(result.groups[0].children).toHaveLength(1);
    expect(result.groups[0].children[0].id).toBe('t1');
  });

  it('Test 7: output JSON does not contain position, x, or y keys', () => {
    const nodes = [
      makeGroup('g1', 'Group'),
      makeThought('t1', 'Child', { parentId: 'g1' }),
      makeThought('t2', 'Free'),
    ];
    const edges = [makeEdge('e1', 't1', 't2')];
    const result = serializeGraph(nodes, edges);
    const json = JSON.stringify(result);

    expect(json).not.toContain('"position"');
    expect(json).not.toContain('"x"');
    expect(json).not.toContain('"y"');
  });
});
