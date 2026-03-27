import React, { useCallback, useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  ConnectionMode,
  MarkerType,
  useReactFlow,
  Node,
  Edge,
  OnConnect,
  NodeTypes,
  EdgeTypes,
  useViewport,
  OnSelectionChangeParams,
  NodeChange,
  reconnectEdge,
  OnReconnect } from
'@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ThoughtNode } from './ThoughtNode';
import { GroupNode } from './GroupNode';
import { AdvisorNode } from './AdvisorNode';
import { QuestionNode } from './QuestionNode';
import { BoardToolbar } from './BoardToolbar';
import { CustomEdge, CustomEdgeData } from './CustomEdge';
import { GhostEdge } from './GhostEdge';
import { ContextMenu } from './ContextMenu';
import { ScanOverlay } from './ScanOverlay';
import { EdgePanel } from './EdgePanel';
import {
  AlignmentGuides,
  GuideLine,
  getAlignmentGuides } from
'./AlignmentGuides';
import { BoardThemeContext, BoardTheme } from '../../hooks/useBoardTheme';
import { serializeNodes, serializeEdges } from '../../lib/canvasSerializer';
import { useToast } from './Toast';
import { useAdvisorAI } from '../../hooks/useAdvisorAI';
import { useGhostScan } from '../../hooks/useGhostScan';
import { useTextToGraph } from '../../hooks/useTextToGraph';
import { useProvocation } from '../../hooks/useProvocation';
import { fetchAdvisors, logTelemetryEvent } from '../../lib/api';
import { useUsage } from '../../hooks/useUsage';
import { UpgradeModal } from './UpgradeModal';
import { TextToGraphModal } from './TextToGraphModal';
import { Advisor } from '../../types/advisor';
import { getAdvisorEmoji } from '../../lib/advisorEmojis';
import { Zap } from 'lucide-react';

export interface ThinkingBoardProps {
  sessionId: string;
  initialData?: {
    nodes: Node[];
    edges: Edge[];
    theme: BoardTheme;
    viewport: { x: number; y: number; zoom: number };
    edgeCounter: number;
    showOrder: boolean;
  };
  onCanvasChange?: (state: {
    nodes: unknown[];
    edges: unknown[];
    theme: BoardTheme;
    viewport: { x: number; y: number; zoom: number };
    edgeCounter: number;
    showOrder: boolean;
  }) => void;
}

export interface ThinkingBoardHandle {
  getState: () => {
    nodes: unknown[];
    edges: unknown[];
    theme: string;
    viewport: { x: number; y: number; zoom: number };
    edgeCounter: number;
    showOrder: boolean;
  };
}

const nodeTypes: NodeTypes = {
  thought: ThoughtNode,
  group: GroupNode,
  advisor: AdvisorNode,
  question: QuestionNode,
};
const edgeTypes: EdgeTypes = {
  custom: CustomEdge,
  ghost: GhostEdge,
};
const EDGE_COLOR = '#1e293b';
// Helper to generate marker config based on direction
const getMarkers = (direction: 'forward' | 'reverse' | 'both') => {
  const markerEnd = {
    type: MarkerType.ArrowClosed,
    color: EDGE_COLOR,
    width: 16,
    height: 16
  };
  const markerStart = {
    type: MarkerType.ArrowClosed,
    color: EDGE_COLOR,
    width: 16,
    height: 16,
    orient: 'auto-start-reverse'
  };
  if (direction === 'forward')
  return {
    markerEnd,
    markerStart: undefined
  };
  if (direction === 'reverse')
  return {
    markerEnd: undefined,
    markerStart
  };
  if (direction === 'both')
  return {
    markerEnd,
    markerStart
  };
  return {
    markerEnd: undefined,
    markerStart: undefined
  };
};
const defaultEdgeOptions = {
  type: 'custom',
  data: {
    label: '',
    direction: 'forward',
    thickness: 2
  },
  zIndex: 1,
  ...getMarkers('forward')
};
const ThinkingBoardInner = forwardRef<ThinkingBoardHandle, ThinkingBoardProps>(function ThinkingBoardInner(
  { initialData, onCanvasChange, sessionId },
  ref
) {
  const [nodes, setNodes, rawOnNodesChange] = useNodesState(initialData?.nodes || []);

  // Wrap onNodesChange to convert child positions to absolute when a group is deleted
  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      const removedIds = new Set(
        changes
          .filter((c) => c.type === 'remove')
          .map((c) => c.id)
      );

      if (removedIds.size > 0) {
        setNodes((nds) => {
          let updated = nds;

          // Find groups being removed and fix their children's positions
          const removedGroups = updated.filter(
            (n) => n.type === 'group' && removedIds.has(n.id)
          );
          if (removedGroups.length > 0) {
            const groupMap = new Map(removedGroups.map((g) => [g.id, g]));
            updated = updated.map((node) => {
              if (node.parentId && groupMap.has(node.parentId)) {
                const parent = groupMap.get(node.parentId)!;
                return {
                  ...node,
                  parentId: undefined,
                  expandParent: undefined,
                  zIndex: undefined,
                  position: {
                    x: node.position.x + parent.position.x,
                    y: node.position.y + parent.position.y,
                  },
                };
              }
              return node;
            });
          }

          // Cascade-delete question nodes owned by removed advisors
          const removedAdvisorIds = updated
            .filter((n) => n.type === 'advisor' && removedIds.has(n.id))
            .map((n) => n.id);
          if (removedAdvisorIds.length > 0) {
            const advisorIdSet = new Set(removedAdvisorIds);
            const orphanedQuestionIds = updated
              .filter((n) => n.type === 'question' && advisorIdSet.has(n.data?.advisorNodeId as string))
              .map((n) => n.id);
            if (orphanedQuestionIds.length > 0) {
              const orphanSet = new Set(orphanedQuestionIds);
              updated = updated.filter((n) => !orphanSet.has(n.id));
              // Also remove edges connected to orphaned question nodes
              setEdges((eds) => eds.filter((e) => !orphanSet.has(e.source) && !orphanSet.has(e.target)));
            }
          }

          return updated;
        });
      }

      rawOnNodesChange(changes);
    },
    [setNodes, rawOnNodesChange]
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialData?.edges || []);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>(initialData?.theme || 'neuron');
  const {
    zoomIn,
    zoomOut,
    fitView,
    screenToFlowPosition,
    deleteElements,
    getIntersectingNodes,
    getNodes,
    getEdges,
  } = useReactFlow();
  const viewport = useViewport();
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Advisor placement mode
  const [placementMode, setPlacementMode] = useState<{
    advisorId: string;
    name: string;
    emoji: string;
  } | null>(null);
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [selectedAdvisor, setSelectedAdvisor] = useState<Advisor | null>(null);

  // Toast notifications
  const { showToast, toastElement } = useToast();

  // Usage and billing
  const { usage, refresh: refreshUsage, showUpgradeModal, setShowUpgradeModal, checkoutSuccess } = useUsage();

  // Show welcome toast after successful checkout redirect
  useEffect(() => {
    if (checkoutSuccess) {
      showToast('Welcome to Pro! You now have 500 AI calls/month.');
      refreshUsage();
    }
  }, [checkoutSuccess]); // eslint-disable-line react-hooks/exhaustive-deps

  // Intercept "Usage limit reached" errors to show upgrade modal instead of error toast
  const showToastOrUpgrade = useCallback(
    (message: string, customDuration?: number, type?: 'error' | 'success') => {
      if (message.includes('Usage limit reached')) {
        setShowUpgradeModal(true);
        return;
      }
      showToast(message, customDuration, type);
    },
    [showToast, setShowUpgradeModal]
  );

  // AI interaction hook
  const { triggerAdvisorAI, handleReask } = useAdvisorAI({
    setNodes,
    setEdges,
    getNodes,
    getEdges,
    showToast: showToastOrUpgrade,
    onAISuccess: refreshUsage,
  });

  // Ghost scan hook
  const { isScanning, triggerScan } = useGhostScan({
    setEdges,
    getNodes,
    getEdges,
    advisorId: selectedAdvisor?.id || '',
    showToast: showToastOrUpgrade,
    onAISuccess: refreshUsage,
    sessionId,
  });

  // Text-to-Graph hook
  const [showTextToGraphModal, setShowTextToGraphModal] = useState(false);
  const { isGenerating: isGeneratingGraph, generateGraph, cancelGeneration, error: textToGraphError, clearError: clearTextToGraphError } = useTextToGraph({
    setNodes,
    setEdges,
    getNodes,
    showToast: showToastOrUpgrade,
    onAISuccess: () => {
      refreshUsage();
      setShowTextToGraphModal(false);
    },
    sessionId,
    theme: boardTheme,
  });

  // Provocation hook
  const { triggerProvoke, getProvocationCount } = useProvocation({
    setNodes,
    setEdges,
    getNodes,
    getEdges,
    advisorId: selectedAdvisor?.id || '',
    showToast: showToastOrUpgrade,
    onAISuccess: refreshUsage,
    sessionId,
  });

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null);

  // Fetch advisors on mount
  useEffect(() => {
    fetchAdvisors().then(setAdvisors).catch(console.error);
  }, []);

  // Handle advisor selection from dropdown
  const handleAdvisorSelect = useCallback(
    (advisor: Advisor) => {
      setSelectedAdvisor(advisor);
      setPlacementMode({
        advisorId: advisor.id,
        name: advisor.name,
        emoji: getAdvisorEmoji(advisor.name),
      });
    },
    []
  );

  const handleAdvisorCancel = useCallback(() => {
    setPlacementMode(null);
    setSelectedAdvisor(null);
  }, []);

  // Escape key to cancel placement mode
  useEffect(() => {
    if (!placementMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPlacementMode(null);
        setSelectedAdvisor(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [placementMode]);

  // Re-ask event listener
  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<{ nodeId: string }>;
      handleReask(customEvent.detail.nodeId);
    };
    window.addEventListener('advisor-reask', handler);
    return () => window.removeEventListener('advisor-reask', handler);
  }, [handleReask]);

  // Pane click for advisor placement + dismiss context menu
  const handlePaneClick = useCallback(
    (event: React.MouseEvent) => {
      setContextMenu(null);
      if (!placementMode) return;
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const newNode: Node = {
        id: crypto.randomUUID(),
        type: 'advisor',
        position,
        data: {
          advisorId: placementMode.advisorId,
          name: placementMode.name,
          emoji: placementMode.emoji,
        },
      };
      setNodes((nds) => [...nds, newNode]);
      logTelemetryEvent('advisor_node_dropped', sessionId, { persona_used: placementMode.name });
      setPlacementMode(null);
      setSelectedAdvisor(null);
    },
    [placementMode, screenToFlowPosition, setNodes, sessionId]
  );
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const edgeCounterRef = useRef(initialData?.edgeCounter || 1);
  const showOrderRef = useRef(initialData?.showOrder || false);
  const initialViewportRef = useRef(initialData?.viewport);
  const hasRestoredViewport = useRef(false);
  const lastSnapRef = useRef<{ nodeId: string; x: number | null; y: number | null }>({ nodeId: '', x: null, y: null });
  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      const currentNodes = getNodes();
      const sourceNode = currentNodes.find((n) => n.id === connection.source);
      const targetNode = currentNodes.find((n) => n.id === connection.target);

      // Normalize: if advisor ended up as target, swap so advisor is always source
      let finalConnection = connection;
      if (targetNode?.type === 'advisor' && sourceNode?.type !== 'advisor') {
        finalConnection = {
          ...connection,
          source: connection.target,
          sourceHandle: connection.targetHandle,
          target: connection.source,
          targetHandle: connection.sourceHandle,
        };
      }

      // Check if this is an advisor -> thought/group connection to trigger AI
      // Let triggerAdvisorAI own the edge creation to avoid race conditions
      const advisorNode = currentNodes.find((n) => n.id === finalConnection.source);
      if (advisorNode?.type === 'advisor') {
        const thoughtNode = currentNodes.find((n) => n.id === finalConnection.target);
        if (thoughtNode && (thoughtNode.type === 'thought' || thoughtNode.type === 'group')) {
          triggerAdvisorAI(advisorNode, thoughtNode);
          return; // Skip normal edge creation — triggerAdvisorAI handles it
        }
      }

      // Normal (non-advisor) edge creation
      setEdges((eds) =>
      addEdge(
        {
          ...finalConnection,
          type: 'custom',
          data: {
            label: '',
            direction: 'forward',
            thickness: 2,
            orderNumber: edgeCounterRef.current++,
            showOrder: showOrderRef.current
          },
          zIndex: 1,
          ...getMarkers('forward')
        },
        eds
      )
      );
    },
    [setEdges, getNodes, triggerAdvisorAI]
  );
  // Reconnect: drag an existing edge endpoint to a new node
  const onReconnect: OnReconnect = useCallback(
    (oldEdge, newConnection) => {
      setEdges((eds) => reconnectEdge(oldEdge, newConnection, eds));
    },
    [setEdges]
  );
  // Visual feedback: toggle CSS class during connection drawing
  const onConnectStart = useCallback(() => {
    containerRef.current?.classList.add('is-connecting');
  }, []);
  const onConnectEnd = useCallback(() => {
    containerRef.current?.classList.remove('is-connecting');
  }, []);
  const handleAddNode = useCallback(() => {
    const offsetX = (Math.random() - 0.5) * 160;
    const offsetY = (Math.random() - 0.5) * 120;
    const position = screenToFlowPosition({
      x: window.innerWidth / 2 + offsetX,
      y: window.innerHeight / 2 + offsetY
    });
    const newNode: Node = {
      id: crypto.randomUUID(),
      type: 'thought',
      position,
      data: {
        label: 'New thought...',
        color: '#ffffff'
      }
    };
    setNodes((nds) => [...nds, newNode]);
  }, [setNodes, screenToFlowPosition]);
  const handleAddGroup = useCallback(() => {
    const position = screenToFlowPosition({
      x: window.innerWidth / 2 - 100,
      y: window.innerHeight / 2 - 60
    });
    const newNode: Node = {
      id: crypto.randomUUID(),
      type: 'group',
      position,
      data: {
        label: 'New Group'
      },
      style: {
        width: 300,
        height: 200
      },
      zIndex: -1
    };
    // Groups must come before other nodes for parent-child to work
    setNodes((nds) => [newNode, ...nds]);
  }, [setNodes, screenToFlowPosition]);
  const handleDoubleClick = useCallback(
    (event: React.MouseEvent) => {
      // Prevent creating thought node during placement mode (Pitfall 6)
      if (placementMode) return;
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY
      });
      const newNode: Node = {
        id: crypto.randomUUID(),
        type: 'thought',
        position,
        data: {
          label: 'New thought...',
          color: '#ffffff'
        }
      };
      setNodes((nds) => [...nds, newNode]);
    },
    [setNodes, screenToFlowPosition, placementMode]
  );
  const handleClearAll = useCallback(() => {
    setNodes([]);
    setEdges([]);
    edgeCounterRef.current = 1;
    showOrderRef.current = false;
  }, [setNodes, setEdges]);
  const handleZoomReset = useCallback(() => {
    fitView({
      duration: 300
    });
  }, [fitView]);
  const prevSelectedNodeRef = useRef<string | null>(null);
  const onSelectionChange = useCallback(
    ({ nodes: selectedNodes, edges }: OnSelectionChangeParams) => {
      if (edges.length === 1) {
        setSelectedEdgeId(edges[0].id);
      } else {
        setSelectedEdgeId(null);
      }

      // Elevate selected thought node so its panels render above siblings
      const selectedThought = selectedNodes.find((n) => n.type === 'thought');
      const prevId = prevSelectedNodeRef.current;
      const newId = selectedThought?.id || null;

      if (prevId !== newId) {
        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === prevId && n.type === 'thought') {
              // Restore: child nodes keep zIndex 1, top-level get undefined
              return { ...n, zIndex: n.parentId ? 1 : undefined };
            }
            if (n.id === newId && n.type === 'thought') {
              return { ...n, zIndex: 1000 };
            }
            return n;
          })
        );
        prevSelectedNodeRef.current = newId;
      }
    },
    [setNodes]
  );
  const handleUpdateEdge = useCallback(
    (id: string, newData: Partial<CustomEdgeData>) => {
      // When showOrder is toggled, update the global default for new edges
      if (newData.showOrder !== undefined) {
        showOrderRef.current = newData.showOrder;
      }
      setEdges((eds) =>
      eds.map((edge) => {
        if (edge.id === id) {
          const updatedData = {
            ...edge.data,
            ...newData
          } as CustomEdgeData;
          const markers = getMarkers(updatedData.direction || 'forward');
          return {
            ...edge,
            data: updatedData,
            ...markers
          };
        }
        return edge;
      })
      );
    },
    [setEdges]
  );
  const handleUpdateEdgeHandles = useCallback(
    (id: string, sourceHandle: string, targetHandle: string) => {
      const currentNodes = getNodes();
      setEdges((eds) =>
      eds.map((edge) => {
        if (edge.id !== id) return edge;
        // ThoughtNode uses plain handle IDs ('top'), other nodes use prefixed ('s-top', 't-top')
        const srcNode = currentNodes.find((n) => n.id === edge.source);
        const tgtNode = currentNodes.find((n) => n.id === edge.target);
        const srcUsesPrefix = srcNode?.type !== 'thought';
        const tgtUsesPrefix = tgtNode?.type !== 'thought';
        return {
          ...edge,
          sourceHandle: srcUsesPrefix ? `s-${sourceHandle}` : sourceHandle,
          targetHandle: tgtUsesPrefix ? `t-${targetHandle}` : targetHandle,
        };
      })
      );
    },
    [setEdges, getNodes]
  );
  const handleDeleteEdge = useCallback(
    (id: string) => {
      deleteElements({
        edges: [
        {
          id
        }]

      });
      setSelectedEdgeId(null);
    },
    [deleteElements]
  );
  // Helper to convert a node's position to absolute coordinates
  const toAbsolute = useCallback(
    (node: { position: { x: number; y: number }; parentId?: string }) => {
      let x = node.position.x;
      let y = node.position.y;
      if (node.parentId) {
        const parent = nodes.find((n) => n.id === node.parentId);
        if (parent) {
          x += parent.position.x;
          y += parent.position.y;
        }
      }
      return { x, y };
    },
    [nodes]
  );

  // Alignment guides during drag
  const onNodeDrag = useCallback(
    (_event: React.MouseEvent, draggedNode: Node) => {
      if (draggedNode.type === 'group') {
        setGuides([]);
        return;
      }
      const draggedAbs = toAbsolute(draggedNode);
      const draggedRect = {
        id: draggedNode.id,
        x: draggedAbs.x,
        y: draggedAbs.y,
        width: draggedNode.measured?.width || 160,
        height: draggedNode.measured?.height || 60,
      };
      const otherRects = nodes
        .filter((n) => n.id !== draggedNode.id && n.type === 'thought')
        .map((n) => {
          const abs = toAbsolute(n);
          return {
            id: n.id,
            x: abs.x,
            y: abs.y,
            width: n.measured?.width || 160,
            height: n.measured?.height || 60,
          };
        });
      const {
        guides: newGuides,
        snapX: absSnapX,
        snapY: absSnapY,
      } = getAlignmentGuides(draggedRect, otherRects);
      setGuides(newGuides);

      // Convert absolute snap back to relative for the node's actual position
      let relSnapX = absSnapX;
      let relSnapY = absSnapY;
      if (draggedNode.parentId) {
        const parent = nodes.find((n) => n.id === draggedNode.parentId);
        if (parent) {
          if (relSnapX !== null) relSnapX -= parent.position.x;
          if (relSnapY !== null) relSnapY -= parent.position.y;
        }
      }

      // Track snapped position so onNodeDragStop can apply it definitively
      lastSnapRef.current = { nodeId: draggedNode.id, x: relSnapX, y: relSnapY };
      // Apply snapping
      if (relSnapX !== null || relSnapY !== null) {
        setNodes((nds) =>
          nds.map((n) => {
            if (n.id !== draggedNode.id) return n;
            return {
              ...n,
              position: {
                x: relSnapX !== null ? relSnapX : n.position.x,
                y: relSnapY !== null ? relSnapY : n.position.y,
              },
            };
          })
        );
      }
    },
    [nodes, setNodes, toAbsolute]
  );
  // When a node stops being dragged, check if it landed inside a group
  const onNodeDragStop = useCallback(
    (_event: React.MouseEvent, draggedNode: Node) => {
      // Clear alignment guides
      setGuides([]);
      // Only process thought nodes
      if (draggedNode.type !== 'thought') return;

      // Use the last snapped position from onNodeDrag if available
      const snap = lastSnapRef.current;
      const hasSnap = snap.nodeId === draggedNode.id;
      const finalX = hasSnap && snap.x !== null ? snap.x : draggedNode.position.x;
      const finalY = hasSnap && snap.y !== null ? snap.y : draggedNode.position.y;
      lastSnapRef.current = { nodeId: '', x: null, y: null };
      // Check which group (if any) the dragged node intersects with
      const intersecting = getIntersectingNodes(draggedNode);
      const targetGroup = intersecting.find((n) => n.type === 'group');
      // Only auto-parent if the target group is locked
      const isTargetLocked = targetGroup?.data?.locked === true;
      setNodes((nds) =>
      nds.map((node) => {
        if (node.id !== draggedNode.id) return node;
        if (targetGroup && isTargetLocked) {
          // Node dropped inside a locked group — make it a child
          if (node.parentId === targetGroup.id) {
            // finalX/finalY are already relative to the parent — just apply them
            return { ...node, position: { x: finalX, y: finalY } };
          }
          // Calculate relative position to the group
          let absoluteX = finalX;
          let absoluteY = finalY;
          // If the node was previously a child of another group, convert to absolute first
          if (node.parentId) {
            const oldParent = nds.find((n) => n.id === node.parentId);
            if (oldParent) {
              absoluteX += oldParent.position.x;
              absoluteY += oldParent.position.y;
            }
          }
          return {
            ...node,
            parentId: targetGroup.id,
            position: {
              x: absoluteX - targetGroup.position.x,
              y: absoluteY - targetGroup.position.y
            },
            expandParent: true,
            zIndex: 1
          };
        } else {
          // Node dropped outside all locked groups or in unlocked group — remove parent if it had one
          if (node.parentId) {
            // Check if the current parent is still locked — if so, keep the relationship
            const currentParent = nds.find((n) => n.id === node.parentId);
            if (
            currentParent?.data?.locked === true &&
            targetGroup?.id === node.parentId)
            {
              return { ...node, position: { x: finalX, y: finalY } };
            }
            const parentX = currentParent?.position.x || 0;
            const parentY = currentParent?.position.y || 0;
            return {
              ...node,
              parentId: undefined,
              position: {
                x: finalX + parentX,
                y: finalY + parentY
              },
              expandParent: undefined,
              zIndex: undefined
            };
          }
          // No group involvement — apply snapped position
          return { ...node, position: { x: finalX, y: finalY } };
        }
      })
      );
    },
    [nodes, setNodes, getIntersectingNodes]
  );
  // Expose state via ref for parent
  useImperativeHandle(ref, () => ({
    getState: () => ({
      nodes: serializeNodes(nodes),
      edges: serializeEdges(edges),
      theme: boardTheme,
      viewport,
      edgeCounter: edgeCounterRef.current,
      showOrder: showOrderRef.current,
    }),
  }), [nodes, edges, boardTheme, viewport]);

  // Notify parent of canvas changes for autosave
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    onCanvasChange?.({
      nodes: serializeNodes(nodes),
      edges: serializeEdges(edges.filter((e) => e.type !== 'ghost')),
      theme: boardTheme,
      viewport,
      edgeCounter: edgeCounterRef.current,
      showOrder: showOrderRef.current,
    });
  }, [nodes, edges, boardTheme]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleTheme = useCallback(() => {
    setBoardTheme((t) => t === 'neuron' ? 'clean' : 'neuron');
  }, []);
  const { setViewport: setFlowViewport } = useReactFlow();
  const handleInit = useCallback(() => {
    if (initialViewportRef.current && !hasRestoredViewport.current) {
      hasRestoredViewport.current = true;
      setFlowViewport(initialViewportRef.current, { duration: 0 });
    }
  }, [setFlowViewport]);

  const selectedEdge = edges.find((e) => e.id === selectedEdgeId);
  return (
    <BoardThemeContext.Provider
      value={{
        theme: boardTheme,
        toggleTheme
      }}>

      <div className="w-full h-full relative" ref={containerRef}>
        <BoardToolbar
          onAddNode={handleAddNode}
          onAddGroup={handleAddGroup}
          onZoomIn={() =>
          zoomIn({
            duration: 200
          })
          }
          onZoomOut={() =>
          zoomOut({
            duration: 200
          })
          }
          onZoomReset={handleZoomReset}
          onClearAll={handleClearAll}
          zoom={viewport.zoom}
          theme={boardTheme}
          onToggleTheme={toggleTheme}
          advisors={advisors}
          selectedAdvisor={selectedAdvisor}
          placementMode={!!placementMode}
          onAdvisorSelect={handleAdvisorSelect}
          onAdvisorCancel={handleAdvisorCancel}
          onScan={triggerScan}
          isScanning={isScanning}
          onTextToGraph={() => setShowTextToGraphModal(true)}
          isGeneratingGraph={isGeneratingGraph}
          usage={usage}
          onUpgradeClick={() => setShowUpgradeModal(true)} />


        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onReconnect={onReconnect}
          onConnectStart={onConnectStart}
          onConnectEnd={onConnectEnd}
          onDoubleClick={handleDoubleClick}
          onPaneClick={handlePaneClick}
          onNodeContextMenu={(event, node) => {
            event.preventDefault();
            setContextMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
          }}
          onSelectionChange={onSelectionChange}
          onNodeDrag={onNodeDrag}
          onNodeDragStop={onNodeDragStop}
          onInit={handleInit}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          connectionMode={ConnectionMode.Loose}
          connectionRadius={40}
          connectionLineStyle={{
            stroke: EDGE_COLOR,
            strokeWidth: 2,
            strokeDasharray: '6 4'
          }}
          fitView={false}
          deleteKeyCode={['Backspace', 'Delete']}
          multiSelectionKeyCode="Shift"
          zoomOnDoubleClick={false}
          elevateNodesOnSelect={false}
          elevateEdgesOnSelect={false}
          snapToGrid={false}
          className={`thinking-board ${placementMode ? 'cursor-crosshair' : ''}`}
          proOptions={{
            hideAttribution: true
          }}>

          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1.5}
            color="#cbd5e1"
            className="!bg-background" />

          <AlignmentGuides guides={guides} />
        </ReactFlow>

        {/* Edge Properties Panel */}
        {selectedEdge &&
        <EdgePanel
          edgeId={selectedEdge.id}
          data={selectedEdge.data as CustomEdgeData || {}}
          sourceHandle={selectedEdge.sourceHandle}
          targetHandle={selectedEdge.targetHandle}
          sourceNodeId={selectedEdge.source}
          targetNodeId={selectedEdge.target}
          onUpdate={handleUpdateEdge}
          onUpdateHandles={handleUpdateEdgeHandles}
          onDelete={handleDeleteEdge}
          allLabels={[...new Set(edges.map(e => (e.data as CustomEdgeData)?.label).filter((l): l is string => !!l))]} />

        }
        {toastElement}

        {/* Upgrade modal */}
        <UpgradeModal
          open={showUpgradeModal}
          onDismiss={() => setShowUpgradeModal(false)}
          used={usage?.used ?? 0}
          limit={usage?.limit ?? 0}
        />

        {/* Text-to-Graph modal */}
        <TextToGraphModal
          open={showTextToGraphModal}
          onDismiss={() => { setShowTextToGraphModal(false); clearTextToGraphError(); }}
          onGenerate={generateGraph}
          onCancel={cancelGeneration}
          isGenerating={isGeneratingGraph}
          error={textToGraphError}
        />

        {/* Scan overlay */}
        <ScanOverlay isVisible={isScanning} />
        <ScanOverlay isVisible={isGeneratingGraph} message="Generating thought graph..." />

        {/* Context menu for provocation */}
        {contextMenu && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            items={[
              {
                label: `Provoke → ${selectedAdvisor?.name || 'Select advisor'}`,
                icon: Zap,
                onClick: () => {
                  triggerProvoke(contextMenu.nodeId);
                  setContextMenu(null);
                },
                disabled: !selectedAdvisor || getProvocationCount(contextMenu.nodeId) >= 3,
              },
            ]}
            onClose={() => setContextMenu(null)}
          />
        )}
      </div>
    </BoardThemeContext.Provider>);

});

export const ThinkingBoard = forwardRef<ThinkingBoardHandle, ThinkingBoardProps>(
  function ThinkingBoard(props, ref) {
    return <ThinkingBoardInner ref={ref} {...props} />;
  }
);