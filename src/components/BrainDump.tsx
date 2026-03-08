import React, { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { Thought } from '../hooks/useThoughts';
import { ThoughtCard } from './ThoughtCard';
interface BrainDumpProps {
  thoughts: Thought[];
  addThought: (text: string) => void;
  removeThought: (id: string) => void;
}
export function BrainDump({
  thoughts,
  addThought,
  removeThought
}: BrainDumpProps) {
  const [inputValue, setInputValue] = useState('');
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      addThought(inputValue);
      setInputValue('');
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Make it Wrong</h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Get everything out of your head. No filtering, no organizing, just
          capture. Don't worry about being perfect — that's the whole point.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">

        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a thought, idea, or concept here... (Press Enter to add)"
          className="w-full min-h-[120px] p-4 bg-transparent border-none resize-none focus:ring-0 focus:outline-none text-lg placeholder:text-muted-foreground"
          autoFocus />

        <div className="flex justify-end border-t border-border pt-4">
          <button
            type="submit"
            disabled={!inputValue.trim()}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 gap-2">

            <PlusIcon className="w-4 h-4" />
            Add Thought
          </button>
        </div>
      </form>

      {thoughts.length === 0 ?
      <div className="text-center py-12 px-4 border-2 border-dashed border-border rounded-xl bg-muted/30">
          <p className="text-muted-foreground">
            Just start writing. Your thoughts will appear here.
          </p>
        </div> :

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {thoughts.map((thought) =>
        <ThoughtCard
          key={thought.id}
          thought={thought}
          onDelete={removeThought} />

        )}
        </div>
      }
    </div>);

}