import type {
  PersistedClient,
  Persister,
} from "@tanstack/react-query-persist-client";
import { CACHE, cacheKey, canPersist } from "./policy";
type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<unknown>;
  removeItem(key: string): Promise<unknown>;
};
export function createAccountPersister(storage: Storage, userId: string) {
  const key = cacheKey(userId);
  let closed = false;
  const sanitize = (client: PersistedClient): PersistedClient => ({
    ...client,
    clientState: {
      mutations: [],
      queries: client.clientState.queries.filter((q) =>
        canPersist(q.queryKey, userId),
      ),
    },
  });
  let pending = Promise.resolve();
  const enqueue = (work: () => Promise<unknown>) => {
    pending = pending
      .then(work)
      .then(() => undefined)
      .catch(() => undefined);
    return pending;
  };
  const persister: Persister = {
    persistClient: (client) =>
      enqueue(async () => {
        if (closed) return;
        const value = JSON.stringify(sanitize(client));
        if (value.length * 2 > CACHE.maxBytes) {
          await storage.removeItem(key);
          return;
        }
        await storage.setItem(key, value);
      }),
    restoreClient: async () => {
      try {
        const value = await storage.getItem(key);
        if (closed || !value) return undefined;
        if (value.length * 2 > CACHE.maxBytes) {
          await storage.removeItem(key);
          return undefined;
        }
        const client = JSON.parse(value) as PersistedClient;
        if (
          !Number.isFinite(client.timestamp) ||
          !client.clientState ||
          !Array.isArray(client.clientState.queries)
        )
          return undefined;
        if (
          client.timestamp > Date.now() ||
          Date.now() - client.timestamp > CACHE.maxAge ||
          client.buster !== CACHE.version
        )
          return undefined;
        return sanitize(client);
      } catch {
        return undefined;
      }
    },
    removeClient: () => enqueue(() => storage.removeItem(key)),
  };
  return {
    persister,
    close: () => {
      closed = true;
      return enqueue(() => storage.removeItem(key));
    },
  };
}
