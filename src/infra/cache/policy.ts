export const CACHE = {
  version: "v1",
  // Keep account-scoped data available between app launches, but revalidate it
  // after a reasonable window. Mutations invalidate affected queries immediately.
  maxAge: 7 * 24 * 60 * 60 * 1000,
  defaultStaleTime: 10 * 60 * 1000,
  practiceStaleTime: 10 * 60 * 1000,
  practiceDetailStaleTime: 10 * 60 * 1000,
  profileStaleTime: 60 * 60 * 1000,
  communityStaleTime: 2 * 60 * 1000,
  comparisonStaleTime: 10 * 60 * 1000,
  accessStaleTime: 0,
  maxBytes: 512 * 1024,
  audioCacheMaxBytes: 20 * 1024 * 1024,
} as const;
export const cacheKey = (userId: string) =>
  `@guitarday:cache:${CACHE.version}:${userId}`;

const persistableQueries = new Set([
  "practice-summary",
  "practice-day",
  "practice-week",
  "practice-history",
  "practice-statistics",
  "practice-timezone",
  "evolution-comparisons",
]);

// Explicit allowlist. Tokens, VIP, notes and signed media URLs are never persisted.
export function canPersist(key: readonly unknown[], userId: string) {
  if (key[0] !== userId || typeof key[1] !== "string") return false;
  // Notes, account access/VIP state, community data and signed media URLs stay
  // out of device storage. The listed practice queries contain no private notes.
  return persistableQueries.has(key[1]);
}
