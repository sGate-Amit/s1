import type { APIRoute } from 'astro';
import { SITE_URL } from '../lib/config';
import { listProducts } from '../lib/products';

// SSR so the product list is always current.
export const prerender = false;

const STATIC = ['/', '/catalog', '/services', '/custom-synthesis', '/quality', '/resources', '/about', '/contact', '/terms', '/resources/anti-aging', '/resources/coa-explained', '/resources/purity-explained'];

export const GET: APIRoute = async () => {
  const { products } = await listProducts({ limit: 1000 });
  const urls = [
    ...STATIC.map((p) => ({ loc: p, priority: p === '/' ? '1.0' : '0.7' })),
    ...products.map((p) => ({ loc: `/products/${p.handle}`, priority: '0.8' })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE_URL}${u.loc}</loc><changefreq>weekly</changefreq><priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
