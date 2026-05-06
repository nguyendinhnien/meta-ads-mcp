// import withBundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";

const isWeb = process.env.NEXT_PUBLIC_IS_WEB === "true";
// `output:"export"` only applies to production builds. Dev mode uses SSR so
// dynamic [id] routes work without prebuilt params and `redirects()` is honored.
const isProductionWebExport = isWeb && process.env.NODE_ENV === "production";
const build = process.env.NEXT_PUBLIC_BUILD ? `/${process.env.NEXT_PUBLIC_BUILD}` : "";

/* const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
  openAnalyzer: false,
}); */

const nextConfig: NextConfig = {
  ...(isProductionWebExport ? { output: "export" } : {}),
  ...(build != "/" ? { basePath: build } : {}),
  /* experimental: {
    turbo: {
    },
  }, */
  // productionBrowserSourceMaps: process.env.NEXT_PUBLIC_ENVIRONMENT == "qc" || process.env.NEXT_PUBLIC_ENVIRONMENT == "dev",
  devIndicators: false,
  trailingSlash: true,
  reactStrictMode: true,
  images: {
    unoptimized: true,
    localPatterns: [
      {
        pathname: "/assets/images/**",
        search: "",
      },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "zps-datalog-ua-booster.s3.ap-southeast-1.amazonaws.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
  // eslint: { ignoreDuringBuilds: true },
  // PRD-12 Option (ε): legacy /admin/principles paths moved to /knowledge/principles.
  // 301 permanent so bookmarks + external links migrate cleanly.
  // Note: `redirects()` is ignored under `output: "export"`; SSR mode honors them.
  async redirects() {
    return [
      {
        source: "/admin/principles",
        destination: "/knowledge/principles",
        permanent: true,
      },
      {
        source: "/admin/principles/:path*",
        destination: "/knowledge/principles/:path*",
        permanent: true,
      },
    ];
  },
};

// export default bundleAnalyzer(nextConfig);
export default nextConfig;
