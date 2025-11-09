// src/redis-client.ts

import Redis, { Redis as RedisClient, RedisOptions } from "ioredis";
import { config } from "./config";

class RedisManager {
  private static instance: RedisManager;
  private client: RedisClient | null = null;
  private subscriber: RedisClient | null = null;
  private publisher: RedisClient | null = null;

  private constructor() {}

  /**
   * Get singleton instance
   */
  public static getInstance(): RedisManager {
    if (!RedisManager.instance) {
      RedisManager.instance = new RedisManager();
    }
    return RedisManager.instance;
  }

  /**
   * Initialize Redis client
   */
  public async connect(): Promise<void> {
    try {
      if (this.client) {
        console.log("Redis client already connected");
        return;
      }

      console.log("Connecting to Redis...");
      this.client = new Redis(config.redis as RedisOptions);

      // Event listeners
      this.client.on("connect", () => {
        console.log("✅ Redis client connected");
      });

      this.client.on("ready", () => {
        console.log("✅ Redis client ready");
      });

      this.client.on("error", (error) => {
        console.error("❌ Redis client error:", error);
      });

      this.client.on("close", () => {
        console.log("🔴 Redis client connection closed");
      });

      this.client.on("reconnecting", () => {
        console.log("🔄 Redis client reconnecting...");
      });

      // Wait for ready state
      await this.waitForReady();
    } catch (error) {
      console.error("Failed to connect to Redis:", error);
      throw error;
    }
  }

  /**
   * Wait for Redis to be ready
   */
  private waitForReady(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error("Redis client not initialized"));
        return;
      }

      if (this.client.status === "ready") {
        resolve();
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error("Redis connection timeout"));
      }, config.redis.connectTimeout);

      this.client.once("ready", () => {
        clearTimeout(timeout);
        resolve();
      });

      this.client.once("error", (error) => {
        clearTimeout(timeout);
        reject(error);
      });
    });
  }

  /**
   * Get Redis client
   */
  public getClient(): RedisClient {
    if (!this.client) {
      throw new Error("Redis client not initialized. Call connect() first.");
    }
    return this.client;
  }

  /**
   * Get subscriber client (for Pub/Sub)
   */
  public getSubscriber(): RedisClient {
    if (!this.subscriber) {
      this.subscriber = new Redis(config.redis as RedisOptions);
      console.log("✅ Redis subscriber client created");
    }
    return this.subscriber;
  }

  /**
   * Get publisher client (for Pub/Sub)
   */
  public getPublisher(): RedisClient {
    if (!this.publisher) {
      this.publisher = new Redis(config.redis as RedisOptions);
      console.log("✅ Redis publisher client created");
    }
    return this.publisher;
  }

  /**
   * Close all connections
   */
  public async disconnect(): Promise<void> {
    try {
      const promises: Promise<"OK">[] = [];

      if (this.client) {
        promises.push(this.client.quit());
        this.client = null;
      }

      if (this.subscriber) {
        promises.push(this.subscriber.quit());
        this.subscriber = null;
      }

      if (this.publisher) {
        promises.push(this.publisher.quit());
        this.publisher = null;
      }

      await Promise.all(promises);
      console.log("✅ All Redis connections closed");
    } catch (error) {
      console.error("Error closing Redis connections:", error);
      throw error;
    }
  }

  /**
   * Check if client is connected
   */
  public isConnected(): boolean {
    return this.client?.status === "ready";
  }

  /**
   * Ping Redis server
   */
  public async ping(): Promise<string> {
    if (!this.client) {
      throw new Error("Redis client not initialized");
    }
    return await this.client.ping();
  }
}

// Export singleton instance
export const redisManager = RedisManager.getInstance();
export default redisManager;
