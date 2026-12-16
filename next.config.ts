import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Dev only. The separate debug channel crashes React's stream reader in
    // 16.4 ("Cannot read properties of null (reading 'enqueueModel')") when a
    // request id's debug data is read twice. Off, debug info rides in the RSC
    // stream as before (the dashboard has run this way without the error).
    // Try turning it back on after upgrading Next.js.
    reactDebugChannel: false,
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
