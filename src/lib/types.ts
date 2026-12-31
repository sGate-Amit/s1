/** Domain types used across the storefront (thin views over Medusa models). */

export interface Tier {
  quantity: number;
  unitPrice: number;
}

export interface VariantView {
  id: string;
  title: string;
  sku?: string | null;
  unitPrice: number | null;
  currency: string;
  inStock: boolean;
  tiers: Tier[];
  /** e.g. "vial" | "case" — label for the priced unit. */
  unit: string;
}

export interface ProductImage {
  url: string;
  alt: string;
}

export interface ProductView {
  id: string;
  handle: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  images: ProductImage[];
  thumbnail?: string | null;
  categories: { id: string; name: string; handle: string }[];
  collectionTitle?: string | null;
  variants: VariantView[];
  priceFrom: number | null;
  currency: string;
  /** Flattened metadata we surface in the spec table. */
  cas?: string | null;
  formula?: string | null;
  mw?: string | null;
  sequence?: string | null;
  catalogNo?: string | null;
}

export interface ListResult {
  products: ProductView[];
  count: number;
  limit: number;
  offset: number;
}
