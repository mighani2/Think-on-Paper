import React, { useCallback, useEffect, useState, useRef } from 'react';
import '@xyflow/react/dist/style.css';
import {
  NodeProps,
  NodeResizeControl,
  useReactFlow,
  useStore } from
'@xyflow/react';
import { XIcon, LockIcon, UnlockIcon } from 'lucide-react';
export interface GroupNodeData {
  label: string;
  locked?: boolean;
  [key: string]: unknown;
}
export function GroupNode({
  id,
  data,
  selected,
  positionAbsoluteX,
  positionAbsoluteY,
  width,
  height
}: NodeProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState((data as GroupNodeData).label);
  const inputRef = useRef<HTMLInputElement>(null);
  const { setNodes, deleteElements } = useReactFlow();
  const nodeLookup = useStore((s) => s.nodeLookup);
  const groupData = data as GroupNodeData;
  const isLocked = groupData.locked ?? false;
  useEffect(() => {
    setEditLabel(groupData.label);
  }, [groupData.label]);
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);
  const handleSave = useCallback(() => {
    const trimmed = editLabel.trim();
    if (trimmed && trimmed !== groupData.label) {
      setNodes((nds) =>
      nds.map((n) =>
      n.id === id ?
      {
        ...n,
        data: {
          ...n.data,
          label: trimmed
        }
      } :
      n
      )
      );
    } else {
      setEditLabel(groupData.label);
    }
    setIsEditing(false);
  }, [editLabel, groupData.label, id, setNodes]);
  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      // First unparent all children before deleting
      setNodes((nds) =>
      nds.map((n) => {
        if (n.parentId === id) {
          const groupNode = nds.find((g) => g.id === id);
          const gx = groupNode?.position.x || 0;
          const gy = groupNode?.position.y || 0;
          return {
            ...n,
            parentId: undefined,
            position: {
              x: n.position.x + gx,
              y: n.position.y + gy
            },
            expandParent: undefined
          };
        }
        return n;
      })
      );
      deleteElements({
        nodes: [
        {
          id
        }]

      });
    },
    [id, deleteElements, setNodes]
  );
  const handleToggleLock = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const newLocked = !isLocked;
      // Use the component's own absolute position (guaranteed correct)
      const gx = positionAbsoluteX;
      const gy = positionAbsoluteY;
      // Get group dimensions from the internal node
      const groupInternal = nodeLookup.get(id);
      const gw =
      groupInternal?.measured?.width ||
      width ||
      (typeof groupInternal?.style?.width === 'number' ? groupInternal.style.width : parseFloat(String(groupInternal?.style?.width))) ||
      300;
      const gh =
      groupInternal?.measured?.height ||
      height ||
      (typeof groupInternal?.style?.height === 'number' ? groupInternal.style.height : parseFloat(String(groupInternal?.style?.height))) ||
      200;
      setNodes((nds) => {
        // First pass: update nodes
        const updated = nds.map((n) => {
          if (n.id === id) {
            return {
              ...n,
              data: {
                ...n.data,
                locked: newLocked
              }
            };
          }
          if (n.type !== 'thought') return n;
          if (newLocked) {
            if (n.parentId && n.parentId !== id) return n;
            if (n.parentId === id) return n;
            // Get the thought's TRUE absolute position from the internal store
            const thoughtInternal = nodeLookup.get(n.id);
            const absX =
            thoughtInternal?.internals?.positionAbsolute?.x ?? n.position.x;
            const absY =
            thoughtInternal?.internals?.positionAbsolute?.y ?? n.position.y;
            const nw = thoughtInternal?.measured?.width || 160;
            const nh = thoughtInternal?.measured?.height || 60;
            const centerX = absX + nw / 2;
            const centerY = absY + nh / 2;
            if (
            centerX >= gx &&
            centerX <= gx + gw &&
            centerY >= gy &&
            centerY <= gy + gh)
            {
              return {
                ...n,
                parentId: id,
                position: {
                  x: absX - gx,
                  y: absY - gy
                }
              };
            }
          } else {
            if (n.parentId === id) {
              return {
                ...n,
                parentId: undefined,
                position: {
                  x: n.position.x + gx,
                  y: n.position.y + gy
                }
              };
            }
          }
          return n;
        });
        // Second pass: reorder so parent nodes always come before their children
        // This is REQUIRED by React Flow for correct parent-child rendering
        const parents: typeof updated = [];
        const children: typeof updated = [];
        const others: typeof updated = [];
        for (const n of updated) {
          if (n.type === 'group') {
            parents.push(n);
          } else if (n.parentId) {
            children.push(n);
          } else {
            others.push(n);
          }
        }
        return [...parents, ...others, ...children];
      });
    },
    [
    id,
    isLocked,
    setNodes,
    nodeLookup,
    positionAbsoluteX,
    positionAbsoluteY,
    width,
    height]

  );
  return (
    <div
      className={`group w-full h-full rounded-xl transition-colors
        ${isLocked ? 'border-2 border-solid' : 'border-2 border-dashed'}
        ${selected ? 'border-primary/60 bg-primary/10' : isLocked ? 'border-primary/40 bg-primary/5 hover:border-primary/50 hover:bg-primary/10' : 'border-primary/30 bg-primary/5 hover:border-primary/50 hover:bg-primary/10'}
      `}>

      {/* Resize control */}
      <NodeResizeControl
        minWidth={120}
        minHeight={80}
        className="!bg-transparent !border-none">

        <div className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity">
          <svg
            viewBox="0 0 10 10"
            className="w-full h-full text-primary/50 fill-current">

            <polygon points="10,0 10,10 0,10" />
          </svg>
        </div>
      </NodeResizeControl>

      {/* Header: Label + Lock toggle */}
      <div className="absolute -top-3 left-4 flex items-center gap-1">
        {/* Label */}
        <div
          className="bg-card/90 backdrop-blur-sm px-2 py-0.5 rounded-md border border-primary/20 shadow-sm"
          onDoubleClick={(e) => {
            e.stopPropagation();
            setIsEditing(true);
          }}>

          {isEditing ?
          <input
            ref={inputRef}
            type="text"
            value={editLabel}
            onChange={(e) => setEditLabel(e.target.value)}
            onBlur={handleSave}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') {
                setIsEditing(false);
                setEditLabel(groupData.label);
              }
            }}
            className="bg-transparent border-none outline-none text-sm font-semibold text-primary w-32 nodrag"
            onMouseDown={(e) => e.stopPropagation()} /> :


          <span className="text-sm font-semibold text-primary/80 select-none">
              {groupData.label}
            </span>
          }
        </div>

        {/* Lock toggle */}
        <button
          onClick={handleToggleLock}
          onMouseDown={(e) => e.stopPropagation()}
          className={`w-6 h-6 rounded-md flex items-center justify-center transition-all shadow-sm border nodrag
            ${isLocked ? 'bg-primary text-primary-foreground border-primary/30 hover:bg-primary/90' : 'bg-card/90 backdrop-blur-sm text-muted-foreground border-primary/20 hover:bg-accent hover:text-accent-foreground'}
          `}
          title={
          isLocked ?
          'Unlock group (thoughts move independently)' :
          'Lock group (thoughts move with group)'
          }>

          {isLocked ?
          <LockIcon className="w-3 h-3" /> :

          <UnlockIcon className="w-3 h-3" />
          }
        </button>
      </div>

      {/* Delete button */}
      <button
        className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110 z-10"
        onClick={handleDelete}
        onMouseDown={(e) => e.stopPropagation()}>

        <XIcon className="w-3 h-3" />
      </button>
    </div>);

}