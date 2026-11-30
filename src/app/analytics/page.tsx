"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";

export default function AnalyticsPage() {
  const [data, setData] = useState<{
    quizAttempts: Array<{ id: number; quiz_mode: string; jlpt_level: string; score_pct: number; created_at: string }>;
    activityLogs: Array<{ activity_date: string; xp_earned: number; reviews_completed: number }>;
    srsSummary: Array<{ item_type: string; status: string; lapses: number; reps: number; stability: number }>;
  } | null>(null);
  const [unauth, setUnauth] = useState(false);

  useEffect(() => {
    fetch("/api/learning/progress")
      .then((r) => {
        if (r.status === 401) {
          setUnauth(true);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d && !d.error) setData(d);
      });
  }, []);

  return (
    <AppShell
      title="Analitik Belajar & Kelemahan"
      subtitle="Data performa nyata dari sesi ulasan FSRS-5 dan riwayat kuis Anda."
    >
      {unauth ? (
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
          <p className="text-sm text-[#57534E]">Masuk untuk melihat analitik pribadi Anda.</p>
          <Link href="/auth" className="mt-4 inline-block rounded-xl bg-[#C83E2B] px-5 py-2.5 text-sm font-semibold text-white">
            Masuk
          </Link>
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            {(["hiragana", "katakana", "kanji", "vocabulary"] as const).map((t) => {
              const subset = data.srsSummary.filter((s) => s.item_type === t);
              const mastered = subset.filter((s) => s.status === "review" && s.reps >= 3 && s.stability >= 7).length;
              const weak = subset.filter((s) => s.lapses > 0).length;
              return (
                <div key={t} className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
                  <p className="text-xs font-semibold uppercase text-[#57534E]">{t}</p>
                  <p className="mt-2 text-2xl font-bold text-[#1C1917]">
                    {subset.length} kartu
                  </p>
                  <p className="mt-1 text-xs text-[#2B5B4E]">
                    Terkonsolidasi: {mastered} · Perlu perhatian: {weak}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
              <h2 className="text-base font-bold text-[#1C1917]">
                Aktivitas 14 Hari Terakhir
              </h2>
              {data.activityLogs.length === 0 ? (
                <p className="mt-3 text-sm text-[#57534E]">Belum ada catatan aktivitas.</p>
              ) : (
                <div className="mt-4 space-y-2">
                  {data.activityLogs.slice(0, 14).map((a) => (
                    <div
                      key={a.activity_date}
                      className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2 text-xs"
                    >
                      <span className="font-medium">{a.activity_date}</span>
                      <span>{a.reviews_completed} ulasan · {a.xp_earned} XP</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
              <h2 className="text-base font-bold text-[#1C1917]">
                Riwayat Kuis Terbaru
              </h2>
              {data.quizAttempts.length === 0 ? (
                <p className="mt-3 text-sm text-[#57534E]">Belum ada riwayat kuis.</p>
              ) : (
                <div className="mt-4 space-y-2">
                  {data.quizAttempts.slice(0, 10).map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold">
                        {q.quiz_mode} ({q.jlpt_level})
                      </span>
                      <span className="font-bold text-[#2B5B4E]">{q.score_pct}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="h-48 animate-pulse rounded-2xl bg-[#E7E2D8]/60" />
      )}
    </AppShell>
  );
}
