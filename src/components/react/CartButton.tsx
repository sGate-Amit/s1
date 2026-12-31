import { useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { cartStore, cartOpen, ensureCart, cartCount } from '../../lib/cart';

/** Header cart button with live item count. */
export default function CartButton() {
  const cart = useStore(cartStore);
  useEffect(() => {
    ensureCart();
  }, []);
  const count = cartCount(cart);
  return (
    <button
      type="button"
      className="cart-btn"
      aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
      onClick={() => cartOpen.set(true)}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
      {count > 0 && <span className="cart-count">{count}</span>}
    </button>
  );
}
