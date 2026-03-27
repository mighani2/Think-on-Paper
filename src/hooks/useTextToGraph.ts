import { useCallback, useEffect, useRef, useState } from 'react';
import { Node, Edge, MarkerType, useReactFlow } from '@xyflow/react';
import { requestTextToGraph, TextToGraphResponse } from '../lib/api';
import { layoutGraphHierarchical } from '../utils/layoutGraph';
import { BoardTheme } from './useBoardTheme';

interface UseTextToGraphParams {
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  getNodes: () => Node[];
  showToast: (msg: string, customDuration?: number, type?: 'error' | 'success') => void;
  onAISuccess?: () => void;
  sessionId: string;
  theme: BoardTheme;
}

// Map color hints to theme-specific hex values
const COLOR_MAP: Record<string, { neuron: string; clean: string }> = {
  white:  { neuron: '#f0f0f5', clean: '#ffffff' },
  red:    { neuron: '#f5d5e0', clean: '#fecaca' },
  orange: { neuron: '#f5e0c8', clean: '#fed7aa' },
  yellow: { neuron: '#f0eab8', clean: '#fef08a' },
  green:  { neuron: '#c8f0d0', clean: '#bbf7d0' },
  cyan:   { neuron: '#c0eef5', clean: '#a5f3fc' },
  blue:   { neuron: '#c8d8f5', clean: '#bfdbfe' },
  purple: { neuron: '#ddd0f5', clean: '#ddd6fe' },
  pink:   { neuron: '#f5d0e8', clean: '#fbcfe8' },
};

function resolveColor(hint: string | undefined, theme: BoardTheme): string {
  if (!hint) return theme === 'neuron' ? '#f0f0f5' : '#ffffff';
  const entry = COLOR_MAP[hint.toLowerCase()];
  if (!entry) return theme === 'neuron' ? '#f0f0f5' : '#ffffff';
  return entry[theme];
}

const EDGE_COLOR = '#1e293b';

// Darker, saturated edge colors derived from node color hints
// These are distinct enough to tell overlapping edges apart
const EDGE_COLOR_MAP: Record<string, { neuron: string; clean: string }> = {
  white:  { neuron: '#6366a0', clean: '#64748b' },
  red:    { neuron: '#c2506b', clean: '#dc2626' },
  orange: { neuron: '#c07835', clean: '#ea580c' },
  yellow: { neuron: '#a08c20', clean: '#ca8a04' },
  green:  { neuron: '#3a9e55', clean: '#16a34a' },
  cyan:   { neuron: '#2a8a9e', clean: '#0891b2' },
  blue:   { neuron: '#4a72c0', clean: '#2563eb' },
  purple: { neuron: '#8055c0', clean: '#7c3aed' },
  pink:   { neuron: '#c0559a', clean: '#db2777' },
};

function resolveEdgeColor(hint: string | undefined, theme: BoardTheme): string {
  if (!hint) return theme === 'neuron' ? '#6366a0' : '#64748b';
  const entry = EDGE_COLOR_MAP[hint.toLowerCase()];
  if (!entry) return theme === 'neuron' ? '#6366a0' : '#64748b';
  return entry[theme];
}

export function useTextToGraph({
  setNodes,
  setEdges,
  getNodes,
  showToast,
  onAISuccess,
  sessionId,
  theme,
}: UseTextToGraphParams) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generatingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const { fitView } = useReactFlow();

  // Cleanup on unmount
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const generateGraph = useCallback(
    (text: string, complexity: number) => {
      if (generatingRef.current) return;
      generatingRef.current = true;
      setIsGenerating(true);
      setError(null);

      // Cancel any pending request
      abortRef.current?.abort();

      abortRef.current = requestTextToGraph(
        text,
        complexity,
        // onSuccess
        (response: TextToGraphResponse) => {
          const { nodes: aiNodes, edges: aiEdges, groups: aiGroups } = response.graph;

          if (!aiNodes || aiNodes.length === 0) {
            showToast('No concepts could be extracted from the text');
            generatingRef.current = false;
            setIsGenerating(false);
            return;
          }

          // Remap AI temp IDs to UUIDs
          const idMap = new Map<string, string>();
          for (const n of aiNodes) {
            idMap.set(n.id, `thought-${crypto.randomUUID()}`);
          }
          const groupIdMap = new Map<string, string>();
          for (const g of (aiGroups || [])) {
            groupIdMap.set(g.id, `group-${crypto.randomUUID()}`);
          }

          // Build layout inputs
          const layoutNodes = aiNodes.map(n => ({ id: n.id, groupId: n.groupId }));
          const layoutEdges = (aiEdges || []).map(e => ({ source: e.source, target: e.target }));
          const layoutGroups = (aiGroups || []).map(g => ({
            id: g.id,
            childIds: aiNodes.filter(n => n.groupId === g.id).map(n => n.id),
          })).filter(g => g.childIds.length > 0);

          // Two-pass hierarchical layout: groups never overlap
          const { positions, groupLayouts } = layoutGraphHierarchical(
            layoutNodes,
            layoutEdges,
            layoutGroups,
          );

          // Calculate offset to place new graph to the right of existing content
          const existingNodes = getNodes();
          let offsetX = 100;
          let offsetY = 100;
          if (existingNodes.length > 0) {
            let maxX = -Infinity;
            let minY = Infinity;
            for (const n of existingNodes) {
              const right = (n.position?.x ?? 0) + (n.measured?.width ?? 180);
              const top = n.position?.y ?? 0;
              if (right > maxX) maxX = right;
              if (top < minY) minY = top;
            }
            offsetX = maxX + 200;
            offsetY = minY;
          }

          // Build group nodes from hierarchical layout
          const groupNodes: Node[] = [];
          if (aiGroups && aiGroups.length > 0) {
            for (const g of aiGroups) {
              const gl = groupLayouts.get(g.id);
              if (!gl) continue;

              groupNodes.push({
                id: groupIdMap.get(g.id)!,
                type: 'group',
                position: {
                  x: gl.x + offsetX,
                  y: gl.y + offsetY,
                },
                style: { width: gl.width, height: gl.height },
                data: {
                  label: g.label,
                  locked: true,
                  color: resolveColor(g.color, theme),
                },
                zIndex: -1,
              });
            }
          }

          // Build thought nodes
          const thoughtNodes: Node[] = aiNodes.map(n => {
            const realId = idMap.get(n.id)!;
            const parentGroupId = n.groupId ? groupIdMap.get(n.groupId) : undefined;

            let nodePos: { x: number; y: number };

            if (parentGroupId && n.groupId) {
              // Grouped node: use relative position from hierarchical layout
              const gl = groupLayouts.get(n.groupId);
              const relPos = gl?.childPositions.get(n.id);
              nodePos = relPos ? { x: relPos.x, y: relPos.y } : { x: 0, y: 0 };
            } else {
              // Ungrouped node: absolute position + offset
              const pos = positions.get(n.id) || { x: 0, y: 0 };
              nodePos = { x: pos.x + offsetX, y: pos.y + offsetY };
            }

            return {
              id: realId,
              type: 'thought',
              position: nodePos,
              ...(parentGroupId ? { parentId: parentGroupId, expandParent: true, zIndex: 1 } : {}),
              data: {
                label: n.label,
                color: resolveColor(n.color, theme),
                notes: n.notes || '',
              },
            };
          });

          // Build a map from AI node id to color hint for edge coloring
          const nodeColorMap = new Map<string, string>();
          for (const n of aiNodes) {
            if (n.color) nodeColorMap.set(n.id, n.color);
          }

          // Count edges sharing the same target to spread label positions
          const targetEdgeCount = new Map<string, number>();
          const targetEdgeIndex = new Map<string, number>();
          for (const e of (aiEdges || [])) {
            targetEdgeCount.set(e.target, (targetEdgeCount.get(e.target) || 0) + 1);
          }

          // Build edges (use UUID to avoid collisions)
          const newEdges: Edge[] = (aiEdges || []).map(e => {
            const sourceId = idMap.get(e.source);
            const targetId = idMap.get(e.target);
            if (!sourceId || !targetId) return null;

            const direction = e.direction || 'forward';
            const sourceColorHint = nodeColorMap.get(e.source);
            const color = resolveEdgeColor(sourceColorHint, theme);

            // Spread label positions when multiple edges share the same target
            const count = targetEdgeCount.get(e.target) || 1;
            const idx = targetEdgeIndex.get(e.target) || 0;
            targetEdgeIndex.set(e.target, idx + 1);
            const labelPosition = count > 1
              ? 0.25 + (idx / (count - 1)) * 0.5  // spread from 0.25 to 0.75
              : 0.5;

            const markerEnd = direction === 'reverse' ? undefined : {
              type: MarkerType.ArrowClosed,
              color,
              width: 16,
              height: 16,
            };
            const markerStart = direction === 'reverse' || direction === 'both' ? {
              type: MarkerType.ArrowClosed,
              color,
              width: 16,
              height: 16,
            } : undefined;

            return {
              id: `edge-${crypto.randomUUID()}`,
              source: sourceId,
              target: targetId,
              type: 'custom',
              data: {
                label: e.label || '',
                labelPosition,
                direction,
                thickness: 2,
                color,
              },
              ...(markerEnd ? { markerEnd } : {}),
              ...(markerStart ? { markerStart } : {}),
            } as Edge;
          }).filter((e): e is Edge => e !== null);

          // Add to canvas: groups first (prepended), then thoughts
          setNodes(nds => [...groupNodes, ...nds, ...thoughtNodes]);
          setEdges(eds => [...eds, ...newEdges]);

          generatingRef.current = false;
          setIsGenerating(false);
          onAISuccess?.();
          showToast(`Graph generated: ${thoughtNodes.length} nodes, ${newEdges.length} connections`, undefined, 'success');

          // Fit view to show everything
          setTimeout(() => {
            fitView({ duration: 400, padding: 0.15 });
          }, 100);
        },
        // onError
        (errorMsg: string) => {
          setError(errorMsg);
          generatingRef.current = false;
          setIsGenerating(false);
        },
        sessionId,
      );
    },
    [setNodes, setEdges, getNodes, showToast, onAISuccess, sessionId, theme, fitView],
  );

  const cancelGeneration = useCallback(() => {
    abortRef.current?.abort();
    generatingRef.current = false;
    setIsGenerating(false);
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { isGenerating, generateGraph, cancelGeneration, error, clearError };
}
