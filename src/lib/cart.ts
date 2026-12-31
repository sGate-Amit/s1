/**
 * Cart state — a nanostore shared across all React islands (buy box, cart
 * drawer, checkout). Backed entirely by the Medusa cart; we only persist the
 * cart id in localStorage so the basket survives reloads.
 */
import { atom } from 'nanostores';
import { sdk } from './medusa';
import { DEFAULT_REGION_ID, commerceEnabled } from './config';

const CART_ID_KEY = 's1_cart_id';

export const cartStore = atom<any | null>(null);
export const cartOpen = atom<boolean>(false);

function getCartId(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(CART_ID_KEY);
}
function setCartId(id: string) {
  if (typeof localStorage !== 'undefined') localStorage.setItem(CART_ID_KEY, id);
}
function clearCartId() {
  if (typeof localStorage !== 'undefined') localStorage.removeItem(CART_ID_KEY);
}

async function create(): Promise<any> {
  const body: Record<string, unknown> = {};
  if (DEFAULT_REGION_ID) body.region_id = DEFAULT_REGION_ID;
  const { cart } = await sdk.store.cart.create(body);
  setCartId(cart.id);
  return cart;
}

/** Load the existing cart (or create one) and publish it to the store. */
export async function ensureCart(): Promise<any | null> {
  if (!commerceEnabled) return null;
  try {
    const id = getCartId();
    if (id) {
      const { cart } = await sdk.store.cart.retrieve(id);
      if (cart && !cart.completed_at) {
        cartStore.set(cart);
        return cart;
      }
    }
    const cart = await create();
    cartStore.set(cart);
    return cart;
  } catch (e) {
    console.error('[cart] ensure failed', e);
    return null;
  }
}

export async function addItem(variantId: string, quantity = 1): Promise<void> {
  const cart = (await ensureCart());
  if (!cart) return;
  const { cart: updated } = await sdk.store.cart.createLineItem(cart.id, {
    variant_id: variantId,
    quantity,
  });
  cartStore.set(updated);
  cartOpen.set(true);
}

export async function updateItem(lineId: string, quantity: number): Promise<void> {
  const cart = cartStore.get();
  if (!cart) return;
  if (quantity <= 0) return removeItem(lineId);
  const { cart: updated } = await sdk.store.cart.updateLineItem(cart.id, lineId, {
    quantity,
  });
  cartStore.set(updated);
}

export async function removeItem(lineId: string): Promise<void> {
  const cart = cartStore.get();
  if (!cart) return;
  await sdk.store.cart.deleteLineItem(cart.id, lineId);
  const { cart: updated } = await sdk.store.cart.retrieve(cart.id);
  cartStore.set(updated);
}

export function cartCount(cart: any | null): number {
  if (!cart?.items) return 0;
  return cart.items.reduce((sum: number, i: any) => sum + (i.quantity || 0), 0);
}

export function resetCartAfterOrder() {
  clearCartId();
  cartStore.set(null);
}
