import Redis from 'ioredis';

class RedisService {
  private client: Redis;
  private subscriber: Redis | null = null;
  private isConnected: boolean = false;

  constructor() {
    // Parse Redis URL or use individual settings
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    
    this.client = new Redis(redisUrl, {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      lazyConnect: true // Don't connect until explicitly called
    });

    this.client.on('error', (err: Error) => {
      console.error('Redis Client Error:', err);
      this.isConnected = false;
    });

    this.client.on('connect', () => {
      console.log('Redis Client Connected');
      this.isConnected = true;
    });
  }

  async connect(): Promise<void> {
    if (!this.isConnected) {
      await this.client.connect();
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      if (this.subscriber) {
        await this.subscriber.disconnect();
      }
      await this.client.disconnect();
      this.isConnected = false;
    }
  }

  // NEW METHOD: Expose client for session store
  getClient(): Redis {
    return this.client;
  }

  // JWT Token Management
  async storeToken(userId: string, token: string, expiresIn: number = 7 * 24 * 60 * 60): Promise<void> {
    const key = `token:${userId}`;
    await this.client.setex(key, expiresIn, token);
  }

  async getToken(userId: string): Promise<string | null> {
    const key = `token:${userId}`;
    return await this.client.get(key);
  }

  async blacklistToken(token: string, expiresIn: number = 7 * 24 * 60 * 60): Promise<void> {
    const key = `blacklist:${token}`;
    await this.client.setex(key, expiresIn, 'blacklisted');
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const key = `blacklist:${token}`;
    const result = await this.client.get(key);
    return result === 'blacklisted';
  }

  async revokeUserTokens(userId: string): Promise<void> {
    const key = `token:${userId}`;
    await this.client.del(key);
  }

  // User Session Management
  async storeUserSession(userId: string, sessionData: any, expiresIn: number = 24 * 60 * 60): Promise<void> {
    const key = `session:${userId}`;
    await this.client.setex(key, expiresIn, JSON.stringify(sessionData));
  }

  async getUserSession(userId: string): Promise<any | null> {
    const key = `session:${userId}`;
    const data = await this.client.get(key);
    return data ? JSON.parse(data) : null;
  }

  async deleteUserSession(userId: string): Promise<void> {
    const key = `session:${userId}`;
    await this.client.del(key);
  }

  // Cache for frequently accessed data
  async cacheUserStats(userId: string, stats: any, expiresIn: number = 5 * 60): Promise<void> {
    const key = `stats:${userId}`;
    await this.client.setex(key, expiresIn, JSON.stringify(stats));
  }

  async getCachedUserStats(userId: string): Promise<any | null> {
    const key = `stats:${userId}`;
    const data = await this.client.get(key);
    return data ? JSON.parse(data) : null;
  }

  async cacheNotifications(userId: string, notifications: any[], expiresIn: number = 2 * 60): Promise<void> {
    const key = `notifications:${userId}`;
    await this.client.setex(key, expiresIn, JSON.stringify(notifications));
  }

  async getCachedNotifications(userId: string): Promise<any[] | null> {
    const key = `notifications:${userId}`;
    const data = await this.client.get(key);
    return data ? JSON.parse(data) : null;
  }

  async invalidateUserCache(userId: string): Promise<void> {
    const patterns = [
      `stats:${userId}`,
      `notifications:${userId}`,
      `session:${userId}`
    ];
    
    for (const pattern of patterns) {
      await this.client.del(pattern);
    }
  }

  // Publisher/Subscriber for real-time notifications
  async publishNotification(userId: string, notification: any): Promise<void> {
    const channel = `notifications:${userId}`;
    await this.client.publish(channel, JSON.stringify(notification));
  }

  async subscribeToNotifications(userId: string, callback: (notification: any) => void): Promise<void> {
    if (!this.subscriber) {
      this.subscriber = this.client.duplicate();
    }
    
    const channel = `notifications:${userId}`;
    await this.subscriber.subscribe(channel);
    
    this.subscriber.on('message', (receivedChannel: string, message: string) => {
      if (receivedChannel === channel) {
        try {
          const notification = JSON.parse(message);
          callback(notification);
        } catch (error) {
          console.error('Error parsing notification:', error);
        }
      }
    });
  }

  // Rate limiting
  async incrementRateLimit(key: string, windowMs: number, maxRequests: number): Promise<{ count: number; allowed: boolean }> {
    const count = await this.client.incr(key);
    
    if (count === 1) {
      await this.client.expire(key, Math.ceil(windowMs / 1000));
    }
    
    return {
      count,
      allowed: count <= maxRequests
    };
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch (_error) {
      return false;
    }
  }
}

export default new RedisService();
