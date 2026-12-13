import type { Metadata } from "next";
import { fontDisplay, fontBody, fontMono } from "@/lib/fonts";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CompareProvider } from "@/components/compare-provider";
import { FavoritesProvider } from "@/components/favorites-provider";
import { CompareBar, CompareBottomSpacer } from "@/components/compare-bar";
import { MobileNav } from "@/components/mobile-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Khao Hatke — Find food. Compare deals. Eat better.",
  description:
    "Discover cafes and restaurants, compare prices and offers, and find the best place to eat.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "192x192" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontDisplay.variable} ${fontBody.variable} ${fontMono.variable}`}>
      <body className="flex min-h-screen flex-col bg-paper text-ink">
        <CompareProvider>
          <FavoritesProvider>
            <Navbar />
            <main className="flex-1 pb-12 md:pb-16">{children}</main>
            <div className="pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-0">
              <Footer />
              <CompareBottomSpacer />
            </div>
            <CompareBar />
            <MobileNav />
          </FavoritesProvider>
        </CompareProvider>
      </body>
    </html>
  );
}
