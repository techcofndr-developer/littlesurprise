import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  ...(isGithubPages
    ? {
        output: "export",
        basePath: "/littlesurprise",
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
