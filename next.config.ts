import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Static export: the app has no server; the data lives in Supabase.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
