import React from 'react';
import { XIcon, GripVerticalIcon } from 'lucide-react';
import { Thought } from '../hooks/useThoughts';
interface ThoughtCardProps {
  thought: Thought;
  onDelete?: (id: string) => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent, id: string) => void;
  compact?: boolean;
  showKeywordsOnly?: boolean;
}
export function ThoughtCard({
  thought,
  onDelete,
  draggable,
  onDragStart,
  compact,
  showKeywordsOnly
}: ThoughtCardProps) {
  const handleDragStart = (e: React.DragEvent) => {
    if (onDragStart) {
      onDragStart(e, thought.id);
    }
  };
  const displayText = showKeywordsOnly ?
  thought.keywords || 'No keywords' :
  thought.text;
  return (
    <div
      draggable={draggable}
      onDragStart={handleDragStart}
      className={`
        relative group bg-card border border-border rounded-lg shadow-sm 
        transition-all duration-200 hover:shadow-md
        ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}
        ${compact ? 'p-3' : 'p-5'}
      `}>

      <div className="flex items-start gap-3">
        {draggable &&
        <div className="mt-0.5 text-muted-foreground cursor-grab active:cursor-grabbing">
            <GripVerticalIcon className="w-4 h-4" />
          </div>
        }

        <div
          className={`flex-1 ${compact ? 'text-sm font-medium' : 'text-base text-card-foreground'}`}>

          {displayText}
        </div>

        {onDelete &&
        <button
          onClick={() => onDelete(thought.id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive p-1 rounded-md hover:bg-muted focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label="Delete thought">

            <XIcon className="w-4 h-4" />
          </button>
        }
      </div>
    </div>);

}