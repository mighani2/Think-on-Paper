import { useCallback, useEffect, useState, useRef } from 'react';
import '@xyflow/react/dist/style.css';
import {
  Handle,
  Position,
  NodeProps,
  NodeResizeControl,
  useReactFlow,
  useStore } from
'@xyflow/react';
import { XIcon, LockIcon, UnlockIcon, PaletteIcon } from 'lucide-react';
import { useBoardTheme } from '../../hooks/useBoardTheme';

const GROUP_COLORS = [
  { name: 'Default', border: 'hsl(var(--primary))', bg: 'hsl(var(--primary) / 0.06)' },
  { name: 'Rose',    border: '#e11d48', bg: '#fff1f2' },
  { name: 'Orange',  border: '#ea580c', bg: '#fff7ed' },
  { name: 'Amber',   border: '#d97706', bg: '#fffbeb' },
  { name: 'Green',   border: '#16a34a', bg: '#f0fdf4' },
  { name: 'Teal',    border: '#0d9488', bg: '#f0fdfa' },
  { name: 'Blue',    border: '#2563eb', bg: '#eff6ff' },
  { name: 'Violet',  border: '#7c3aed', bg: '#f5f3ff' },
  { name: 'Pink',    border: '#db2777', bg: '#fdf2f8' },
];

export interface GroupNodeData {
  label: string;
  locked?: boolean;
  color?: string;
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
  const [showColorPicker, setShowColorPicker] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { setNodes, deleteElements } = useReactFlow();
  const nodeLookup = useStore((s) => s.nodeLookup);
  useBoardTheme();
  const groupData = data as GroupNodeData;
  const isLocked = groupData.locked ?? false;
  const groupColor = groupData.color || '';
  const colorEntry = GROUP_COLORS.find((c) => c.border === groupColor);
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
  const handleColorChange = useCallback(
    (color: string) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, color } } : n
        )
      );
      setShowColorPicker(false);
    },
    [id, setNodes]
  );
  // Close color picker when deselected
  useEffect(() => {
    if (!selected) setShowColorPicker(false);
  }, [selected]);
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
            expandParent: undefined,
            zIndex: undefined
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
                },
                zIndex: 1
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
                },
                zIndex: undefined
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
  // Build border/bg styles: custom color overrides the default primary-based classes
  const hasCustomColor = !!colorEntry && colorEntry.name !== 'Default';
  const borderStyle: React.CSSProperties = hasCustomColor
    ? {
        borderColor: selected ? colorEntry.border : colorEntry.border + 'aa',
        backgroundColor: colorEntry.bg,
      }
    : {};

  return (
    <div
      style={borderStyle}
      className={`group w-full h-full rounded-xl transition-colors pointer-events-none
        ${isLocked ? 'border-2 border-solid' : 'border-2 border-dashed'}
        ${hasCustomColor
          ? ''
          : selected
            ? 'border-primary/60 bg-primary/10'
            : isLocked
              ? 'border-primary/40 bg-primary/5'
              : 'border-primary/30 bg-primary/5'
        }
      `}>

      {/* Resize control */}
      <NodeResizeControl
        minWidth={120}
        minHeight={80}
        className="!bg-transparent !border-none pointer-events-auto">

        <div className={`absolute bottom-0 right-0 w-4 h-4 cursor-se-resize transition-opacity ${selected ? 'opacity-100' : 'opacity-0'}`}>
          <svg
            viewBox="0 0 10 10"
            className="w-full h-full fill-current"
            style={{ color: hasCustomColor ? colorEntry.border + '88' : 'hsl(var(--primary) / 0.5)' }}>

            <polygon points="10,0 10,10 0,10" />
          </svg>
        </div>
      </NodeResizeControl>

      {/* Header: Label + Lock toggle */}
      <div className="absolute -top-3 left-4 flex items-center gap-1 pointer-events-auto">
        {/* Label */}
        <div
          className="bg-card/90 backdrop-blur-sm px-2 py-0.5 rounded-md border shadow-sm"
          style={hasCustomColor ? { borderColor: colorEntry.border + '55' } : { borderColor: 'hsl(var(--primary) / 0.2)' }}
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
            className="bg-transparent border-none outline-none text-sm font-semibold w-32 nodrag"
            style={{ color: hasCustomColor ? colorEntry.border : 'hsl(var(--primary))' }}
            onMouseDown={(e) => e.stopPropagation()} /> :


          <span
            className="text-sm font-semibold select-none"
            style={{ color: hasCustomColor ? colorEntry.border : 'hsl(var(--primary) / 0.8)' }}
          >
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

        {/* Color picker toggle */}
        <div className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); setShowColorPicker((v) => !v); }}
            onMouseDown={(e) => e.stopPropagation()}
            className={`w-6 h-6 rounded-md flex items-center justify-center transition-all shadow-sm border nodrag ${selected ? 'opacity-100' : 'opacity-0'}
              bg-card/90 backdrop-blur-sm border-primary/20 hover:bg-accent hover:text-accent-foreground
            `}
            style={hasCustomColor ? { color: colorEntry.border } : {}}
            title="Group color"
          >
            <PaletteIcon className="w-3 h-3" />
          </button>

          {showColorPicker && (
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-30">
              <div className="bg-card border border-border rounded-lg shadow-xl p-2 flex gap-1.5">
                {GROUP_COLORS.map((c) => {
                  const isActive = c.name === 'Default' ? !hasCustomColor : groupColor === c.border;
                  return (
                    <button
                      key={c.name}
                      onClick={(e) => { e.stopPropagation(); handleColorChange(c.name === 'Default' ? '' : c.border); }}
                      onMouseDown={(e) => e.stopPropagation()}
                      className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 nodrag ${isActive ? 'ring-2 ring-offset-1 ring-foreground/30 scale-110' : ''}`}
                      style={{ borderColor: c.border, backgroundColor: c.bg }}
                      title={c.name}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete button */}
      <button
        className={`absolute -top-2 -right-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center transition-opacity shadow-sm hover:scale-110 z-10 pointer-events-auto ${selected ? 'opacity-100' : 'opacity-0'}`}
        onClick={handleDelete}
        onMouseDown={(e) => e.stopPropagation()}>

        <XIcon className="w-3 h-3" />
      </button>

      {/* Connection handles */}
      {(['Top', 'Right', 'Bottom', 'Left'] as const).map((pos) => (
        <Handle
          key={`s-${pos}`}
          type="source"
          position={Position[pos]}
          id={`s-${pos.toLowerCase()}`}
          className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150 pointer-events-auto"
          style={{
            width: 8,
            height: 8,
            background: hasCustomColor ? colorEntry!.border : 'hsl(var(--primary))',
            border: '2px solid white',
            [pos === 'Top' ? 'top' : pos === 'Bottom' ? 'bottom' : pos === 'Left' ? 'left' : 'right']: -5,
          }}
        />
      ))}
      {(['Top', 'Right', 'Bottom', 'Left'] as const).map((pos) => (
        <Handle
          key={`t-${pos}`}
          type="target"
          position={Position[pos]}
          id={`t-${pos.toLowerCase()}`}
          className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150 pointer-events-auto"
          style={{
            width: 8,
            height: 8,
            background: hasCustomColor ? colorEntry!.border : 'hsl(var(--primary))',
            border: '2px solid white',
            [pos === 'Top' ? 'top' : pos === 'Bottom' ? 'bottom' : pos === 'Left' ? 'left' : 'right']: -5,
          }}
        />
      ))}
    </div>);

}