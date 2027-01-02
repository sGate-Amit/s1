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

const RESEARCH_USE_OPTIONS = [
  'In vitro assays and cell-based studies',
  'Biochemical, binding or structural studies',
  'Analytical method development or reference standards',
  'Peptide or protein synthesis and chemistry R&D',
  'Antibody development, immunoassays or diagnostic R&D (non-clinical)',
  'Preclinical animal studies under an approved protocol (e.g., IACUC)',
  'Quality control or manufacturing QC testing',
  'Teaching or training laboratory',
  'Other (please describe)',
];

const ORG_TYPES = [
  'University or research institute',
  'Government laboratory',
  'Hospital research center',
  'Contract research organization (CRO)',
  'Pharmaceutical or biotech company',
  'Other research organization',
];

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function Step({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
      <div style={{ flex: 'none', width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>{n}</div>
      <div>
        <h3 style={{ marginBottom: 4 }}>{title}</h3>
        <p className="muted">{desc}</p>
      </div>
    </div>
  );
}

/** Customer account: sign in / register (application form), profile summary and order history. */
export default function AccountApp() {
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);

  // Sign-in form state.
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');
  const [signinRemember, setSigninRemember] = useState(false);
  const [signinVerified, setSigninVerified] = useState(false);
  const [signinError, setSigninError] = useState('');
  const [signinBusy, setSigninBusy] = useState(false);

  // Application form state.
  const [app, setApp] = useState({
    fullName: '', role: '', organization: '', orgType: ORG_TYPES[0],
    email: '', address: '', password: '', confirmPassword: '',
  });
  const [researchUse, setResearchUse] = useState<string[]>([]);
  const [appVerified, setAppVerified] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [appError, setAppError] = useState('');
  const [appBusy, setAppBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const c = await getCurrentCustomer();
      setCustomer(c);
      if (c) setOrders(await listOrders());
      setLoading(false);
    })();
  }, []);

  function toggleResearchUse(option: string) {
    setResearchUse((prev) => prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]);
  }

  async function submitSignin(e: React.FormEvent) {
    e.preventDefault();
    setSigninError('');
    if (!signinVerified) { setSigninError('Please confirm the reCAPTCHA checkbox.'); return; }
    setSigninBusy(true);
    try {
      const c = await login(signinEmail, signinPassword);
      setCustomer(c);
      if (c) setOrders(await listOrders());
    } catch (err: any) {
      setSigninError(err?.message || 'Sign in failed. Check your email and password.');
    } finally {
      setSigninBusy(false);
    }
  }

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    setAppError('');
    if (app.password !== app.confirmPassword) { setAppError('Passwords do not match.'); return; }
    if (!appVerified) { setAppError('Please confirm the reCAPTCHA checkbox.'); return; }
    if (!agreed) { setAppError('Please confirm you agree to the Terms & Conditions and Privacy Policy.'); return; }
    setAppBusy(true);
    try {
      const [first_name, ...rest] = app.fullName.trim().split(/\s+/);
      const c = await register({
        email: app.email,
        password: app.password,
        first_name,
        last_name: rest.join(' '),
        company_name: app.organization,
        metadata: {
          role: app.role,
          organization_type: app.orgType,
          shipping_address: app.address,
          research_use: researchUse,
        },
      });
      setCustomer(c);
      if (c) setOrders(await listOrders());
    } catch (err: any) {
      setAppError(err?.message || 'Application failed. Check your details and try again.');
    } finally {
      setAppBusy(false);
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
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 48 }}>
      <div style={{ flex: '1 1 420px', minWidth: 0 }}>
        <h1 style={{ fontSize: 'clamp(26px,3vw,34px)', marginBottom: 20 }}>Open an account</h1>
        <div className="access" style={{ marginBottom: 32 }}>
          <LockIcon />
          <p style={{ color: 'var(--text)' }}>
            We serve universities, government laboratories, hospital research centers, CROs, private research businesses and laboratories, and pharmaceutical &amp; biotech R&amp;D groups.
          </p>
        </div>

        <Step n={1} title="Apply" desc="Tell us about your organization and intended research use." />
        <Step n={2} title="Verification" desc="Your details are submitted and account is created." />
        <Step n={3} title="Order" desc="Sign in to order. Each shipment includes lot documentation." />

        <div className="buybox" style={{ marginTop: 32 }}>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>Already have an account?</h2>
          <form onSubmit={submitSignin} style={{ display: 'grid', gap: 14 }}>
            <div>
              <label htmlFor="signin-email">Email</label>
              <input id="signin-email" className="field" type="email" required value={signinEmail} onChange={(e) => setSigninEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="signin-password">Password</label>
              <input id="signin-password" className="field" type="password" required value={signinPassword} onChange={(e) => setSigninPassword(e.target.value)} />
            </div>
            <label className="check">
              <input type="checkbox" checked={signinRemember} onChange={(e) => setSigninRemember(e.target.checked)} /> Remember me
            </label>
            <label className="check" style={{ border: '1px solid var(--field)', borderRadius: 4, padding: '0 14px' }}>
              <input type="checkbox" checked={signinVerified} onChange={(e) => setSigninVerified(e.target.checked)} /> I&rsquo;m not a robot
              <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>reCAPTCHA</span>
            </label>
            {signinError && <p style={{ color: '#b4232a', fontSize: 14 }}>{signinError}</p>}
            <button type="submit" className="btn btn-dark" disabled={signinBusy}>{signinBusy ? 'Signing in…' : 'Sign in'}</button>
            <a href="/contact">Forgot password?</a>
          </form>
        </div>
      </div>

      <div className="buybox" style={{ flex: '1 1 520px', minWidth: 0, alignSelf: 'flex-start' }}>
        <h2 style={{ fontSize: 18, marginBottom: 20 }}>Account application</h2>
        <form onSubmit={submitApplication} style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ flex: '1 1 220px' }}>
              <label htmlFor="app-name">Full name</label>
              <input id="app-name" className="field" required value={app.fullName} onChange={(e) => setApp({ ...app, fullName: e.target.value })} />
            </div>
            <div style={{ flex: '1 1 220px' }}>
              <label htmlFor="app-role">Role or title</label>
              <input id="app-role" className="field" value={app.role} onChange={(e) => setApp({ ...app, role: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ flex: '1 1 220px' }}>
              <label htmlFor="app-org">Organization</label>
              <input id="app-org" className="field" required value={app.organization} onChange={(e) => setApp({ ...app, organization: e.target.value })} />
            </div>
            <div style={{ flex: '1 1 220px' }}>
              <label htmlFor="app-org-type">Organization type</label>
              <select id="app-org-type" className="field" value={app.orgType} onChange={(e) => setApp({ ...app, orgType: e.target.value })}>
                {ORG_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="app-email">Email</label>
            <input id="app-email" className="field" type="email" required value={app.email} onChange={(e) => setApp({ ...app, email: e.target.value })} />
          </div>
          <div>
            <label htmlFor="app-address">Shipping address</label>
            <textarea id="app-address" className="field" value={app.address} onChange={(e) => setApp({ ...app, address: e.target.value })} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ flex: '1 1 220px' }}>
              <label htmlFor="app-password">Create password</label>
              <input id="app-password" className="field" type="password" required value={app.password} onChange={(e) => setApp({ ...app, password: e.target.value })} />
            </div>
            <div style={{ flex: '1 1 220px' }}>
              <label htmlFor="app-confirm">Confirm password</label>
              <input id="app-confirm" className="field" type="password" required value={app.confirmPassword} onChange={(e) => setApp({ ...app, confirmPassword: e.target.value })} />
            </div>
          </div>

          <fieldset style={{ border: '1px solid var(--rule)', borderRadius: 6, padding: '16px 18px' }}>
            <legend style={{ fontWeight: 600, padding: '0 6px' }}>Intended research use (check any that apply)</legend>
            <div style={{ display: 'grid', gap: 4 }}>
              {RESEARCH_USE_OPTIONS.map((opt) => (
                <label className="check" key={opt}>
                  <input type="checkbox" checked={researchUse.includes(opt)} onChange={() => toggleResearchUse(opt)} /> {opt}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="check" style={{ border: '1px solid var(--field)', borderRadius: 4, padding: '0 14px', maxWidth: 260 }}>
            <input type="checkbox" checked={appVerified} onChange={(e) => setAppVerified(e.target.checked)} /> I&rsquo;m not a robot
            <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>reCAPTCHA</span>
          </label>

          <label className="check" style={{ alignItems: 'flex-start', fontSize: 14 }}>
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ marginTop: 3 }} />
            <span>
              I confirm that I am applying on behalf of a qualified organization or registered research business, that products will be used only for laboratory research as described above, and that I have read and agree to the <a href="/terms">Terms &amp; Conditions</a>, including Eligibility &amp; Prohibited Uses, and the <a href="/terms">Privacy Policy</a>.
            </span>
          </label>

          {appError && <p style={{ color: '#b4232a', fontSize: 14 }}>{appError}</p>}
          <button type="submit" className="btn btn-primary" disabled={appBusy} style={{ width: '100%' }}>
            {appBusy ? 'Submitting…' : 'Submit application'}
          </button>
        </form>
      </div>
    </div>
  );
}
