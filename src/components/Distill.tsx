import React from 'react';
import { Thought } from '../hooks/useThoughts';
interface DistillProps {
  thoughts: Thought[];
  updateKeywords: (id: string, keywords: string) => void;
}
export function Distill({ thoughts, updateKeywords }: DistillProps) {
  if (thoughts.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20 px-4 border-2 border-dashed border-border rounded-xl bg-muted/30">
        <h3 className="text-xl font-semibold mb-2">No thoughts to distill</h3>
        <p className="text-muted-foreground">
          Go back to Brain Dump and capture some thoughts first.
        </p>
      </div>);

  }
  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Make it Shorter</h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Now make it shorter. Distill each thought into just 1-3 keywords. This
          forces you to identify the core concept.
        </p>
      </div>

      <div className="space-y-6">
        {thoughts.map((thought) =>
        <div
          key={thought.id}
          className="flex flex-col md:flex-row gap-4 p-5 bg-card border border-border rounded-xl shadow-sm items-start md:items-center">

            <div className="flex-1 text-muted-foreground text-sm md:text-base border-l-4 border-muted pl-4 py-1">
              {thought.text}
            </div>

            <div className="w-full md:w-1/3 flex-shrink-0">
              <label htmlFor={`keyword-${thought.id}`} className="sr-only">
                Keywords
              </label>
              <input
              id={`keyword-${thought.id}`}
              type="text"
              value={thought.keywords}
              onChange={(e) => updateKeywords(thought.id, e.target.value)}
              placeholder="Enter keywords..."
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" />

            </div>
          </div>
        )}
      </div>
    </div>);

}