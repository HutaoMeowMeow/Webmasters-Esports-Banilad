import 'bootstrap-icons/font/bootstrap-icons.css';
import '../src/index.css';
import Providers from './providers';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  getSiteUrl,
} from '../src/lib/seo';

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SITE_NAME} | University of Cebu Intramurals`,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  generator: 'Next.js',
  referrer: 'origin-when-cross-origin',
  creator: 'Webmasters Esports Banilad',
  publisher: 'Webmasters Esports Banilad',
  icons: {
    icon: [{ url: '/images/logo/logo-optimized.png', type: 'image/png' }],
    shortcut: ['/images/logo/logo-optimized.png'],
    apple: [{ url: '/images/logo/logo-optimized.png', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_PH',
    siteName: SITE_NAME,
    title: `${SITE_NAME} | University of Cebu Intramurals`,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} | University of Cebu Intramurals`,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#050814',
};

function JsonLd() {
  const siteUrl = getSiteUrl();
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SportsOrganization',
        '@id': `${siteUrl}/#organization`,
        name: 'Webmasters Esports Banilad',
        alternateName: 'WEBMASTERS Esports',
        url: siteUrl,
        logo: `${siteUrl}/images/logo/logo-optimized.png`,
        description: DEFAULT_DESCRIPTION,
        sport: 'Esports',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Gov. M. Cuenco Ave, Banilad',
          addressLocality: 'Cebu City',
          addressRegion: 'Cebu',
          addressCountry: 'PH',
        },
        areaServed: 'University of Cebu – Banilad',
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        publisher: { '@id': `${siteUrl}/#organization` },
        inLanguage: 'en-PH',
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;700;800;900&family=Rajdhani:wght@500;600;700&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          rel="preload"
          as="image"
          href="/images/backgrounds/match-standings-background-optimized.jpg"
          fetchPriority="high"
        />
      </head>
      <body>
        <JsonLd />
        <div id="root">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}
