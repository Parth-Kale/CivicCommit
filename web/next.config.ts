import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  /* config options here */
  experimental: {
    turbo: undefined
  }
};

module.exports = nextConfig

export default nextConfig;
