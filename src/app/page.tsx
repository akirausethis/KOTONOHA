import Link from "next/link";
import {
  BookOpen,
  Compass,
  Languages,
  PenTool,
  Repeat,
  Sparkles,
} from "lucide-react";
import { HankoSeal } from "@/components/JapaneseMotifs";
import { LandingHero } from "@/components/LandingHero";
import { getDictionaryCoverageStats } from "@/lib/data/dictionary";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  let stats = {
    kanjiCount: 0,
    vocabularyCount: 0,
    kanaCount: 0,
    grammarCount: 0,
    sentenceCount: 0,
    strokeAssetCount: 0,
  };
  let dbReady = false;

  try {
    stats = await getDictionaryCoverageStats();
    dbReady = stats.kanjiCount > 0 || stats.vocabularyCount > 0;
  } catch {
    dbReady = false;
  }

  return (
    <div className="bg-washi-canvas min-h-screen w-full text-[#141416]">
      {/* ZZZ-Inspired Crisp Dark Top Navigation Bar (Full-Bleed) */}
      <header className="sticky top-0 z-30 w-full border-b-2 border-[#141416] bg-[#141416] text-white">
        <div className="flex w-full items-center justify-between px-6 py-4 sm:px-10">
          <Link href="/" className="flex items-center gap-3">
            <HankoSeal text="言葉" size="md" />
            <div>
              <span className="text-base font-black tracking-widest text-white">
                KOTONOHA
              </span>
              <span className="ml-2 hidden rounded bg-[#E2A428] px-1.5 py-0.5 text-[10px] font-black text-[#141416] sm:inline-block">
                JLPT N5–N1
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 text-xs font-bold sm:gap-3 sm:text-sm">
            <Link
              href="/kanji"
              className="hidden rounded-full px-3.5 py-1.5 text-white/80 transition hover:bg-white/10 hover:text-white md:inline-block"
            >
              Pustaka Kanji
            </Link>
            <Link
              href="/vocabulary"
              className="hidden rounded-full px-3.5 py-1.5 text-white/80 transition hover:bg-white/10 hover:text-white md:inline-block"
            >
              Kamus JMdict
            </Link>
            <Link
              href="/quiz"
              className="hidden rounded-full px-3.5 py-1.5 text-white/80 transition hover:bg-white/10 hover:text-white sm:inline-block"
            >
              Mode Kuis
            </Link>
            <Link
              href="/auth"
              className="rounded-full border border-white/25 px-4 py-1.5 text-white transition hover:border-white"
            >
              Masuk
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full bg-[#E2A428] px-4 py-1.5 font-black text-[#141416] shadow-[2px_2px_0_#E03E2D] transition hover:brightness-105"
            >
              Mulai Belajar
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="w-full">
        {/* Upgraded Interactive Neo-Japanese Hero */}
        <LandingHero />

        {/* Full-Bleed ZZZ-Style Slanted Section 01: Verified Database */}
        <section className="bg-sumi-stripe w-full border-b-2 border-[#141416] text-white">
          <div className="grid w-full items-stretch lg:grid-cols-12">
            <div className="slant-badge-left flex flex-col justify-center bg-[#E03E2D] px-6 py-8 text-white lg:col-span-3 lg:px-8">
              <p className="text-xs font-black uppercase tracking-widest text-white/85">
                Database Terverifikasi
              </p>
              <p className="mt-1 text-5xl font-black leading-none">01</p>
              <p className="mt-2 text-xs font-bold text-white/90">
                100% Data Kamus Nyata
              </p>
            </div>

            <div className="px-5 py-8 sm:px-8 lg:col-span-9">
              {dbReady ? (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    { label: "Karakter Kana", value: stats.kanaCount },
                    { label: "Kanji KANJIDIC2", value: stats.kanjiCount },
                    { label: "Goresan KanjiVG", value: stats.strokeAssetCount },
                    { label: "Kosakata JMdict", value: stats.vocabularyCount },
                    { label: "Tata Bahasa", value: stats.grammarCount },
                    { label: "Kalimat Tatoeba", value: stats.sentenceCount },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border-2 border-white/20 bg-white/5 p-4 transition hover:border-[#E2A428]"
                    >
                      <p className="text-2xl font-black text-[#E2A428]">
                        {m.value.toLocaleString("id-ID")}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-white/80">
                        {m.label}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-amber-300/40 bg-amber-950/50 p-4 text-sm text-amber-100">
                  Database kamus belum terisi.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Full-Bleed Section 02: Core Learning Pillars */}
        <section className="w-full px-5 py-12 sm:px-10 lg:py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="rounded-xl border-2 border-[#141416] bg-[#141416] px-3.5 py-2 text-2xl font-black text-[#E2A428] shadow-[3px_3px_0_#E03E2D]">
                02
              </span>
              <div>
                <h2 className="text-2xl font-black tracking-tight text-[#141416] sm:text-3xl">
                  Pilar Kurikulum KOTONOHA
                </h2>
                <p className="text-sm font-medium text-[#555049]">
                  Dari huruf あ pertamamu hingga persiapan ujian JLPT N5–N1.
                </p>
              </div>
            </div>
            <Link
              href="/sources"
              className="rounded-xl border-2 border-[#141416] bg-white px-4 py-2 text-xs font-black text-[#141416] shadow-[3px_3px_0_#141416] transition hover:bg-[#E2A428]"
            >
              Sumber Data & Lisensi →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                href: "/kana/hiragana",
                icon: Compass,
                jpTag: "仮名",
                accent: "bg-[#E03E2D] text-white",
                title: "Hiragana & Katakana",
                desc: "46 huruf dasar, dakuten, handakuten, yōon, sokuon, dan latihan huruf mirip シ vs ツ & ソ vs ン.",
              },
              {
                href: "/kanji",
                icon: Languages,
                jpTag: "漢字",
                accent: "bg-[#141416] text-[#E2A428]",
                title: "Pustaka 13.108 Kanji",
                desc: "Onyomi, kunyomi, romaji, radikal, dan kosakata kontekstual langsung dari KANJIDIC2.",
              },
              {
                href: "/writing",
                icon: PenTool,
                jpTag: "書道",
                accent: "bg-[#1F7A5A] text-white",
                title: "Studio Menulis KanjiVG",
                desc: "Animasi urutan goresan vektor & kanvas gambar interaktif yang acak setiap hari.",
              },
              {
                href: "/vocabulary",
                icon: BookOpen,
                jpTag: "語彙",
                accent: "bg-[#E2A428] text-[#141416]",
                title: "Kamus 216.173 Kosakata",
                desc: "Multi-makna JMdict lengkap dengan romaji, aksen nada Kanjium, dan kalimat Tatoeba.",
              },
              {
                href: "/reading",
                icon: Sparkles,
                jpTag: "音読",
                accent: "bg-[#E03E2D] text-white",
                title: "Membaca & Cek Pelafalan AI",
                desc: "Bacaan acak setiap sesi dengan Furigana, Romaji, dan mikrofon uji pelafalan yang dinilai AI.",
              },
              {
                href: "/review",
                icon: Repeat,
                jpTag: "復習",
                accent: "bg-[#141416] text-white",
                title: "Spaced Repetition FSRS-5",
                desc: "Penjadwalan memori adaptif + kuis tak terbatas yang selalu menghasilkan soal baru.",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className="pop-card group relative overflow-hidden rounded-2xl p-6 transition hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#141416] ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-jp-serif text-2xl font-black text-[#141416]/15 transition group-hover:text-[#E03E2D]/40">
                      {card.jpTag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-black text-[#141416] group-hover:text-[#E03E2D]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#555049]">
                    {card.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="w-full border-t-2 border-[#141416] bg-[#141416] px-5 py-8 text-xs text-white/75 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HankoSeal text="言" size="sm" />
            <p>
              KOTONOHA — Menggunakan data EDRDG (JMdict, KANJIDIC2, KRADFILE), KanjiVG, Tatoeba, dan Kanjium sesuai lisensi CC BY-SA & CC BY.
            </p>
          </div>
          <div className="flex gap-4 font-bold text-white">
            <Link href="/sources" className="hover:text-[#E2A428]">
              Sumber Data & Atribusi
            </Link>
            <Link href="/auth" className="hover:text-[#E2A428]">
              Masuk / Daftar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
