import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const api = process.env.API_URL ?? 'http://127.0.0.1:3001';

const config: NextConfig = {
  // The site and the API share one origin, so the session cookie works without CORS (ADR-0004).
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }],
  turbopack: { root: fileURLToPath(new URL('../..', import.meta.url)) },
  // A shop's form of 4 files, 10 MB each: Next.js passes on only the first 10 MB by default, and waits only 30 seconds.
  experimental: { proxyClientMaxBodySize: '45mb', proxyTimeout: 15 * 60_000 },
  devIndicators: false,
};

export default config;
