# Local Redis Database with Docker for Node.js/Bun TypeScript Client

### Custom Redis Configuration File

Create a custom Redis configuration file for security and performance optimization:

```bash
cd redis-config
touch redis.conf
```

Open `redis.conf` and add the following configuration:

```conf
# redis-config/redis.conf

# Network Configuration
bind 0.0.0.0
port 6379
protected-mode yes
timeout 300
tcp-keepalive 300

# General Configuration
daemonize no
supervised no
loglevel notice
databases 16

# Persistence Configuration (RDB Snapshots)
save 900 1      # Save if at least 1 key changed in 900 seconds
save 300 10     # Save if at least 10 keys changed in 300 seconds
save 60 10000   # Save if at least 10000 keys changed in 60 seconds
stop-writes-on-bgsave-error yes
rdbcompression yes
rdbchecksum yes
dbfilename dump.rdb
dir /data

# Append Only File (AOF) Configuration
appendonly yes
appendfilename "appendonly.aof"
appendfsync everysec
no-appendfsync-on-rewrite no
auto-aof-rewrite-percentage 100
auto-aof-rewrite-min-size 64mb

# Memory Management
maxmemory 256mb
maxmemory-policy allkeys-lru

# Security
requirepass your_secure_password_here

# Slow Log
slowlog-log-slower-than 10000
slowlog-max-len 128

# Client Output Buffer Limits
client-output-buffer-limit normal 0 0 0
client-output-buffer-limit replica 256mb 64mb 60
client-output-buffer-limit pubsub 32mb 8mb 60
```

**Important**: Replace `your_secure_password_here` with a strong password.

### Docker Compose File

Go back to the root directory and create a `docker-compose.yml`:

```bash
cd ..
touch docker-compose.yml
```

Add the following configuration:

```yaml
# docker-compose.yml
version: "3.8"

services:
  redis:
    image: redis:7-alpine
    container_name: my-redis-server
    ports:
      - "6379:6379" # Expose Redis on port 6379
    volumes:
      - ./redis-config/redis.conf:/usr/local/etc/redis/redis.conf
      - redis-data:/data
    command: redis-server /usr/local/etc/redis/redis.conf
    restart: unless-stopped
    networks:
      - redis-network
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "your_secure_password_here", "ping"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 30s

volumes:
  redis-data:
    driver: local

networks:
  redis-network:
    driver: bridge
```

**Important**: Replace `your_secure_password_here` with the same password from `redis.conf`.

### Start Redis Container

```bash
# Start Redis in detached mode
docker-compose up -d

# Check if container is running
docker ps

# View Redis logs
docker-compose logs -f redis

# To stop viewing logs, press Ctrl+C
```

### Verify Redis is Working

```bash
# Connect to Redis CLI
docker exec -it my-redis-server redis-cli

# Authenticate (use your password)
AUTH your_secure_password_here

# Test Redis
PING
# Should return: PONG

SET test "Hello Redis"
GET test
# Should return: "Hello Redis"

# Exit Redis CLI
exit
```

### Environment Configuration

Edit `.env` file:

```env
# .env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_secure_password_here
REDIS_DB=0
NODE_ENV=development
```

### Custom Redis Port

To use a different port (e.g., 6380):

1. **Update `docker-compose.yml`:**

```yaml
ports:
  - "6380:6379"
```

2. **Update `.env`:**

```env
REDIS_PORT=6380
```

### Multiple Redis Instances

Create `docker-compose.yml` with multiple services:

```yaml
version: "3.8"

services:
  redis-master:
    image: redis:7-alpine
    container_name: redis-master
    ports:
      - "6379:6379"
    volumes:
      - ./redis-config/redis.conf:/usr/local/etc/redis/redis.conf
      - redis-master-data:/data
    command: redis-server /usr/local/etc/redis/redis.conf

  redis-cache:
    image: redis:7-alpine
    container_name: redis-cache
    ports:
      - "6380:6379"
    volumes:
      - redis-cache-data:/data
    command: redis-server --maxmemory 128mb --maxmemory-policy allkeys-lru

volumes:
  redis-master-data:
  redis-cache-data:
```

## Useful Docker Commands

```bash
# View logs
docker-compose logs -f redis

# Restart Redis
docker-compose restart redis

# Stop Redis
docker-compose stop redis

# Remove containers and volumes
docker-compose down -v

# Access Redis CLI
docker exec -it my-redis-server redis-cli -a your_password

# Check Redis info
docker exec -it my-redis-server redis-cli -a your_password INFO

# Monitor Redis commands in real-time
docker exec -it my-redis-server redis-cli -a your_password MONITOR
```

## Production Considerations

### 1. Security Enhancements

Add to `redis.conf`:

```conf
# Disable dangerous commands
rename-command FLUSHDB ""
rename-command FLUSHALL ""
rename-command CONFIG ""

# Enable TLS (requires certificates)
# tls-port 6380
# tls-cert-file /path/to/redis.crt
# tls-key-file /path/to/redis.key
```

### 2. Resource Limits

Add to `docker-compose.yml`:

```yaml
services:
  redis:
    # ... other config ...
    deploy:
      resources:
        limits:
          cpus: "1"
          memory: 512M
        reservations:
          cpus: "0.5"
          memory: 256M
```

### 3. Health Monitoring

Create `src/health-check.ts`:

```typescript
import redisManager from "./redis-client";

export async function healthCheck(): Promise<{
  status: string;
  redis: boolean;
  latency: number;
}> {
  const start = Date.now();
  try {
    await redisManager.ping();
    const latency = Date.now() - start;
    return {
      status: "healthy",
      redis: true,
      latency,
    };
  } catch (error) {
    return {
      status: "unhealthy",
      redis: false,
      latency: -1,
    };
  }
}
```
