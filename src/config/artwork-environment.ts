export const ARTWORK_PUBLIC_DEMO = import.meta.env?.MODE === 'pages';

/** Local resources must also work below the GitHub Pages repository path. */
export function artworkAssetUrl(path: string): string {
  return `${import.meta.env?.BASE_URL ?? '/'}${path.replace(/^\//, '')}`;
}
