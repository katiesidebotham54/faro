/**
 * Centralized error message normalization.
 * Converts any thrown value into a user-friendly string.
 */

const NETWORK_PATTERNS = [
  /network request failed/i,
  /failed to fetch/i,
  /net::err/i,
  /timeout/i,
  /no internet/i,
];

const API_PATTERNS: Array<[RegExp, string]> = [
  [/amadeus.*401|amadeus auth failed/i, 'Travel search credentials are invalid. Check your Amadeus API keys.'],
  [/amadeus.*429|rate limit/i, 'Too many travel search requests. Please wait a moment and try again.'],
  [/amadeus api error/i, 'Travel search is temporarily unavailable.'],
  [/anthropic|claude/i, 'The AI service is temporarily unavailable. Please try again.'],
];

export const normalizeError = (err: unknown): string => {
  const message = err instanceof Error ? err.message : String(err ?? 'Unknown error');

  // Network errors
  if (NETWORK_PATTERNS.some(p => p.test(message))) {
    return 'No internet connection. Check your network and try again.';
  }

  // Known API errors
  for (const [pattern, friendly] of API_PATTERNS) {
    if (pattern.test(message)) return friendly;
  }

  // JSON parse errors (from AI responses)
  if (/json|syntax error|unexpected token/i.test(message)) {
    return 'Received an unexpected response. Please try again.';
  }

  // Generic fallback — trim long internal messages
  return message.length > 120 ? message.substring(0, 120) + '…' : message;
};

/**
 * Returns true if the error looks like a transient failure worth retrying.
 */
export const isRetryable = (err: unknown): boolean => {
  const message = err instanceof Error ? err.message : String(err ?? '');
  return (
    NETWORK_PATTERNS.some(p => p.test(message)) ||
    /5\d\d|503|502|504/i.test(message) // server errors
  );
};
