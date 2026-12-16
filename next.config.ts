import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['@prospectbase/lingua'],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};


export default nextConfig;
