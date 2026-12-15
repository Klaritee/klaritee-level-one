import { ClerkProvider } from "@clerk/nextjs";
import localFont from "next/font/local";
import type { Metadata } from "next";

import { isClerkConfigured } from "@/lib/auth/mode";
import "./globals.css";

// Self-hosted from app/fonts, so neither the build nor a visitor's browser
// contacts Google. Exposed as a custom property to match how this project
// already declares typography in globals.css.
const instrumentSans = localFont({
  src: [
    { path: "./fonts/instrument-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/instrument-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  variable: "--focus-terms-font",
});

export const metadata: Metadata = {
  title: "Klaritee Focus",
  description: "Deterministic Intelligence. Klaritee Focus.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full antialiased ${instrumentSans.variable}`}>
      <body className="min-h-full bg-background text-foreground">
        {isClerkConfigured() ? <ClerkProvider>{children}</ClerkProvider> : children}
      </body>
    </html>
  );
}
