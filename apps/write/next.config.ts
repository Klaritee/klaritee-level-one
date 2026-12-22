import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Level One holds several applications, each with its own lockfile.
  // Pin the workspace root to this application.
  turbopack: { root: path.resolve(__dirname) },
  outputFileTracingRoot: path.resolve(__dirname),
};

export default nextConfig;
