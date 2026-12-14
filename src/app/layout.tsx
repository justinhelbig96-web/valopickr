import type { Metadata, Viewport } from "next";
import { Geist, Bebas_Neue, Rajdhani } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/contexts/LanguageContext";
import PushSetup from "@/components/PushSetup";
import { PresenceTracker } from "@/lib/presence";
import { Analytics } from "@vercel/analytics/next";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const rajdhani = Rajdhani({
  variable: "--font-rajdhani",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ValoPickr — Find your Valorant Teammate",
  description: "Tinder for Valorant. Swipe on players, match by rank & playstyle, and find your perfect duo partner.",
  metadataBase: new URL("https://www.valopickr.com"),
  alternates: { canonical: "/" },
  keywords: ["Valorant duo finder", "Valorant teammate", "Valorant LFG", "duo partner", "ValoPickr"],
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "ValoPickr — Find your Valorant Duo Partner",
    description: "Tinder for Valorant. Swipe on players, match by rank & playstyle, and find your perfect duo partner.",
    url: "https://www.valopickr.com",
    siteName: "ValoPickr",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ValoPickr — Find your Valorant Duo Partner",
    description: "Tinder for Valorant. Swipe on players, match by rank & playstyle, and find your perfect duo partner.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0b0e",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${bebasNeue.variable} ${rajdhani.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <PushSetup />
        <PresenceTracker />
        <LanguageProvider>{children}</LanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}
