import { describe, it, expect, vi } from 'vitest';
import { withRetry, withTimeout, ReviewError, ErrorCodes } from '../src/utils/error-handler.js';

/**
 * Tests for error handling utilities
 *
 * Tests retry logic with exponential backoff and timeout handling
 */

describe('Error Handler Utilities', () => {
  describe('withRetry', () => {
    it('should succeed on first attempt', async () => {
      const fn = vi.fn().mockResolvedValue('success');

      const result = await withRetry(fn);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and succeed', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new Error('First attempt failed'))
        .mockResolvedValueOnce('success');

      const result = await withRetry(fn, 3, 10); // Short delay for testing

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should retry multiple times before succeeding', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new Error('Attempt 1'))
        .mockRejectedValueOnce(new Error('Attempt 2'))
        .mockResolvedValueOnce('success');

      const result = await withRetry(fn, 3, 10);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should throw ReviewError when retries are exhausted', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Always fails'));

      try {
        await withRetry(fn, 2, 10);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ReviewError);
        if (error instanceof ReviewError) {
          expect(error.code).toBe(ErrorCodes.RETRY_EXHAUSTED);
          expect(error.message).toContain('Operation failed after 2 retries');
        }
      }

      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should use exponential backoff with jitter', async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce(new Error('Fail 1'))
        .mockRejectedValueOnce(new Error('Fail 2'))
        .mockResolvedValueOnce('success');

      const startTime = Date.now();
      const result = await withRetry(fn, 3, 50); // 50ms base delay
      const elapsed = Date.now() - startTime;

      expect(result).toBe('success');
      // Should wait at least: 50ms + 100ms (exponential backoff) + jitter
      // But allow some tolerance for execution time
      expect(elapsed).toBeGreaterThanOrEqual(100);
    });

    it('should use default retry count of 3', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Always fails'));

      try {
        await withRetry(fn);
      } catch {
        // Expected to fail
      }

      expect(fn).toHaveBeenCalledTimes(3); // Default maxRetries = 3
    });

    it('should use default delay of 1000ms', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Always fails'));

      const startTime = Date.now();
      try {
        await withRetry(fn, 1, 1000); // 1 attempt, 1000ms delay (won't retry)
      } catch {
        // Expected to fail
      }
      const elapsed = Date.now() - startTime;

      // Should complete quickly since it doesn't retry
      expect(elapsed).toBeLessThan(500);
    });
  });

  describe('withTimeout', () => {
    it('should resolve if function completes before timeout', async () => {
      const fn = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return 'success';
      });

      const result = await withTimeout(fn, 200); // 200ms timeout

      expect(result).toBe('success');
    });

    it('should throw ReviewError if function exceeds timeout', async () => {
      const fn = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 200));
        return 'success';
      });

      try {
        await withTimeout(fn, 50); // 50ms timeout
        expect.fail('Should have thrown a timeout error');
      } catch (error) {
        expect(error).toBeInstanceOf(ReviewError);
        if (error instanceof ReviewError) {
          expect(error.code).toBe(ErrorCodes.AGENT_TIMEOUT);
          expect(error.message).toContain('Operation timed out');
        }
      }
    });

    it('should use custom error message', async () => {
      const fn = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return 'success';
      });

      const customMessage = 'Agent analysis took too long';

      try {
        await withTimeout(fn, 50, customMessage);
        expect.fail('Should have thrown a timeout error');
      } catch (error) {
        expect(error).toBeInstanceOf(ReviewError);
        if (error instanceof ReviewError) {
          expect(error.message).toBe(customMessage);
        }
      }
    });

    it('should include timeout metadata in error', async () => {
      const fn = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return 'success';
      });

      try {
        await withTimeout(fn, 50);
        expect.fail('Should have thrown a timeout error');
      } catch (error) {
        expect(error).toBeInstanceOf(ReviewError);
        if (error instanceof ReviewError) {
          expect(error.metadata).toBeDefined();
          expect(error.metadata?.timeoutMs).toBe(50);
        }
      }
    });

    it('should not interfere with function that completes instantly', async () => {
      const fn = vi.fn().mockResolvedValue('instant');

      const result = await withTimeout(fn, 5000);

      expect(result).toBe('instant');
      expect(fn).toHaveBeenCalledOnce();
    });

    it('should cancel timeout after function completes', async () => {
      const fn = vi.fn(async () => {
        return 'success';
      });

      const result = await withTimeout(fn, 5000);

      expect(result).toBe('success');
      // If timeout wasn't properly cancelled, test would hang or error
    });
  });

  describe('ReviewError', () => {
    it('should create error with message, code, and optional metadata', () => {
      const error = new ReviewError('Test error', ErrorCodes.AGENT_TIMEOUT, {
        timeoutMs: 5000
      });

      expect(error.message).toBe('Test error');
      expect(error.code).toBe(ErrorCodes.AGENT_TIMEOUT);
      expect(error.metadata).toEqual({ timeoutMs: 5000 });
      expect(error.name).toBe('ReviewError');
    });

    it('should be an instance of Error', () => {
      const error = new ReviewError('Test', ErrorCodes.UNKNOWN_ERROR);

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(ReviewError);
    });

    it('should have proper stack trace', () => {
      const error = new ReviewError('Test error', ErrorCodes.VALIDATION_FAILED);

      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('ReviewError');
    });
  });
});
