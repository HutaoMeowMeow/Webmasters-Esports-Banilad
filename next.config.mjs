/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: false,
  productionBrowserSourceMaps: false,
  async redirects() {
    return [
      { source: '/stats', destination: '/teams', permanent: true },
      { source: '/stats/:playerId', destination: '/teams', permanent: true },
      { source: '/intramurals/rules', destination: '/rules', permanent: true },
    ];
  },
  async headers() {
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
    ];
    const noIndexPaths = [
      '/admin',
      '/admin/:path*',
      '/registrations',
      '/access',
      '/setup',
      '/manage-teams',
      '/schedule',
    ];
    return [
      { source: '/(.*)', headers: securityHeaders },
      ...noIndexPaths.map((source) => ({
        source,
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
        ],
      })),
    ];
  },
};

export default nextConfig;
