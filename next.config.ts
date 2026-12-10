import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  async redirects() {
    return [
      { source: "/about", destination: "/legal/about", permanent: false },
      { source: "/contact", destination: "/legal/contact", permanent: false },
      { source: "/terms", destination: "/legal/terms", permanent: false },
      { source: "/privacy", destination: "/legal/privacy", permanent: false },
      { source: "/disclaimer", destination: "/legal/disclaimer", permanent: false },
      { source: "/disclosures", destination: "/legal/disclosures", permanent: false },
      { source: "/refunds", destination: "/legal/refunds", permanent: false },
    ];
  },
};

export default nextConfig;
