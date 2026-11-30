"use client";

import { Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";

interface LeaderboardRow {
  rankPosition: number;
  displayName: string;
  jlptTarget: string;
  weeklyXp: number;
  monthlyXp: number;
  totalXp: number;
  learnerRank: string;
}

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const [entries, setEntries] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/gamification/leaderboard?period=${period}`)
      .then((r) => r.json())
      .then((d) => setEntries(d.entries ?? []))
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <AppShell
      title="Papan Peringkat (Opsional & Opt-In)"
      subtitle="Hanya menampilkan pengguna yang memilih bergabung secara sukarela di Pengaturan."
    >
      <div className="space-y-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPeriod("weekly")}
            className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
              period === "weekly"
                ? "border-[#C83E2B] bg-[#C83E2B] text-white"
                : "border-[#E7E2D8] bg-white"
            }`}
          >
            XP Mingguan
          </button>
          <button
            type="button"
            onClick={() => setPeriod("monthly")}
            className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
              period === "monthly"
                ? "border-[#C83E2B] bg-[#C83E2B] text-white"
                : "border-[#E7E2D8] bg-white"
            }`}
          >
            XP Bulanan
          </button>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-[#E7E2D8]/60" />
        ) : entries.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center text-sm text-[#57534E]">
            Belum ada pembelajar yang mengaktifkan papan peringkat publik. Anda dapat mengaktifkannya secara opsional di halaman Pengaturan.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7E2D8] bg-[#FAF8F5] text-xs text-[#57534E]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Pembelajar</th>
                  <th className="px-4 py-3">Peringkat</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3 text-right">XP</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.rankPosition} className="border-b border-[#E7E2D8]/60">
                    <td className="px-4 py-3 font-bold">
                      {e.rankPosition <= 3 ? (
                        <Trophy className="inline h-4 w-4 text-[#C83E2B]" />
                      ) : (
                        e.rankPosition
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold">{e.displayName}</td>
                    <td className="px-4 py-3 text-xs text-[#57534E]">{e.learnerRank}</td>
                    <td className="px-4 py-3 text-xs">{e.jlptTarget}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#2B5B4E]">
                      {(period === "weekly" ? e.weeklyXp : e.monthlyXp).toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
