/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  experimental: {
    serverComponentsExternalPackages: ["fluent-ffmpeg", "ffmpeg-static"],
  },
};

export default nextConfig;
