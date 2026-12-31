import { useState } from 'react';

/** Header search — submits to the catalog page with a `q` query param. */
export default function Search() {
  const [q, setQ] = useState('');
  return (
    <form
      className="hdr-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const query = q.trim();
        window.location.href = query
          ? `/catalog?q=${encodeURIComponent(query)}`
          : '/catalog';
      }}
    >
      <label className="sr" htmlFor="hdr-q">Search the catalog</label>
      <input
        id="hdr-q"
        type="search"
        placeholder="Name, CAS or catalog no."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button type="submit" aria-label="Search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.5" y2="16.5" />
        </svg>
      </button>
    </form>
  );
}
