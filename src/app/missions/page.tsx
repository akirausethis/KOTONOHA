"use client";

import Link from "next/link";
import { CheckCircle2, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";

interface MissionItem {
  id: number;
  current_progress: number;
  is_completed: boolean;
  xp_claimed: boolean;
  mission: {
    code: string;
    title_id: string;
    description_id: string;
    target_count: number;
    xp_reward: number;
  };
}

export default function MissionsPage() {
  const [missions, setMissions] = useState<MissionItem[]>([]);
  const [date, setDate] = useState("");
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/gamification/missions");
      if (res.status === 401) {
        setUnauth(true);
        return;
      }
      const d = await res.json();
      setMissions(d.missions ?? []);
      setDate(d.date ?? "");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const claimXp = async (userMissionId: number) => {
    setMsg(null);
    const res = await fetch("/api/gamification/missions/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userMissionId }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg(`Berhasil klaim +${d.gamification?.xpAwarded ?? 35} XP!`);
      void load();
    } else {
      setMsg(d.error || "Gagal klaim misi.");
    }
  };

  return (
    <AppShell
      title="Misi Harian"
      subtitle={`Target terukur untuk hari ini (${date || "WIB"}). Selesaikan aktivitas belajar nyata untuk membuka hadiah XP.`}
    >
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#E7E2D8]/60" />
          ))}
        </div>
      ) : unauth ? (
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
          <p className="text-sm text-[#57534E]">
            Masuk untuk melacak misi harian pribadi dan mengklaim bonus XP.
          </p>
          <Link
            href="/auth"
            className="mt-4 inline-block rounded-xl bg-[#C83E2B] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Masuk Sekarang
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {msg && (
            <div className="rounded-xl border border-[#2B5B4E]/30 bg-[#EEF5F3] p-3 text-sm font-semibold text-[#2B5B4E]">
              {msg}
            </div>
          )}

          {missions.map((m) => {
            const pct = Math.min(
              100,
              Math.round(
                (m.current_progress / Math.max(1, m.mission.target_count)) * 100
              )
            );
            return (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2D8] bg-white p-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#C83E2B]" />
                    <h2 className="text-base font-bold text-[#1C1917]">
                      {m.mission.title_id}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {m.mission.description_id}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F3EFE8]">
                      <div
                        className="h-full bg-[#2B5B4E] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#1C1917]">
                      {m.current_progress}/{m.mission.target_count}
                    </span>
                  </div>
                </div>

                <div>
                  {m.xp_claimed ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-[#EEF5F3] px-4 py-2 text-xs font-bold text-[#2B5B4E]">
                      <CheckCircle2 className="h-4 w-4" />
                      Diklaim
                    </span>
                  ) : m.is_completed ? (
                    <button
                      type="button"
                      onClick={() => void claimXp(m.id)}
                      className="rounded-xl bg-[#C83E2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a93221]"
                    >
                      Klaim +{m.mission.xp_reward} XP
                    </button>
                  ) : (
                    <span className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#57534E]">
                      +{m.mission.xp_reward} XP
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
