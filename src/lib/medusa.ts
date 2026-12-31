/**
 * Medusa v2 SDK client — the single entry point for all commerce data.
 *
 * Used by both Astro SSR pages (server) and React islands (browser). The
 * publishable key scopes every request to the configured sales channel.
 * Auth uses JWT stored in a cookie/localStorage by the SDK so customer
 * sessions survive navigation.
 */
import Medusa from '@medusajs/js-sdk';
import {
  MEDUSA_BACKEND_URL,
  MEDUSA_PUBLISHABLE_KEY,
  commerceEnabled,
} from './config';

export const sdk = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL || 'http://localhost:9000',
  publishableKey: MEDUSA_PUBLISHABLE_KEY,
  auth: { type: 'jwt' },
});

export { commerceEnabled };

/**
 * Wrap a commerce call so an unreachable/unconfigured backend never breaks
 * rendering. Returns `fallback` and logs server-side instead of throwing.
 */
export async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!commerceEnabled) return fallback;
  try {
    return await fn();
  } catch (err) {
    console.error('[medusa]', (err as Error)?.message || err);
    return fallback;
  }
}
