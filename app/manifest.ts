import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Proposta que fecha",
    short_name: "Propostas",
    description: "CRM leve de propostas: link rastreado, opcionais, aceite auditável e funil.",
    start_url: "/painel",
    scope: "/",
    display: "standalone",
    background_color: "#f4efe6",
    theme_color: "#242220",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
