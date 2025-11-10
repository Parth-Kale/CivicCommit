import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  /* config options here */
  experimental: {
    turbo: undefined
  },

  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      'lightningcss': false
    }
    return config
  }
};

module.exports = nextConfig

export default nextConfig;
