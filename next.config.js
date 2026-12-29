/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { instrumentationHook: true },
  eslint: { ignoreDuringBuilds: true },
  webpack: (config) => {
    config.externals = config.externals || [];
    config.externals.push({ "node:sqlite": "commonjs node:sqlite", sqlite: "commonjs node:sqlite" });
    return config;
  },
};
module.exports = nextConfig;
