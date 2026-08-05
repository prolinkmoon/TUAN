import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { Navigation } from "@/components/layout/Navigation";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: {
    default: "TUAN — Token Unlock Analysis Network",
    template: "%s · TUAN",
  },
  description:
    "AI-powered token unlock intelligence predicting supply pressure before the market reacts. Powered by GenLayer decentralized AI consensus.",
  keywords: [
    "token unlock",
    "tokenomics",
    "AI analysis",
    "supply pressure",
    "GenLayer",
    "Web3",
    "DeFi",
    "crypto",
    "vesting",
  ],
  authors: [{ name: "TUAN" }],
  creator: "TUAN",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://tuan.finance"
  ),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "TUAN",
    title: "TUAN — Token Unlock Analysis Network",
    description:
      "AI-powered token unlock intelligence predicting supply pressure before the market reacts.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TUAN — Token Unlock Analysis Network",
    description:
      "AI-powered token unlock intelligence predicting supply pressure before the market reacts.",
    creator: "@tuanfinance",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Preconnect to Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Sora:wght@300;400;500;600;700;800&family=JetBrains+Mono:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="bg-background text-text-primary antialiased flex flex-col min-h-screen"
        style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
      >
        <Providers>
          <Navigation />
          <main className="flex-1 pt-16">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
