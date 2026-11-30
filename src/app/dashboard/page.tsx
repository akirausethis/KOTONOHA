"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Flame,
  GraduationCap,
  Repeat,
  Sparkles,
  Target,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";

interface TodayData {
  profile: {
    display_name: string;
    current_jlpt_target: string;
    daily_goal_xp: number;
  } | null;
  xp: {
    totalXp: number;
    rank: { level: number; title: string; minXp: number; nextLevelXp: number | null };
  };
  streak: { current_streak: number; longest_streak: number } | null;
  dueCardsCount: number;
  weakCards: Array<{ id: number; item_type: string; item_id: number; lapses: number }>;
  todayActivity: { xp_earned: number; reviews_completed: number; lessons_completed: number };
  missions: Array<{
    id: number;
    current_progress: number;
    is_completed: boolean;
    mission: { title_id: string; target_count: number; xp_reward: number };
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<TodayData | null>(null);
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/learning/today")
      .then(async (r) => {
        if (r.status === 401) {
          setUnauth(true);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d && !d.error) setData(d);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Beranda Belajar KOTONOHA"
      subtitle="Fokus pada apa yang perlu Anda ulang dan pelajari hari ini."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#E2D7C5]/50" />
          ))}
        </div>
      ) : unauth ? (
        <div className="space-y-6">
          <div className="bg-seigaiha-indigo relative overflow-hidden rounded-3xl p-7 text-[#FFFCF6] shadow-xl sm:p-9">
            <span
              aria-hidden="true"
              className="font-jp-serif pointer-events-none absolute -right-4 -bottom-6 text-9xl font-bold text-white/5 select-none"
            >
              言葉
            </span>
            <p className="text-xs font-bold uppercase tracking-widest text-[#F0A854]">
              Mode Tamu · Selamat Datang
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Masuk untuk Menyimpan Progres FSRS-5, Streak & XP
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#D7D0C4]">
              Anda tetap bebas menjelajahi modul Hiragana, Katakana, 13.108 Kanji, 216.173 Kosakata JMdict, dan Mode Kuis tak terbatas. Daftar atau masuk untuk mengaktifkan jadwal memori FSRS-5 pribadi.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/auth"
                className="rounded-xl bg-gradient-to-r from-[#E03E2D] to-[#C43324] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#E03E2D]/30 transition hover:brightness-110"
              >
                Masuk / Daftar Sekarang
              </Link>
              <Link
                href="/kana/hiragana"
                className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Mulai Hiragana
              </Link>
              <Link
                href="/quiz"
                className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Coba Kuis Adaptif
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { href: "/kanji", jp: "漢字", title: "Pustaka 13.108 Kanji", desc: "Cari kanji dengan urutan goresan KanjiVG & romaji." },
              { href: "/vocabulary", jp: "語彙", title: "Kamus 216.173 Kata", desc: "Pencarian cepat JMdict lengkap dengan romaji & audio." },
              { href: "/reading", jp: "読解", title: "Latihan Membaca", desc: "Toggle Furigana & Romaji interaktif + kuis pemahaman." },
            ].map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="washi-card group relative overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-[#E03E2D] hover:shadow-md"
              >
                <span className="font-jp-serif text-3xl font-bold text-[#E03E2D]/20 group-hover:text-[#E03E2D]/40">
                  {c.jp}
                </span>
                <h3 className="mt-2 text-base font-bold text-[#1C1917] group-hover:text-[#E03E2D]">
                  {c.title}
                </h3>
                <p className="mt-1 text-xs text-[#5C554C]">{c.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Kyoto Dawn Hero Banner */}
          <div className="bg-seigaiha-indigo relative overflow-hidden rounded-3xl p-6 text-[#FFFCF6] shadow-lg sm:p-8">
            <span
              aria-hidden="true"
              className="font-jp-serif pointer-events-none absolute -right-2 -bottom-6 text-9xl font-bold text-white/5 select-none"
            >
              精進
            </span>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-jp text-xs font-semibold tracking-widest text-[#F0A854]">
                  ようこそ · SELAMAT DATANG KEMBALI
                </p>
                <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                  {data.profile?.display_name || "Pembelajar Kotonoha"}
                </h2>
                <p className="mt-1 text-sm text-[#D7D0C4]">
                  Target: <strong className="text-white">JLPT {data.profile?.current_jlpt_target ?? "N5"}</strong> · Peringkat Lv.{data.xp.rank.level} ({data.xp.rank.title})
                </p>
              </div>
              <Link
                href="/review"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E03E2D] to-[#C43324] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#E03E2D]/30 transition hover:brightness-110"
              >
                <Repeat className="h-4 w-4" />
                {data.dueCardsCount > 0
                  ? `Ulas ${data.dueCardsCount} Kartu Jatuh Tempo`
                  : "Mulai Latihan Hari Ini"}
              </Link>
            </div>
          </div>

          {/* Top Metrics with Vibrant Top Accent Strips */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="washi-card relative overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="absolute top-0 right-0 left-0 h-1 bg-[#E03E2D]" />
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C554C]">
                <span>Kartu Jatuh Tempo</span>
                <Repeat className="h-4 w-4 text-[#E03E2D]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#1C1917]">
                {data.dueCardsCount}
              </p>
              <Link
                href="/review"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#E03E2D] hover:underline"
              >
                Mulai ulasan FSRS <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="washi-card relative overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="absolute top-0 right-0 left-0 h-1 bg-[#D99B26]" />
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C554C]">
                <span>Streak Harian</span>
                <Flame className="h-4 w-4 text-[#D99B26]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#1C1917]">
                {data.streak?.current_streak ?? 0} hari
              </p>
              <p className="mt-2 text-xs text-[#5C554C]">
                Rekor terpanjang: {data.streak?.longest_streak ?? 0} hari
              </p>
            </div>

            <div className="washi-card relative overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="absolute top-0 right-0 left-0 h-1 bg-[#1F7A5A]" />
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C554C]">
                <span>Total XP</span>
                <Sparkles className="h-4 w-4 text-[#1F7A5A]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#1C1917]">
                {data.xp.totalXp.toLocaleString("id-ID")}
              </p>
              <p className="mt-2 text-xs text-[#1F7A5A] font-semibold">
                Lv.{data.xp.rank.level} · {data.xp.rank.title}
              </p>
            </div>

            <div className="washi-card relative overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="absolute top-0 right-0 left-0 h-1 bg-[#1B2636]" />
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C554C]">
                <span>Target Hari Ini</span>
                <Target className="h-4 w-4 text-[#1B2636]" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[#1C1917]">
                {data.todayActivity.xp_earned}/{data.profile?.daily_goal_xp ?? 50}
              </p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#EBE2D0]">
                <div
                  className="h-full rounded-full bg-[#1F7A5A]"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (data.todayActivity.xp_earned /
                          Math.max(1, data.profile?.daily_goal_xp ?? 50)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Priority Actions & Missions */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="washi-card space-y-4 rounded-2xl p-6 lg:col-span-7">
              <h2 className="text-lg font-bold text-[#1C1917]">
                Prioritas Belajar Berikutnya
              </h2>
              <div className="space-y-3">
                <Link
                  href="/quiz"
                  className="flex items-center justify-between rounded-xl border border-[#E2D7C5] bg-[#FBF7EE] p-4 transition hover:border-[#E03E2D]"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1C1917]">
                      Kuis Adaptif Tak Terbatas (Kanji, Kata, Tata Bahasa)
                    </p>
                    <p className="text-xs text-[#5C554C]">
                      Soal selalu digenerate baru dari kamus agar tidak repetitif
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#E03E2D]" />
                </Link>

                {data.weakCards.length > 0 && (
                  <Link
                    href="/analytics"
                    className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50/70 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#1C1917]">
                        {data.weakCards.length} item sering terlupa (lapses)
                      </p>
                      <p className="text-xs text-[#5C554C]">
                        Lihat analisis kelemahan untuk latihan terarah
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-amber-800" />
                  </Link>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    href="/kana/hiragana"
                    className="flex items-center gap-3 rounded-xl border border-[#E2D7C5] bg-white p-3.5 transition hover:border-[#E03E2D]"
                  >
                    <BookOpen className="h-5 w-5 text-[#E03E2D]" />
                    <div>
                      <p className="text-sm font-semibold">Latihan Kana</p>
                      <p className="text-xs text-[#5C554C]">Hiragana & Katakana</p>
                    </div>
                  </Link>
                  <Link
                    href="/jlpt"
                    className="flex items-center gap-3 rounded-xl border border-[#E2D7C5] bg-white p-3.5 transition hover:border-[#1F7A5A]"
                  >
                    <GraduationCap className="h-5 w-5 text-[#1F7A5A]" />
                    <div>
                      <p className="text-sm font-semibold">
                        Jalur {data.profile?.current_jlpt_target ?? "N5"}
                      </p>
                      <p className="text-xs text-[#5C554C]">Kanji, Kata, Tata Bahasa</p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>

            <div className="washi-card rounded-2xl p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1C1917]">Misi Harian</h2>
                <Link
                  href="/missions"
                  className="text-xs font-bold text-[#E03E2D] hover:underline"
                >
                  Semua misi →
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {data.missions.length === 0 ? (
                  <p className="text-xs text-[#5C554C]">
                    Mulai 1 sesi ulasan atau kuis untuk mengaktifkan misi hari ini.
                  </p>
                ) : (
                  data.missions.slice(0, 4).map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-[#E2D7C5] bg-[#FBF7EE] p-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{m.mission?.title_id}</span>
                        <span className="text-[#1F7A5A]">
                          {m.current_progress}/{m.mission?.target_count}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EBE2D0]">
                        <div
                          className="h-full bg-[#1F7A5A]"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (m.current_progress /
                                  Math.max(1, m.mission?.target_count ?? 1)) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
