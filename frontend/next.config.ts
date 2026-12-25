import type { NextConfig } from 'next';

const api = process.env.API_URL ?? 'http://localhost:5000';

const config: NextConfig = {
  images: { loader: 'custom', loaderFile: './src/lib/image-loader.ts' },
  // The browser only talks to this origin, so the auth cookie stays first-party.
  async rewrites() { return [{ source: '/api/:path*', destination: `${api}/api/:path*` }]; },
};
export default config;
