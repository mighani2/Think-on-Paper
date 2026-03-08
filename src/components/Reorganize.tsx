import React, { useState } from 'react';
import { PlusIcon } from 'lucide-react';
import { Thought, Group } from '../hooks/useThoughts';
import { ThoughtCard } from './ThoughtCard';
interface ReorganizeProps {
  thoughts: Thought[];
  groups: Group[];
  addGroup: (name: string) => void;
  moveToGroup: (thoughtId: string, groupId: string | null) => void;
}
export function Reorganize({
  thoughts,
  groups,
  addGroup,
  moveToGroup
}: ReorganizeProps) {
  const [newGroupName, setNewGroupName] = useState('');
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('thoughtId', id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (e: React.DragEvent, groupId: string | null) => {
    e.preventDefault();
    const thoughtId = e.dataTransfer.getData('thoughtId');
    if (thoughtId) {
      moveToGroup(thoughtId, groupId);
    }
  };
  const handleAddGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (newGroupName.trim()) {
      addGroup(newGroupName);
      setNewGroupName('');
    }
  };
  const unsortedThoughts = thoughts.filter((t) => t.groupId === null);
  if (thoughts.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20 px-4 border-2 border-dashed border-border rounded-xl bg-muted/30">
        <h3 className="text-xl font-semibold mb-2">
          No concepts to reorganize
        </h3>
        <p className="text-muted-foreground">
          Go back to previous steps to capture and distill thoughts first.
        </p>
      </div>);

  }
  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Make it Again</h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Reorganize your ideas. Group related concepts together to see the
          bigger picture and build connections.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Unsorted Column */}
        <div
          className="lg:col-span-1 bg-muted/30 rounded-xl p-4 min-h-[400px] border border-border flex flex-col"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, null)}>

          <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4 px-1">
            Unsorted Concepts ({unsortedThoughts.length})
          </h3>
          <div className="flex flex-col gap-3 flex-1">
            {unsortedThoughts.map((thought) =>
            <ThoughtCard
              key={thought.id}
              thought={thought}
              draggable
              onDragStart={handleDragStart}
              compact
              showKeywordsOnly />

            )}
            {unsortedThoughts.length === 0 &&
            <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed border-border rounded-lg mt-2">
                All concepts grouped!
              </div>
            }
          </div>
        </div>

        {/* Groups Area */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <form onSubmit={handleAddGroup} className="flex gap-2">
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="New group name..."
              className="flex h-10 w-full max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />

            <button
              type="submit"
              disabled={!newGroupName.trim()}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-10 px-4 py-2 gap-2">

              <PlusIcon className="w-4 h-4" />
              Create Group
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {groups.map((group) => {
              const groupThoughts = thoughts.filter(
                (t) => t.groupId === group.id
              );
              return (
                <div
                  key={group.id}
                  className="bg-card border border-border rounded-xl p-4 shadow-sm min-h-[200px] flex flex-col"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, group.id)}>

                  <h3 className="font-semibold text-lg mb-4 border-b border-border pb-2">
                    {group.name}
                  </h3>
                  <div className="flex flex-col gap-3 flex-1">
                    {groupThoughts.map((thought) =>
                    <ThoughtCard
                      key={thought.id}
                      thought={thought}
                      draggable
                      onDragStart={handleDragStart}
                      compact
                      showKeywordsOnly />

                    )}
                    {groupThoughts.length === 0 &&
                    <div className="text-center py-6 text-sm text-muted-foreground border-2 border-dashed border-border rounded-lg mt-auto mb-auto">
                        Drag concepts here
                      </div>
                    }
                  </div>
                </div>);

            })}

            {groups.length === 0 &&
            <div className="col-span-full text-center py-16 border-2 border-dashed border-border rounded-xl bg-muted/10">
                <p className="text-muted-foreground">
                  Create a group above to start organizing your concepts.
                </p>
              </div>
            }
          </div>
        </div>
      </div>
    </div>);

}