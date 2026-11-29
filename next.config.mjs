/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The assignment names the endpoints /feed, /swipe and /matches. They live
  // under /api (the Next.js convention) and are also exposed at the bare paths.
  async rewrites() {
    return [
      { source: '/feed', destination: '/api/feed' },
      { source: '/swipe', destination: '/api/swipe' },
      { source: '/matches', destination: '/api/matches' },
    ];
  },
};

export default nextConfig;
