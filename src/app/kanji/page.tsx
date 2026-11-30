"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import type { KanjiSummary } from "@/lib/types/japanese";

const JLPT_FILTERS = ["", "N5", "N4", "N3", "N2", "N1", "Unclassified"];

export default function KanjiLibraryPage() {
  const [items, setItems] = useState<KanjiSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [jlpt, setJlpt] = useState("N5");
  const [joyoOnly, setJoyoOnly] = useState(false);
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
    if (joyoOnly) params.set("joyo", "true");
    if (search.trim()) params.set("search", search.trim());
    params.set("page", String(page));
    params.set("limit", "48");

    fetch(`/api/kanji?${params.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setItems(d.items ?? []);
        setTotal(d.total ?? 0);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Gagal memuat kanji.");
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [jlpt, joyoOnly, search, page]);

  const totalPages = Math.max(1, Math.ceil(total / 48));

  return (
    <AppShell
      title="Pustaka Kanji (漢字辞典)"
      subtitle="Sumber KANJIDIC2 (13.108 karakter) dengan klasifikasi komunitas Jonathan Waller & vektor goresan KanjiVG."
    >
      <div className="space-y-6">
        {/* Search & Filters */}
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
              placeholder="Cari karakter kanji (mis. 猫) atau makna (mis. water, air)..."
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
                checked={joyoOnly}
                onChange={(e) => {
                  setJoyoOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#C83E2B]"
              />
              Hanya Jōyō
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#57534E]">
          <span>
            Menampilkan {items.length} dari {total.toLocaleString("id-ID")} karakter kanji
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-[#E7E2D8]/60" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-10 text-center text-sm text-[#57534E]">
            Tidak ada kanji yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {items.map((k) => {
              const meaning =
                k.meanings_id.length > 0
                  ? k.meanings_id.slice(0, 2).join(", ")
                  : k.meanings_en.slice(0, 2).join(", ");
              const rds = k.kanji_readings ?? [];
              const mainReading =
                rds.find((r) => r.reading_type === "kun")?.reading_normalized ||
                rds.find((r) => r.reading_type === "on")?.reading_normalized ||
                "";
              const romaji = mainReading ? kanaToRomaji(mainReading) : "";
              return (
                <Link
                  key={k.id}
                  href={`/kanji/${encodeURIComponent(k.character)}`}
                  className="pop-card-soft group flex flex-col justify-between rounded-xl p-4 transition hover:-translate-y-0.5 hover:border-[#E03E2D]"
                >
                  <div className="flex items-start justify-between">
                    <span className="font-jp-serif text-4xl font-black text-[#141416] group-hover:text-[#E03E2D]">
                      {mainReading ? (
                        <ruby>
                          {k.character}
                          <rt className="font-jp text-[10px] font-bold text-[#E03E2D]">
                            {mainReading}
                          </rt>
                        </ruby>
                      ) : (
                        k.character
                      )}
                    </span>
                    <span className="rounded bg-[#FAF6EE] px-1.5 py-0.5 text-[10px] font-bold text-[#555049]">
                      {k.jlpt_level === "Unclassified" ? `${k.stroke_count}g` : k.jlpt_level}
                    </span>
                  </div>
                  <div className="mt-3">
                    {romaji && (
                      <p className="truncate text-[11px] font-bold text-[#E03E2D]">
                        {romaji}
                      </p>
                    )}
                    <p className="truncate text-xs font-bold text-[#141416]">
                      {meaning || "—"}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#555049]">
                      {k.stroke_count} goresan
                      {k.meanings_id.length === 0 && k.meanings_en.length > 0
                        ? " · EN"
                        : ""}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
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
