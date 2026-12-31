import { useMemo, useState } from 'react';
import type { ProductView } from '../../lib/types';
import { money } from '../../lib/format';
import { addItem } from '../../lib/cart';
import { commerceEnabled } from '../../lib/config';

const LABEL_FEE = 0.5; // per unit, preserved from the original prototype

/**
 * Product buy box — size (variant) + quantity-tier selector, per-unit labeling
 * option and add-to-cart. Mirrors the original PDP interaction exactly.
 */
export default function ProductBuyBox({ product }: { product: ProductView }) {
  const variants = product.variants.length
    ? product.variants
    : [{ id: '', title: '—', unitPrice: null, currency: product.currency, inStock: false, tiers: [], unit: 'vial' }];

  const [sizeIdx, setSizeIdx] = useState(0);
  const [tierIdx, setTierIdx] = useState(0);
  const [labeled, setLabeled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);

  const variant = variants[Math.min(sizeIdx, variants.length - 1)];
  const unit = variant.unit || 'vial';
  const tiers = variant.tiers.length
    ? variant.tiers
    : variant.unitPrice != null
      ? [{ quantity: 1, unitPrice: variant.unitPrice }]
      : [];
  const tier = tiers[Math.min(tierIdx, Math.max(tiers.length - 1, 0))];

  const { labelFee, grand } = useMemo(() => {
    if (!tier) return { labelFee: 0, grand: 0 };
    const fee = labeled ? tier.quantity * LABEL_FEE : 0;
    return { labelFee: fee, grand: tier.quantity * tier.unitPrice + fee };
  }, [tier, labeled]);

  async function handleAdd() {
    if (!variant.id || !tier) return;
    setBusy(true);
    try {
      await addItem(variant.id, tier.quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 2500);
    } catch (e) {
      console.error(e);
      alert('Could not add to cart. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="buybox">
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'baseline' }}>
        <h2 style={{ fontSize: 18 }}>Select size</h2>
      </div>
      <div className="tiers" role="group" aria-label="Size" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(90px,1fr))', marginBottom: 18 }}>
        {variants.map((v, i) => (
          <button
            key={v.id || i}
            type="button"
            className="tier"
            aria-pressed={i === sizeIdx}
            onClick={() => { setSizeIdx(i); setTierIdx(0); }}
            style={{ minHeight: 0, padding: '9px 16px', flexDirection: 'row', alignItems: 'baseline', gap: 6 }}
          >
            <b>{v.title}</b>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'baseline' }}>
        <h2 style={{ fontSize: 18 }}>Select quantity</h2>
        <span className="muted" style={{ fontSize: 14 }}>Price per {unit}, {variant.currency.toUpperCase()}</span>
      </div>
      <div className="tiers" role="group" aria-label="Quantity">
        {tiers.map((t, i) => (
          <button key={i} type="button" className="tier" aria-pressed={i === tierIdx} onClick={() => setTierIdx(i)}>
            <b>{t.quantity} ×</b>
            <small>{money(t.unitPrice, variant.currency)} / {unit}</small>
          </button>
        ))}
      </div>

      <div style={{ borderTop: '1px solid var(--rule-soft)', marginTop: 14, paddingTop: 14 }}>
        <p style={{ fontSize: 14, color: 'var(--text)', marginBottom: 8 }}>
          Orders ship in a labeled case showing the product, lot and catalog number. Choose whether each individual {unit} is also labeled.
        </p>
        <label className="check" style={{ fontSize: 14, alignItems: 'flex-start' }}>
          <input type="checkbox" checked={labeled} onChange={(e) => setLabeled(e.target.checked)} style={{ marginTop: 3 }} />
          <span>
            Label each individual {unit} (+{money(LABEL_FEE, variant.currency)} per {unit}).
            {labelFee > 0 && tier ? <> <strong>+{money(labelFee, variant.currency)}</strong> for {tier.quantity} {unit}s.</> : null}
          </span>
        </label>
      </div>

      <div className="total" style={{ borderTop: 0, paddingTop: 12 }}>
        <span className="muted">
          {tier ? <>{tier.quantity} × {money(tier.unitPrice, variant.currency)}{labelFee > 0 ? ' + labeling' : ''}</> : 'Select options'}
        </span>
        <strong aria-live="polite">{money(grand, variant.currency)}</strong>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className="btn btn-primary"
          style={{ flex: '1 1 200px' }}
          disabled={busy || !variant.id || !variant.inStock || !commerceEnabled}
          onClick={handleAdd}
        >
          {!variant.inStock ? 'Out of stock' : added ? 'Added ✓' : busy ? 'Adding…' : 'Add to cart'}
        </button>
        <a className="btn btn-outline" style={{ flex: '1 1 200px' }} href="/contact">Request a quote</a>
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
        Ordering is open to verified research accounts. <a href="/account">Open an account</a>
      </p>
    </div>
  );
}
