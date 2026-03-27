import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ArrowRightIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  MoveHorizontalIcon,
  Trash2Icon,
  MinusIcon,
  StickyNoteIcon,
  ChevronDownIcon,
  HashIcon } from
'lucide-react';
import { useReactFlow } from '@xyflow/react';
import { CustomEdgeData } from './CustomEdge';

/** Tiny hook to get source + target node objects without re-rendering on every node move */
function useReactFlowNodes(sourceId: string, targetId: string) {
  const { getNode } = useReactFlow();
  return useMemo(() => ({
    sourceNode: getNode(sourceId),
    targetNode: getNode(targetId),
  }), [getNode, sourceId, targetId]);
}

const PRESET_LABELS: { category: string; labels: string[] }[] = [
  { category: 'Logical', labels: ['supports', 'contradicts', 'assumes'] },
  { category: 'Causal', labels: ['causes', 'enables', 'prevents'] },
  { category: 'Sequential', labels: ['leads to', 'depends on', 'follows from'] },
  { category: 'Comparative', labels: ['similar to', 'alternative to', 'differs from'] },
  { category: 'Reflective', labels: ['questions', 'refines', 'examples'] },
];

const BADGE_COLORS = [
  '#6366a0', '#3b82f6', '#8b5cf6', '#ec4899',
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#14b8a6', '#334155',
];

type HandlePosition = 'top' | 'right' | 'bottom' | 'left';
interface EdgePanelProps {
  edgeId: string;
  data: CustomEdgeData;
  sourceHandle: string | null | undefined;
  targetHandle: string | null | undefined;
  sourceNodeId: string;
  targetNodeId: string;
  onUpdate: (id: string, data: Partial<CustomEdgeData>) => void;
  onUpdateHandles: (
  id: string,
  sourceHandle: string,
  targetHandle: string)
  => void;
  onDelete: (id: string) => void;
  allLabels?: string[];
}
const handleOptions: {
  value: HandlePosition;
  icon: React.ElementType;
  title: string;
}[] = [
{
  value: 'top',
  icon: ArrowUpIcon,
  title: 'Top'
},
{
  value: 'right',
  icon: ArrowRightIcon,
  title: 'Right'
},
{
  value: 'bottom',
  icon: ArrowDownIcon,
  title: 'Bottom'
},
{
  value: 'left',
  icon: ArrowLeftIcon,
  title: 'Left'
}];

/**
 * Infer which handle position React Flow would use when sourceHandle/targetHandle is null.
 * React Flow picks the closest handle pair, so we approximate from node centers.
 */
function inferHandlePosition(
  sourceNode: { position: { x: number; y: number }; measured?: { width?: number; height?: number } } | undefined,
  targetNode: { position: { x: number; y: number }; measured?: { width?: number; height?: number } } | undefined,
  side: 'source' | 'target',
): HandlePosition {
  if (!sourceNode || !targetNode) return side === 'source' ? 'bottom' : 'top';

  const sw = sourceNode.measured?.width || 160;
  const sh = sourceNode.measured?.height || 50;
  const tw = targetNode.measured?.width || 160;
  const th = targetNode.measured?.height || 50;

  const sCx = sourceNode.position.x + sw / 2;
  const sCy = sourceNode.position.y + sh / 2;
  const tCx = targetNode.position.x + tw / 2;
  const tCy = targetNode.position.y + th / 2;

  const dx = tCx - sCx;
  const dy = tCy - sCy;

  // Pick the dominant axis
  if (Math.abs(dx) > Math.abs(dy)) {
    // Horizontal dominant
    if (side === 'source') return dx > 0 ? 'right' : 'left';
    return dx > 0 ? 'left' : 'right';
  } else {
    // Vertical dominant
    if (side === 'source') return dy > 0 ? 'bottom' : 'top';
    return dy > 0 ? 'top' : 'bottom';
  }
}

export function EdgePanel({
  edgeId,
  data,
  sourceHandle,
  targetHandle,
  sourceNodeId,
  targetNodeId,
  onUpdate,
  onUpdateHandles,
  onDelete,
  allLabels = []
}: EdgePanelProps) {
  const direction = data.direction || 'forward';
  const thickness = data.thickness || 2;
  const label = data.label || '';
  const notes = data.notes || '';

  // Get node positions from React Flow store to infer handle positions when null
  const { sourceNode, targetNode } = useReactFlowNodes(sourceNodeId, targetNodeId);
  // Strip 's-'/'t-' prefix from handle IDs (advisor/group/question nodes use prefixed IDs)
  const normalizedSource = sourceHandle?.replace(/^s-/, '') as HandlePosition | undefined;
  const normalizedTarget = targetHandle?.replace(/^t-/, '') as HandlePosition | undefined;
  const currentSource = normalizedSource || inferHandlePosition(sourceNode, targetNode, 'source');
  const currentTarget = normalizedTarget || inferHandlePosition(sourceNode, targetNode, 'target');
  const [showNotes, setShowNotes] = useState(!!notes);
  const [showBadgeColors, setShowBadgeColors] = useState(false);
  const [showLabelPresets, setShowLabelPresets] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const labelDropdownRef = useRef<HTMLDivElement>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);

  // Combine preset labels and existing labels for suggestions
  const allPresetLabels = PRESET_LABELS.flatMap(g => g.labels);
  const allSuggestionLabels = [...new Set([...allLabels, ...allPresetLabels])];
  const filteredSuggestions = label.trim()
    ? allSuggestionLabels.filter(l => l.toLowerCase().includes(label.toLowerCase()) && l.toLowerCase() !== label.toLowerCase())
    : [];

  // Reset selection when suggestions change
  useEffect(() => {
    setSelectedSuggestionIndex(-1);
  }, [label]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!showLabelPresets) return;
    const handleClick = (e: MouseEvent) => {
      if (labelDropdownRef.current && !labelDropdownRef.current.contains(e.target as Node)) {
        setShowLabelPresets(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showLabelPresets]);
  const SmallBtn = ({
    active,
    onClick,
    icon: Icon,
    title





  }: {active: boolean;onClick: () => void;icon: React.ElementType;title: string;}) =>
  <button
    onClick={onClick}
    className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
    title={title}>

      <Icon className="w-3.5 h-3.5" />
    </button>;

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-card border border-border rounded-xl shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-200 flex flex-col">
      {/* Notes section (expandable) */}
      {showNotes &&
      <div className="px-3 pt-2.5 pb-1.5 border-b border-border">
          <textarea
          value={notes}
          onChange={(e) =>
          onUpdate(edgeId, {
            notes: e.target.value
          })
          }
          placeholder="Add notes for AI context... (e.g. 'This connection represents a causal relationship')"
          className="w-full min-h-[60px] max-h-[120px] bg-muted/50 rounded-md border-none resize-none focus:ring-1 focus:ring-ring text-sm placeholder:text-muted-foreground p-2 nodrag"
          onMouseDown={(e) => e.stopPropagation()} />

        </div>
      }

      {/* Main toolbar row */}
      <div className="p-2 flex items-center gap-2.5">
        {/* Label Input with Presets */}
        <div className="relative" ref={labelDropdownRef}>
          <div className="flex items-center">
            <input
              ref={labelInputRef}
              type="text"
              value={label}
              onChange={(e) => {
                onUpdate(edgeId, { label: e.target.value });
                setShowSuggestions(true);
                setShowLabelPresets(false);
              }}
              onFocus={() => { if (label.trim()) setShowSuggestions(true); }}
              onBlur={() => { setTimeout(() => setShowSuggestions(false), 150); }}
              onKeyDown={(e) => {
                if (!showSuggestions || filteredSuggestions.length === 0) return;
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setSelectedSuggestionIndex(i => Math.min(i + 1, filteredSuggestions.length - 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSelectedSuggestionIndex(i => Math.max(i - 1, 0));
                } else if (e.key === 'Enter' && selectedSuggestionIndex >= 0) {
                  e.preventDefault();
                  onUpdate(edgeId, { label: filteredSuggestions[selectedSuggestionIndex] });
                  setShowSuggestions(false);
                } else if (e.key === 'Escape') {
                  setShowSuggestions(false);
                }
              }}
              placeholder="Add label..."
              className="h-8 w-28 bg-transparent border-none focus:ring-0 text-sm placeholder:text-muted-foreground px-2"
              onMouseDown={(e) => e.stopPropagation()} />
            <button
              onClick={() => { setShowLabelPresets(!showLabelPresets); setShowSuggestions(false); }}
              className={`w-6 h-8 flex items-center justify-center transition-colors rounded-md ${showLabelPresets ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
              title="Preset labels">
              <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${showLabelPresets ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Autocomplete suggestions */}
          {showSuggestions && filteredSuggestions.length > 0 && !showLabelPresets && (
            <div className="absolute bottom-full left-0 mb-3 w-48 bg-card border border-border rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150">
              <div className="max-h-48 overflow-y-auto py-1">
                {filteredSuggestions.map((suggestion, index) => (
                  <button
                    key={suggestion}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onUpdate(edgeId, { label: suggestion });
                      setShowSuggestions(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-sm transition-colors ${
                      index === selectedSuggestionIndex
                        ? 'bg-accent text-primary font-medium'
                        : 'text-foreground hover:bg-accent'
                    }`}>
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {showLabelPresets && (
            <div className="absolute bottom-full left-0 mb-3 w-56 bg-card border border-border rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150">
              <div className="max-h-64 overflow-y-auto py-1">
                {PRESET_LABELS.map((group) => (
                  <div key={group.category}>
                    <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.category}
                    </div>
                    {group.labels.map((preset) => (
                      <button
                        key={preset}
                        onClick={() => {
                          onUpdate(edgeId, { label: preset });
                          setShowLabelPresets(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-sm hover:bg-accent transition-colors ${label === preset ? 'text-primary font-medium bg-accent/50' : 'text-foreground'}`}>
                        {preset}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              {label && (
                <div className="border-t border-border">
                  <button
                    onClick={() => {
                      onUpdate(edgeId, { label: '' });
                      setShowLabelPresets(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent transition-colors">
                    Clear label
                  </button>
                </div>
              )}
            </div>
          )}
        </div>


        <div className="w-px h-6 bg-border" />

        {/* Notes toggle */}
        <button
          onClick={() => setShowNotes(!showNotes)}
          className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors relative ${showNotes || notes ? 'bg-amber-100 text-amber-700' : 'text-muted-foreground hover:bg-accent'}`}
          title={showNotes ? 'Hide notes' : 'Add notes'}>

          <StickyNoteIcon className="w-4 h-4" />
          {notes && !showNotes &&
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full" />
          }
        </button>

        {/* Order number toggle */}
        <button
          onClick={() =>
          onUpdate(edgeId, {
            showOrder: !data.showOrder
          })
          }
          className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${data.showOrder ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
          title={data.showOrder ? 'Hide step number' : 'Show step number'}>

          <HashIcon className="w-4 h-4" />
        </button>

        {/* Badge color dot + popover */}
        {data.showOrder &&
        <div className="relative">
            <button
              onClick={() => setShowBadgeColors(!showBadgeColors)}
              className="w-5 h-5 rounded-full border-2 border-border transition-transform hover:scale-110"
              style={{ backgroundColor: data.orderColor || '#6366a0' }}
              title="Badge color" />

            {showBadgeColors &&
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3">
                <div className="bg-card border border-border rounded-xl shadow-xl px-3 py-2.5 flex gap-2">
                  {BADGE_COLORS.map((c) => {
                    const isActive = (data.orderColor || '#6366a0') === c;
                    return (
                      <button
                        key={c}
                        onClick={() => {
                          onUpdate(edgeId, { orderColor: c });
                          setShowBadgeColors(false);
                        }}
                        className={`w-5 h-5 rounded-full transition-transform hover:scale-110 ${isActive ? 'ring-2 ring-offset-2 ring-offset-card' : ''}`}
                        style={{
                          backgroundColor: c,
                          ['--tw-ring-color' as string]: isActive ? c : undefined,
                        }} />
                    );
                  })}
                </div>
                {/* Arrow */}
                <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-card border-b border-r border-border rotate-45" />
              </div>
            }
          </div>
        }

        <div className="w-px h-6 bg-border" />

        {/* Source Handle Selector */}
        <div className="flex items-center gap-0.5">
          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mr-1">
            From
          </span>
          {handleOptions.map((opt) =>
          <SmallBtn
            key={`src-${opt.value}`}
            active={currentSource === opt.value}
            onClick={() => onUpdateHandles(edgeId, opt.value, currentTarget)}
            icon={opt.icon}
            title={`Source: ${opt.title}`} />

          )}
        </div>

        <div className="w-px h-6 bg-border" />

        {/* Target Handle Selector */}
        <div className="flex items-center gap-0.5">
          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mr-1">
            To
          </span>
          {handleOptions.map((opt) =>
          <SmallBtn
            key={`tgt-${opt.value}`}
            active={currentTarget === opt.value}
            onClick={() => onUpdateHandles(edgeId, currentSource, opt.value)}
            icon={opt.icon}
            title={`Target: ${opt.title}`} />

          )}
        </div>

        <div className="w-px h-6 bg-border" />

        {/* Direction Toggle */}
        <div className="flex items-center gap-1">
          <button
            onClick={() =>
            onUpdate(edgeId, {
              direction: 'forward'
            })
            }
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${direction === 'forward' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            title="Forward">

            <ArrowRightIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() =>
            onUpdate(edgeId, {
              direction: 'reverse'
            })
            }
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${direction === 'reverse' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            title="Reverse">

            <ArrowLeftIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() =>
            onUpdate(edgeId, {
              direction: 'both'
            })
            }
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${direction === 'both' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            title="Bidirectional">

            <MoveHorizontalIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="w-px h-6 bg-border" />

        {/* Thickness Toggle */}
        <div className="flex items-center gap-1">
          <button
            onClick={() =>
            onUpdate(edgeId, {
              thickness: 1
            })
            }
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${thickness === 1 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            title="Thin">

            <MinusIcon className="w-4 h-4" strokeWidth={1} />
          </button>
          <button
            onClick={() =>
            onUpdate(edgeId, {
              thickness: 2
            })
            }
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${thickness === 2 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            title="Medium">

            <MinusIcon className="w-4 h-4" strokeWidth={2} />
          </button>
          <button
            onClick={() =>
            onUpdate(edgeId, {
              thickness: 4
            })
            }
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${thickness === 4 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'}`}
            title="Thick">

            <MinusIcon className="w-4 h-4" strokeWidth={4} />
          </button>
        </div>

        <div className="w-px h-6 bg-border" />

        {/* Delete */}
        <button
          onClick={() => onDelete(edgeId)}
          className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          title="Delete Connection">

          <Trash2Icon className="w-4 h-4" />
        </button>
      </div>
    </div>);

}