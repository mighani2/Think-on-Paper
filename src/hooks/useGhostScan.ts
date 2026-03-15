import { useCallback, useState } from 'react';
import { Node, Edge } from '@xyflow/react';
import { prepareFullCanvasForAPI } from '../lib/subgraph';
import { streamScan, ScanSuggestion } from '../lib/api';

interface UseGhostScanParams {
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  getNodes: () => Node[];
  getEdges: () => Edge[];
  advisorId: string;
  showToast: (msg: string) => void;
  onAISuccess?: () => void;
}

export function useGhostScan({
  setEdges,
  getNodes,
  getEdges,
  advisorId,
  showToast,
  onAISuccess,
}: UseGhostScanParams) {
  const [isScanning, setIsScanning] = useState(false);

  const handleAccept = useCallback(
    (edgeId: string) => {
      // Phase 1: trigger solidify animation
      setEdges((eds) =>
        eds.map((e) =>
          e.id === edgeId
            ? { ...e, data: { ...e.data, isAccepting: true } }
            : e
        )
      );

      // Phase 2: after animation, swap to permanent custom edge
      setTimeout(() => {
        setEdges((eds) =>
          eds.map((e) => {
            if (e.id !== edgeId) return e;
            return {
              ...e,
              type: 'custom',
              data: {
                label: (e.data as { label?: string })?.label || '',
                direction: 'none',
                thickness: 2,
              },
            };
          })
        );
      }, 500);
    },
    [setEdges]
  );

  const handleReject = useCallback(
    (edgeId: string) => {
      // Phase 1: trigger fade-out animation
      setEdges((eds) =>
        eds.map((e) =>
          e.id === edgeId
            ? { ...e, data: { ...e.data, isRejecting: true } }
            : e
        )
      );

      // Phase 2: remove after animation completes
      setTimeout(() => {
        setEdges((eds) => eds.filter((e) => e.id !== edgeId));
      }, 400);
    },
    [setEdges]
  );

  const triggerScan = useCallback(() => {
    if (!advisorId) {
      showToast('Select an advisor first');
      return;
    }

    setIsScanning(true);

    // Clear existing ghost edges (accepted edges are type 'custom', so preserved)
    setEdges((eds) => eds.filter((e) => e.type !== 'ghost'));

    // Prepare full canvas for API
    const graph = prepareFullCanvasForAPI(getNodes(), getEdges());

    streamScan(
      graph,
      advisorId,
      // onSuccess
      (suggestions: ScanSuggestion[]) => {
        const currentNodes = getNodes();
        const nodeIds = new Set(currentNodes.map((n) => n.id));

        // Validate and create ghost edges
        const newGhostEdges: Edge[] = suggestions
          .filter((s) => nodeIds.has(s.source) && nodeIds.has(s.target))
          .map((s) => ({
            id: `ghost-${crypto.randomUUID()}`,
            source: s.source,
            target: s.target,
            type: 'ghost' as const,
            data: {
              label: s.label,
              rationale: s.rationale,
              onAccept: handleAccept,
              onReject: handleReject,
            },
          }));

        setEdges((eds) => [...eds, ...newGhostEdges]);
        setIsScanning(false);
        onAISuccess?.();

        if (newGhostEdges.length === 0) {
          showToast('No new connections suggested');
        }
      },
      // onError
      (error: string) => {
        showToast(`Scan failed: ${error}`);
        setIsScanning(false);
      }
    );
  }, [advisorId, setEdges, getNodes, getEdges, handleAccept, handleReject, showToast, onAISuccess]);

  return { isScanning, triggerScan };
}
