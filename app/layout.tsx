import type { Metadata } from "next";
import { fontDisplay, fontBody, fontMono } from "@/lib/fonts";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CompareProvider } from "@/components/compare-provider";
import { CompareBar } from "@/components/compare-bar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Khao Hatke — Find food. Compare deals. Eat better.",
  description:
    "Discover cafes and restaurants, compare prices and offers, and find the best place to eat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontDisplay.variable} ${fontBody.variable} ${fontMono.variable}`}>
      <body className="flex min-h-screen flex-col">
        <CompareProvider>
          <Navbar />
          <main className="flex-1 pb-20">{children}</main>
          <Footer />
          <CompareBar />
        </CompareProvider>
      </body>
    </html>
  );
}
