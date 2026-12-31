/**
 * Centralised runtime configuration.
 *
 * Values come from PUBLIC_* environment variables so nothing is hardcoded.
 * On Cloudflare these are injected at the edge; locally they come from `.env`.
 * Reads are defensive so the storefront still builds/renders when a value is
 * missing (commerce calls then degrade gracefully instead of throwing).
 */
const env = import.meta.env as Record<string, string | undefined>;

export const MEDUSA_BACKEND_URL =
  env.PUBLIC_MEDUSA_BACKEND_URL?.replace(/\/$/, '') || '';

export const MEDUSA_PUBLISHABLE_KEY = env.PUBLIC_MEDUSA_PUBLISHABLE_KEY || '';

export const DEFAULT_REGION_ID = env.PUBLIC_DEFAULT_REGION || '';

export const SITE_URL =
  env.PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://s1.example.com';

export const STRIPE_KEY = env.PUBLIC_STRIPE_KEY || '';

/** True when the storefront has enough config to talk to Medusa. */
export const commerceEnabled = Boolean(
  MEDUSA_BACKEND_URL && MEDUSA_PUBLISHABLE_KEY,
);
