import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Malayalam, Plus_Jakarta_Sans } from "next/font/google";
import "katex/dist/katex.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { AppShell } from "@/components/layout/AppShell";
import { CustomScrollbar } from "@/components/ui/CustomScrollbar";

const geistSans = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-geist-sans",
  display: "swap",
});

const jakartaDisplay = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-geist-mono",
  display: "swap",
});

const notoMalayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-malayalam",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://edux-web.vercel.app"),
  title: {
    default: "EduX — Interactive AI Learning for Kids",
    template: "%s · EduX",
  },
  description:
    "Visual Mathematics & Science courses, interactive 2D/3D discovery labs, and a friendly bilingual AI teacher in English and Malayalam.",
  applicationName: "EduX",
  keywords: [
    "EduX",
    "AI learning for kids",
    "CBSE",
    "Kerala SCERT",
    "Malayalam",
    "interactive math",
    "interactive science",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "EduX",
    title: "EduX — Make learning feel like magic",
    description:
      "Visual Mathematics & Science courses, interactive 2D/3D discovery labs, and a friendly bilingual AI teacher in English and Malayalam.",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "EduX — Interactive AI Learning for Kids (CBSE & Kerala SCERT)",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EduX — Make learning feel like magic",
    description:
      "Visual Mathematics & Science courses, interactive 2D/3D discovery labs, and a friendly bilingual AI teacher in English and Malayalam.",
    images: ["/twitter-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#1f4332",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${jakartaDisplay.variable} ${geistMono.variable} ${notoMalayalam.variable}`}
    >
      <body className="min-h-screen bg-[#F7F6F2] font-sans text-[#1B1A18] antialiased selection:bg-[#035D44] selection:text-white">
        <Providers>
          <CustomScrollbar />
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
