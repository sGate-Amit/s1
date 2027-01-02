#!/usr/bin/env node
/**
 * Seed a Medusa v2 backend with the Science1 catalog (categories, products,
 * variants, quantity tiers, images and chemical metadata) extracted from the
 * original site. Run once after your Medusa Cloud project is up.
 *
 *   PUBLIC_MEDUSA_BACKEND_URL=https://your.medusajs.app \
 *   MEDUSA_ADMIN_TOKEN=xxxxx \
 *   node scripts/seed-medusa.mjs
 *
 * MEDUSA_ADMIN_TOKEN is an admin API token (Admin → Settings → API Keys →
 * Secret). Never commit it. The script is idempotent on product handle: it
 * skips products that already exist.
 *
 * Notes on pricing:
 *  - Each product "size" becomes a Medusa variant (option "Size").
 *  - The base variant price is the qty-1 tier. The full tier ladder is stored
 *    on `variant.metadata.tiers`, which the storefront reads to render the
 *    quantity-based pricing. To make tiers enforced at checkout, add Medusa
 *    Price Lists with min_quantity rules for each variant (see README).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.PUBLIC_MEDUSA_BACKEND_URL || '').replace(/\/$/, '');
const TOKEN = process.env.MEDUSA_ADMIN_TOKEN || '';
const CURRENCY = (process.env.SEED_CURRENCY || 'usd').toLowerCase();

if (!BASE || !TOKEN) {
  console.error('Set PUBLIC_MEDUSA_BACKEND_URL and MEDUSA_ADMIN_TOKEN first.');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog-data.json'), 'utf8'));
const headers = { Authorization: `Basic ${TOKEN}`, 'Content-Type': 'application/json' };

async function api(method, pathname, body) {
  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${method} ${pathname} → ${res.status}: ${text}`);
  }
  return res.json();
}

async function uploadImages(files) {
  const urls = [];
  for (const file of files) {
    const abs = path.join(__dirname, 'seed-assets', file);
    if (!fs.existsSync(abs)) continue;
    const fd = new FormData();
    fd.append('files', new Blob([fs.readFileSync(abs)], { type: 'image/jpeg' }), file);
    const res = await fetch(`${BASE}/admin/uploads`, {
      method: 'POST',
      headers: { Authorization: `Basic ${TOKEN}` },
      body: fd,
    });
    if (!res.ok) {
      console.warn(`  ! upload failed for ${file}: ${res.status}`);
      continue;
    }
    const json = await res.json();
    const list = json.files || json.uploads || [];
    for (const f of list) if (f.url) urls.push(f.url);
  }
  return urls;
}

async function main() {
  console.log(`Seeding ${BASE}`);

  // 1) Context: default sales channel + shipping profile + store currency.
  const { sales_channels } = await api('GET', '/admin/sales-channels?limit=1');
  const salesChannelId = sales_channels?.[0]?.id;
  const { shipping_profiles } = await api('GET', '/admin/shipping-profiles?limit=1');
  const shippingProfileId = shipping_profiles?.[0]?.id;
  if (!salesChannelId) throw new Error('No sales channel found — create one in Medusa first.');

  // 2) Categories (dedupe by name).
  const catNames = [...new Set(data.CAT.map((c) => c.category))];
  const categoryByName = {};
  const { product_categories: existingCats = [] } = await api('GET', '/admin/product-categories?limit=100');
  for (const ec of existingCats) categoryByName[ec.name] = ec.id;
  for (const name of catNames) {
    if (categoryByName[name]) continue;
    const { product_category } = await api('POST', '/admin/product-categories', {
      name,
      is_active: true,
    });
    categoryByName[name] = product_category.id;
    console.log('  + category', name);
  }

  // 3) Products.
  const { products: existing = [] } = await api('GET', '/admin/products?limit=1000&fields=handle');
  const existingHandles = new Set(existing.map((p) => p.handle));

  for (const row of data.CAT) {
    const handle = row.slug;
    if (existingHandles.has(handle)) {
      console.log('  = skip (exists)', handle);
      continue;
    }
    const detail = data.DETAIL[row.cat];
    const sizes = detail?.sizes?.length ? detail.sizes : [{ mg: 'Standard', tiers: [[1, 0]] }];
    const unit = detail?.unit || 'vial';

    const variants = sizes.map((s, i) => {
      const tiers = (s.tiers || []).map((t) => ({ quantity: t[0], unit_price: t[1] }));
      const base = tiers[0]?.unit_price ?? 0;
      return {
        title: s.mg,
        sku: `${row.cat}-${String(s.mg).replace(/\s+/g, '')}`.toUpperCase(),
        manage_inventory: false,
        prices: [{ amount: base, currency_code: CURRENCY }],
        options: { Size: s.mg },
        metadata: { tiers, unit },
      };
    });

    const imageFiles = data.images[row.cat] || [];
    const imageUrls = imageFiles.length ? await uploadImages(imageFiles) : [];

    const payload = {
      title: row.name,
      handle,
      status: 'published',
      subtitle: row.type,
      description: detail?.desc || `${row.name} — characterized research material supplied direct from synthesis.`,
      options: [{ title: 'Size', values: sizes.map((s) => s.mg) }],
      variants,
      categories: categoryByName[row.category] ? [{ id: categoryByName[row.category] }] : [],
      sales_channels: [{ id: salesChannelId }],
      ...(shippingProfileId ? { shipping_profile_id: shippingProfileId } : {}),
      ...(imageUrls.length ? { images: imageUrls.map((url) => ({ url })) } : {}),
      ...(imageUrls.length ? { thumbnail: imageUrls[0] } : {}),
      metadata: {
        catalog_no: row.cat,
        cas: row.cas && !row.cas.includes('[') ? row.cas : null,
        type: row.type,
        formula: detail?.formula && !String(detail.formula).includes('[') ? detail.formula : null,
        mw: detail?.mw && !String(detail.mw).includes('[') ? detail.mw : null,
        sequence: detail?.seq && !String(detail.seq).includes('[') ? detail.seq : null,
      },
    };

    try {
      await api('POST', '/admin/products', payload);
      console.log(`  + product ${row.cat} ${row.name} (${variants.length} size${variants.length === 1 ? '' : 's'}, ${imageUrls.length} img)`);
    } catch (e) {
      console.error(`  ! failed ${row.cat}: ${e.message}`);
    }
  }

  console.log('Done. Review products in Medusa Admin and attach a region/price list for enforced tier pricing.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
