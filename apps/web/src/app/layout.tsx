import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_Malayalam } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { TopNav } from "@/components/layout/TopNav";

const geistSans = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-geist-sans",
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
  title: "EduX — Interactive Visual Learning",
  description:
    "Interactive 2D/3D simulations, Mathematics & Science courses, and on-device bilingual voice teaching for CBSE and Kerala State curricula.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#09090B",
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
      className={`${geistSans.variable} ${geistMono.variable} ${notoMalayalam.variable}`}
    >
      <body className="min-h-screen bg-[#FAFAFA] font-sans text-zinc-950 antialiased selection:bg-zinc-900 selection:text-white">
        <Providers>
          <TopNav />
          <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
