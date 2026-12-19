import { Directory, File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { PrivateMediaCache, type MediaLease } from "./cache-core";
import { mediaRequest } from "./api";
let current: { owner: string; cache: PrivateMediaCache } | undefined;
let initialized = false;
export function clearMediaCache() {
  const previous = current;
  current = undefined;
  if (previous) void previous.cache.close().catch(() => {});
}
export function accountMediaCache(owner: string) {
  if (current?.owner === owner && !current.cache.isClosed) return current.cache;
  clearMediaCache();
  const root = new Directory(Paths.cache, "guitarday-media");
  if (!initialized) {
    if (root.exists) root.delete();
    initialized = true;
  }
  const dir = new Directory(root, randomUUID());
  dir.create({ intermediates: true, idempotent: true });
  const cache = new PrivateMediaCache(
    {
      async exists(uri) {
        return new File(uri).exists;
      },
      async save(id, url, maxBytes) {
        if (!/^[a-f0-9-]{36}$/i.test(id))
          throw new Error("Invalid media identifier.");
        const target = new File(dir, id);
        try {
          const downloaded = await File.downloadFileAsync(url, target);
          if (downloaded.size !== maxBytes) {
            downloaded.delete();
            throw new Error("Invalid media size.");
          }
          return downloaded.uri;
        } catch (error) {
          if (target.exists) target.delete();
          throw error;
        }
      },
      async remove(uri) {
        const file = new File(uri);
        if (file.exists) file.delete();
      },
      async clear() {
        if (dir.exists) dir.delete();
      },
    },
    (id) => mediaRequest<MediaLease>(owner, `${id}/url`),
  );
  current = { owner, cache };
  return cache;
}
// Invoke clearMediaCache after block/delete/hide, VIP denial, logout and account switch.
// Call get only for visible avatars or a deliberate Play action; do not prefetch audio.
