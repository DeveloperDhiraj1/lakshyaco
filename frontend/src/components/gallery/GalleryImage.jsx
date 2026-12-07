import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

export const optimizedGalleryImage = (url, width = 900) => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url || '';
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
};

export default function GalleryImage({ image, alt, className = '', width = 900, loading = 'lazy' }) {
  const [failed, setFailed] = useState(false);
  const src = optimizedGalleryImage(image?.url || image, width);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-emerald-50 text-emerald-700 ${className}`} aria-label="Image unavailable">
        <ImageIcon className="h-8 w-8 opacity-50" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || image?.alt || 'LakshyaCo event moment'}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
