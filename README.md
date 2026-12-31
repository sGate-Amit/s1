# Science1 Storefront — Astro + React + Medusa v2

Production storefront for Science1 research proteins, peptides and reference
materials. Built as a **headless** frontend on **[Medusa v2](https://medusajs.com)**
(Medusa Cloud compatible), deployed to **Cloudflare**.

The entire visual design — layout, colours (IBM Plex typography, the Science1
navy/blue palette), components, catalog, product detail, cart and checkout — is
ported verbatim from the original prototype. All commerce data (products,
pricing, inventory, cart, customers, orders) comes from Medusa; nothing is
mocked in the running app.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Astro 4 (`output: 'server'`) |
| Interactivity | React 18 islands |
| Language | TypeScript |
| Styling | Tailwind CSS + ported design tokens (`src/styles/global.css`) |
| Commerce | Medusa v2 Store API via `@medusajs/js-sdk` |
| Hosting | Cloudflare (Pages/Workers) via `@astrojs/cloudflare` |
| SEO | per-page meta, canonical, `@astrojs/sitemap`, `robots.txt`, Product JSON-LD |

## Project structure

```
src/
  components/
    Header.astro  Footer.astro  Seo.astro
    react/        Search, CartButton, CartDrawer, ProductGallery,
                  ProductBuyBox, AccountApp, CheckoutApp   (interactive islands)
  layouts/Base.astro
  lib/            config · medusa (sdk) · products · cart · customer · format · types
  pages/
    index · catalog · products/[handle] · account · cart · checkout
    services · custom-synthesis · quality · resources · about · contact · terms
    resources/*  · robots.txt.ts · 404
  styles/global.css   (design system, ported)
scripts/
  seed-medusa.mjs     (import the Science1 catalog into Medusa)
  catalog-data.json   (extracted catalog)
  seed-assets/        (product images for seeding)
```

Astro renders SEO-friendly HTML on the server; only the commerce-interactive
parts hydrate as React islands, keeping JavaScript minimal.

## Getting started

```bash
cp .env.example .env     # fill in your Medusa values
npm install
npm run dev              # http://localhost:4321
```

### Required environment variables

See `.env.example`. The storefront needs at minimum:

- `PUBLIC_MEDUSA_BACKEND_URL` — your Medusa Cloud URL
- `PUBLIC_MEDUSA_PUBLISHABLE_KEY` — Store publishable API key
- `PUBLIC_DEFAULT_REGION` — region id (currency/tax)
- `PUBLIC_SITE_URL` — your public domain (canonical/sitemap)

Nothing secret is hardcoded; all config is env-driven. The publishable key is
safe to expose. The admin token is used **only** by the seed script and must
never be committed.

## Connecting to Medusa — see [`MEDUSA.md`](./MEDUSA.md)

Quick version:

1. Create a Medusa v2 project (Medusa Cloud or self-hosted).
2. Create a **region**, a **sales channel**, and a **publishable API key**
   linked to that sales channel.
3. Import the catalog:
   ```bash
   PUBLIC_MEDUSA_BACKEND_URL=https://your.medusajs.app \
   MEDUSA_ADMIN_TOKEN=xxxxx \
   npm run seed
   ```
4. Put the backend URL, publishable key and region id in `.env`.

## Build & deploy (Cloudflare)

```bash
npm run build       # outputs ./dist (Cloudflare adapter)
```

Deploy with Cloudflare Pages:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Framework preset:** Astro
- Add the `PUBLIC_*` variables in the Pages project settings (Production &
  Preview). Rebuild after changing them.

Or via Wrangler for Workers: `npx wrangler pages deploy dist`.

> The Medusa backend and this storefront are fully decoupled — deploy and scale
> them independently.

## Commerce features (all backed by Medusa)

- Product listing + detail pages (SSR, SEO-friendly URLs `/products/<handle>`)
- Categories / collections, product variants, images
- Pricing, sale pricing, **quantity-based tiered pricing** (see below)
- Inventory availability (add-to-cart disabled when out of stock)
- Search, category filter, sort (catalog page)
- Cart: add / update / remove (slide-over drawer, persistent)
- Customer registration, login, account, order history
- Checkout: address → shipping method → payment → order confirmation
- Shipping options and payment providers read live from Medusa

### Quantity-tiered pricing

The original site prices every size in quantity tiers (e.g. 5× / 10× / 50× /
100×). The seed stores the full tier ladder on `variant.metadata.tiers`, which
the buy box reads to render the tier buttons and live total. The base variant
price is the first tier.

To **enforce** tier prices at checkout (not just display them), add a Medusa
**Price List** per variant with `min_quantity` rules — see `MEDUSA.md`. The buy
box already adds the selected tier quantity to the cart, so enabling price-list
rules makes the cart total match automatically.

## Backend configuration this storefront expects

Listed in `MEDUSA.md`: region + currency, sales channel + publishable key,
a shipping option, a payment provider (system default works out of the box;
Stripe supported — add the publishable key and the Stripe.js confirm step noted
in `src/components/react/CheckoutApp.tsx`), and optional price lists for tiers.

## Notes

- Static marketing pages are prerendered; commerce pages are SSR so they always
  reflect live Medusa data.
- If Medusa is unreachable or unconfigured, pages still render (empty catalog)
  instead of crashing — see `src/lib/medusa.ts` `safe()`.
- Image lazy-loading, responsive layout and all original animations/interactions
  (mega-menu, gallery swap, tabs, letterbar) are preserved.
