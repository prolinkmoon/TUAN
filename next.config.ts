import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_CONTRACT_ADDRESS: process.env.GENLAYER_CONTRACT_ADDRESS,
  },
  reactStrictMode: true,
  // Pin tracing root to this package when a parent directory also has a lockfile.
  outputFileTracingRoot: path.join(__dirname),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "assets.coingecko.com",
      },
    ],
  },
  // Suppress "module not found" errors from MetaMask SDK and WalletConnect.
  // These are optional peer deps / Node-only modules that are never executed
  // in the browser or Edge runtime. Aliasing to false stubs them out in both
  // the client bundle and the server (SSR) bundle so the build succeeds.
  // Next.js 16 defaults to Turbopack; production/dev scripts use --webpack
  // so this existing wallet alias configuration continues to apply unchanged.
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@react-native-async-storage/async-storage": false,
      "pino-pretty": false,
      "lokijs": false,
      "encoding": false,
    };
    return config;
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
        ],
      },
    ];
  },
};

export default nextConfig;
