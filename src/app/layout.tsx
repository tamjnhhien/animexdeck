import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppProvider } from "@/components/app-state";
import { Shell } from "@/components/shell";
import { ThemeProvider } from "@/components/theme";
import { getCollections, getItems } from "@/lib/queries";

// Every page shows the live library, so nothing is prerendered at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "AnimexDeck", template: "%s | AnimexDeck" },
  description: "Theo dõi animation và comics: thư viện, tiến độ, bộ sưu tập và thống kê.",
  manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "AnimexDeck", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f8f7" },
    { media: "(prefers-color-scheme: dark)", color: "#131917" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [items, collections] = await Promise.all([getItems(), getCollections()]);
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AppProvider items={items} collections={collections}>
            <Shell>{children}</Shell>
          </AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
