// Mock Redis for development without Redis server
class MockRedis {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    return this.store.get(key) || null;
  }

  async set(key, value, mode, duration) {
    this.store.set(key, value);
    return 'OK';
  }

  async del(key) {
    this.store.delete(key);
    return 1;
  }

  async expire(key, seconds) {
    // Mock implementation
    return 1;
  }

  async ttl(key) {
    return 3600;
  }

  async exists(key) {
    return this.store.has(key) ? 1 : 0;
  }

  async keys(pattern) {
    const keys = [];
    for (const key of this.store.keys()) {
      if (key.includes(pattern.replace('*', ''))) {
        keys.push(key);
      }
    }
    return keys;
  }

  async incr(key) {
    const current = parseInt(this.store.get(key) || '0');
    this.store.set(key, (current + 1).toString());
    return current + 1;
  }

  async hset(key, field, value) {
    if (!this.store.has(key)) {
      this.store.set(key, {});
    }
    const hash = this.store.get(key);
    hash[field] = value;
    return 1;
  }

  async hget(key, field) {
    if (!this.store.has(key)) return null;
    return this.store.get(key)[field] || null;
  }

  async hgetall(key) {
    if (!this.store.has(key)) return {};
    return this.store.get(key);
  }

  async sadd(key, ...members) {
    if (!this.store.has(key)) {
      this.store.set(key, new Set());
    }
    const set = this.store.get(key);
    let added = 0;
    for (const member of members) {
      if (!set.has(member)) {
        set.add(member);
        added++;
      }
    }
    return added;
  }

  async smembers(key) {
    if (!this.store.has(key)) return [];
    return Array.from(this.store.get(key));
  }

  async srem(key, ...members) {
    if (!this.store.has(key)) return 0;
    const set = this.store.get(key);
    let removed = 0;
    for (const member of members) {
      if (set.has(member)) {
        set.delete(member);
        removed++;
      }
    }
    return removed;
  }

  async lpush(key, ...values) {
    if (!this.store.has(key)) {
      this.store.set(key, []);
    }
    const list = this.store.get(key);
    list.unshift(...values);
    return list.length;
  }

  async rpush(key, ...values) {
    if (!this.store.has(key)) {
      this.store.set(key, []);
    }
    const list = this.store.get(key);
    list.push(...values);
    return list.length;
  }

  async lpop(key) {
    if (!this.store.has(key)) return null;
    const list = this.store.get(key);
    return list.shift() || null;
  }

  async rpop(key) {
    if (!this.store.has(key)) return null;
    const list = this.store.get(key);
    return list.pop() || null;
  }

  async lrange(key, start, stop) {
    if (!this.store.has(key)) return [];
    const list = this.store.get(key);
    return list.slice(start, stop + 1);
  }

  async llen(key) {
    if (!this.store.has(key)) return 0;
    return this.store.get(key).length;
  }

  async ping() {
    return 'PONG';
  }

  // Queue methods for BullMQ
  async add(jobName, data, opts) {
    console.log(`[MockRedis] Adding job: ${jobName}`, data);
    return { id: Date.now().toString(), data };
  }

  async process(jobName, handler) {
    console.log(`[MockRedis] Processing job: ${jobName}`);
    // Mock implementation - just returns
  }

  async close() {
    // Nothing to close
  }

  async quit() {
    // Nothing to quit
  }

  // Disconnect
  disconnect() {
    // Nothing to disconnect
  }
}

// Singleton instance
let instance = null;

function getMockRedis() {
  if (!instance) {
    instance = new MockRedis();
  }
  return instance;
}

module.exports = { getMockRedis, MockRedis };