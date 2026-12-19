import { useCallback } from "react";
import { CACHE } from "../../infra/cache/policy";

const manualRefreshAt = new Map<string, number>();

export function useCommunityManualRefresh({
  scope,
  dataUpdatedAt,
  errorUpdatedAt,
  isFetching,
  refetch,
}: {
  scope: string;
  dataUpdatedAt: number;
  errorUpdatedAt: number;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
}) {
  const refresh = useCallback(() => {
    const now = Date.now();
    const lastUpdate = Math.max(dataUpdatedAt, errorUpdatedAt, manualRefreshAt.get(scope) ?? 0);
    if (isFetching || now - lastUpdate < CACHE.communityStaleTime) return;
    manualRefreshAt.set(scope, now);
    if (manualRefreshAt.size > 100) {
      const oldestKeys = [...manualRefreshAt.keys()].slice(0, manualRefreshAt.size - 100);
      oldestKeys.forEach((key) => manualRefreshAt.delete(key));
    }
    void refetch();
  }, [scope, dataUpdatedAt, errorUpdatedAt, isFetching, refetch]);

  return { refresh };
}
