# Connecting the storefront to Medusa Cloud (v2)

This guide gets the storefront talking to a Medusa v2 backend and explains the
backend configuration each storefront feature depends on.

## 1. Create / open your Medusa project

- **Medusa Cloud:** create a project; note its backend URL
  (`https://<project>.medusajs.app`).
- **Self-hosted:** deploy Medusa v2 and expose its URL.

## 2. Core configuration (required)

In **Medusa Admin → Settings**:

1. **Region** — create at least one (e.g. “United States”, USD). Copy its id
   (`reg_…`) → `PUBLIC_DEFAULT_REGION`.
2. **Sales channel** — use “Default Sales Channel” or create one for the
   storefront.
3. **Publishable API key** — API Key Management → Publishable → create, then
   **link it to the sales channel**. Copy (`pk_…`) → `PUBLIC_MEDUSA_PUBLISHABLE_KEY`.
4. **Secret API key (admin)** — API Key Management → Secret → create. Use it as
   `MEDUSA_ADMIN_TOKEN` for the seed script only. Do not commit it.

Set these in `.env` (local) and in your Cloudflare Pages project (production):

```
PUBLIC_MEDUSA_BACKEND_URL=https://<project>.medusajs.app
PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_...
PUBLIC_DEFAULT_REGION=reg_...
PUBLIC_SITE_URL=https://your-domain.com
```

## 3. Import the Science1 catalog

```bash
PUBLIC_MEDUSA_BACKEND_URL=https://<project>.medusajs.app \
MEDUSA_ADMIN_TOKEN=sk_... \
npm run seed
```

This creates categories, products, one variant per size, chemical metadata
(CAS, formula, MW, sequence, catalog no.), uploads the product images, and
stores the quantity-tier ladder on each variant’s metadata. It is idempotent on
product handle (re-running skips existing products).

> **Price units:** the seed writes variant prices as decimal major units
> (e.g. `20` = $20.00), matching Medusa v2. If your instance expects minor
> units, change `amount` in `scripts/seed-medusa.mjs`.

## 4. Shipping (required for checkout)

Settings → Locations & Shipping:

- Create a **stock location** and link it to your sales channel.
- Add a **shipping profile** (the seed attaches products to the first one).
- Add at least one **shipping option** with a price for your region.

The checkout reads shipping options live via
`store.fulfillment.listCartOptions`.

## 5. Payments

Settings → Regions → your region → **Payment providers**:

- The **system default** provider gives a complete, working checkout out of the
  box (no card capture) — good for staging and manual/invoiced orders.
- **Stripe:** enable the Stripe provider in Medusa, set `PUBLIC_STRIPE_KEY`,
  and add the card step: in `src/components/react/CheckoutApp.tsx`, after
  `initiatePaymentSession`, mount Stripe Elements, confirm the card with the
  session’s `client_secret`, then call `cart.complete()`. (Hook point is marked
  with a `NOTE` comment.)

## 6. Quantity-tier pricing (optional but recommended)

The storefront **displays** tiers from `variant.metadata.tiers` immediately
after seeding. To **enforce** them at checkout, add Price Lists:

1. Settings → Price Lists → create (type: *Sale* or *Override*).
2. Add prices for each variant with **min quantity** = the tier quantity and
   the tier’s unit price.
3. Repeat per tier (e.g. 5, 10, 50, 100).

Because the buy box adds the chosen tier quantity to the cart, Medusa then
applies the matching min-quantity price automatically and the cart total lines
up with the displayed tier.

## 7. CORS

Add your storefront origin(s) to Medusa’s store CORS config
(`STORE_CORS`), e.g. `http://localhost:4321,https://your-domain.com`.

## 8. Verify

```bash
npm run dev
```

- `/catalog` lists seeded products
- `/products/<handle>` shows sizes, tiers, images, specs
- Add to cart → cart drawer → `/checkout` → address → shipping → payment →
  order confirmation
- `/account` registers/logs in a customer and shows order history

## Feature → backend dependency map

| Storefront feature | Medusa config needed |
| --- | --- |
| Catalog / PDP / images | Products + sales channel + publishable key |
| Prices & currency | Region |
| Tier display | `variant.metadata.tiers` (seeded) |
| Tier enforced at checkout | Price Lists with min_quantity |
| Inventory badge | Stock location + inventory levels |
| Cart | Region + sales channel |
| Customer / orders | Auth (emailpass) enabled (default) |
| Shipping step | Stock location + shipping option |
| Payment step | Payment provider (system default or Stripe) |
