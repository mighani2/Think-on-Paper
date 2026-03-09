import React, { useState } from 'react';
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
  ChevronUpIcon,
  HashIcon } from
'lucide-react';
import { CustomEdgeData } from './CustomEdge';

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
  onUpdate: (id: string, data: Partial<CustomEdgeData>) => void;
  onUpdateHandles: (
  id: string,
  sourceHandle: string,
  targetHandle: string)
  => void;
  onDelete: (id: string) => void;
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

export function EdgePanel({
  edgeId,
  data,
  sourceHandle,
  targetHandle,
  onUpdate,
  onUpdateHandles,
  onDelete
}: EdgePanelProps) {
  const direction = data.direction || 'forward';
  const thickness = data.thickness || 2;
  const label = data.label || '';
  const notes = data.notes || '';
  const currentSource = sourceHandle as HandlePosition || 'bottom';
  const currentTarget = targetHandle as HandlePosition || 'top';
  const [showNotes, setShowNotes] = useState(!!notes);
  const [showBadgeColors, setShowBadgeColors] = useState(false);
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
        {/* Label Input */}
        <input
          type="text"
          value={label}
          onChange={(e) =>
          onUpdate(edgeId, {
            label: e.target.value
          })
          }
          placeholder="Add label..."
          className="h-8 w-28 bg-transparent border-none focus:ring-0 text-sm placeholder:text-muted-foreground px-2" />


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