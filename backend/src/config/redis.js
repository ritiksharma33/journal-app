const { getMockRedis } = require('./redis.mock');

// Check if we should use real Redis or mock
const useMockRedis = !process.env.REDIS_URL || 
                      process.env.REDIS_URL === 'redis://localhost:6379' ||
                      process.env.NODE_ENV === 'test';

let redisInstance = null;

function getRedis() {
  if (!redisInstance) {
    if (useMockRedis) {
      console.log('🔧 Using Mock Redis (no Redis server required)');
      redisInstance = getMockRedis();
    } else {
      const Redis = require('ioredis');
      redisInstance = new Redis(process.env.REDIS_URL, {
        password: process.env.REDIS_PASSWORD,
        retryStrategy: (times) => {
          if (times > 3) {
            console.log('⚠️ Redis connection failed, falling back to mock');
            redisInstance = getMockRedis();
            return null;
          }
          return Math.min(times * 50, 2000);
        }
      });
    }
  }
  return redisInstance;
}

module.exports = { getRedis };