import React, { useCallback, useEffect, useState, useRef } from 'react';
import '@xyflow/react/dist/style.css';
import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { XIcon, StickyNoteIcon, CheckIcon } from 'lucide-react';
import { RichTextNotes } from './RichTextNotes';
import { useBoardTheme } from '../../hooks/useBoardTheme';
import { logTelemetryEvent } from '../../lib/api';
export interface ThoughtNodeData {
  label: string;
  color?: string;
  notes?: string;
  isProvocation?: boolean;
  isLoading?: boolean;
  placeholder?: string;
  provocationQuestion?: string;
  sessionId?: string;
  [key: string]: unknown;
}
const NEURON_COLORS = [
{
  name: 'Soma',
  value: '#f0f0f5'
},
{
  name: 'Cortex',
  value: '#f5d5e0'
},
{
  name: 'Synapse',
  value: '#f5e0c8'
},
{
  name: 'Impulse',
  value: '#f0eab8'
},
{
  name: 'Dendrite',
  value: '#c8f0d0'
},
{
  name: 'Axon',
  value: '#c0eef5'
},
{
  name: 'Myelin',
  value: '#c8d8f5'
},
{
  name: 'Neural',
  value: '#ddd0f5'
},
{
  name: 'Glial',
  value: '#f5d0e8'
}];

const CLEAN_COLORS = [
{
  name: 'White',
  value: '#ffffff'
},
{
  name: 'Rose',
  value: '#ffe4e6'
},
{
  name: 'Orange',
  value: '#ffedd5'
},
{
  name: 'Amber',
  value: '#fef3c7'
},
{
  name: 'Green',
  value: '#dcfce7'
},
{
  name: 'Cyan',
  value: '#cffafe'
},
{
  name: 'Blue',
  value: '#dbeafe'
},
{
  name: 'Violet',
  value: '#ede9fe'
},
{
  name: 'Pink',
  value: '#fce7f3'
}];

export function ThoughtNode({ id, data, selected }: NodeProps) {
  const { theme } = useBoardTheme();
  const isNeuron = theme === 'neuron';
  const PASTEL_COLORS = isNeuron ? NEURON_COLORS : CLEAN_COLORS;
  const defaultColor = isNeuron ? '#f0f0f5' : '#ffffff';
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState((data as ThoughtNodeData).label);
  const [showNotes, setShowNotes] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const { setNodes, deleteElements } = useReactFlow();
  const nodeData = data as ThoughtNodeData;
  const nodeColor = nodeData.color || defaultColor;
  const notes = nodeData.notes || '';
  const hasNotes = !!(notes && notes.trim());
  const isProvocation = nodeData.isProvocation === true && !nodeData.label;
  const isProvocationLoading = nodeData.isLoading === true;

  // TEL-04: Provocation answer timing
  const provocationReadyTimeRef = useRef<number | null>(null);
  const hasLoggedProvocationRef = useRef(false);

  useEffect(() => {
    if (nodeData.isProvocation && nodeData.isLoading === false && provocationReadyTimeRef.current === null) {
      provocationReadyTimeRef.current = Date.now();
    }
  }, [nodeData.isProvocation, nodeData.isLoading]);
  useEffect(() => {
    setEditText(nodeData.label);
  }, [nodeData.label]);
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isEditing]);
  useEffect(() => {
    if (showNotes && notesRef.current) {
      notesRef.current.focus();
    }
  }, [showNotes]);
  // Only close color picker on deselect, NOT notes panel
  // Notes panel is closed explicitly via checkmark button
  const handleSave = useCallback(() => {
    const trimmed = editText.trim();
    if (trimmed && trimmed !== nodeData.label) {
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
      setEditText(nodeData.label);
    }
    setIsEditing(false);
  }, [editText, nodeData.label, id, setNodes]);
  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      deleteElements({
        nodes: [
        {
          id
        }]

      });
    },
    [id, deleteElements]
  );
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsEditing(true);
      setEditText(nodeData.label);
    },
    [nodeData.label]
  );
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // TEL-04: Log first keystroke timing for provocation nodes
      if (
        nodeData.isProvocation &&
        provocationReadyTimeRef.current &&
        !hasLoggedProvocationRef.current
      ) {
        const timeToAnswer = (Date.now() - provocationReadyTimeRef.current) / 1000;
        logTelemetryEvent('provocation_answered', nodeData.sessionId || '', {
          time_to_answer_seconds: timeToAnswer,
        });
        hasLoggedProvocationRef.current = true;
      }

      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSave();
      } else if (e.key === 'Escape') {
        setIsEditing(false);
        setEditText(nodeData.label);
      }
    },
    [handleSave, nodeData.label, nodeData.isProvocation, nodeData.sessionId]
  );
  const handleColorChange = useCallback(
    (color: string) => {
      setNodes((nds) =>
      nds.map((n) =>
      n.id === id ?
      {
        ...n,
        data: {
          ...n.data,
          color
        }
      } :
      n
      )
      );
    },
    [id, setNodes]
  );
  const handleNotesChange = useCallback(
    (newNotes: string) => {
      setNodes((nds) =>
      nds.map((n) =>
      n.id === id ?
      {
        ...n,
        data: {
          ...n.data,
          notes: newNotes
        }
      } :
      n
      )
      );
    },
    [id, setNodes]
  );
  const showHandles = selected || isEditing;
  // ── Theme-dependent styles ──
  const handleStyle = isNeuron ?
  {
    width: 12,
    height: 12,
    background: '#fcd34d',
    border: '2px solid #fff',
    borderRadius: '50%',
    opacity: showHandles ? 1 : 0,
    transition: 'opacity 0.2s ease, transform 0.2s ease',
    boxShadow: '0 0 8px 2px rgba(252, 211, 77, 0.6)',
    animation: showHandles ? 'neuron-pulse 2s infinite alternate' : 'none'
  } :
  {
    width: 10,
    height: 10,
    background: '#64748b',
    border: '2px solid white',
    borderRadius: '50%',
    opacity: showHandles ? 1 : 0,
    transition: 'opacity 0.15s ease, transform 0.15s ease'
  };
  const Dendrite = ({ className }: {className: string;}) =>
  <svg
    className={`absolute pointer-events-none opacity-40 ${className}`}
    width="30"
    height="30"
    viewBox="0 0 30 30"
    fill="none"
    stroke={nodeColor}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round">

      <path
      d="M15 15 L5 5 M15 15 L25 5 M15 15 L5 25 M15 15 L25 25"
      style={{
        filter: 'blur(0.5px)'
      }} />

    </svg>;

  return (
    <div className="relative">
      {isNeuron &&
      <style>{`
          @keyframes neuron-pulse {
            0% { transform: scale(0.9); opacity: 0.8; }
            100% { transform: scale(1.2); opacity: 1; box-shadow: 0 0 12px 4px rgba(252, 211, 77, 0.8); }
          }
          @keyframes soma-glow {
            0% { box-shadow: 0 0 15px 5px rgba(192, 238, 245, 0.4); }
            100% { box-shadow: 0 0 25px 10px rgba(192, 238, 245, 0.7); }
          }
          .neuron-blob {
            border-radius: 60% 40% 55% 45% / 50% 60% 40% 50%;
            background-image: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 60%);
          }
        `}</style>
      }

      {/* Dendrite decorations (neuron only) */}
      {isNeuron &&
      <>
          <Dendrite className="-top-4 -left-4" />
          <Dendrite className="-top-4 -right-4" />
          <Dendrite className="-bottom-4 -left-4" />
          <Dendrite className="-bottom-4 -right-4" />
        </>
      }

      <div
        className={`group min-w-[160px] max-w-[280px] transition-all duration-300
          ${isNeuron ? 'neuron-blob shadow-md hover:shadow-lg' : 'rounded-xl shadow-md hover:shadow-lg'}
          ${(selected || showNotes) ? isNeuron ? 'border border-primary/50 ring-2 ring-primary/30' : 'ring-2 ring-primary border border-primary' : isNeuron ? 'border border-border/50' : 'border border-border'}
          ${isEditing ? isNeuron ? 'ring-2 ring-ring/50' : 'ring-2 ring-ring' : ''}
          ${isProvocation ? 'provocation-glow' : ''}
          ${isProvocationLoading ? 'animate-pulse' : ''}
        `}
        style={{
          backgroundColor: nodeColor,
          ...(isNeuron ?
          {
            animation: selected ?
            'soma-glow 3s infinite alternate' :
            'none',
            boxShadow: !selected ?
            `0 4px 20px -5px ${nodeColor}` :
            undefined
          } :
          {})
        }}
        onDoubleClick={handleDoubleClick}>

        {/* Delete button */}
        <button
          className={`absolute w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110 z-10 ${isNeuron ? '-top-1 -right-1' : '-top-2 -right-2'}`}
          onClick={handleDelete}
          onMouseDown={(e) => e.stopPropagation()}>

          <XIcon className="w-3 h-3" />
        </button>

        {/* Notes indicator */}
        {hasNotes && !selected &&
        <div
          className={`absolute w-5 h-5 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shadow-sm z-10 ${isNeuron ? 'top-2 left-2 animate-pulse' : '-top-2 -left-2'}`}>

            <StickyNoteIcon className="w-2.5 h-2.5 text-amber-600" />
          </div>
        }

        {/* Content */}
        <div className={isNeuron ? 'px-6 py-5' : 'p-4'}>
          {/* Provocation question above the editable area */}
          {nodeData.provocationQuestion && (
            <div className="text-xs text-amber-600 dark:text-amber-400 mb-2 italic">
              {nodeData.provocationQuestion}
            </div>
          )}

          {isEditing ?
          <textarea
            ref={textareaRef}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className={`w-full min-h-[60px] bg-transparent border-none resize-none focus:ring-0 focus:outline-none text-sm text-foreground nodrag ${isNeuron ? 'text-center' : ''}`}
            placeholder={nodeData.placeholder || 'Type a thought...'} /> :


          <div
            className={`text-sm whitespace-pre-wrap break-words ${isNeuron ? 'text-center font-medium' : ''} ${isProvocation ? 'text-muted-foreground' : 'text-foreground'}`}>

              {nodeData.label || nodeData.placeholder || ''}
            </div>
          }
        </div>

        {/* Handles */}
        <Handle
          type="source"
          position={Position.Top}
          id="top"
          className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
          style={{
            ...handleStyle,
            top: isNeuron ? -6 : -5,
            ...(showHandles ?
            {
              opacity: 1
            } :
            {})
          }} />

        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
          style={{
            ...handleStyle,
            right: isNeuron ? -6 : -5,
            ...(showHandles ?
            {
              opacity: 1
            } :
            {})
          }} />

        <Handle
          type="source"
          position={Position.Bottom}
          id="bottom"
          className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
          style={{
            ...handleStyle,
            bottom: isNeuron ? -6 : -5,
            ...(showHandles ?
            {
              opacity: 1
            } :
            {})
          }} />

        <Handle
          type="source"
          position={Position.Left}
          id="left"
          className="!opacity-0 group-hover:!opacity-100 transition-opacity duration-150"
          style={{
            ...handleStyle,
            left: isNeuron ? -6 : -5,
            ...(showHandles ?
            {
              opacity: 1
            } :
            {})
          }} />

      </div>

      {/* Selected tools: color picker + notes toggle */}
      {(selected || showNotes) &&
      <div
        className={`absolute top-full left-1/2 -translate-x-1/2 z-[1000] flex flex-col items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200 ${isNeuron ? 'mt-4' : 'mt-3'}`}>

          <div
          className={`border shadow-${isNeuron ? 'lg' : 'md'} p-1.5 flex gap-1.5 items-center ${isNeuron ? 'bg-card/90 backdrop-blur-sm border-border/50 rounded-full' : 'bg-card border-border rounded-full'}`}>

            {PASTEL_COLORS.map((c) =>
          <button
            key={c.value}
            onClick={() => handleColorChange(c.value)}
            className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${nodeColor === c.value ? isNeuron ? 'ring-2 ring-primary/50 ring-offset-1 scale-110' : 'ring-2 ring-primary ring-offset-1' : isNeuron ? 'border-border/30' : 'border-border/50'}`}
            style={{
              backgroundColor: c.value
            }}
            title={c.name} />

          )}
            <div className="w-px h-4 bg-border mx-0.5" />
            <button
            onClick={() => setShowNotes(!showNotes)}
            className={`relative px-2.5 py-1 rounded-full flex items-center gap-1.5 transition-colors text-xs font-medium ${showNotes || hasNotes ? 'bg-amber-100 text-amber-700' : `text-muted-foreground hover:bg-accent${isNeuron ? '/50' : ''}`}`}
            title={showNotes ? 'Hide notes' : 'Add notes'}>

              <StickyNoteIcon className="w-3.5 h-3.5" />
              <span>{hasNotes ? 'Notes' : '+ Note'}</span>
              {hasNotes && !showNotes &&
            <span
              className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-amber-200 border border-amber-400 rounded-full ${isNeuron ? 'animate-pulse' : ''}`} />

            }
            </button>
          </div>

        </div>
      }

      {/* Notes panel — independent of selection, closed explicitly via checkmark */}
      {showNotes &&
        <div
          className="absolute top-full left-1/2 -translate-x-1/2 z-[1000] mt-16 w-80 animate-in fade-in slide-in-from-top-1 duration-150"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="relative">
            <RichTextNotes
              value={notes}
              onChange={handleNotesChange}
              placeholder="Add notes for AI context... (supports bold, lists, headings)"
              minHeight="140px" />
            <button
              onClick={() => setShowNotes(false)}
              className="absolute -bottom-2 -right-2 w-6 h-6 rounded-full bg-green-100 text-green-600 hover:bg-green-200 flex items-center justify-center shadow-sm border border-green-200 transition-colors z-10"
              title="Done"
            >
              <CheckIcon className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1.5 px-1 text-center">
            Notes are auto-saved and used as AI context
          </p>
        </div>
      }
    </div>);

}