/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Gera um servidor autocontido (usado pelo Dockerfile). A Vercel ignora esta opção.
  output: 'standalone',
};

export default nextConfig;
