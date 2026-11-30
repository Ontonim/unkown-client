import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // ID photos go through a server action. The browser shrinks each photo first
    // (about 1 MB), so 10 MB leaves room for a front, a back and an odd large file.
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  cacheComponents: true,
  // The old combined sign-up page: investors now register at /register, companies apply at /companies/apply.
  async redirects() {
    return [
      {
        source: "/get-started",
        has: [{ type: "query", key: "type", value: "company" }],
        destination: "/companies/apply",
        permanent: true,
      },
      { source: "/get-started", destination: "/register", permanent: true },
    ];
  },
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
