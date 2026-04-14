/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["next-auth", "@prisma/client"],
  },
};

export default nextConfig;