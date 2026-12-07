import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { brand, siteUrl } from "@/data/site";
import "./globals.css";

// Unisonex brand fonts: Inter for body, buttons and forms; Plus Jakarta Sans for headings.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${brand.name} | ${brand.slogan}`,
    template: `%s · ${brand.name}`,
  },
  description:
    "Unisonex invests your money in vetted businesses in other countries. When they pay profit, we keep a small share of it and pay the rest to you. No profit, no fee.",
  applicationName: brand.name,
  openGraph: {
    siteName: brand.name,
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0b1f3a",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        {/* Each route group brings its own frame: (site) the public header and footer, (app) the investor app shell. */}
        {children}
      </body>
    </html>
  );
}
