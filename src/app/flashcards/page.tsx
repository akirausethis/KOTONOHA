"use client";

import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { FlashcardSession, type FlashcardItem } from "@/components/FlashcardSession";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import type { KanjiSummary, VocabularySummary } from "@/lib/types/japanese";

export default function FlashcardsPage() {
  const [deckType, setDeckType] = useState<"vocabulary" | "kanji">("vocabulary");
  const [jlpt, setJlpt] = useState("N5");
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [roundKey, setRoundKey] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadCards = useCallback(async (type: "vocabulary" | "kanji", level: string) => {
    setLoading(true);
    try {
      if (type === "vocabulary") {
        const probe = await fetch(`/api/vocabulary?jlpt=${level}&limit=1&page=1`).then((r) => r.json());
        const maxPages = Math.max(1, Math.min(25, Math.ceil((probe.total ?? 20) / 20)));
        const randPage = 1 + Math.floor(Math.random() * maxPages);
        const d = await fetch(`/api/vocabulary?jlpt=${level}&limit=20&page=${randPage}`).then((r) => r.json());
        const list = (d.items ?? []) as VocabularySummary[];
        setCards(
          list.map((v) => {
            const s = v.senses[0];
            const m = s
              ? (s.glosses_id.length ? s.glosses_id : s.glosses_en)
                  .slice(0, 4)
                  .join(", ")
              : "";
            return {
              id: v.id,
              item_type: "vocabulary",
              item_id: v.id,
              status: "new",
              content: {
                front: v.primary_written,
                furigana: v.primary_reading,
                romaji: kanaToRomaji(v.primary_reading),
                reading: v.primary_reading,
                meaning: m,
                extra: `JLPT ${v.jlpt_level} · JMdict #${v.jmdict_seq}`,
              },
            };
          })
        );
      } else {
        const probe = await fetch(`/api/kanji?jlpt=${level}&limit=1&page=1`).then((r) => r.json());
        const maxPages = Math.max(1, Math.ceil((probe.total ?? 20) / 20));
        const randPage = 1 + Math.floor(Math.random() * maxPages);
        const d = await fetch(`/api/kanji?jlpt=${level}&limit=20&page=${randPage}`).then((r) => r.json());
        const list = (d.items ?? []) as KanjiSummary[];
        setCards(
          list.map((k) => {
            const rds = k.kanji_readings ?? [];
            const onList = rds.filter((r) => r.reading_type === "on").map((r) => r.reading).slice(0, 2);
            const kunList = rds.filter((r) => r.reading_type === "kun").map((r) => r.reading).slice(0, 2);
            const primaryKana = kunList[0]?.replace(/[.\-]/g, "") || onList[0] || "";
            const readingLabels = [
              onList.length ? `On: ${onList.join("・")}` : "",
              kunList.length ? `Kun: ${kunList.join("・")}` : "",
            ]
              .filter(Boolean)
              .join(" | ");
            const romajiParts = [
              ...onList.map((r) => kanaToRomaji(r)),
              ...kunList.map((r) => kanaToRomaji(r)),
            ].filter(Boolean);

            return {
              id: k.id,
              item_type: "kanji",
              item_id: k.id,
              status: "new",
              content: {
                front: k.character,
                furigana: primaryKana,
                romaji: Array.from(new Set(romajiParts)).slice(0, 3).join(" · "),
                reading: readingLabels || `${k.stroke_count} goresan`,
                meaning: (k.meanings_id.length ? k.meanings_id : k.meanings_en)
                  .slice(0, 4)
                  .join(", "),
                extra: `JLPT ${k.jlpt_level} · ${k.stroke_count} goresan`,
              },
            };
          })
        );
      }
      setRoundKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCards(deckType, jlpt);
  }, [deckType, jlpt, loadCards]);

  return (
    <AppShell
      title="Sesi Flashcard Interaktif"
      subtitle="Dilengkapi Furigana & Romaji di sisi depan dan belakang. Balik kartu dengan klik/Spasi dan nilai daya ingat (1–4)."
    >
      <div className="space-y-6">
        <div className="pop-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-xl border-2 border-[#141416] bg-[#FAF6EE] p-1 text-xs font-black">
              <button
                type="button"
                onClick={() => setDeckType("vocabulary")}
                className={`rounded-lg px-3.5 py-1.5 transition ${
                  deckType === "vocabulary" ? "bg-[#E03E2D] text-white" : "text-[#555049]"
                }`}
              >
                Kosakata
              </button>
              <button
                type="button"
                onClick={() => setDeckType("kanji")}
                className={`rounded-lg px-3.5 py-1.5 transition ${
                  deckType === "kanji" ? "bg-[#E03E2D] text-white" : "text-[#555049]"
                }`}
              >
                Kanji
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["N5", "N4", "N3", "N2", "N1"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setJlpt(lvl)}
                  className={`rounded-lg border-2 px-3 py-1.5 text-xs font-black transition ${
                    jlpt === lvl
                      ? "border-[#141416] bg-[#141416] text-[#E2A428]"
                      : "border-[#141416]/25 bg-white text-[#141416]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadCards(deckType, jlpt)}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] bg-[#141416] px-3.5 py-2 text-xs font-black text-[#E2A428] transition hover:bg-[#E03E2D] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Acak Kartu Baru
          </button>
        </div>

        {loading ? (
          <div className="h-72 animate-pulse rounded-2xl bg-[#E2D7C5]/50" />
        ) : (
          <FlashcardSession
            key={roundKey}
            cards={cards}
            onRate={async (card, rating) => {
              await fetch("/api/learning/review", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  itemType: card.item_type,
                  itemId: card.item_id,
                  rating,
                }),
              }).catch(() => {});
            }}
          />
        )}
      </div>
    </AppShell>
  );
}
