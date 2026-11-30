import type { MetadataRoute } from 'next';
import { EUDI_PATH } from '@/lib/demo-pages';

const LAST_MODIFIED = '2026-11-05';
const EUDI_LAST_MODIFIED = '2026-11-30';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://demo.proofage.net').replace(/\/$/, '');
  return [
    { url: base, lastModified: LAST_MODIFIED, changeFrequency: 'monthly', priority: 1 },
    { url: `${base}${EUDI_PATH}`, lastModified: EUDI_LAST_MODIFIED, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
