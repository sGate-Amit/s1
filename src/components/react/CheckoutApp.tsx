import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { sdk } from '../../lib/medusa';
import { cartStore, ensureCart, resetCartAfterOrder } from '../../lib/cart';
import { money } from '../../lib/format';
import { commerceEnabled } from '../../lib/config';

type Step = 'address' | 'delivery' | 'payment' | 'done';

const emptyAddr = {
  first_name: '', last_name: '', company: '', address_1: '', city: '',
  province: '', postal_code: '', country_code: 'us', phone: '',
};

/**
 * Checkout against the Medusa v2 Store API:
 * address → shipping method → payment session → complete cart → confirmation.
 * The "system default" payment provider gives a fully working flow out of the
 * box; swap in Stripe by enabling it in Medusa and adding Stripe.js (see README).
 */
export default function CheckoutApp() {
  const cart = useStore(cartStore);
  const [step, setStep] = useState<Step>('address');
  const [email, setEmail] = useState('');
  const [addr, setAddr] = useState({ ...emptyAddr });
  const [shipping, setShipping] = useState<any[]>([]);
  const [shipId, setShipId] = useState('');
  const [providers, setProviders] = useState<any[]>([]);
  const [providerId, setProviderId] = useState('');
  const [order, setOrder] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { ensureCart(); }, []);

  if (!commerceEnabled) {
    return <p className="muted">Connect the storefront to Medusa to enable checkout. See the README.</p>;
  }
  if (!cart) return <p className="muted">Loading your cart…</p>;
  if (step !== 'done' && (!cart.items || cart.items.length === 0)) {
    return (
      <div className="buybox">
        <p className="muted">Your cart is empty.</p>
        <a className="btn btn-primary" href="/catalog" style={{ marginTop: 12 }}>Browse the catalog</a>
      </div>
    );
  }

  async function submitAddress(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await sdk.store.cart.update(cart.id, {
        email,
        shipping_address: addr,
        billing_address: addr,
      });
      const { shipping_options } = await sdk.store.fulfillment.listCartOptions({ cart_id: cart.id });
      setShipping(shipping_options || []);
      setShipId(shipping_options?.[0]?.id || '');
      setStep('delivery');
    } catch (err: any) {
      setError(err?.message || 'Could not save your address.');
    } finally { setBusy(false); }
  }

  async function submitDelivery(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await sdk.store.cart.addShippingMethod(cart.id, { option_id: shipId });
      const region_id = cart.region_id;
      const { payment_providers } = await sdk.store.payment.listPaymentProviders({ region_id });
      setProviders(payment_providers || []);
      setProviderId(payment_providers?.[0]?.id || '');
      const refreshed = await sdk.store.cart.retrieve(cart.id);
      cartStore.set(refreshed.cart);
      setStep('payment');
    } catch (err: any) {
      setError(err?.message || 'Could not set a delivery method.');
    } finally { setBusy(false); }
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      // Create a payment collection + session for the chosen provider.
      await sdk.store.payment.initiatePaymentSession(cart, { provider_id: providerId });
      // NOTE: For Stripe, confirm the card here with Stripe.js before completing.
      const res: any = await sdk.store.cart.complete(cart.id);
      if (res.type === 'order') {
        setOrder(res.order);
        resetCartAfterOrder();
        setStep('done');
      } else {
        setError(res?.error?.message || 'Payment could not be completed.');
      }
    } catch (err: any) {
      setError(err?.message || 'Payment failed.');
    } finally { setBusy(false); }
  }

  if (step === 'done' && order) {
    return (
      <div className="buybox" style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 28, marginBottom: 8 }}>Order confirmed</h1>
        <p className="mono" style={{ color: 'var(--action)' }}>#{order.display_id}</p>
        <p style={{ color: 'var(--text)', margin: '12px 0' }}>
          A confirmation has been sent to {order.email}. Thank you.
        </p>
        <div className="total"><span className="muted">Total</span><strong>{money(order.total, order.currency_code)}</strong></div>
        <a className="btn btn-primary" href="/catalog" style={{ marginTop: 12 }}>Continue shopping</a>
      </div>
    );
  }

  const currency = cart.currency_code || 'usd';
  const field = (label: string, key: keyof typeof addr, req = true) => (
    <label style={{ display: 'grid', gap: 4, fontSize: 14 }}>
      <span className="muted">{label}</span>
      <input className="field" required={req} value={addr[key]} onChange={(e) => setAddr({ ...addr, [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="pdp" style={{ alignItems: 'start' }}>
      <div>
        <ol className="steps" aria-label="Checkout steps">
          <li aria-current={step === 'address'}>1. Address</li>
          <li aria-current={step === 'delivery'}>2. Delivery</li>
          <li aria-current={step === 'payment'}>3. Payment</li>
        </ol>

        {step === 'address' && (
          <form onSubmit={submitAddress} className="buybox" style={{ display: 'grid', gap: 12 }}>
            <h2 style={{ fontSize: 18 }}>Contact &amp; shipping</h2>
            <label style={{ display: 'grid', gap: 4, fontSize: 14 }}>
              <span className="muted">Email</span>
              <input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <div className="grid2">{field('First name', 'first_name')}{field('Last name', 'last_name')}</div>
            {field('Research organization', 'company', false)}
            {field('Address', 'address_1')}
            <div className="grid2">{field('City', 'city')}{field('Postal code', 'postal_code')}</div>
            <div className="grid2">{field('State / Province', 'province', false)}
              <label style={{ display: 'grid', gap: 4, fontSize: 14 }}>
                <span className="muted">Country code</span>
                <input className="field" required value={addr.country_code} onChange={(e) => setAddr({ ...addr, country_code: e.target.value.toLowerCase() })} />
              </label>
            </div>
            {field('Phone', 'phone', false)}
            {error && <p style={{ color: '#b4232a', fontSize: 14 }}>{error}</p>}
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Continue to delivery'}</button>
          </form>
        )}

        {step === 'delivery' && (
          <form onSubmit={submitDelivery} className="buybox" style={{ display: 'grid', gap: 12 }}>
            <h2 style={{ fontSize: 18 }}>Delivery method</h2>
            {shipping.length === 0 && <p className="muted">No shipping options configured for this region.</p>}
            {shipping.map((o) => (
              <label key={o.id} className="check" style={{ justifyContent: 'space-between' }}>
                <span><input type="radio" name="ship" checked={shipId === o.id} onChange={() => setShipId(o.id)} /> {o.name}</span>
                <strong>{money(o.amount, currency)}</strong>
              </label>
            ))}
            {error && <p style={{ color: '#b4232a', fontSize: 14 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline" onClick={() => setStep('address')}>Back</button>
              <button className="btn btn-primary" disabled={busy || !shipId} style={{ flex: 1 }}>{busy ? 'Saving…' : 'Continue to payment'}</button>
            </div>
          </form>
        )}

        {step === 'payment' && (
          <form onSubmit={submitPayment} className="buybox" style={{ display: 'grid', gap: 12 }}>
            <h2 style={{ fontSize: 18 }}>Payment</h2>
            {providers.length === 0 && <p className="muted">No payment providers enabled for this region.</p>}
            {providers.map((p) => (
              <label key={p.id} className="check">
                <input type="radio" name="pp" checked={providerId === p.id} onChange={() => setProviderId(p.id)} /> {p.id}
              </label>
            ))}
            <p className="muted" style={{ fontSize: 13 }}>
              Card payment (Stripe) is confirmed here when enabled in Medusa — see the README for the Stripe.js hook.
            </p>
            {error && <p style={{ color: '#b4232a', fontSize: 14 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline" onClick={() => setStep('delivery')}>Back</button>
              <button className="btn btn-primary" disabled={busy || !providerId} style={{ flex: 1 }}>{busy ? 'Placing order…' : 'Place order'}</button>
            </div>
          </form>
        )}
      </div>

      <aside className="buybox" style={{ position: 'sticky', top: 90 }}>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Order summary</h2>
        <ul style={{ listStyle: 'none', display: 'grid', gap: 10, margin: 0, padding: 0 }}>
          {(cart.items || []).map((it: any) => (
            <li key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, gap: 8 }}>
              <span>{it.product_title} · {it.variant_title} × {it.quantity}</span>
              <strong>{money((it.unit_price ?? 0) * it.quantity, currency)}</strong>
            </li>
          ))}
        </ul>
        <div className="total"><span className="muted">Subtotal</span><strong>{money(cart.item_subtotal ?? cart.subtotal ?? 0, currency)}</strong></div>
        {cart.shipping_total ? <div className="total" style={{ borderTop: 0, paddingTop: 0 }}><span className="muted">Shipping</span><strong>{money(cart.shipping_total, currency)}</strong></div> : null}
        <div className="total"><span>Total</span><strong>{money(cart.total ?? 0, currency)}</strong></div>
      </aside>
    </div>
  );
}
