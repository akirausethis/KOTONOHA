"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import type { GrammarPoint } from "@/lib/types/japanese";

export default function GrammarLibraryPage() {
  const [items, setItems] = useState<GrammarPoint[]>([]);
  const [jlpt, setJlpt] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const q = jlpt ? `?jlpt=${jlpt}` : "";
    fetch(`/api/grammar${q}`)
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .finally(() => setLoading(false));
  }, [jlpt]);

  return (
    <AppShell
      title="Pustaka Tata Bahasa (文法)"
      subtitle="Kurikulum pola kalimat N5–N1 berbahasa Indonesia dengan status kurasi dan sumber yang transparan."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {["", "N5", "N4", "N3", "N2", "N1"].map((lvl) => (
            <button
              key={lvl || "all"}
              type="button"
              onClick={() => setJlpt(lvl)}
              className={`rounded-xl border px-4 py-2 text-xs font-bold ${
                jlpt === lvl
                  ? "border-[#C83E2B] bg-[#C83E2B] text-white"
                  : "border-[#E7E2D8] bg-white text-[#1C1917]"
              }`}
            >
              {lvl || "Semua Level"}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#E7E2D8]/60" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center text-sm text-[#57534E]">
            Belum ada poin tata bahasa dimuat untuk filter ini.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {items.map((g) => (
              <Link
                key={g.id}
                href={`/grammar/${g.slug}`}
                className="group rounded-2xl border border-[#E7E2D8] bg-white p-5 transition hover:border-[#C83E2B]"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-[#FDF2F0] px-2.5 py-0.5 font-bold text-[#C83E2B]">
                    {g.jlpt_level}
                  </span>
                  <span className="rounded-full bg-[#EEF5F3] px-2.5 py-0.5 font-semibold text-[#2B5B4E]">
                    {g.review_status === "reviewed" ? "Terkurasi" : g.review_status}
                  </span>
                </div>
                <h2 className="font-jp mt-3 text-lg font-bold text-[#1C1917] group-hover:text-[#C83E2B]">
                  {g.pattern}
                </h2>
                <p className="mt-1 text-sm font-semibold text-[#1C1917]/85">
                  {g.meaning_id}
                </p>
                <p className="mt-2 text-xs text-[#57534E]">
                  Pembentukan: {g.formation}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
