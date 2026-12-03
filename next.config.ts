import type { NextConfig } from "next";

const csp = [
  "default-src 'self'",
  // O Next injeta scripts inline de hidratação; sem nonce por rota, 'unsafe-inline' é o mínimo viável (ver docs/decisoes.md).
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // As fontes do PDF são lidas do disco em runtime; sem isto o trace do build
  // não as inclui na função serverless de /api/pdf.
  outputFileTracingIncludes: {
    "/api/pdf": ["./public/fonts/*.woff", "./public/brand/*"],
    "/api/proposals/[id]/pdf": ["./public/fonts/*.woff"],
    "/api/public/[token]/pdf": ["./public/fonts/*.woff"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/p/:token", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
