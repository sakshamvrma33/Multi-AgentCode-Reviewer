import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RateLimiter, withRateLimit, DEFAULT_RATE_LIMITS } from '../src/utils/rate-limiter.js';

/**
 * Tests for Rate Limiter
 *
 * Tests the token bucket rate limiting with sliding window algorithm
 */

describe('RateLimiter', () => {
  describe('Configuration', () => {
    it('should initialize with default limits', () => {
      const limiter = new RateLimiter();
      const status = limiter.getStatus();

      expect(status.activeRequests).toBe(0);
      expect(status.requestsInWindow).toBe(0);
      expect(status.tokensInWindow).toBe(0);
      expect(status.availableRequests).toBe(DEFAULT_RATE_LIMITS.maxRequestsPerMinute);
      expect(status.availableTokens).toBe(DEFAULT_RATE_LIMITS.maxTokensPerMinute);
    });

    it('should accept custom limits', () => {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 10,
        maxTokensPerMinute: 50000,
        maxConcurrent: 2
      });

      const status = limiter.getStatus();

      expect(status.availableRequests).toBe(10);
      expect(status.availableTokens).toBe(50000);
    });

    it('should merge custom with default limits', () => {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 20
      });

      const status = limiter.getStatus();

      expect(status.availableRequests).toBe(20);
      expect(status.availableTokens).toBe(DEFAULT_RATE_LIMITS.maxTokensPerMinute);
    });
  });

  describe('acquire and release', () => {
    it('should acquire requests without blocking when under limit', async () => {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 5,
        maxConcurrent: 3
      });

      await limiter.acquire(1000);

      const status = limiter.getStatus();
      expect(status.activeRequests).toBe(1);
      expect(status.requestsInWindow).toBe(1);
      expect(status.tokensInWindow).toBe(1000);
    });

    it('should track multiple acquired requests', async () => {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 10,
        maxConcurrent: 5
      });

      await limiter.acquire(1000);
      await limiter.acquire(500);
      await limiter.acquire(2000);

      const status = limiter.getStatus();
      expect(status.activeRequests).toBe(3);
      expect(status.requestsInWindow).toBe(3);
      expect(status.tokensInWindow).toBe(3500);
    });

    it('should release requests and decrement active count', async () => {
      const limiter = new RateLimiter();

      await limiter.acquire(1000);
      expect(limiter.getStatus().activeRequests).toBe(1);

      limiter.release();
      expect(limiter.getStatus().activeRequests).toBe(0);
    });

    it('should not go negative on over-release', async () => {
      const limiter = new RateLimiter();

      limiter.release();
      limiter.release();

      expect(limiter.getStatus().activeRequests).toBeGreaterThanOrEqual(0);
    });

    it('should update token count with actual usage', async () => {
      const limiter = new RateLimiter();

      await limiter.acquire(1000); // Estimate 1000
      expect(limiter.getStatus().tokensInWindow).toBe(1000);

      limiter.release(500); // Actual usage 500
      expect(limiter.getStatus().tokensInWindow).toBe(500);
    });
  });

  describe('canProceed', () => {
    it('should return true when under all limits', () => {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 10,
        maxConcurrent: 5,
        maxTokensPerMinute: 100000
      });

      expect(limiter.canProceed(1000)).toBe(true);
    });

    it('should return false when concurrent limit exceeded', async () => {
      const limiter = new RateLimiter({
        maxConcurrent: 1
      });

      await limiter.acquire(1000);

      expect(limiter.canProceed(500)).toBe(false);
    });

    it('should return false when request limit exceeded', async () => {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 1,
        maxConcurrent: 10
      });

      await limiter.acquire(1000);

      expect(limiter.canProceed(500)).toBe(false);
    });

    it('should return false when token limit exceeded', async () => {
      const limiter = new RateLimiter({
        maxTokensPerMinute: 2000,
        maxConcurrent: 10,
        maxRequestsPerMinute: 10
      });

      await limiter.acquire(1500);

      expect(limiter.canProceed(1000)).toBe(false); // 1500 + 1000 > 2000
    });

    it('should return true when tokens would fit', async () => {
      const limiter = new RateLimiter({
        maxTokensPerMinute: 2000,
        maxConcurrent: 10,
        maxRequestsPerMinute: 10
      });

      await limiter.acquire(1500);

      expect(limiter.canProceed(400)).toBe(true); // 1500 + 400 <= 2000
    });
  });

  describe('getStatus', () => {
    it('should return accurate status', async () => {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 10,
        maxConcurrent: 5,
        maxTokensPerMinute: 50000
      });

      await limiter.acquire(5000);
      await limiter.acquire(10000);

      const status = limiter.getStatus();

      expect(status.activeRequests).toBe(2);
      expect(status.requestsInWindow).toBe(2);
      expect(status.tokensInWindow).toBe(15000);
      expect(status.availableRequests).toBe(8); // 10 - 2
      expect(status.availableTokens).toBe(35000); // 50000 - 15000
    });
  });

  describe('concurrency limiting', () => {
    it('should wait for slot when concurrent limit is reached', async () => {
      const limiter = new RateLimiter({
        maxConcurrent: 1
      });

      const timings: number[] = [];

      // First request acquires immediately
      const start = Date.now();
      await limiter.acquire(1000);
      timings.push(Date.now() - start);

      // Second request should wait
      const secondStart = Date.now();
      const secondPromise = limiter.acquire(1000);

      // Should not resolve immediately
      await new Promise(resolve => setTimeout(resolve, 50));
      expect((secondPromise as any).valueOf()).not.toBeNull();

      // Release first request
      limiter.release();

      // Now second should complete
      await secondPromise;
      timings.push(Date.now() - secondStart);

      // Second request should have waited
      expect(timings[1]).toBeGreaterThanOrEqual(40);
    });
  });

  describe('sliding window', () => {
    it('should prune old records after 60 seconds', async () => {
      vi.useFakeTimers();
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 100
      });

      // Add a request at time 0
      await limiter.acquire(1000);
      expect(limiter.getStatus().requestsInWindow).toBe(1);

      // Advance time 61 seconds
      vi.advanceTimersByTime(61000);

      // The old request should be pruned
      const status = limiter.getStatus();
      expect(status.requestsInWindow).toBe(0);
      expect(status.tokensInWindow).toBe(0);

      vi.useRealTimers();
    });

    it('should keep recent records within 60 second window', async () => {
      vi.useFakeTimers();
      const limiter = new RateLimiter();

      // Add request at time 0
      await limiter.acquire(1000);

      // Advance 30 seconds (within window)
      vi.advanceTimersByTime(30000);

      // Add another request
      await limiter.acquire(2000);

      // Both should still be in window
      expect(limiter.getStatus().requestsInWindow).toBe(2);
      expect(limiter.getStatus().tokensInWindow).toBe(3000);

      vi.useRealTimers();
    });
  });

  describe('withRateLimit wrapper', () => {
    it('should allow function to execute within limits', async () => {
      const limiter = new RateLimiter();
      const fn = vi.fn().mockResolvedValue('success');

      const result = await withRateLimit(limiter, fn, 1000);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledOnce();
      expect(limiter.getStatus().activeRequests).toBe(0);
    });

    it('should acquire before execution and release after', async () => {
      const limiter = new RateLimiter();
      let activeRequests = -1; // Track during execution

      const fn = vi.fn(async () => {
        activeRequests = limiter.getStatus().activeRequests;
        return 'success';
      });

      const result = await withRateLimit(limiter, fn, 1000);

      expect(result).toBe('success');
      expect(activeRequests).toBe(1); // Was 1 during execution
      expect(limiter.getStatus().activeRequests).toBe(0); // Released after
    });

    it('should release on error', async () => {
      const limiter = new RateLimiter();
      const fn = vi.fn().mockRejectedValue(new Error('Test error'));

      try {
        await withRateLimit(limiter, fn, 1000);
      } catch {
        // Expected
      }

      expect(limiter.getStatus().activeRequests).toBe(0);
    });

    it('should use estimated tokens for acquire', async () => {
      const limiter = new RateLimiter();
      const fn = vi.fn().mockResolvedValue('success');

      await withRateLimit(limiter, fn, 5000);

      expect(limiter.getStatus().tokensInWindow).toBe(5000);
    });

    it('should use default token estimate if not provided', async () => {
      const limiter = new RateLimiter();
      const fn = vi.fn().mockResolvedValue('success');

      await withRateLimit(limiter, fn); // No token estimate

      // Should use default of 1000
      expect(limiter.getStatus().tokensInWindow).toBe(1000);
    });
  });
});
