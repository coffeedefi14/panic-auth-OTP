type Entry = { value: string; expiresAt: number | null; };

export class InMemoryStore {
  data: Record<string, Entry>;
  counters: Record<string, { count: number; expiresAt: number }>;

  constructor() {
    this.data = {};
    this.counters = {};
  }

  async setOtp(key: string, hashed: string, ttlSeconds: number) {
    const expiresAt = ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null;
    this.data[key] = { value: hashed, expiresAt };
  }

  async getOtp(key: string) {
    const e = this.data[key];
    if (!e) return null;
    if (e.expiresAt && e.expiresAt < Date.now()) {
      delete this.data[key];
      return null;
    }
    return e.value;
  }

  async incrementCounter(key: string, ttlSeconds: number) {
    const now = Date.now();
    const cur = this.counters[key];
    if (!cur || cur.expiresAt < now) {
      this.counters[key] = { count: 1, expiresAt: now + ttlSeconds * 1000 };
      return 1;
    }
    cur.count += 1;
    return cur.count;
  }
}
