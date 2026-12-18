import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted so the build does not depend on Google's extensionless /l/font URLs,
// which Turbopack on Next 15 cannot resolve.
const display = localFont({
  src: "../fonts/syne-latin.woff2",
  variable: "--font-display",
  weight: "600 800",
  display: "swap",
});

const body = localFont({
  src: "../fonts/dm-sans-latin.woff2",
  variable: "--font-body",
  weight: "400 700",
  display: "swap",
});

const mono = localFont({
  src: "../fonts/jetbrains-mono-latin.woff2",
  variable: "--font-mono",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RapGenius Studio — Rap Coach & Performance Lab",
  description:
    "Upload beats, write bars, map breaths, and record takes. Local-first rap coaching grounded in real audio analysis.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RapGenius Studio",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0d10",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${display.variable} ${body.variable} ${mono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
