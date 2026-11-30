"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Compass,
  FileText,
  Flame,
  GraduationCap,
  Headphones,
  Home,
  Languages,
  Layers,
  Menu,
  PenTool,
  Repeat,
  Settings,
  Sparkles,
  Target,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { HankoSeal } from "./JapaneseMotifs";

const NAV_GROUPS = [
  {
    label: "Belajar Utama",
    items: [
      { href: "/dashboard", label: "Beranda", icon: Home },
      { href: "/review", label: "Ulasan FSRS", icon: Repeat },
      { href: "/flashcards", label: "Flashcard", icon: Layers },
      { href: "/jlpt", label: "Jalur JLPT N5–N1", icon: GraduationCap },
      { href: "/quiz", label: "Mode Kuis", icon: Sparkles },
    ],
  },
  {
    label: "Kana & Kamus",
    items: [
      { href: "/kana/hiragana", label: "Hiragana", icon: Compass },
      { href: "/kana/katakana", label: "Katakana", icon: Compass },
      { href: "/kanji", label: "Pustaka Kanji", icon: Languages },
      { href: "/vocabulary", label: "Kamus Kosakata", icon: BookOpen },
      { href: "/grammar", label: "Tata Bahasa", icon: FileText },
    ],
  },
  {
    label: "Latihan Keterampilan",
    items: [
      { href: "/writing", label: "Latihan Menulis", icon: PenTool },
      { href: "/reading", label: "Latihan Membaca", icon: FileText },
      { href: "/listening", label: "Latihan Menyimak", icon: Headphones },
      { href: "/jlpt/mock", label: "Simulasi JLPT", icon: Target },
    ],
  },
  {
    label: "Progres & Komunitas",
    items: [
      { href: "/missions", label: "Misi Harian", icon: Flame },
      { href: "/achievements", label: "Pencapaian", icon: Award },
      { href: "/analytics", label: "Analitik Belajar", icon: BarChart3 },
      { href: "/saved", label: "Tersimpan & Dek", icon: Bookmark },
      { href: "/leaderboard", label: "Papan Peringkat", icon: Trophy },
      { href: "/profile", label: "Profil", icon: User },
      { href: "/settings", label: "Pengaturan", icon: Settings },
    ],
  },
];

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex min-h-full flex-col justify-between px-5 py-7 pb-10 text-[#FAF6EE]">
      <div className="space-y-6">
        <Link
          href="/"
          className="flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 transition hover:border-[#E03E2D]"
        >
          <HankoSeal text="言葉" size="md" />
          <div>
            <p className="text-sm font-black tracking-widest text-white">
              KOTONOHA
            </p>
            <p className="font-jp text-[11px] font-semibold text-[#E2A428]">
              言葉 // N5–N1
            </p>
          </div>
        </Link>

        <nav aria-label="Navigasi utama" className="space-y-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/45">
                {group.label}
              </p>
              <ul className="space-y-1.5">
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      item.href !== "/jlpt" &&
                      pathname.startsWith(item.href + "/"));
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                          active
                            ? "bg-[#E03E2D] text-white shadow-[3px_3px_0_#E2A428]"
                            : "text-white/75 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-white" : "text-[#E2A428]"
                          }`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-8 border-t border-white/15 pt-5 text-xs">
        <Link
          href="/sources"
          className="block rounded-xl border border-white/10 px-4 py-2.5 font-semibold text-white/70 transition hover:border-[#E2A428] hover:text-white"
        >
          Sumber Data & Lisensi
        </Link>
      </div>
    </div>
  );

  return (
    <div className="bg-washi-canvas min-h-screen w-full text-[#141416]">
      {/* Mobile Header */}
      <header className="bg-sumi-stripe sticky top-0 z-30 flex w-full items-center justify-between border-b-2 border-[#141416] px-4 py-3 text-white lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <HankoSeal text="言" size="sm" />
          <span className="text-sm font-black tracking-widest">KOTONOHA</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Buka menu navigasi"
          className="rounded-xl border-2 border-white/25 bg-white/10 p-2 text-white"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="bg-sumi-stripe sidebar-scroll relative z-50 w-72 overflow-y-auto border-r-2 border-[#141416]">
            {navContent}
          </aside>
        </div>
      )}

      {/* Full-bleed edge-to-edge layout (no centering gaps!) */}
      <div className="flex min-h-screen w-full">
        {/* Desktop Sidebar flush to left edge */}
        <aside className="bg-sumi-stripe sidebar-scroll hidden w-72 shrink-0 border-r-2 border-[#141416] lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
          {navContent}
        </aside>

        {/* Main Content fills 100% remaining width flush to right */}
        <main id="main-content" className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {(title || subtitle) && (
            <div className="pop-card relative mb-6 flex overflow-hidden rounded-2xl">
              {/* Slanted Neo-Japanese Vermilion Accent Block */}
              <div
                aria-hidden="true"
                className="slant-badge-left hidden w-24 shrink-0 flex-col items-center justify-center bg-[#E03E2D] pr-3 text-white sm:flex"
              >
                <span className="font-jp-serif text-2xl font-black">言</span>
                <span className="text-[10px] font-black tracking-widest uppercase">
                  KOTO
                </span>
              </div>

              <div className="relative flex-1 px-5 py-4 sm:px-6 sm:py-5">
                <span
                  aria-hidden="true"
                  className="font-jp-serif pointer-events-none absolute top-1 right-4 text-6xl font-black text-[#141416]/[0.04] select-none"
                >
                  言葉
                </span>
                {title && (
                  <h1 className="text-2xl font-black tracking-tight text-[#141416] sm:text-3xl">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 text-sm font-medium text-[#555049]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
