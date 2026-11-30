"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { JapaneseAudioButton } from "@/components/JapaneseAudioButton";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import type { VocabularySummary } from "@/lib/types/japanese";

const JLPT_FILTERS = ["", "N5", "N4", "N3", "N2", "N1", "Unclassified"];

export default function VocabularyLibraryPage() {
  const [items, setItems] = useState<VocabularySummary[]>([]);
  const [total, setTotal] = useState(0);
  const [jlpt, setJlpt] = useState("N5");
  const [commonOnly, setCommonOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (jlpt) params.set("jlpt", jlpt);
    if (commonOnly) params.set("common", "true");
    if (search.trim()) params.set("search", search.trim());
    params.set("page", String(page));
    params.set("limit", "30");

    fetch(`/api/vocabulary?${params.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setItems(d.items ?? []);
        setTotal(d.total ?? 0);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Gagal memuat kosakata.");
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [jlpt, commonOnly, search, page]);

  const totalPages = Math.max(1, Math.ceil(total / 30));

  return (
    <AppShell
      title="Kamus Kosakata JMdict (語彙辞典)"
      subtitle="Fondasi kamus JMdict lengkap (216.173 entri) dengan multi-makna, aksen nada Kanjium, dan klasifikasi JLPT."
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#57534E]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kata Jepang atau bacaan kana (mis. 食べる, たべる, 猫)..."
              className="w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] py-2 pr-4 pl-10 text-sm focus:border-[#C83E2B] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={jlpt}
              onChange={(e) => {
                setJlpt(e.target.value);
                setPage(1);
              }}
              aria-label="Filter level JLPT"
              className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3 py-2 text-sm font-medium"
            >
              {JLPT_FILTERS.map((f) => (
                <option key={f || "all"} value={f}>
                  {f === "" ? "Semua Level" : f === "Unclassified" ? "Belum Terklasifikasi" : `JLPT ${f}`}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={commonOnly}
                onChange={(e) => {
                  setCommonOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#C83E2B]"
              />
              Kata Umum
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#57534E]">
          <span>
            Menampilkan {items.length} dari {total.toLocaleString("id-ID")} entri kosakata
          </span>
          <span>
            Halaman {page} / {totalPages}
          </span>
        </div>

        {error && (
          <div className="rounded-xl border border-[#C83E2B]/30 bg-[#FDF2F0] p-4 text-sm text-[#C83E2B]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-xl bg-[#E7E2D8]/60" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-10 text-center text-sm text-[#57534E]">
            Tidak ada kosakata ditemukan.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((v) => {
              const firstSense = v.senses[0];
              const idMeaning = firstSense?.glosses_id ?? [];
              const enMeaning = firstSense?.glosses_en ?? [];
              return (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E2D8] bg-white p-4 transition hover:border-[#C83E2B]/60"
                >
                  <Link href={`/vocabulary/${v.id}`} className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-jp text-2xl font-bold text-[#1C1917] hover:text-[#C83E2B]">
                        {v.primary_written !== v.primary_reading ? (
                          <ruby>
                            {v.primary_written}
                            <rt className="text-[11px] font-bold text-[#C83E2B]">
                              {v.primary_reading}
                            </rt>
                          </ruby>
                        ) : (
                          v.primary_written
                        )}
                      </span>
                      <span className="font-jp text-sm font-medium text-[#C83E2B]">
                        {v.primary_reading}
                      </span>
                      <span className="text-xs font-medium text-[#57534E]">
                        ({kanaToRomaji(v.primary_reading)})
                      </span>
                      <span className="rounded bg-[#F3EFE8] px-2 py-0.5 text-[11px] font-semibold text-[#57534E]">
                        {v.jlpt_level}
                      </span>
                      {v.is_common && (
                        <span className="rounded bg-[#EEF5F3] px-2 py-0.5 text-[11px] font-semibold text-[#2B5B4E]">
                          Umum
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#1C1917]">
                      {idMeaning.length > 0
                        ? idMeaning.join(", ")
                        : enMeaning.join(", ")}
                    </p>
                    {idMeaning.length === 0 && enMeaning.length > 0 && (
                      <p className="mt-0.5 text-[11px] text-[#57534E]">
                        Referensi Inggris (JMdict) · {v.senses.length} makna tersedia
                      </p>
                    )}
                  </Link>

                  <div className="flex items-center gap-2">
                    <JapaneseAudioButton text={v.primary_reading} compact />
                    <Link
                      href={`/vocabulary/${v.id}`}
                      className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold hover:border-[#1C1917]"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E7E2D8] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E7E2D8] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            Berikutnya
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </AppShell>
  );
}
