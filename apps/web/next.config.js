/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@repo/schooli"],
  outputFileTracingIncludes: {
    "/api/math9-bank": ["../../packages/schooli/mau/**/*"],
    "/tri-thuc/[slug]": ["../../packages/schooli/mau/**/*"],
  },
};

export default nextConfig;
