import type { Metadata } from "next";
import { Noto_Sans_JP, Noto_Serif_JP, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jp",
  display: "swap",
});

const notoSerifJp = Noto_Serif_JP({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-jp-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KOTONOHA — Platform Belajar Bahasa Jepang JLPT N5–N1",
  description:
    "Mulai dari huruf あ pertamamu. Pelajari Hiragana, Katakana, Kanji, Kosakata JMdict, Tata Bahasa, dan persiapan JLPT N5–N1 dengan FSRS-5.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${notoSansJp.variable} ${notoSerifJp.variable}`}
    >
      <body className="antialiased selection:bg-[#C83E2B]/15 selection:text-[#1C1917]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#1C1917] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
