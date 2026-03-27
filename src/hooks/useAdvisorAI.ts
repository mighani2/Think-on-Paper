import { useCallback, useRef } from 'react';
import { Node, Edge } from '@xyflow/react';
import { extractSubgraph, extractGroupSubgraph, prepareSubgraphForAPI } from '../lib/subgraph';
import { streamAsk } from '../lib/api';

/**
 * Calculate fan positions for question nodes radiating from the advisor node.
 */
function calculateQuestionPositions(
  advisorPos: { x: number; y: number },
  count: number,
  offsetIndex = 0
): { x: number; y: number }[] {
  const RADIUS = 250;
  if (count === 1) {
    return [{ x: advisorPos.x + RADIUS, y: advisorPos.y + offsetIndex * 100 }];
  }
  if (count === 2) {
    return [
      { x: advisorPos.x + RADIUS, y: advisorPos.y - 80 + offsetIndex * 200 },
      { x: advisorPos.x + RADIUS, y: advisorPos.y + 80 + offsetIndex * 200 },
    ];
  }
  // 3 questions: fan at -45, 0, +45 degrees
  const angles = [-Math.PI / 4, 0, Math.PI / 4];
  return angles.map((a) => ({
    x: advisorPos.x + Math.cos(a) * RADIUS,
    y: advisorPos.y + Math.sin(a) * RADIUS + offsetIndex * 300,
  }));
}

/**
 * Parse LLM response text into individual questions.
 * Filters out headers, preambles, and non-question lines.
 */
function parseQuestions(text: string): string[] {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const parsed: string[] = [];
  for (const line of lines) {
    // Strip leading number/bullet markers
    let cleaned = line.replace(/^\d+[.)]\s*/, '').replace(/^[-*]\s*/, '');
    // Strip markdown bold/italic wrapping
    cleaned = cleaned.replace(/^\*{1,2}(.*?)\*{1,2}:?\s*$/, '$1').trim();

    if (cleaned.length === 0) continue;

    // Skip header-like lines (short lines ending with ":" or wrapped in **)
    const isHeader = /^[A-Z]/.test(cleaned) && (cleaned.endsWith(':') || cleaned.length < 30) && !cleaned.includes('?');
    // Skip preamble lines (sentences that don't ask a question)
    const isPreamble = !cleaned.includes('?') && cleaned.length < 60 && !cleaned.match(/^(How|What|Why|When|Where|Which|Do|Does|Is|Are|Can|Could|Would|Should|Have|Has|If)\b/i);

    if (isHeader || isPreamble) continue;

    parsed.push(cleaned);
  }

  if (parsed.length === 0 && text.trim().length > 0) {
    // Fallback: take the whole text as one question
    return [text.trim()];
  }

  return parsed.slice(0, 3);
}

interface UseAdvisorAIParams {
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  getNodes: () => Node[];
  getEdges: () => Edge[];
  showToast: (message: string) => void;
  onAISuccess?: () => void;
}

export function useAdvisorAI({
  setNodes,
  setEdges,
  getNodes,
  getEdges,
  showToast,
  onAISuccess,
}: UseAdvisorAIParams) {
  const loadingAdvisors = useRef<Set<string>>(new Set());

  const triggerAdvisorAI = useCallback(
    (advisorNode: Node, targetNode: Node) => {
      // Prevent race condition from rapid double-connect (Pitfall 2)
      if (loadingAdvisors.current.has(advisorNode.id)) return;
      loadingAdvisors.current.add(advisorNode.id);

      // Set loading state on advisor node
      setNodes((nds) =>
        nds.map((n) =>
          n.id === advisorNode.id
            ? { ...n, data: { ...n.data, isLoading: true } }
            : n
        )
      );

      // Extract sub-graph for focused context
      // Groups → all children + their connections; Thoughts → 1-hop neighborhood
      const { nodes: subNodes, edges: subEdges } = targetNode.type === 'group'
        ? extractGroupSubgraph(targetNode.id, getNodes(), getEdges())
        : extractSubgraph(targetNode.id, getNodes(), getEdges());
      const graph = prepareSubgraphForAPI(subNodes, subEdges);

      // Count existing question nodes for this advisor to calculate offset
      const existingQuestionCount = getNodes().filter(
        (n) => n.type === 'question' && n.data?.advisorNodeId === advisorNode.id
      ).length;
      const offsetIndex = existingQuestionCount > 0 ? Math.ceil(existingQuestionCount / 3) : 0;

      // Create 3 skeleton question nodes in fan layout
      const skeletonCount = 3;
      const positions = calculateQuestionPositions(
        advisorNode.position,
        skeletonCount,
        offsetIndex
      );
      const skeletonNodes: Node[] = positions.map((pos, i) => ({
        id: `q-${advisorNode.id}-${Date.now()}-${i}`,
        type: 'question',
        position: pos,
        data: {
          text: '',
          isSkeleton: true,
          advisorNodeId: advisorNode.id,
        },
      }));
      const skeletonEdges: Edge[] = skeletonNodes.map((qn) => ({
        id: `e-${advisorNode.id}-${qn.id}`,
        source: advisorNode.id,
        target: qn.id,
        type: 'custom',
        data: {
          label: '',
          direction: 'forward',
          thickness: 1,
        },
      }));

      // Create the advisor→thought edge + skeleton edges in a single setEdges call
      const advisorEdge: Edge = {
        id: `e-advisor-${advisorNode.id}-${targetNode.id}`,
        source: advisorNode.id,
        target: targetNode.id,
        type: 'custom',
        data: { label: 'analyzing…', direction: 'forward', thickness: 2, isAnalyzing: true },
        animated: true,
      };

      setNodes((nds) => [...nds, ...skeletonNodes]);
      setEdges((eds) => [
        // Remove any stale advisor→thought edge (e.g. from re-ask)
        ...eds.filter((e) => !(e.source === advisorNode.id && e.target === targetNode.id)),
        advisorEdge,
        ...skeletonEdges,
      ]);

      // Accumulate streamed text
      let accumulated = '';

      const advisorId = (advisorNode.data as { advisorId?: string }).advisorId || '';

      streamAsk(
        graph,
        advisorId,
        // onChunk
        (text: string) => {
          accumulated += text;
        },
        // onDone
        () => {
          const questions = parseQuestions(accumulated);
          const skeletonIds = skeletonNodes.map((n) => n.id);

          setNodes((nds) =>
            nds
              .map((n) => {
                const skeletonIndex = skeletonIds.indexOf(n.id);
                if (skeletonIndex === -1) return n;
                if (skeletonIndex < questions.length) {
                  // Fill skeleton with real question text
                  return {
                    ...n,
                    data: {
                      ...n.data,
                      text: questions[skeletonIndex],
                      isSkeleton: false,
                    },
                  };
                }
                // Mark unused skeleton for removal
                return null;
              })
              .filter((n): n is Node => n !== null)
          );

          // Remove edges for unused skeleton nodes + clear "analyzing" label
          const usedSkeletonIds = new Set(skeletonIds.slice(0, questions.length));
          const unusedSkeletonIds = new Set(
            skeletonIds.filter((id) => !usedSkeletonIds.has(id))
          );
          setEdges((eds) =>
            eds
              .filter((e) => !unusedSkeletonIds.has(e.target))
              .map((e) =>
                e.data?.isAnalyzing
                  ? { ...e, data: { ...e.data, label: '', isAnalyzing: false }, animated: false }
                  : e
              )
          );

          // Update advisor node state
          setNodes((nds) =>
            nds.map((n) =>
              n.id === advisorNode.id
                ? {
                    ...n,
                    data: { ...n.data, isLoading: false, hasConnections: true },
                  }
                : n
            )
          );

          loadingAdvisors.current.delete(advisorNode.id);
          onAISuccess?.();
        },
        // onError
        (error: string) => {
          console.error('AI streaming error:', error);
          showToast('AI unavailable, try again');

          // Remove skeleton nodes and their edges
          const skeletonIds = new Set(skeletonNodes.map((n) => n.id));
          setNodes((nds) => nds.filter((n) => !skeletonIds.has(n.id)));
          setEdges((eds) => eds.filter((e) => !skeletonIds.has(e.target)));

          // Reset loading state but keep the advisor-to-thought edge
          setNodes((nds) =>
            nds.map((n) =>
              n.id === advisorNode.id
                ? { ...n, data: { ...n.data, isLoading: false } }
                : n
            )
          );

          loadingAdvisors.current.delete(advisorNode.id);
        }
      );
    },
    [setNodes, setEdges, getNodes, getEdges, showToast, onAISuccess]
  );

  const handleReask = useCallback(
    (advisorNodeId: string) => {
      const currentNodes = getNodes();
      const advisorNode = currentNodes.find((n) => n.id === advisorNodeId);
      if (!advisorNode) return;

      // Find connected thought nodes
      const currentEdges = getEdges();
      const connectedEdges = currentEdges.filter(
        (e) => e.source === advisorNodeId
      );
      const connectedThoughtIds = connectedEdges
        .map((e) => e.target)
        .filter((id) => {
          const node = currentNodes.find((n) => n.id === id);
          return node && (node.type === 'thought' || node.type === 'group');
        });

      if (connectedThoughtIds.length === 0) return;

      // Pick the first connected thought
      const targetNode = currentNodes.find(
        (n) => n.id === connectedThoughtIds[0]
      );
      if (!targetNode) return;

      triggerAdvisorAI(advisorNode, targetNode);
    },
    [getNodes, getEdges, triggerAdvisorAI]
  );

  return { triggerAdvisorAI, handleReask };
}
