import React from 'react';
import { PenLineIcon, ShrinkIcon, RefreshCwIcon, CheckIcon } from 'lucide-react';
interface PhaseIndicatorProps {
  currentPhase: number;
}
export function PhaseIndicator({ currentPhase }: PhaseIndicatorProps) {
  const phases = [
  {
    id: 1,
    name: 'Brain Dump',
    icon: PenLineIcon
  },
  {
    id: 2,
    name: 'Distill',
    icon: ShrinkIcon
  },
  {
    id: 3,
    name: 'Reorganize',
    icon: RefreshCwIcon
  }];

  return (
    <div className="w-full max-w-3xl mx-auto mb-12">
      <div className="flex items-center justify-between relative">
        {/* Connecting line */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-border -z-10" />

        {/* Active line progress */}
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-primary -z-10 transition-all duration-500 ease-in-out"
          style={{
            width: `${(currentPhase - 1) / (phases.length - 1) * 100}%`
          }} />


        {phases.map((phase) => {
          const isCompleted = currentPhase > phase.id;
          const isActive = currentPhase === phase.id;
          const isUpcoming = currentPhase < phase.id;
          const Icon = phase.icon;
          return (
            <div
              key={phase.id}
              className="flex flex-col items-center relative bg-background px-4">

              <div
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors duration-300
                  ${isActive ? 'border-primary bg-primary text-primary-foreground' : ''}
                  ${isCompleted ? 'border-primary bg-primary text-primary-foreground' : ''}
                  ${isUpcoming ? 'border-border bg-background text-muted-foreground' : ''}
                `}>

                {isCompleted ?
                <CheckIcon className="w-5 h-5" /> :

                <Icon className="w-5 h-5" />
                }
              </div>
              <span
                className={`
                  mt-3 text-sm font-medium transition-colors duration-300
                  ${isActive ? 'text-foreground' : 'text-muted-foreground'}
                `}>

                {phase.name}
              </span>
            </div>);

        })}
      </div>
    </div>);

}