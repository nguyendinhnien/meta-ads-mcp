// import withBundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";

const isWeb = process.env.NEXT_PUBLIC_IS_WEB === "true";
const build = process.env.NEXT_PUBLIC_BUILD ? `/${process.env.NEXT_PUBLIC_BUILD}` : "";

/* const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
  openAnalyzer: false,
}); */

const nextConfig: NextConfig = {
  ...(isWeb ? { output: "export" } : {}),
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
};

// export default bundleAnalyzer(nextConfig);
export default nextConfig;
