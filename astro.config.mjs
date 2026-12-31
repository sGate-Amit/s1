// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import cloudflare from '@astrojs/cloudflare';

// Site URL is used for canonical links, sitemap and robots.
// Override with PUBLIC_SITE_URL at build time for your production domain.
const SITE = process.env.PUBLIC_SITE_URL || 'https://s1.example.com';

// https://astro.build/config
export default defineConfig({
  site: SITE,
  // Server output so commerce pages render per-request against Medusa.
  // Static marketing pages opt back into prerendering via `export const prerender = true`.
  output: 'server',
  adapter: cloudflare({
    platformProxy: { enabled: true },
    imageService: 'compile',
  }),
  integrations: [
    react(),
    tailwind({ applyBaseStyles: false }),
  ],
  vite: {
    ssr: {
      // Keep the Medusa SDK external-friendly on the Workers runtime.
      noExternal: ['@medusajs/js-sdk'],
    },
  },
});
