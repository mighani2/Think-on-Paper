import React from 'react';

interface UsageCounterProps {
  used: number;
  limit: number;
  tier: string;
  onUpgradeClick: () => void;
}

export function UsageCounter({ used, limit, tier, onUpgradeClick }: UsageCounterProps) {
  const ratio = limit > 0 ? used / limit : 0;

  let colorClass = 'text-muted-foreground';
  if (ratio >= 0.95) {
    colorClass = 'text-red-500';
  } else if (ratio >= 0.8) {
    colorClass = 'text-amber-500';
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className={`text-xs font-medium tabular-nums ${colorClass}`}>
        {used}/{limit}
      </span>
      {tier === 'free' && (
        <button
          onClick={onUpgradeClick}
          className="text-xs text-primary hover:underline cursor-pointer"
        >
          Upgrade
        </button>
      )}
    </div>
  );
}
