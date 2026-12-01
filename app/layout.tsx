import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Spectral } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import { ThemeScript } from "@/components/theme-script";
import { defaultLocale, loadMessages } from "@/server/i18n";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spectral = Spectral({ subsets: ["latin"], variable: "--font-spectral", weight: ["400", "500", "600", "700"] });
const jetBrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: "DOCTORAL HUB",
  description: "Assistant doctoral personnel, multi-utilisateur, en français et prêt pour l'anglais.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-touch-icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#07111f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const messages = loadMessages(defaultLocale);

  return (
    <html lang="fr" suppressHydrationWarning className={`${inter.variable} ${spectral.variable} ${jetBrainsMono.variable}`}>
      <head>
        <ThemeScript />
      </head>
      <body>
        <NextIntlClientProvider locale={defaultLocale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
