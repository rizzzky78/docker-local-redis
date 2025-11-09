// src/config.ts

/**
 * Redis client configuration.
 *
 * Provides strongly-typed options that control how the application connects to and
 * interacts with a Redis server. This type groups connection parameters (host, port,
 * credentials, DB index) together with operational controls (retries, timeouts,
 * queuing and readiness checks).
 *
 * @remarks
 * - All time-based values are expressed in milliseconds unless stated otherwise.
 * - Implementations that consume this type typically pass it directly to a Redis client
 *   constructor (e.g., node-redis, ioredis) or adapt the values to the client's API.
 *
 * @property host - The Redis server hostname or IP address (e.g. "127.0.0.1" or "redis.myhost.local").
 *   Use a DNS name for cluster/failover setups or an IP address for direct connections.
 *
 * @property port - TCP port on which the Redis server is listening (e.g. 6379).
 *
 * @property password - Password used for Redis AUTH. Provide an empty string if no password is required.
 *   For security, avoid hard-coding secrets in source; prefer environment variables or secret managers.
 *
 * @property db - Numeric index of the Redis logical database to select after connecting (commonly 0–15).
 *
 * @property retryStrategy - Function invoked when the client attempts to reconnect.
 *   Receives the current retry attempt count (1 for the first retry, 2 for the second, ...).
 *   - Return a number: the delay in milliseconds before the next retry attempt.
 *   - Return void/undefined: stop retrying and surface the connection error.
 *   This allows for custom backoff strategies (fixed delay, linear, exponential, capped backoff, etc.).
 *
 * @property maxRetriesPerRequest - Maximum number of times the client will try to retry a single command
 *   before returning an error. Set to 0 to disable per-command retries if desired. Note this is distinct
 *   from the overall reconnection retryStrategy and governs command-level retry behaviour.
 *
 * @property enableReadyCheck - When true, run a "ready" check after connection to ensure the server is fully
 *   ready to accept commands (useful with replicas or during startup). When false, the client skips this check
 *   and may consider the connection ready sooner.
 *
 * @property enableOfflineQueue - When true, commands issued while the connection is down are queued and sent
 *   when the connection is restored. When false, commands issued while offline will fail immediately.
 *
 * @property connectTimeout - Maximum time (ms) to wait for the initial TCP / TLS connection to be established
 *   before giving up. A value of 0 or a negative number typically disables the timeout depending on the client.
 *
 * @property lazyConnect - If true, the client will not attempt to establish a connection until the first
 *   command is issued or connect() is called explicitly. When false, the client tries to connect immediately
 *   upon construction.
 *
 * @example
 * // Example semantics (not actual instantiation code):
 * // - retryStrategy(3) => 1000  // wait 1s before the 4th connection attempt
 * // - maxRetriesPerRequest = 2  // a failing command will be retried up to 2 times
 *
 */
type RedisConfig = {
  host: string;
  port: number;
  password: string;
  db: number;
  retryStrategy: (times: number) => number | void;
  maxRetriesPerRequest: number;
  enableReadyCheck: boolean;
  enableOfflineQueue: boolean;
  connectTimeout: number;
  lazyConnect: boolean;
};

type AppConfig = {
  redis: RedisConfig;
  env: string;
};

export const config: AppConfig = {
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
    password: process.env.REDIS_PASSWORD || "",
    db: parseInt(process.env.REDIS_DB || "0", 10),
    retryStrategy: (times: number) => {
      const delay = Math.min(times * 50, 2000);
      console.log(`Retrying Redis connection... Attempt ${times}`);
      return delay;
    },
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    enableOfflineQueue: true,
    connectTimeout: 10000,
    lazyConnect: false,
  },
  env: process.env.NODE_ENV || "development",
};

// Validate required environment variables
export function validateConfig(): void {
  const required = ["REDIS_HOST", "REDIS_PORT", "REDIS_PASSWORD"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }
}
