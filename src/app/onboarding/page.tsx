"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";

export default function OnboardingPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [jlptTarget, setJlptTarget] = useState<"N5" | "N4" | "N3" | "N2" | "N1">("N5");
  const [dailyMinutes, setDailyMinutes] = useState(15);
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/learning/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          profileUpdates: {
            display_name: displayName || "Pembelajar Kotonoha",
            current_jlpt_target: jlptTarget,
            daily_goal_minutes: dailyMinutes,
            daily_goal_xp: dailyMinutes * 3,
            timezone,
            onboarding_completed: true,
          },
        }),
      });
      if (res.status === 401) {
        router.push("/auth");
        return;
      }
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Gagal menyimpan profil.");
      }
      router.push("/assessment");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Selamat Datang di KOTONOHA"
      subtitle="Atur target belajar Anda agar misi harian dan jalur materi sesuai kebutuhan."
    >
      <form
        onSubmit={handleSave}
        className="mx-auto max-w-xl space-y-6 rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8"
      >
        <div>
          <label className="block text-sm font-semibold text-[#1C1917]">
            Nama Tampilan
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Nama Anda"
            className="mt-1.5 w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1C1917]">
            Target Level JLPT Saat Ini
          </label>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {(["N5", "N4", "N3", "N2", "N1"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setJlptTarget(lvl)}
                className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                  jlptTarget === lvl
                    ? "border-[#C83E2B] bg-[#FDF2F0] text-[#C83E2B]"
                    : "border-[#E7E2D8] bg-[#FAF8F5] text-[#1C1917]"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-[#57534E]">
            Belum tahu? Pilih N5 — Anda akan mengikuti asesmen singkat di langkah berikutnya.
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1C1917]">
            Target Belajar Harian ({dailyMinutes} menit/hari)
          </label>
          <input
            type="range"
            min={5}
            max={60}
            step={5}
            value={dailyMinutes}
            onChange={(e) => setDailyMinutes(Number(e.target.value))}
            className="mt-2 w-full accent-[#C83E2B]"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1C1917]">
            Zona Waktu Streak
          </label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-4 py-2.5 text-sm"
          >
            <option value="Asia/Jakarta">WIB — Asia/Jakarta (UTC+7)</option>
            <option value="Asia/Makassar">WITA — Asia/Makassar (UTC+8)</option>
            <option value="Asia/Jayapura">WIT — Asia/Jayapura (UTC+9)</option>
            <option value="Asia/Tokyo">JST — Asia/Tokyo (UTC+9)</option>
          </select>
        </div>

        {error && (
          <p className="rounded-xl bg-[#FDF2F0] p-3 text-xs text-[#C83E2B]">{error}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-[#C83E2B] py-3 text-sm font-semibold text-white transition hover:bg-[#a93221] disabled:opacity-50"
        >
          {saving ? "Menyimpan..." : "Lanjutkan ke Tes Penempatan Awal"}
        </button>
      </form>
    </AppShell>
  );
}
