"use client";

import { Award, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";

interface AchievementItem {
  id: number;
  code: string;
  title_id: string;
  description_id: string;
  category: string;
  xp_reward: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export default function AchievementsPage() {
  const [items, setItems] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/gamification/achievements")
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Pencapaian Belajar"
      subtitle="Lencana terbuka otomatis berdasarkan bukti aktivitas belajar yang tercatat di server."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-[#E7E2D8]/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border p-5 ${
                a.unlocked
                  ? "border-[#2B5B4E]/40 bg-[#EEF5F3]/50"
                  : "border-[#E7E2D8] bg-white opacity-80"
              }`}
            >
              <div className="flex items-start justify-between">
                {a.unlocked ? (
                  <Award className="h-6 w-6 text-[#2B5B4E]" />
                ) : (
                  <Lock className="h-5 w-5 text-[#57534E]" />
                )}
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1C1917]">
                  +{a.xp_reward} XP
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-[#1C1917]">
                {a.title_id}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                {a.description_id}
              </p>
              {a.unlocked_at && (
                <p className="mt-3 text-[11px] font-semibold text-[#2B5B4E]">
                  Terbuka pada {new Date(a.unlocked_at).toLocaleDateString("id-ID")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
