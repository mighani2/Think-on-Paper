import React, { useState } from 'react';
import { createCheckoutSession } from '../../lib/api';

interface UpgradeModalProps {
  open: boolean;
  onDismiss: () => void;
  used: number;
  limit: number;
}

export function UpgradeModal({ open, onDismiss, used, limit }: UpgradeModalProps) {
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const { url } = await createCheckoutSession();
      window.location.href = url;
    } catch (err) {
      console.error('Checkout error:', err);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onDismiss}
      />

      {/* Modal */}
      <div className="relative bg-card border border-border rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4">
        <h2 className="text-lg font-semibold mb-2">Usage Limit Reached</h2>
        <p className="text-sm text-muted-foreground mb-5">
          You've used all {limit} free AI calls this month ({used}/{limit}).
          Upgrade to Pro for 500/month.
        </p>
        <div className="flex gap-3">
          <button
            onClick={handleUpgrade}
            disabled={loading}
            className="flex-1 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {loading ? 'Redirecting...' : 'Upgrade to Pro'}
          </button>
          <button
            onClick={onDismiss}
            className="flex-1 rounded-md border border-border bg-card text-foreground px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
