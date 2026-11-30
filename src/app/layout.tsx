import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Noto_Sans, Noto_Sans_Mono } from "next/font/google";
import { brand, siteUrl } from "@/data/site";
import "./globals.css";

// Variable weight + width: headlines use a semi-condensed, heavy cut (see .display).
const noto = Noto_Sans({
  variable: "--font-noto",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const notoMono = Noto_Sans_Mono({
  variable: "--font-noto-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${brand.name} — Invest in vetted businesses abroad`,
    template: `%s · ${brand.name}`,
  },
  description:
    "Vestora invests your money in vetted businesses in other countries. When they pay profit, we keep a small share of it and pay the rest to you. No profit, no fee.",
  openGraph: {
    siteName: brand.name,
    type: "website",
    locale: "en_US",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a271d",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The motion-flag script adds `motion` to <html> before first paint, hence
    // suppressHydrationWarning. Without JavaScript nothing is ever hidden.
    <html lang="en" className={`${noto.variable} ${notoMono.variable} antialiased`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <Script id="motion-flag" strategy="beforeInteractive">
          {"document.documentElement.classList.add('motion')"}
        </Script>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-pine-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        {/* Each route group brings its own frame: (site) the public header and footer, (app) the investor app shell. */}
        {children}
      </body>
    </html>
  );
}
