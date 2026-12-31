/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_MEDUSA_BACKEND_URL: string;
  readonly PUBLIC_MEDUSA_PUBLISHABLE_KEY: string;
  readonly PUBLIC_SITE_URL: string;
  readonly PUBLIC_DEFAULT_REGION: string;
  readonly PUBLIC_STRIPE_KEY?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
