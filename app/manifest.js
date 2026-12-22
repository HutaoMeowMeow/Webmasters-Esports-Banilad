import { SITE_NAME } from '../src/lib/seo';

export default function manifest() {
  return {
    name: SITE_NAME,
    short_name: 'WEBMASTERS ESPORTS BANILAD',
    description:
      'Official esports organization of University of Cebu – Banilad. Intramurals fixtures, standings, teams, news and sponsors.',
    start_url: '/',
    display: 'standalone',
    background_color: '#050814',
    theme_color: '#050814',
    icons: [
      {
        src: '/images/logo/logo-optimized.png',
        sizes: '256x256',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
