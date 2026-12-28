import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The mariadb driver uses Node APIs (net, tls); keep it out of the server bundle.
  serverExternalPackages: ["mariadb"],
  poweredByHeader: false,
};

export default nextConfig;
