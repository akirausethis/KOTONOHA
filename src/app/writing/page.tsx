"use client";

import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { JapaneseAudioButton } from "@/components/JapaneseAudioButton";
import { StrokeWritingCanvas } from "@/components/StrokeWritingCanvas";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import { deterministicShuffle } from "@/lib/quiz/engine";
import type { KanjiDetail, KanjiSummary } from "@/lib/types/japanese";

export default function WritingPracticePage() {
  const [jlpt, setJlpt] = useState("N5");
  const [kanjiList, setKanjiList] = useState<KanjiSummary[]>([]);
  const [selectedChar, setSelectedChar] = useState<string>("日");
  const [detail, setDetail] = useState<KanjiDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  const loadRandomBatch = useCallback(async (level: string) => {
    setLoadingList(true);
    try {
      const probe = await fetch(`/api/kanji?jlpt=${level}&limit=1&page=1`).then((r) =>
        r.json()
      );
      const total = probe.total ?? 30;
      const maxPages = Math.max(1, Math.ceil(total / 24));
      const randomPage = 1 + Math.floor(Math.random() * maxPages);

      const d = await fetch(`/api/kanji?jlpt=${level}&limit=24&page=${randomPage}`).then(
        (r) => r.json()
      );
      const shuffled = deterministicShuffle(
        (d.items ?? []) as KanjiSummary[],
        `${Date.now()}-${Math.random()}`
      );
      setKanjiList(shuffled);
      if (shuffled[0]) setSelectedChar(shuffled[0].character);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadRandomBatch(jlpt);
  }, [jlpt, loadRandomBatch]);

  useEffect(() => {
    if (!selectedChar) return;
    fetch(`/api/kanji/${encodeURIComponent(selectedChar)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.kanji) setDetail(d.kanji);
        else setDetail(null);
      })
      .catch(() => setDetail(null));
  }, [selectedChar]);

  return (
    <AppShell
      title="Studio Latihan Menulis (書き方練習)"
      subtitle="Kanji selalu diacak setiap refresh halaman. Berlatih urutan goresan KanjiVG langkah demi langkah."
    >
      <div className="space-y-6">
        <div className="pop-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["N5", "N4", "N3", "N2", "N1"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setJlpt(lvl)}
                className={`rounded-xl border-2 px-4 py-2 text-xs font-black transition ${
                  jlpt === lvl
                    ? "border-[#141416] bg-[#E03E2D] text-white shadow-[2px_2px_0_#141416]"
                    : "border-[#141416]/30 bg-[#FAF6EE] text-[#141416]"
                }`}
              >
                Kanji {lvl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadRandomBatch(jlpt)}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] bg-[#141416] px-4 py-2 text-xs font-black text-[#E2A428] transition hover:bg-[#E03E2D] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Acak Kanji Baru
          </button>
        </div>

        {loadingList ? (
          <div className="h-14 animate-pulse rounded-xl bg-[#E2D7C5]/60" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {kanjiList.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setSelectedChar(k.character)}
                className={`font-jp h-12 w-12 rounded-xl border-2 text-xl font-black transition ${
                  selectedChar === k.character
                    ? "border-[#141416] bg-[#E03E2D] text-white shadow-[2px_2px_0_#141416]"
                    : "border-[#141416]/30 bg-white text-[#141416] hover:border-[#141416]"
                }`}
              >
                {k.character}
              </button>
            ))}
          </div>
        )}

        {detail && (
          <div className="pop-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-jp-serif text-4xl font-black text-[#141416]">
                {detail.character}
              </span>
              <div className="text-xs">
                <p className="font-bold text-[#141416]">
                  Arti:{" "}
                  {(detail.meanings_id.length ? detail.meanings_id : detail.meanings_en)
                    .slice(0, 3)
                    .join(", ")}
                </p>
                <p className="font-jp mt-1 font-semibold text-[#E03E2D]">
                  {detail.readings
                    .slice(0, 4)
                    .map(
                      (r) =>
                        `${r.reading_type === "on" ? "On" : "Kun"}: ${r.reading} (${kanaToRomaji(r.reading)})`
                    )
                    .join(" · ")}
                </p>
              </div>
            </div>
            <JapaneseAudioButton
              text={
                detail.readings[0]?.reading_normalized || detail.character
              }
              compact
              label="Dengar"
            />
          </div>
        )}

        <StrokeWritingCanvas
          character={detail?.character ?? selectedChar}
          strokes={detail?.stroke_asset?.strokes ?? []}
          svgViewbox={detail?.stroke_asset?.svg_viewbox}
          strokeCountMismatch={detail?.stroke_asset?.stroke_count_mismatch}
          kanjidicCount={detail?.stroke_asset?.kanjidic_stroke_count}
          kanjivgCount={detail?.stroke_asset?.kanjivg_stroke_count}
        />
      </div>
    </AppShell>
  );
}
