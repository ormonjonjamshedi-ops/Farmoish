import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const api = process.env.API_URL ?? 'http://127.0.0.1:3001';

const config: NextConfig = {
  // The site and the API share one origin, so the session cookie works without CORS (ADR-0004).
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }],
  turbopack: { root: fileURLToPath(new URL('../..', import.meta.url)) },
  devIndicators: false,
};

export default config;
