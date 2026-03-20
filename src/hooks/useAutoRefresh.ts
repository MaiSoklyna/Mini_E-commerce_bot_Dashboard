import { useEffect, useRef, useCallback, useState } from "react";

interface UseAutoRefreshOptions {
  /** Polling interval in ms (default: 30000 = 30s). Set to 0 to disable polling. */
  interval?: number;
  /** Re-fetch when tab becomes visible (default: true) */
  refetchOnFocus?: boolean;
  /** Whether to start polling immediately (default: true) */
  enabled?: boolean;
}

/**
 * Hook for automatic AJAX data refresh without browser reload.
 * - Polls at a configurable interval
 * - Re-fetches when the browser tab regains focus
 * - Provides manual refresh function
 */
export function useAutoRefresh(
  fetchFn: () => Promise<void>,
  options: UseAutoRefreshOptions = {}
) {
  const { interval = 30000, refetchOnFocus = true, enabled = true } = options;
  const fetchRef = useRef(fetchFn);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  fetchRef.current = fetchFn;

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchRef.current();
      setLastUpdated(new Date());
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Polling interval
  useEffect(() => {
    if (!enabled || !interval) return;
    const id = setInterval(() => {
      fetchRef.current().then(() => setLastUpdated(new Date())).catch(() => {});
    }, interval);
    return () => clearInterval(id);
  }, [interval, enabled]);

  // Visibility change - refetch when tab regains focus
  useEffect(() => {
    if (!enabled || !refetchOnFocus) return;
    const handler = () => {
      if (document.visibilityState === "visible") {
        fetchRef.current().then(() => setLastUpdated(new Date())).catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, [enabled, refetchOnFocus]);

  return { refresh, refreshing, lastUpdated };
}
