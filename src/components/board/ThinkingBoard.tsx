import React, { useCallback, useState, useRef } from 'react';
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
  NodeDragHandler,
  reconnectEdge,
  OnReconnect } from
'@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ThoughtNode } from './ThoughtNode';
import { GroupNode } from './GroupNode';
import { BoardToolbar } from './BoardToolbar';
import { CustomEdge, CustomEdgeData } from './CustomEdge';
import { EdgePanel } from './EdgePanel';
import {
  AlignmentGuides,
  GuideLine,
  getAlignmentGuides } from
'./AlignmentGuides';
import { BoardThemeContext, BoardTheme } from '../../hooks/useBoardTheme';
const nodeTypes: NodeTypes = {
  thought: ThoughtNode,
  group: GroupNode
};
const edgeTypes: EdgeTypes = {
  custom: CustomEdge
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
  ...getMarkers('forward')
};
function ThinkingBoardInner() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>('neuron');
  const {
    zoomIn,
    zoomOut,
    fitView,
    screenToFlowPosition,
    deleteElements,
    getIntersectingNodes
  } = useReactFlow();
  const viewport = useViewport();
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const edgeCounterRef = useRef(1);
  const showOrderRef = useRef(false);
  const lastSnapRef = useRef<{ nodeId: string; x: number | null; y: number | null }>({ nodeId: '', x: null, y: null });
  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
      addEdge(
        {
          ...connection,
          type: 'custom',
          data: {
            label: '',
            direction: 'forward',
            thickness: 2,
            orderNumber: edgeCounterRef.current++,
            showOrder: showOrderRef.current
          },
          ...getMarkers('forward')
        },
        eds
      )
      );
    },
    [setEdges]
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
    const position = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2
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
      }
    };
    // Groups must come before other nodes for parent-child to work
    setNodes((nds) => [newNode, ...nds]);
  }, [setNodes, screenToFlowPosition]);
  const handleDoubleClick = useCallback(
    (event: React.MouseEvent) => {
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
    [setNodes, screenToFlowPosition]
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
  const onSelectionChange = useCallback(
    ({ edges }: OnSelectionChangeParams) => {
      if (edges.length === 1) {
        setSelectedEdgeId(edges[0].id);
      } else {
        setSelectedEdgeId(null);
      }
    },
    []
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
      setEdges((eds) =>
      eds.map((edge) =>
      edge.id === id ?
      {
        ...edge,
        sourceHandle,
        targetHandle
      } :
      edge
      )
      );
    },
    [setEdges]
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
  // Alignment guides during drag
  const onNodeDrag: NodeDragHandler = useCallback(
    (_event, draggedNode) => {
      if (draggedNode.type === 'group') {
        setGuides([]);
        return;
      }
      const draggedRect = {
        id: draggedNode.id,
        x: draggedNode.position.x,
        y: draggedNode.position.y,
        width: draggedNode.measured?.width || 160,
        height: draggedNode.measured?.height || 60
      };
      const otherRects = nodes.
      filter((n) => n.id !== draggedNode.id && n.type === 'thought').
      map((n) => ({
        id: n.id,
        x: n.position.x,
        y: n.position.y,
        width: n.measured?.width || 160,
        height: n.measured?.height || 60
      }));
      const {
        guides: newGuides,
        snapX,
        snapY
      } = getAlignmentGuides(draggedRect, otherRects);
      setGuides(newGuides);
      // Track snapped position so onNodeDragStop can apply it definitively
      lastSnapRef.current = { nodeId: draggedNode.id, x: snapX, y: snapY };
      // Apply snapping
      if (snapX !== null || snapY !== null) {
        setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== draggedNode.id) return n;
          return {
            ...n,
            position: {
              x: snapX !== null ? snapX : n.position.x,
              y: snapY !== null ? snapY : n.position.y
            }
          };
        })
        );
      }
    },
    [nodes, setNodes]
  );
  // When a node stops being dragged, check if it landed inside a group
  const onNodeDragStop: NodeDragHandler = useCallback(
    (_event, draggedNode) => {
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
            return { ...node, position: { x: finalX - targetGroup.position.x, y: finalY - targetGroup.position.y } };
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
            expandParent: true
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
              expandParent: undefined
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
  const toggleTheme = useCallback(() => {
    setBoardTheme((t) => t === 'neuron' ? 'clean' : 'neuron');
  }, []);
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
          onToggleTheme={toggleTheme} />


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
          onSelectionChange={onSelectionChange}
          onNodeDrag={onNodeDrag}
          onNodeDragStop={onNodeDragStop}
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
          snapToGrid={false}
          className="thinking-board"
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
          onUpdate={handleUpdateEdge}
          onUpdateHandles={handleUpdateEdgeHandles}
          onDelete={handleDeleteEdge} />

        }
      </div>
    </BoardThemeContext.Provider>);

}
export function ThinkingBoard() {
  return <ThinkingBoardInner />;
}