import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const BASE_URL = 'https://hieudoanm.github.io/open.chat';

const sitemap = (): MetadataRoute.Sitemap => [
  {
    url: `${BASE_URL}/`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 1,
  },
  {
    url: `${BASE_URL}/downloads`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  },
];

export default sitemap;
