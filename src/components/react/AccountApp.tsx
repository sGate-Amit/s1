import { useEffect, useState } from 'react';
import {
  register,
  login,
  logout,
  getCurrentCustomer,
  listOrders,
} from '../../lib/customer';
import { money } from '../../lib/format';
import { commerceEnabled } from '../../lib/config';

type Mode = 'login' | 'register';

/** Customer account: sign in / register, profile summary and order history. */
export default function AccountApp() {
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [mode, setMode] = useState<Mode>('login');
  const [form, setForm] = useState({ email: '', password: '', first_name: '', last_name: '', company_name: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const c = await getCurrentCustomer();
      setCustomer(c);
      if (c) setOrders(await listOrders());
      setLoading(false);
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const c = mode === 'login'
        ? await login(form.email, form.password)
        : await register(form);
      setCustomer(c);
      if (c) setOrders(await listOrders());
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Check your details and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!commerceEnabled) {
    return <p className="muted">Connect the storefront to Medusa to enable research accounts. See the README.</p>;
  }
  if (loading) return <p className="muted">Loading…</p>;

  if (customer) {
    return (
      <div style={{ display: 'grid', gap: 24 }}>
        <div className="buybox">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={{ fontSize: 18 }}>Account</h2>
            <button type="button" className="link-remove" onClick={async () => { await logout(); setCustomer(null); }}>Sign out</button>
          </div>
          <p style={{ color: 'var(--text)' }}>
            {customer.first_name} {customer.last_name}{customer.company_name ? ` · ${customer.company_name}` : ''}
          </p>
          <p className="mono muted" style={{ fontSize: 14 }}>{customer.email}</p>
        </div>

        <div>
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>Order history</h2>
          {orders.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <div className="table-box">
              <table className="spec"><tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <th scope="row" className="mono" style={{ fontSize: 14 }}>#{o.display_id}</th>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td>{o.status}</td>
                    <td style={{ textAlign: 'right' }}>{money(o.total, o.currency_code)}</td>
                  </tr>
                ))}
              </tbody></table>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="buybox" style={{ maxWidth: 460 }}>
      <div className="seg" role="tablist" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button type="button" className="btn btn-outline" aria-pressed={mode === 'login'} style={{ flex: 1, background: mode === 'login' ? 'var(--action-tint)' : undefined }} onClick={() => setMode('login')}>Sign in</button>
        <button type="button" className="btn btn-outline" aria-pressed={mode === 'register'} style={{ flex: 1, background: mode === 'register' ? 'var(--action-tint)' : undefined }} onClick={() => setMode('register')}>Open an account</button>
      </div>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        {mode === 'register' && (
          <>
            <input className="field" placeholder="First name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
            <input className="field" placeholder="Last name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            <input className="field" placeholder="Research organization" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
          </>
        )}
        <input className="field" type="email" required placeholder="Work email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input className="field" type="password" required placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p style={{ color: '#b4232a', fontSize: 14 }}>{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>
      <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
        Accounts are reviewed for verified research use before ordering is enabled.
      </p>
    </div>
  );
}
