import { useState, useCallback, useRef } from 'react';
import { isRetryable, normalizeError } from '@/services/errorService';

interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
}

interface RetryState<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  attempt: number;
}

/**
 * Wraps an async function with automatic retry on transient errors.
 * Uses exponential backoff: baseDelayMs * 2^(attempt-1)
 */
export const useRetry = <T>(
  fn: () => Promise<T>,
  { maxAttempts = 3, baseDelayMs = 1000 }: RetryOptions = {},
) => {
  const [state, setState] = useState<RetryState<T>>({
    data: null,
    error: null,
    isLoading: false,
    attempt: 0,
  });
  const abortRef = useRef(false);

  const run = useCallback(async () => {
    abortRef.current = false;
    setState({ data: null, error: null, isLoading: true, attempt: 1 });

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (abortRef.current) return;
      try {
        const result = await fn();
        if (!abortRef.current) {
          setState({ data: result, error: null, isLoading: false, attempt });
        }
        return;
      } catch (err) {
        if (abortRef.current) return;

        const retryable = isRetryable(err) && attempt < maxAttempts;
        if (retryable) {
          setState(s => ({ ...s, attempt: attempt + 1 }));
          await new Promise(r => setTimeout(r, baseDelayMs * Math.pow(2, attempt - 1)));
        } else {
          setState({
            data: null,
            error: normalizeError(err),
            isLoading: false,
            attempt,
          });
          return;
        }
      }
    }
  }, [fn, maxAttempts, baseDelayMs]);

  const cancel = useCallback(() => {
    abortRef.current = true;
    setState(s => ({ ...s, isLoading: false }));
  }, []);

  return { ...state, run, cancel };
};
