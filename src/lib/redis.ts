import Redis from "ioredis";

let redisSingleton: Redis | null = null;

export function getRedisClient() {
  if (!process.env.REDIS_URL) return null;

  if (!redisSingleton) {
    redisSingleton = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1
    });
  }

  return redisSingleton;
}

export async function enqueueTrainingDispatch(payload: Record<string, unknown>) {
  const redis = getRedisClient();

  if (!redis) {
    return {
      queued: false,
      reason: "REDIS_URL not configured",
      payload
    };
  }

  await redis.connect().catch(() => undefined);
  await redis.lpush("training:dispatch", JSON.stringify(payload));

  return {
    queued: true,
    payload
  };
}
