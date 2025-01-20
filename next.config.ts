import type { NextConfig } from 'next';
import withBundleAnalyzer from '@next/bundle-analyzer';

const isWeb = process.env.NEXT_PUBLIC_IS_WEB === 'true';  

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: false,
});


const nextConfig: NextConfig = {
  ...(isWeb ? { output: 'export'} : {}),
  experimental: {
    turbo: {
      // ...
    },
  },
  images: {
    unoptimized: true,
    localPatterns: [
      {
        pathname: '/assets/images/**',
        search: '',
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 's3.amazonaws.com',
        port: '',
        pathname: '/my-bucket/**',
      },
    ],
  },
};

export default bundleAnalyzer(nextConfig);
