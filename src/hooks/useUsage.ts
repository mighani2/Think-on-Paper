import { useState, useEffect, useCallback, useRef } from 'react';
import { getUsage } from '../lib/api';

interface UsageData {
  used: number;
  limit: number;
  tier: 'free' | 'pro';
}

export function useUsage() {
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const hasFetched = useRef(false);

  const fetchUsage = useCallback(async () => {
    try {
      const data = await getUsage();
      setUsage({
        used: data.used,
        limit: data.limit,
        tier: data.tier as 'free' | 'pro',
      });
    } catch (err) {
      console.error('Failed to fetch usage:', err);
    }
  }, []);

  // Fetch on mount + check for checkout success URL param
  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    fetchUsage();

    // Check URL params for checkout result
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') === 'success') {
      setCheckoutSuccess(true);
      // Clean the URL
      const url = new URL(window.location.href);
      url.searchParams.delete('checkout');
      window.history.replaceState({}, '', url.pathname + url.search);
    } else if (params.get('checkout') === 'cancel') {
      // Just clean the URL, no toast needed
      const url = new URL(window.location.href);
      url.searchParams.delete('checkout');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, [fetchUsage]);

  const refresh = useCallback(() => {
    fetchUsage();
  }, [fetchUsage]);

  return {
    usage,
    refresh,
    showUpgradeModal,
    setShowUpgradeModal,
    checkoutSuccess,
  };
}
