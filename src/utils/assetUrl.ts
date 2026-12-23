// Resolves public/ asset paths reliably on both localhost root ("/")
// and GitHub Pages subpaths (e.g. "/chinese-museum-atlas/") using Vite's BASE_URL.

export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/.test(url)) return url;
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = url.replace(/^\.?\//, '');
  return `${normalizedBase}${cleanPath}`;
}
