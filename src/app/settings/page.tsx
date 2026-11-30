"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const [jlpt, setJlpt] = useState("N5");
  const [dailyMinutes, setDailyMinutes] = useState(15);
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [showFurigana, setShowFurigana] = useState(true);
  const [showRomaji, setShowRomaji] = useState(true);
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/gamification/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.profile) {
          setJlpt(d.profile.current_jlpt_target ?? "N5");
          setDailyMinutes(d.profile.daily_goal_minutes ?? 15);
          setTimezone(d.profile.timezone ?? "Asia/Jakarta");
          setShowFurigana(Boolean(d.profile.show_furigana));
          setShowRomaji(Boolean(d.profile.show_romaji));
          setLeaderboardOptIn(Boolean(d.profile.leaderboard_opt_in));
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/learning/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_profile",
        profileUpdates: {
          current_jlpt_target: jlpt,
          daily_goal_minutes: dailyMinutes,
          timezone,
          show_furigana: showFurigana,
          show_romaji: showRomaji,
          leaderboard_opt_in: leaderboardOptIn,
        },
      }),
    });
    setStatusMsg(res.ok ? "Pengaturan berhasil disimpan." : "Silakan masuk untuk menyimpan pengaturan.");
  };

  const handleLogout = async () => {
    try {
      const sb = createBrowserSupabaseClient();
      await sb.auth.signOut();
      router.push("/");
    } catch {
      router.push("/");
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm("Hapus akun dan seluruh progres belajar Anda secara permanen?")) {
      return;
    }
    const res = await fetch("/api/account/delete", { method: "DELETE" });
    if (res.ok) {
      await handleLogout();
    }
  };

  return (
    <AppShell
      title="Pengaturan Akun & Belajar"
      subtitle="Sesuaikan preferensi belajar, privasi papan peringkat, dan data akun Anda."
    >
      <div className="mx-auto max-w-xl space-y-6">
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">Target JLPT</label>
            <select
              value={jlpt}
              onChange={(e) => setJlpt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3 py-2 text-sm"
            >
              {(["N5", "N4", "N3", "N2", "N1"] as const).map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">
              Target Harian ({dailyMinutes} menit)
            </label>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              className="mt-1 w-full accent-[#C83E2B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917]">Zona Waktu</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3 py-2 text-sm"
            >
              <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
              <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
              <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
              <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showFurigana} onChange={(e) => setShowFurigana(e.target.checked)} className="accent-[#C83E2B]" />
            Tampilkan furigana secara default
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} className="accent-[#C83E2B]" />
            Tampilkan bantuan romaji opsional
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={leaderboardOptIn} onChange={(e) => setLeaderboardOptIn(e.target.checked)} className="accent-[#C83E2B]" />
            Ikut serta dalam papan peringkat publik (hanya nama tampilan & XP)
          </label>

          {statusMsg && <p className="text-xs font-semibold text-[#2B5B4E]">{statusMsg}</p>}

          <button type="submit" className="w-full rounded-xl bg-[#C83E2B] py-2.5 text-sm font-semibold text-white">
            Simpan Pengaturan
          </button>
        </form>

        <div className="flex flex-wrap justify-between gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-6">
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-[#E7E2D8] px-4 py-2 text-sm font-semibold text-[#1C1917]"
          >
            Keluar dari Akun
          </button>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="rounded-xl border border-[#C83E2B]/40 bg-[#FDF2F0] px-4 py-2 text-sm font-semibold text-[#C83E2B]"
          >
            Hapus Akun & Data Saya
          </button>
        </div>
      </div>
    </AppShell>
  );
}
