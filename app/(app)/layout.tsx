import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toaster";
import { THEME_SCRIPT } from "@/lib/theme";
import "../globals.css";
import "../app.css";

export const metadata: Metadata = {
  title: { default: "Proposta que fecha", template: "%s · Proposta que fecha" },
  description: "Proposta comercial com link rastreado, opcionais que recalculam o total e aceite com trilha auditável.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f4efe6" }, { media: "(prefers-color-scheme: dark)", color: "#201e1c" }] };

export default function AppRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip" href="#conteudo">Pular para o conteúdo</a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
