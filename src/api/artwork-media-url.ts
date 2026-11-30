import { artworkAssetUrl } from '../config/artwork-environment';

/** The API URL is kept in the DTO; the browser loads S3 through the second proxy. */
export function artworkMediaUrl(value: string): string {
  if (value.startsWith('/media/')) return artworkAssetUrl(value);
  if (value.startsWith('http://localhost:9000/') || value.startsWith('http://127.0.0.1:9000/')) {
    const url = new URL(value);
    return `/s3${url.pathname}${url.search}`;
  }
  return value;
}
