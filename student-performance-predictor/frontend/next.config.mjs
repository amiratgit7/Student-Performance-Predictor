/** @type {import('next').NextConfig} */

// Backend URL is injected by Render (auto-wired in render.yaml as the API
// service host). It may arrive without a scheme, so normalize to https.
const rawBackend = process.env.BACKEND_URL || "";
const backend = rawBackend
  ? rawBackend.startsWith("http")
    ? rawBackend.replace(/\/$/, "")
    : `https://${rawBackend.replace(/\/$/, "")}`
  : "";

const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  async rewrites() {
    if (!backend) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${backend}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
