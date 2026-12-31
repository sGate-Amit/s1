/**
 * Product + catalog data access. Maps raw Medusa Store API products into the
 * lightweight `ProductView` the UI consumes. Keeps all Medusa-specific shape
 * knowledge in one place.
 */
import { sdk, safe } from './medusa';
import { DEFAULT_REGION_ID } from './config';
import type { ProductView, VariantView, Tier, ListResult } from './types';

const PRODUCT_FIELDS = [
  'id',
  'title',
  'subtitle',
  'handle',
  'description',
  'thumbnail',
  'metadata',
  '*images',
  '*categories',
  '*collection',
  '*variants',
  '*variants.calculated_price',
  '*variants.inventory_quantity',
].join(',');

function num(v: unknown): number | null {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number);
  return typeof n === 'number' && !Number.isNaN(n) ? n : null;
}

/** Quantity tiers: prefer explicit metadata.tiers, else a single tier. */
function tiersFor(variant: any, unitPrice: number | null): Tier[] {
  const raw = variant?.metadata?.tiers;
  if (Array.isArray(raw) && raw.length) {
    return raw
      .map((t: any) => ({
        quantity: Number(t.quantity ?? t.qty ?? t.min_quantity),
        unitPrice: Number(t.unit_price ?? t.price ?? t.amount),
      }))
      .filter((t) => t.quantity > 0 && !Number.isNaN(t.unitPrice))
      .sort((a, b) => a.quantity - b.quantity);
  }
  return unitPrice != null ? [{ quantity: 1, unitPrice }] : [];
}

function mapVariant(v: any): VariantView {
  const cp = v?.calculated_price;
  const unitPrice =
    num(cp?.calculated_amount) ?? num(cp?.original_amount) ?? null;
  const currency = cp?.currency_code || 'usd';
  const manageInv = v?.manage_inventory;
  const qty = num(v?.inventory_quantity);
  const inStock =
    v?.allow_backorder === true ||
    manageInv === false ||
    (qty != null ? qty > 0 : true);
  return {
    id: v.id,
    title: v.title,
    sku: v.sku,
    unitPrice,
    currency,
    inStock,
    tiers: tiersFor(v, unitPrice),
    unit: (v?.metadata?.unit as string) || 'vial',
  };
}

export function mapProduct(p: any): ProductView {
  const variants: VariantView[] = (p?.variants || []).map(mapVariant);
  const prices = variants.map((v) => v.unitPrice).filter((n): n is number => n != null);
  const currency = variants[0]?.currency || 'usd';
  const md = p?.metadata || {};
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    subtitle: p.subtitle,
    description: p.description,
    images: (p?.images || []).map((img: any) => ({
      url: img.url,
      alt: `${p.title} — Science1 product`,
    })),
    thumbnail: p.thumbnail,
    categories: (p?.categories || []).map((c: any) => ({
      id: c.id,
      name: c.name,
      handle: c.handle,
    })),
    collectionTitle: p?.collection?.title ?? null,
    variants,
    priceFrom: prices.length ? Math.min(...prices) : null,
    currency,
    cas: (md.cas as string) ?? null,
    formula: (md.formula as string) ?? null,
    mw: (md.mw as string) ?? null,
    sequence: (md.sequence as string) ?? null,
    catalogNo: (md.catalog_no as string) ?? p.handle ?? null,
  };
}

export interface ListParams {
  q?: string;
  categoryId?: string;
  collectionId?: string;
  limit?: number;
  offset?: number;
  order?: string; // e.g. "title", "-created_at"
}

export async function listProducts(params: ListParams = {}): Promise<ListResult> {
  const { q, categoryId, collectionId, limit = 24, offset = 0, order = 'title' } =
    params;
  return safe(
    async () => {
      const query: Record<string, unknown> = {
        limit,
        offset,
        order,
        fields: PRODUCT_FIELDS,
      };
      if (DEFAULT_REGION_ID) query.region_id = DEFAULT_REGION_ID;
      if (q) query.q = q;
      if (categoryId) query.category_id = categoryId;
      if (collectionId) query.collection_id = collectionId;
      const res: any = await sdk.store.product.list(query);
      return {
        products: (res.products || []).map(mapProduct),
        count: res.count ?? 0,
        limit: res.limit ?? limit,
        offset: res.offset ?? offset,
      };
    },
    { products: [], count: 0, limit, offset },
  );
}

export async function getProduct(handle: string): Promise<ProductView | null> {
  return safe(
    async () => {
      const query: Record<string, unknown> = {
        handle,
        limit: 1,
        fields: PRODUCT_FIELDS,
      };
      if (DEFAULT_REGION_ID) query.region_id = DEFAULT_REGION_ID;
      const res: any = await sdk.store.product.list(query);
      const p = res.products?.[0];
      return p ? mapProduct(p) : null;
    },
    null,
  );
}

export async function listCategories() {
  return safe(
    async () => {
      const res: any = await sdk.store.category.list({ limit: 100, fields: 'id,name,handle' });
      return (res.product_categories || []) as { id: string; name: string; handle: string }[];
    },
    [],
  );
}

export async function listCollections() {
  return safe(
    async () => {
      const res: any = await sdk.store.collection.list({ limit: 100, fields: 'id,title,handle' });
      return (res.collections || []) as { id: string; title: string; handle: string }[];
    },
    [],
  );
}
