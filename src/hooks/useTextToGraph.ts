import { useCallback, useEffect, useRef, useState } from 'react';
import { Node, Edge, MarkerType, useReactFlow } from '@xyflow/react';
import { requestTextToGraph, TextToGraphResponse } from '../lib/api';
import { layoutGraph, computeGroupBounds, GROUP_PADDING } from '../utils/layoutGraph';
import { BoardTheme } from './useBoardTheme';

interface UseTextToGraphParams {
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  getNodes: () => Node[];
  showToast: (msg: string) => void;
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

          // Run dagre layout on all nodes (flat, ignoring groups)
          const layoutNodes = aiNodes.map(n => ({ id: n.id }));
          const layoutEdges = (aiEdges || []).map(e => ({ source: e.source, target: e.target }));
          const { positions } = layoutGraph(layoutNodes, layoutEdges);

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

          // Pre-compute group bounds and cache them
          const groupBoundsCache = new Map<string, { x: number; y: number; width: number; height: number }>();

          // Build group nodes with bounding boxes
          const groupNodes: Node[] = [];
          if (aiGroups && aiGroups.length > 0) {
            for (const g of aiGroups) {
              const childAiIds = aiNodes
                .filter(n => n.groupId === g.id)
                .map(n => n.id);

              if (childAiIds.length === 0) continue;

              const bounds = computeGroupBounds(g.id, childAiIds, positions);
              groupBoundsCache.set(g.id, bounds);
              groupNodes.push({
                id: groupIdMap.get(g.id)!,
                type: 'group',
                position: {
                  x: bounds.x + offsetX,
                  y: bounds.y + offsetY,
                },
                style: { width: bounds.width, height: bounds.height },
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
            const pos = positions.get(n.id) || { x: 0, y: 0 };
            const realId = idMap.get(n.id)!;
            const parentGroupId = n.groupId ? groupIdMap.get(n.groupId) : undefined;

            // If node has a group parent, position is relative to group
            let nodePos = { x: pos.x + offsetX, y: pos.y + offsetY };
            if (parentGroupId && n.groupId) {
              const cachedBounds = groupBoundsCache.get(n.groupId);
              if (cachedBounds) {
                nodePos = {
                  x: pos.x - cachedBounds.x + GROUP_PADDING,
                  y: pos.y - cachedBounds.y + GROUP_PADDING,
                };
              }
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

          // Build edges (use UUID to avoid collisions)
          const newEdges: Edge[] = (aiEdges || []).map(e => {
            const sourceId = idMap.get(e.source);
            const targetId = idMap.get(e.target);
            if (!sourceId || !targetId) return null;

            const direction = e.direction || 'forward';
            const markerEnd = direction === 'reverse' ? undefined : {
              type: MarkerType.ArrowClosed,
              color: EDGE_COLOR,
              width: 16,
              height: 16,
            };
            const markerStart = direction === 'reverse' || direction === 'both' ? {
              type: MarkerType.ArrowClosed,
              color: EDGE_COLOR,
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
                direction,
                thickness: 2,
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
          showToast(`Graph generated: ${thoughtNodes.length} nodes, ${newEdges.length} connections`);

          // Fit view to show everything
          setTimeout(() => {
            fitView({ duration: 400, padding: 0.15 });
          }, 100);
        },
        // onError
        (error: string) => {
          showToast(`Text-to-graph failed: ${error}`);
          generatingRef.current = false;
          setIsGenerating(false);
        },
        sessionId,
      );
    },
    [setNodes, setEdges, getNodes, showToast, onAISuccess, sessionId, theme, fitView],
  );

  return { isGenerating, generateGraph };
}
