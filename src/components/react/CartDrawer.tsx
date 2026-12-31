import { useStore } from '@nanostores/react';
import { cartStore, cartOpen, updateItem, removeItem } from '../../lib/cart';
import { money } from '../../lib/format';

/** Slide-over cart. Reflects the live Medusa cart from the shared store. */
export default function CartDrawer() {
  const cart = useStore(cartStore);
  const open = useStore(cartOpen);
  const items = cart?.items || [];
  const currency = cart?.currency_code || 'usd';
  const subtotal = cart?.item_subtotal ?? cart?.subtotal ?? 0;

  return (
    <>
      <div
        className={`drawer-scrim${open ? ' open' : ''}`}
        onClick={() => cartOpen.set(false)}
        aria-hidden={!open}
      />
      <aside className={`drawer${open ? ' open' : ''}`} aria-label="Shopping cart" aria-hidden={!open}>
        <div className="drawer-head">
          <h2 style={{ fontSize: 18 }}>Your cart</h2>
          <button type="button" aria-label="Close cart" onClick={() => cartOpen.set(false)}>✕</button>
        </div>

        {items.length === 0 ? (
          <p className="muted" style={{ padding: '24px 20px' }}>Your cart is empty.</p>
        ) : (
          <ul className="drawer-items">
            {items.map((it: any) => (
              <li key={it.id} className="drawer-item">
                <div className="drawer-thumb">
                  {it.thumbnail ? <img src={it.thumbnail} alt="" /> : null}
                </div>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 14 }}>{it.product_title || it.title}</strong>
                  <p className="muted" style={{ fontSize: 13 }}>{it.variant_title}</p>
                  <div className="qty-row">
                    <button type="button" aria-label="Decrease" onClick={() => updateItem(it.id, it.quantity - 1)}>−</button>
                    <span>{it.quantity}</span>
                    <button type="button" aria-label="Increase" onClick={() => updateItem(it.id, it.quantity + 1)}>+</button>
                    <button type="button" className="link-remove" onClick={() => removeItem(it.id)}>Remove</button>
                  </div>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>
                  {money((it.unit_price ?? 0) * it.quantity, currency)}
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="drawer-foot">
          <div className="total" style={{ borderTop: 0 }}>
            <span className="muted">Subtotal</span>
            <strong>{money(subtotal, currency)}</strong>
          </div>
          <a className="btn btn-primary" href="/checkout" style={{ width: '100%', opacity: items.length ? 1 : 0.5, pointerEvents: items.length ? 'auto' : 'none' }}>
            Checkout
          </a>
          <a className="btn btn-outline" href="/catalog" style={{ width: '100%' }} onClick={() => cartOpen.set(false)}>
            Continue shopping
          </a>
          <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
            Ordering is open to verified research accounts.
          </p>
        </div>
      </aside>
    </>
  );
}
