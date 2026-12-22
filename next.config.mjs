/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: false,
  async redirects() {
    return [
      { source: '/stats', destination: '/teams', permanent: true },
      { source: '/stats/:playerId', destination: '/teams', permanent: true },
      { source: '/intramurals/rules', destination: '/rules', permanent: true },
    ];
  },
  async headers() {
    const noIndexPaths = [
      '/admin',
      '/admin/:path*',
      '/registrations',
      '/access',
      '/setup',
      '/manage-teams',
      '/schedule',
    ];
    return noIndexPaths.map((source) => ({
      source,
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
    }));
  },
};

export default nextConfig;
