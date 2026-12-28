export function hashStoragePath(storagePath: string): string {
  // Fast deterministic 32-bit FNV-1a hex hash for cache-busting query param & ETag
  let hash = 0x811c9dc5;
  for (let i = 0; i < storagePath.length; i++) {
    hash ^= storagePath.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function buildGifticonImageUrl(gifticonId: string, storagePath: string): string {
  return `/api/images/${encodeURIComponent(gifticonId)}?v=${hashStoragePath(storagePath)}`;
}
