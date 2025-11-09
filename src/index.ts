// src/index.ts

import { validateConfig } from "./config";
import redisManager from "./redis-client";

/**
 * Example: Basic Redis Operations
 */
async function basicOperations() {
  console.log("\n--- Basic Operations ---");
  const client = redisManager.getClient();

  // SET and GET
  await client.set("user:1:name", "John Doe");
  const name = await client.get("user:1:name");
  console.log("Retrieved name:", name);

  // SET with expiration
  await client.setex("session:abc123", 3600, "user_data");
  const ttl = await client.ttl("session:abc123");
  console.log("Session TTL:", ttl, "seconds");

  // Multiple SET and GET
  await client.mset("key1", "value1", "key2", "value2", "key3", "value3");
  const values = await client.mget("key1", "key2", "key3");
  console.log("Multiple values:", values);

  // DELETE
  await client.del("key1", "key2", "key3");
  console.log("Keys deleted");
}

/**
 * Example: Working with Hashes
 */
async function hashOperations() {
  console.log("\n--- Hash Operations ---");
  const client = redisManager.getClient();

  // Set hash fields
  await client.hset("user:1", {
    name: "John Doe",
    email: "john@example.com",
    age: "30",
  });

  // Get single field
  const email = await client.hget("user:1", "email");
  console.log("User email:", email);

  // Get all fields
  const user = await client.hgetall("user:1");
  console.log("Complete user:", user);

  // Increment hash field
  await client.hincrby("user:1", "age", 1);
  const newAge = await client.hget("user:1", "age");
  console.log("Updated age:", newAge);
}

/**
 * Example: Working with Lists
 */
async function listOperations() {
  console.log("\n--- List Operations ---");
  const client = redisManager.getClient();

  // Push items to list
  await client.lpush("tasks", "Task 1", "Task 2", "Task 3");

  // Get list length
  const length = await client.llen("tasks");
  console.log("List length:", length);

  // Get range of items
  const tasks = await client.lrange("tasks", 0, -1);
  console.log("All tasks:", tasks);

  // Pop item from list
  const task = await client.rpop("tasks");
  console.log("Popped task:", task);
}

/**
 * Example: Working with Sets
 */
async function setOperations() {
  console.log("\n--- Set Operations ---");
  const client = redisManager.getClient();

  // Add members to set
  await client.sadd("tags", "nodejs", "typescript", "redis", "docker");

  // Get all members
  const tags = await client.smembers("tags");
  console.log("All tags:", tags);

  // Check if member exists
  const exists = await client.sismember("tags", "nodejs");
  console.log("nodejs exists:", exists === 1);

  // Remove member
  await client.srem("tags", "docker");
  console.log("Removed docker tag");
}

/**
 * Example: Working with Sorted Sets
 */
async function sortedSetOperations() {
  console.log("\n--- Sorted Set Operations ---");
  const client = redisManager.getClient();

  // Add members with scores
  await client.zadd(
    "leaderboard",
    100,
    "player1",
    85,
    "player2",
    95,
    "player3"
  );

  // Get members by rank (highest to lowest)
  const topPlayers = await client.zrevrange("leaderboard", 0, 2, "WITHSCORES");
  console.log("Top 3 players:", topPlayers);

  // Get score for a member
  const score = await client.zscore("leaderboard", "player1");
  console.log("Player1 score:", score);

  // Increment score
  await client.zincrby("leaderboard", 10, "player2");
  console.log("Incremented player2 score by 10");
}

/**
 * Example: Pub/Sub Pattern
 */
async function pubSubExample() {
  console.log("\n--- Pub/Sub Example ---");

  const subscriber = redisManager.getSubscriber();
  const publisher = redisManager.getPublisher();

  // Subscribe to channel
  await subscriber.subscribe("notifications");
  console.log("Subscribed to notifications channel");

  // Handle messages
  subscriber.on("message", (channel, message) => {
    console.log(`Received from ${channel}:`, message);
  });

  // Publish messages
  await new Promise((resolve) => setTimeout(resolve, 1000));
  await publisher.publish("notifications", "Hello from Redis!");
  await publisher.publish("notifications", "Another message");

  // Cleanup after 3 seconds
  await new Promise((resolve) => setTimeout(resolve, 3000));
  await subscriber.unsubscribe("notifications");
  console.log("Unsubscribed from notifications");
}

/**
 * Example: Transactions
 */
async function transactionExample() {
  console.log("\n--- Transaction Example ---");
  const client = redisManager.getClient();

  // Execute transaction
  const results = await client
    .multi()
    .set("counter", "0")
    .incr("counter")
    .incr("counter")
    .incr("counter")
    .get("counter")
    .exec();

  console.log("Transaction results:", results);
}

/**
 * Example: Pipeline
 */
async function pipelineExample() {
  console.log("\n--- Pipeline Example ---");
  const client = redisManager.getClient();

  // Execute pipeline (similar to transaction but without atomicity)
  const pipeline = client.pipeline();

  for (let i = 0; i < 5; i++) {
    pipeline.set(`bulk:${i}`, `value${i}`);
  }

  const results = await pipeline.exec();
  console.log(`Executed ${results?.length} commands in pipeline`);
}

/**
 * Main function
 */
async function main() {
  try {
    // Validate configuration
    console.log("Validating configuration...");
    validateConfig();

    // Connect to Redis
    console.log("Connecting to Redis...");
    await redisManager.connect();

    // Check connection
    const pong = await redisManager.ping();
    console.log("Redis ping:", pong);

    // Run examples
    await basicOperations();
    await hashOperations();
    await listOperations();
    await setOperations();
    await sortedSetOperations();
    await transactionExample();
    await pipelineExample();
    await pubSubExample();

    console.log("\n✅ All operations completed successfully!");
  } catch (error) {
    console.error("❌ Error in main:", error);
    process.exit(1);
  } finally {
    // Cleanup
    console.log("\nCleaning up...");
    await redisManager.disconnect();
    console.log("Application finished");
    process.exit(0);
  }
}

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\nReceived SIGINT, shutting down gracefully...");
  await redisManager.disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\nReceived SIGTERM, shutting down gracefully...");
  await redisManager.disconnect();
  process.exit(0);
});

// Run the application
main();
