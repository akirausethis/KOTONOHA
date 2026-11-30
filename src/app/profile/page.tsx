"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { KOTONOHA_RANKS } from "@/lib/gamification/rules";

export default function ProfilePage() {
  const [data, setData] = useState<{
    profile: { display_name: string; current_jlpt_target: string; initial_level_assessed: string } | null;
    xp: {
      totalXp: number;
      rank: { level: number; title: string; minXp: number; nextLevelXp: number | null };
    };
    streak: { current_streak: number; longest_streak: number } | null;
    unlockedAchievementsCount: number;
  } | null>(null);
  const [unauth, setUnauth] = useState(false);

  useEffect(() => {
    fetch("/api/gamification/profile")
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
      title="Profil Pembelajar"
      subtitle="Ringkasan peringkat KOTONOHA (peringkat produk, bukan sertifikasi resmi JLPT)."
    >
      {unauth ? (
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
          <p className="text-sm text-[#57534E]">Masuk untuk melihat profil Anda.</p>
          <Link href="/auth" className="mt-4 inline-block rounded-xl bg-[#C83E2B] px-5 py-2.5 text-sm font-semibold text-white">
            Masuk
          </Link>
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h2 className="text-xl font-bold text-[#1C1917]">
              {data.profile?.display_name ?? "Pembelajar Kotonoha"}
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              Level Awal: {data.profile?.initial_level_assessed} · Target JLPT:{" "}
              <strong>{data.profile?.current_jlpt_target}</strong>
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-[#FAF8F5] p-4">
                <p className="text-xs text-[#57534E]">Peringkat Saat Ini</p>
                <p className="mt-1 text-lg font-bold">
                  Lv.{data.xp.rank.level} · {data.xp.rank.title}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-4">
                <p className="text-xs text-[#57534E]">Total XP</p>
                <p className="mt-1 text-lg font-bold">
                  {data.xp.totalXp.toLocaleString("id-ID")} XP
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-4">
                <p className="text-xs text-[#57534E]">Lencana Terbuka</p>
                <p className="mt-1 text-lg font-bold">
                  {data.unlockedAchievementsCount} Pencapaian
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h3 className="text-base font-bold text-[#1C1917]">
              Tangga Peringkat KOTONOHA (1–10)
            </h3>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {KOTONOHA_RANKS.map((r) => {
                const active = r.level === data.xp.rank.level;
                return (
                  <div
                    key={r.level}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                      active
                        ? "border-[#C83E2B] bg-[#FDF2F0] font-bold"
                        : "border-[#E7E2D8] bg-[#FAF8F5]"
                    }`}
                  >
                    <span>
                      Lv.{r.level} · {r.title}
                    </span>
                    <span className="text-xs text-[#57534E]">
                      {r.minXp.toLocaleString("id-ID")} XP
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="h-48 animate-pulse rounded-2xl bg-[#E7E2D8]/60" />
      )}
    </AppShell>
  );
}
