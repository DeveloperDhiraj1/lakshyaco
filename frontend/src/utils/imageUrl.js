export function resolveImageUrl(value, fallback = '') {
  const source = String(value || '').trim();
  if (!source) return fallback;
  const driveId = source.match(/drive\.google\.com\/file\/d\/([^/]+)/i)?.[1]
    || source.match(/[?&]id=([^&]+)/i)?.[1];
  return driveId ? `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200` : source;
}

export function fallbackImage(event, fallback) {
  if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback;
}
