import { useState } from 'react';
import type { ProductImage } from '../../lib/types';

/** Product image gallery — main image with clickable thumbnails (swap). */
export default function ProductGallery({
  images,
  title,
}: {
  images: ProductImage[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return (
      <div className="pdp-media">
        <div className="shot" style={{ minHeight: 360, background: '#fff', display: 'grid', placeItems: 'center' }}>
          <span className="muted mono" style={{ fontSize: 13 }}>Image coming soon</span>
        </div>
      </div>
    );
  }
  return (
    <div className="pdp-media">
      <div className="shot" style={{ minHeight: 360, background: '#fff' }}>
        <img
          src={images[active].url}
          alt={images[active].alt || title}
          style={{ width: '100%', height: 360, objectFit: 'contain', display: 'block' }}
        />
      </div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.slice(0, 4).map((img, i) => (
            <button
              key={i}
              type="button"
              className="shot pdp-thumb"
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              style={{ height: 104, background: '#fff', cursor: 'pointer', padding: 0, border: i === active ? '2px solid var(--action)' : undefined }}
            >
              <img src={img.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
