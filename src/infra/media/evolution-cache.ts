import { Directory, File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { PrivateMediaCache, type MediaLease } from "./cache-core";
import { getEvolutionComparisonLease } from "../../repositories/evolutionComparisonRepository";

let current: { owner: string; cache: PrivateMediaCache; directory: Directory } | undefined;
let initialized = false;

export function clearEvolutionAudioCache() {
  const previous = current;
  current = undefined;
  if (previous) void previous.cache.close().catch(() => undefined);
}

export function evolutionAudioCache(owner: string) {
  if (current?.owner === owner && !current.cache.isClosed) return current.cache;
  clearEvolutionAudioCache();
  const root = new Directory(Paths.cache, "guitarday-evolution-audio");
  if (!initialized) {
    if (root.exists) root.delete();
    initialized = true;
  }
  const directory = new Directory(root, randomUUID());
  directory.create({ intermediates: true, idempotent: true });
  const cache = new PrivateMediaCache(
    {
      async exists(uri) { return new File(uri).exists; },
      async save(_id, url, maxBytes) {
        const target = new File(directory, `${randomUUID()}.m4a`);
        try {
          const downloaded = await File.downloadFileAsync(url, target);
          if (downloaded.size !== maxBytes) {
            downloaded.delete();
            throw new Error("Invalid audio size.");
          }
          return downloaded.uri;
        } catch (error) {
          if (target.exists) target.delete();
          throw error;
        }
      },
      async remove(uri) { const file = new File(uri); if (file.exists) file.delete(); },
      async clear() { if (directory.exists) directory.delete(); },
    },
    (key): Promise<MediaLease> => {
      const separator = key.lastIndexOf(":");
      const id = key.slice(0, separator);
      const kind = key.slice(separator + 1);
      if (!id || (kind !== "before" && kind !== "after")) throw new Error("Invalid audio reference.");
      return getEvolutionComparisonLease(owner, id, kind);
    },
  );
  current = { owner, cache, directory };
  return cache;
}
