import Redis from "ioredis";

export class RedisStore {
  client: any;
  constructor(redisUrl: string) {
    this.client = new Redis(redisUrl);
    this.client.on("error", (err: any) => {
      console.error("redis error", err);
    });
  }

  async setOtp(key: string, hashed: string, ttlSeconds: number) {
    // use NX? Here we set/overwrite
    await this.client.set(key, hashed, "EX", ttlSeconds);
  }

  async getOtp(key: string) {
    const v = await this.client.get(key);
    return v;
  }

  async incrementCounter(key: string, ttlSeconds: number) {
    // atomic incr with expiry
    const val = await this.client.incr(key);
    if (val === 1) {
      await this.client.expire(key, ttlSeconds);
    }
    return Number(val);
  }
}
