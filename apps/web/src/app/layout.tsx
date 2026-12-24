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
  title: "EduX — Interactive AI Learning for Kids",
  description:
    "Visual Mathematics & Science courses, interactive 2D/3D discovery labs, and a friendly bilingual AI teacher in English and Malayalam.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#035D44",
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
