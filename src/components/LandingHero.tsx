"use client";

import Link from "next/link";
import { ArrowRight, Mic, PenTool, Repeat, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { JapaneseAudioButton } from "./JapaneseAudioButton";
import { HankoSeal } from "./JapaneseMotifs";

interface HeroSpecimen {
  key: "kana" | "kanji" | "vocab" | "grammar";
  tabLabel: string;
  badge: string;
  badgeTone: string;
  mainJp: string;
  furigana: string;
  romaji: string;
  meaningId: string;
  detailTag: string;
  exampleJp: string;
  exampleId: string;
  audioText: string;
  href: string;
}

const HERO_SPECIMENS: HeroSpecimen[] = [
  {
    key: "kana",
    tabLabel: "あ Kana",
    badge: "DASAR · HIRAGANA",
    badgeTone: "bg-[#E03E2D] text-white",
    mainJp: "あいうえお",
    furigana: "aiueo",
    romaji: "a · i · u · e · o",
    meaningId: "5 vokal dasar bahasa Jepang",
    detailTag: "46 Huruf Dasar + Dakuten + Yōon",
    exampleJp: "あさ (asa) — pagi · いえ (ie) — rumah",
    exampleId: "Dilengkapi latihan menulis goresan & pasangan mirip Katakana.",
    audioText: "あいうえお",
    href: "/kana/hiragana",
  },
  {
    key: "kanji",
    tabLabel: "猫 Kanji",
    badge: "KANJIDIC2 · JLPT N3",
    badgeTone: "bg-[#E2A428] text-[#141416]",
    mainJp: "猫",
    furigana: "ねこ",
    romaji: "neko (Kun) · byō (On)",
    meaningId: "Makna: kucing",
    detailTag: "11 Goresan KanjiVG · Radikal 犭",
    exampleJp: "子猫 (こねこ / koneko) — anak kucing",
    exampleId: "Pelajari kanji lewat kosakata kontekstual & animasi goresan.",
    audioText: "ねこ",
    href: "/kanji/%E7%8C%AB",
  },
  {
    key: "vocab",
    tabLabel: "食べる Kata",
    badge: "JMDICT · JLPT N5",
    badgeTone: "bg-[#1F7A5A] text-white",
    mainJp: "食べる",
    furigana: "たべる",
    romaji: "taberu · Aksen [2]",
    meaningId: "Makna: makan",
    detailTag: "Verba Ichidan · Kata Umum",
    exampleJp: "朝ご飯を食べます。(あさごはんをたべます)",
    exampleId: "Saya makan sarapan pagi. (Tersedia 216.173 entri JMdict)",
    audioText: "たべる",
    href: "/vocabulary",
  },
  {
    key: "grammar",
    tabLabel: "〜ている Pola",
    badge: "TATA BAHASA · N5",
    badgeTone: "bg-[#141416] text-[#E2A428]",
    mainJp: "〜ている",
    furigana: "Bentuk-て + いる",
    romaji: "te-iru / te-imasu",
    meaningId: "Makna: sedang melakukan / kondisi berlangsung",
    detailTag: "Kurikulum Terkurasi Bahasa Indonesia",
    exampleJp: "今、日本語を勉強しています。",
    exampleId: "Sekarang saya sedang belajar bahasa Jepang.",
    audioText: "いま、にほんごをべんきょうしています。",
    href: "/grammar",
  },
];

export function LandingHero() {
  const [activeKey, setActiveKey] = useState<HeroSpecimen["key"]>("vocab");
  const active =
    HERO_SPECIMENS.find((s) => s.key === activeKey) ?? HERO_SPECIMENS[2];

  return (
    <section className="relative w-full overflow-hidden border-b-2 border-[#141416] bg-[#FAF6EE]">
      {/* Asymmetric Neo-Tokyo Angled Dark Backdrop behind right showcase */}
      <div
        aria-hidden="true"
        className="bg-sumi-stripe pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] lg:block"
        style={{ clipPath: "polygon(10% 0, 100% 0, 100% 100%, 0% 100%)" }}
      />
      {/* Vermilion Kinetic Slash Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-[43.2%] hidden w-5 bg-[#E03E2D] lg:block"
        style={{ transform: "skewX(-6.5deg)" }}
      />

      {/* Atmospheric Rising Sun & Fuji Silhouette inside right backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 500 500"
        className="pointer-events-none absolute right-6 bottom-0 hidden h-[420px] w-[420px] opacity-25 lg:block"
        fill="none"
      >
        <circle cx="320" cy="175" r="105" fill="#E03E2D" />
        <path
          d="M40 470C145 410 218 310 264 215C275 196 315 196 326 215C372 310 445 410 540 470H40Z"
          fill="#FFFFFF"
          fillOpacity="0.16"
        />
        <path
          d="M264 215C275 196 315 196 326 215L348 252L326 242L308 258L295 242L277 258L260 242L242 252L264 215Z"
          fill="#FAF6EE"
          fillOpacity="0.6"
        />
      </svg>

      <div className="relative z-10 grid w-full items-center gap-10 px-5 py-10 sm:px-10 lg:grid-cols-12 lg:gap-8 lg:py-16">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-7 lg:pr-8">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#141416] bg-[#E2A428] px-3.5 py-1 text-xs font-black text-[#141416] shadow-[3px_3px_0_#141416]">
            <ShieldCheck className="h-3.5 w-3.5" />
            216.173 JMDICT · 13.108 KANJIDIC2 · FSRS-5
          </div>

          <h1 className="max-w-2xl text-4xl font-black tracking-tight text-[#141416] sm:text-5xl xl:text-[56px] xl:leading-[1.08]">
            Mulai dari huruf{" "}
            <span className="font-jp-serif inline-flex h-12 w-12 translate-y-1 items-center justify-center rounded-xl border-2 border-[#141416] bg-[#E03E2D] text-white shadow-[3px_3px_0_#141416] sm:h-14 sm:w-14">
              あ
            </span>{" "}
            pertamamu. Kuasai{" "}
            <span className="underline decoration-[#E03E2D] decoration-4 underline-offset-4">
              Bahasa Jepang
            </span>
            .
          </h1>

          <p className="max-w-xl text-base font-medium leading-relaxed text-[#555049] sm:text-lg">
            Platform pembelajaran berbahasa Indonesia dengan kamus penuh nyata,
            penjadwalan <strong className="text-[#141416]">FSRS-5</strong>, cek
            pelafalan mikrofon oleh AI, animasi goresan KanjiVG, dan persiapan{" "}
            <strong className="text-[#141416]">JLPT N5–N1</strong>.
          </p>

          <div className="flex flex-wrap gap-3.5">
            <Link
              href="/kana/hiragana"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141416] bg-[#E03E2D] px-6 py-3.5 text-sm font-black text-white shadow-[4px_4px_0_#141416] transition hover:-translate-y-0.5"
            >
              Mulai dari Hiragana
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/quiz"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141416] bg-[#141416] px-6 py-3.5 text-sm font-black text-white shadow-[4px_4px_0_#E2A428] transition hover:-translate-y-0.5"
            >
              <Sparkles className="h-4 w-4 text-[#E2A428]" />
              Coba Kuis Adaptif
            </Link>
            <Link
              href="/assessment"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141416] bg-white px-6 py-3.5 text-sm font-bold text-[#141416] shadow-[4px_4px_0_#141416] transition hover:-translate-y-0.5"
            >
              Tes Level Awal
            </Link>
          </div>

          {/* Interactive Feature Strip & Progression Path */}
          <div className="grid max-w-xl grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border-2 border-[#141416] bg-white p-3 shadow-[3px_3px_0_#141416]">
              <Repeat className="h-4 w-4 text-[#E03E2D]" />
              <p className="mt-1.5 text-xs font-black text-[#141416]">FSRS-5 Adaptif</p>
              <p className="text-[11px] text-[#555049]">Ulasan tepat waktu</p>
            </div>
            <div className="rounded-xl border-2 border-[#141416] bg-white p-3 shadow-[3px_3px_0_#141416]">
              <Mic className="h-4 w-4 text-[#1F7A5A]" />
              <p className="mt-1.5 text-xs font-black text-[#141416]">AI Cek Suara</p>
              <p className="text-[11px] text-[#555049]">Nilai pelafalan mic</p>
            </div>
            <div className="rounded-xl border-2 border-[#141416] bg-white p-3 shadow-[3px_3px_0_#141416]">
              <PenTool className="h-4 w-4 text-[#E2A428]" />
              <p className="mt-1.5 text-xs font-black text-[#141416]">6.416 KanjiVG</p>
              <p className="text-[11px] text-[#555049]">Urutan goresan vektor</p>
            </div>
          </div>
        </div>

        {/* Right Column — Interactive Neo-Japanese Specimen Deck */}
        <div className="relative lg:col-span-5">
          {/* Mobile dark backing wrapper so it also pops cleanly on small screens */}
          <div className="bg-sumi-stripe relative rounded-3xl border-2 border-[#141416] p-5 shadow-[6px_6px_0_#E03E2D] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            {/* Switcher Pills */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {HERO_SPECIMENS.map((sp) => (
                <button
                  key={sp.key}
                  type="button"
                  onClick={() => setActiveKey(sp.key)}
                  className={`font-jp rounded-xl border-2 border-[#141416] px-3 py-1.5 text-xs font-black transition ${
                    activeKey === sp.key
                      ? "bg-[#E2A428] text-[#141416] shadow-[2px_2px_0_#E03E2D]"
                      : "bg-[#222227] text-white/80 hover:text-white"
                  }`}
                >
                  {sp.tabLabel}
                </button>
              ))}
            </div>

            {/* Layered Depth Card Behind Active Specimen */}
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-2xl border-2 border-[#141416] bg-[#E03E2D]"
              />

              <div className="pop-card relative rounded-2xl p-6">
                <div className="flex items-center justify-between border-b-2 border-[#141416] pb-3 text-xs">
                  <span className={`rounded px-2.5 py-0.5 font-black ${active.badgeTone}`}>
                    {active.badge}
                  </span>
                  <JapaneseAudioButton text={active.audioText} compact label="Dengar" />
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border-2 border-[#141416] bg-[#FAF6EE] p-5">
                  <div className="min-w-0">
                    <p className="font-jp-serif truncate text-4xl font-black text-[#141416] sm:text-5xl">
                      {active.mainJp !== active.furigana ? (
                        <ruby>
                          {active.mainJp}
                          <rt className="font-jp text-xs font-bold text-[#E03E2D]">
                            {active.furigana}
                          </rt>
                        </ruby>
                      ) : (
                        active.mainJp
                      )}
                    </p>
                    <p className="mt-2 text-sm font-bold text-[#555049]">
                      {active.romaji}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="font-jp-serif writing-vertical-rl text-[11px] font-bold tracking-widest text-[#555049]"
                    >
                      言葉の道
                    </span>
                    <HankoSeal text="学ぶ" size="lg" />
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-black text-[#141416]">{active.meaningId}</p>
                    <span className="text-[11px] font-bold text-[#555049]">
                      {active.detailTag}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#141416]/25 bg-[#FAF6EE] p-3 text-xs">
                    <p className="font-jp font-bold text-[#141416]">{active.exampleJp}</p>
                    <p className="mt-0.5 font-medium text-[#555049]">{active.exampleId}</p>
                  </div>
                  <div className="flex justify-end pt-1">
                    <Link
                      href={active.href}
                      className="inline-flex items-center gap-1 text-xs font-black text-[#E03E2D] hover:underline"
                    >
                      Buka modul ini <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
