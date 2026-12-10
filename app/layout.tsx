import type { Metadata, Viewport } from "next";
import "./globals.css";
import { WorkspaceProvider } from "@/components/workspace-provider";
import { ToastHost } from "@/components/toast-host";

export const metadata: Metadata = {
  title: {
    default: "Market Flow — Read the market, then act",
    template: "%s · Market Flow",
  },
  description:
    "A market terminal for scanning directional strength, inspecting order-block evidence and reviewing your own trades. Live public data adapter with deterministic demo fallback.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B1018" },
    { media: "(prefers-color-scheme: light)", color: "#F3F6FA" },
  ],
};

const themeBoot = `(function(){try{var t=localStorage.getItem('mf:theme')||'system';var d=t==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t;document.documentElement.dataset.theme=d;document.documentElement.style.colorScheme=d;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body>
        <WorkspaceProvider>
          {children}
          <ToastHost />
        </WorkspaceProvider>
      </body>
    </html>
  );
}
