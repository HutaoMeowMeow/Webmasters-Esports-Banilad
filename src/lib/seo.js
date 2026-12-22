export const SITE_NAME = 'WEBMASTERS ESPORTS BANILAD';

export const DEFAULT_DESCRIPTION =
  'WEBMASTERS ESPORTS BANILAD is the official esports organization of University of Cebu – Banilad. Follow intramurals fixtures, teams, standings, courses, news and sponsors for Mobile Legends: Bang Bang and Valorant.';

export const DEFAULT_OG_IMAGE = {
  url: '/images/backgrounds/match-standings-background-optimized.jpg',
  width: 1200,
  height: 630,
  alt: 'WEBMASTERS ESPORTS BANILAD intramurals arena backdrop',
};

// Stable production origin used for canonical, Open Graph, sitemap and robots
// URLs when NEXT_PUBLIC_SITE_URL is not configured. Set NEXT_PUBLIC_SITE_URL in
// Vercel only if the production domain changes again.
export const PRODUCTION_SITE_URL = 'https://webmasters-esports-banilad.vercel.app';

export function getSiteUrl() {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  return PRODUCTION_SITE_URL;
}

export function absoluteUrl(path = '/') {
  const site = getSiteUrl();
  if (!path) return site;
  if (/^https?:\/\//i.test(path)) return path;
  return `${site}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildPageMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  image = DEFAULT_OG_IMAGE,
  type = 'website',
  robots = { index: true, follow: true },
  publishedTime,
  modifiedTime,
  authors,
  keywords,
} = {}) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | University of Cebu Intramurals`;
  const ogImage = typeof image === 'string' ? { url: image, alt: SITE_NAME } : image;

  return {
    title: title ? { absolute: fullTitle } : { absolute: fullTitle },
    description,
    keywords,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: 'en_PH',
      type,
      images: [ogImage],
      ...(type === 'article'
        ? {
            publishedTime,
            modifiedTime,
            authors,
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [ogImage.url],
    },
    robots,
  };
}

export function buildAdminMetadata({ title, description }) {
  return {
    title,
    description: description || `${title} for WEBMASTERS ESPORTS BANILAD organizers.`,
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false, noarchive: true },
    },
  };
}
