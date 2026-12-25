import type { NextConfig } from "next";
import "./src/env";

const config: NextConfig = {
  cacheComponents: true,
  typedRoutes: true,
  reactCompiler: true,
  devIndicators: false,
  output: "standalone",
  outputFileTracingExcludes: { "/*": ["../web/.orders/**/*"] },
  transpilePackages: ["@acme/auth", "@acme/catalog", "@acme/jobs"],
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default config;
