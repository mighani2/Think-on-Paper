import { useCallback } from 'react';
import { Node, Edge } from '@xyflow/react';
import { extractAncestors, prepareSubgraphForAPI } from '../lib/subgraph';
import { streamProvoke } from '../lib/api';

interface UseProvocationParams {
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  getNodes: () => Node[];
  getEdges: () => Edge[];
  advisorId: string;
  showToast: (msg: string) => void;
  onAISuccess?: () => void;
  sessionId: string;
}

export function useProvocation({
  setNodes,
  setEdges,
  getNodes,
  getEdges,
  advisorId,
  showToast,
  onAISuccess,
  sessionId,
}: UseProvocationParams) {
  const getProvocationCount = useCallback(
    (nodeId: string): number => {
      return getEdges().filter(
        (e) => (e.data as { isProvocationEdge?: boolean })?.isProvocationEdge === true && e.source === nodeId
      ).length;
    },
    [getEdges]
  );

  const triggerProvoke = useCallback(
    (nodeId: string) => {
      if (!advisorId) {
        showToast('Select an advisor first');
        return;
      }

      const count = getProvocationCount(nodeId);
      if (count >= 3) {
        showToast('Max 3 provocations per node');
        return;
      }

      const currentNodes = getNodes();
      const targetNode = currentNodes.find((n) => n.id === nodeId);
      if (!targetNode) return;

      // Calculate position: to the right and offset by existing count
      const position = {
        x: targetNode.position.x + 300,
        y: targetNode.position.y + 80 * count,
      };

      // Create skeleton node
      const newNodeId = crypto.randomUUID();
      const skeletonNode: Node = {
        id: newNodeId,
        type: 'thought',
        position,
        data: {
          label: '',
          isProvocation: true,
          isLoading: true,
          placeholder: 'Type your answer here...',
          provocationQuestion: '',
          color: undefined,
          sessionId,
        },
      };

      // Create provocation edge
      const newEdgeId = crypto.randomUUID();
      const provocationEdge: Edge = {
        id: newEdgeId,
        source: nodeId,
        target: newNodeId,
        type: 'custom',
        data: {
          label: '...',
          isProvocationEdge: true,
          direction: 'forward',
          thickness: 1,
        },
      };

      // Add skeleton node and edge immediately
      setNodes((nds) => [...nds, skeletonNode]);
      setEdges((eds) => [...eds, provocationEdge]);

      // Extract ancestors for context
      const { nodes: ancestorNodes, edges: ancestorEdges } = extractAncestors(
        nodeId,
        getNodes(),
        getEdges()
      );
      const graph = prepareSubgraphForAPI(ancestorNodes, ancestorEdges);

      // Stream provocation question
      let accumulated = '';

      streamProvoke(
        graph,
        advisorId,
        // onChunk
        (text: string) => {
          accumulated += text;

          // Update edge label and node provocationQuestion with accumulated text
          setEdges((eds) =>
            eds.map((e) =>
              e.id === newEdgeId
                ? { ...e, data: { ...e.data, label: accumulated } }
                : e
            )
          );
          setNodes((nds) =>
            nds.map((n) =>
              n.id === newNodeId
                ? { ...n, data: { ...n.data, provocationQuestion: accumulated } }
                : n
            )
          );
        },
        // onDone
        () => {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === newNodeId
                ? { ...n, data: { ...n.data, isLoading: false } }
                : n
            )
          );
          onAISuccess?.();
        },
        // onError
        (error: string) => {
          showToast(`Provocation failed: ${error}`);
          // Remove skeleton node and edge
          setNodes((nds) => nds.filter((n) => n.id !== newNodeId));
          setEdges((eds) => eds.filter((e) => e.id !== newEdgeId));
        }
      );
    },
    [advisorId, setNodes, setEdges, getNodes, getEdges, getProvocationCount, showToast, onAISuccess, sessionId]
  );

  return { triggerProvoke, getProvocationCount };
}
