import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import { GlassLight } from "@/components/motion/glass-light";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { site } from "@/config/site";
import "./globals.css";

const display = Funnel_Display({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-funnel-display",
});

const text = Funnel_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-funnel-sans",
});

export const metadata: Metadata = {
  title: {
    default: `${site.tagline} | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
};

export const viewport: Viewport = {
  themeColor: "#080b13",
  colorScheme: "dark",
};

/*
 * Runs before first paint on the home page only. When motion is allowed it
 * marks the page so the hero can enter; CSS shows everything anyway after
 * 2.4 seconds if the entrance never starts.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${text.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="relative flex min-h-dvh flex-col font-sans">
        <div
          aria-hidden="true"
          className="backdrop-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[56rem]"
        />
        <a
          href="#main"
          className="sr-only z-50 rounded-control bg-mint px-4 py-3 font-semibold text-on-mint focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
        <GlassLight />
      </body>
    </html>
  );
}
