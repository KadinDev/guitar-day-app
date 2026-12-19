import { CACHE } from "../cache/policy";

export type MediaLease = {
  url: string;
  expiresIn: number;
  bytes: number;
  contentType: string;
};
export interface MediaDisk {
  exists?(uri: string): Promise<boolean>;
  save(id: string, url: string, maxBytes: number): Promise<string>;
  remove(uri: string): Promise<void>;
  clear(): Promise<void>;
}
// Disk cache is only a byte optimization, never an entitlement authority.
export class PrivateMediaCache {
  private entries = new Map<
    string,
    { uri: string; bytes: number; authorizedUntil: number }
  >();
  private pending = new Map<string, Promise<string>>();
  private closed = false;
  constructor(
    private disk: MediaDisk,
    private authorize: (id: string) => Promise<MediaLease>,
    private now = Date.now,
    private maxBytes = CACHE.audioCacheMaxBytes,
  ) {}
  get isClosed() {
    return this.closed;
  }
  get(id: string): Promise<string> {
    if (this.closed) return Promise.reject(new Error("Cache closed."));
    const existing = this.pending.get(id);
    if (existing) return existing;
    const task = this.load(id).finally(() => this.pending.delete(id));
    this.pending.set(id, task);
    return task;
  }
  private async load(id: string) {
    let cached = this.entries.get(id);
    if (cached && this.disk.exists && !(await this.disk.exists(cached.uri))) {
      this.entries.delete(id);
      cached = undefined;
    }
    if (cached && cached.authorizedUntil > this.now()) {
      this.entries.delete(id);
      this.entries.set(id, cached);
      return cached.uri;
    }
    let lease: MediaLease;
    const started = this.now();
    try {
      lease = await this.authorize(id);
    } catch (error) {
      if (
        (error as { status?: number }).status === 403 ||
        (error as { status?: number }).status === 401
      ) {
        await this.close();
      } else if (cached) {
        this.entries.delete(id);
        await this.disk.remove(cached.uri);
      }
      throw error;
    }
    if (this.closed) throw new Error("Cache closed.");
    if (lease.bytes <= 0 || lease.bytes > 12 * 1024 * 1024)
      throw new Error("Media too large.");
    let uri = cached?.uri;
    if (!uri) uri = await this.disk.save(id, lease.url, lease.bytes);
    if (this.closed) {
      await this.disk.remove(uri);
      throw new Error("Cache closed.");
    }
    this.entries.delete(id);
    this.entries.set(id, {
      uri,
      bytes: lease.bytes,
      authorizedUntil: started + Math.min(lease.expiresIn, 60) * 1000 - 5000,
    });
    let size = [...this.entries.values()].reduce((sum, e) => sum + e.bytes, 0);
    while (size > this.maxBytes || this.entries.size > 100) {
      const [key, entry] = this.entries.entries().next().value!;
      this.entries.delete(key);
      size -= entry.bytes;
      await this.disk.remove(entry.uri);
    }
    return uri;
  }
  async close() {
    this.closed = true;
    this.entries.clear();
    await this.disk.clear();
  }
}

