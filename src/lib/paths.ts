const base = import.meta.env.BASE_URL;

/** Menambahkan base path GitHub Pages ke path internal. */
export function withBase(path: string): string {
  if (/^(?:https?:)?\/\//.test(path) || /^(?:mailto:|tel:|#)/.test(path)) {
    return path;
  }

  const normalized = path.startsWith('/') ? path.slice(1) : path;
  return `${base}${normalized}`;
}

export function speakerPath(slug: string): string {
  return withBase(`/ustadz/${slug}/`);
}

export function themePath(slug: string): string {
  return withBase(`/tema/${slug}/`);
}

export function videoPath(id: string): string {
  return withBase(`/tonton/${id}/`);
}

export function searchPath(query?: string): string {
  const basePath = withBase('/cari/');
  return query ? `${basePath}?q=${encodeURIComponent(query)}` : basePath;
}

export function currentPath(current: string, target: string): boolean {
  const normalized = current.replace(/\/+$/, '');
  const targetNormalized = target.replace(/\/+$/, '');
  return normalized === targetNormalized;
}
