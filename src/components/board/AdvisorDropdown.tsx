import { useState, useEffect, useCallback, useRef } from 'react';
import { MessageCircleQuestionIcon } from 'lucide-react';
import { Advisor } from '../../types/advisor';
import { getAdvisorEmoji } from '../../lib/advisorEmojis';

interface AdvisorDropdownProps {
  advisors: Advisor[];
  selectedAdvisor: Advisor | null;
  placementMode: boolean;
  onSelect: (advisor: Advisor) => void;
  onCancel: () => void;
}

export function AdvisorDropdown({
  advisors,
  selectedAdvisor,
  placementMode,
  onSelect,
  onCancel,
}: AdvisorDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleToggle = useCallback(() => {
    if (placementMode) {
      onCancel();
      return;
    }
    setIsOpen((prev) => !prev);
  }, [placementMode, onCancel]);

  const handleSelect = useCallback(
    (advisor: Advisor) => {
      onSelect(advisor);
      setIsOpen(false);
    },
    [onSelect]
  );

  // Close on Escape
  useEffect(() => {
    if (!isOpen && !placementMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        if (placementMode) onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, placementMode, onCancel]);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={handleToggle}
        title={placementMode ? 'Cancel placement (Esc)' : 'Add Advisor'}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
          ${placementMode
            ? 'ring-2 ring-violet-400 bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400'
            : 'bg-violet-50 text-violet-500 hover:bg-violet-100 hover:text-violet-600 dark:bg-violet-950/30 dark:text-violet-400 dark:hover:bg-violet-950/50'
          }
        `}
      >
        {placementMode && selectedAdvisor ? (
          <span className="text-lg leading-none">
            {getAdvisorEmoji(selectedAdvisor.name)}
          </span>
        ) : (
          <MessageCircleQuestionIcon className="w-4 h-4" />
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 right-0 bg-card border border-border rounded-lg shadow-lg p-1 min-w-[180px] max-h-[240px] overflow-auto z-50">
          {advisors.map((advisor) => (
            <button
              key={advisor.id}
              onClick={() => handleSelect(advisor)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md hover:bg-accent cursor-pointer text-sm text-foreground transition-colors"
            >
              <span className="text-base">{getAdvisorEmoji(advisor.name)}</span>
              <span className="truncate">{advisor.name}</span>
            </button>
          ))}
          {advisors.length === 0 && (
            <p className="px-3 py-2 text-sm text-muted-foreground">No advisors available</p>
          )}
        </div>
      )}
    </div>
  );
}
