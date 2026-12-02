import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // As fontes do PDF são lidas do disco em runtime; sem isto o trace do build
  // não as inclui na função serverless de /api/pdf.
  outputFileTracingIncludes: {
    "/api/pdf": ["./public/fonts/*.woff", "./public/brand/*"],
  },
};

export default nextConfig;
