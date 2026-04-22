// ============================================================================
// REDIS CLIENT CONFIGURATION
// ============================================================================

import { createClient } from 'redis';
import { logger } from '../utils/logger';

type RedisClient = ReturnType<typeof createClient>;

let redisClient: RedisClient | null = null;

export async function connectRedis(): Promise<RedisClient | null> {
  try {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

    // Skip connection if using placeholder
    if (redisUrl.includes('YOUR_REDIS_PASSWORD_HERE') || redisUrl.includes('YOUR_')) {
      logger.warn('⚠️  Redis credentials not configured - skipping connection');
      logger.info('💡 Set REDIS_URL in .env to enable caching features');
      return null;
    }

    // Upstash and other cloud Redis providers require TLS
    const needsTls = redisUrl.includes('upstash') || redisUrl.startsWith('rediss://');
    const client = createClient({
      url: needsTls && redisUrl.startsWith('redis://') ? redisUrl.replace('redis://', 'rediss://') : redisUrl,
      ...(needsTls ? { socket: { tls: true } } : {}),
    });

    client.on('error', (err) => {
      logger.error('Redis Client Error', { error: err });
    });

    client.on('connect', () => {
      logger.info('✅ Redis connected');
    });

    client.on('ready', () => {
      logger.info('✅ Redis client ready');
    });

    client.on('reconnecting', () => {
      logger.warn('Redis reconnecting...');
    });

    await client.connect();

    redisClient = client;
    return client;
  } catch (error) {
    logger.warn('⚠️  Failed to connect to Redis (continuing without cache)', { error });
    return null;
  }
}

export function getRedisClient(): RedisClient | null {
  return redisClient;
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    logger.info('Redis disconnected gracefully');
  }
}

// Cache helper functions
export class RedisCache {
  private client: RedisClient | null;

  constructor() {
    this.client = getRedisClient();
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client) return null;
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('Redis GET error', { key, error });
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    if (!this.client) return;
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client.setEx(key, ttlSeconds, serialized);
      } else {
        await this.client.set(key, serialized);
      }
    } catch (error) {
      logger.error('Redis SET error', { key, error });
    }
  }

  async del(key: string): Promise<void> {
    if (!this.client) return;
    try {
      await this.client.del(key);
    } catch (error) {
      logger.error('Redis DEL error', { key, error });
    }
  }

  async delPattern(pattern: string): Promise<void> {
    if (!this.client) return;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
      }
    } catch (error) {
      logger.error('Redis DEL pattern error', { pattern, error });
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.client) return false;
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis EXISTS error', { key, error });
      return false;
    }
  }
}
