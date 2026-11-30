"use client";

import { useEffect, useMemo, useState } from "react";
import { EnrollSrsButton } from "./EnrollSrsButton";
import { FlashcardSession, type FlashcardItem } from "./FlashcardSession";
import { JapaneseAudioButton } from "./JapaneseAudioButton";
import { QuizRunner } from "./QuizRunner";
import { StrokeWritingCanvas } from "./StrokeWritingCanvas";
import {
  buildMultipleChoiceOptions,
  deterministicShuffle,
  pickDictionaryDistractors,
  type QuizQuestion,
} from "@/lib/quiz/engine";
import type { KanaCharacter } from "@/lib/types/japanese";

interface KanaModuleClientProps {
  script: "hiragana" | "katakana";
}

type KanaMode = "chart" | "confusables" | "flashcards" | "quiz" | "listening" | "matching" | "writing";

const CATEGORIES = [
  { key: "base", label: "46 Dasar" },
  { key: "dakuten", label: "Dakuten (゛)" },
  { key: "handakuten", label: "Handakuten (゜)" },
  { key: "yoon", label: "Yōon (ゃ/ゅ/ょ)" },
  { key: "yoon_dakuten", label: "Yōon Dakuten" },
  { key: "yoon_handakuten", label: "Yōon Handakuten" },
  { key: "sokuon", label: "Sokuon (っ/ッ)" },
  { key: "other", label: "Lainnya / Vokal Panjang" },
];

export function KanaModuleClient({ script }: KanaModuleClientProps) {
  const [items, setItems] = useState<KanaCharacter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<KanaMode>("chart");
  const [activeCat, setActiveCat] = useState<string>("base");
  const [selectedKana, setSelectedKana] = useState<KanaCharacter | null>(null);
  const [quizSeed, setQuizSeed] = useState<number>(1);
  const [matchSeed, setMatchSeed] = useState<number>(1);

  // Matching exercise state
  const [matchLeft, setMatchLeft] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState(0);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/kana?script=${script}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        const list = (d.items ?? []) as KanaCharacter[];
        setItems(list);
        setSelectedKana(list[0] ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Gagal memuat data."))
      .finally(() => setLoading(false));
  }, [script]);

  const filtered = useMemo(
    () => items.filter((k) => k.category === activeCat),
    [items, activeCat]
  );

  const confusableItems = useMemo(
    () => items.filter((k) => k.confusable_with && k.confusable_with.length > 0),
    [items]
  );

  const flashcards: FlashcardItem[] = useMemo(
    () =>
      items
        .filter((k) => k.romaji)
        .slice(0, 46)
        .map((k) => ({
          id: k.id,
          item_type: script,
          item_id: k.id,
          status: "new",
          content: {
            front: k.character,
            reading: k.romaji,
            meaning: `Bunyi: ${k.romaji}`,
            extra: k.usage_notes_id ?? "",
          },
        })),
    [items, script]
  );

  const quizQuestions: QuizQuestion[] = useMemo(() => {
    const usable = items.filter((k) => k.romaji);
    const pool = usable.map((k) => k.romaji);
    const charPool = usable.map((k) => k.character);
    return deterministicShuffle(usable, `kana-quiz-${script}-${quizSeed}`)
      .slice(0, 10)
      .map((k, idx) => {
        const reverse = mode === "quiz" && (idx + quizSeed) % 2 === 1;
        if (reverse) {
          const dist = pickDictionaryDistractors(
            k.character,
            k.confusable_with.length ? [...k.confusable_with, ...charPool] : charPool,
            3,
            `qr-${k.id}-${quizSeed}`
          );
          return {
            id: `kqr-${k.id}-${quizSeed}`,
            type: "kana_identification",
            prompt: `Pilih karakter ${script === "hiragana" ? "Hiragana" : "Katakana"} untuk bunyi "${k.romaji}"`,
            options: buildMultipleChoiceOptions(k.character, dist, `qr-${k.id}-${quizSeed}`),
            correctAnswer: k.character,
            explanationId: `Bunyi "${k.romaji}" ditulis dengan ${k.character}. ${k.usage_notes_id ?? ""}`,
            jlptLevel: "N5",
            sourceProvenance: "KOTONOHA Kana Dataset",
            relatedItemType: script,
            relatedItemId: k.id,
          };
        }
        const dist = pickDictionaryDistractors(k.romaji, pool, 3, `q-${k.id}-${quizSeed}`);
        return {
          id: `kq-${k.id}-${quizSeed}`,
          type: mode === "listening" ? "listening_recognition" : "kana_identification",
          prompt:
            mode === "listening"
              ? "Dengarkan bunyi huruf berikut lalu pilih romaji yang tepat:"
              : `Apa bacaan romaji dari huruf ${script === "hiragana" ? "Hiragana" : "Katakana"} ini?`,
          japaneseTarget: mode === "listening" ? undefined : k.character,
          audioText: k.character,
          options: buildMultipleChoiceOptions(k.romaji, dist, `q-${k.id}-${quizSeed}`),
          correctAnswer: k.romaji,
          explanationId: `${k.character} dibaca "${k.romaji}". ${k.usage_notes_id ?? ""}`,
          jlptLevel: "N5",
          sourceProvenance: "KOTONOHA Kana Dataset",
          relatedItemType: script,
          relatedItemId: k.id,
        };
      });
  }, [items, script, mode, quizSeed]);

  const matchingBatch = useMemo(() => {
    const basePool = deterministicShuffle(
      items.filter((k) => k.romaji),
      `match-${script}-${matchSeed}`
    ).slice(0, 6);
    const rightSide = deterministicShuffle(basePool, `match-r-${script}-${matchSeed}`);
    return { leftSide: basePool, rightSide };
  }, [items, script, matchSeed]);

  const handleMatchRight = (romaji: string) => {
    if (!matchLeft) return;
    const leftObj = matchingBatch.leftSide.find((k) => k.character === matchLeft);
    if (leftObj && leftObj.romaji === romaji) {
      setMatchedPairs((prev) => [...prev, leftObj.character]);
      setMatchLeft(null);
    } else {
      setMatchMistakes((m) => m + 1);
      setMatchLeft(null);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {Array.from({ length: 15 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-[#E7E2D8]/60" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-[#C83E2B]/30 bg-[#FDF2F0] p-6 text-sm text-[#C83E2B]">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["chart", "1. Pengenalan & Bagan"],
            ["confusables", "2. Huruf Mirip"],
            ["flashcards", "3. Flashcard"],
            ["quiz", "4. Kuis Pengenalan"],
            ["listening", "5. Kuis Menyimak"],
            ["matching", "6. Mencocokkan"],
            ["writing", "7. Latihan Menulis"],
          ] as Array<[KanaMode, string]>
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              mode === m
                ? "border-[#C83E2B] bg-[#C83E2B] text-white"
                : "border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F3EFE8]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "chart" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setActiveCat(c.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeCat === c.key
                      ? "bg-[#1C1917] text-white"
                      : "bg-white text-[#57534E] border border-[#E7E2D8]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {filtered.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedKana(k)}
                  className={`rounded-xl border p-3.5 text-center transition ${
                    selectedKana?.id === k.id
                      ? "border-[#C83E2B] bg-[#FDF2F0]"
                      : "border-[#E7E2D8] bg-white hover:border-[#1C1917]/40"
                  }`}
                >
                  <div className="font-jp text-3xl font-bold text-[#1C1917]">
                    {k.character}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#C83E2B]">
                    {k.romaji || "—"}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Detail Inspector */}
          <div className="lg:col-span-4">
            {selectedKana ? (
              <div className="sticky top-6 space-y-4 rounded-2xl border border-[#E7E2D8] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="font-jp text-6xl font-bold text-[#1C1917]">
                    {selectedKana.character}
                  </span>
                  <JapaneseAudioButton
                    text={selectedKana.character}
                    showSpeedToggle
                    label="Dengar"
                  />
                </div>
                <div className="border-t border-[#E7E2D8] pt-3 text-sm">
                  <p>
                    <span className="text-[#57534E]">Romaji:</span>{" "}
                    <strong className="text-[#C83E2B]">
                      {selectedKana.romaji || "(tanda khusus)"}
                    </strong>
                  </p>
                  {selectedKana.stroke_count && (
                    <p className="mt-1">
                      <span className="text-[#57534E]">Jumlah goresan:</span>{" "}
                      <strong>{selectedKana.stroke_count}</strong>
                    </p>
                  )}
                  {selectedKana.usage_notes_id && (
                    <p className="mt-2 rounded-xl bg-[#FAF8F5] p-3 text-xs leading-relaxed text-[#1C1917]">
                      {selectedKana.usage_notes_id}
                    </p>
                  )}
                  {selectedKana.confusable_with.length > 0 && (
                    <p className="mt-2 text-xs text-amber-800">
                      Sering tertukar dengan:{" "}
                      <strong className="font-jp">
                        {selectedKana.confusable_with.join(", ")}
                      </strong>
                    </p>
                  )}
                </div>
                <EnrollSrsButton itemType={script} itemId={selectedKana.id} />
              </div>
            ) : null}
          </div>
        </div>
      )}

      {mode === "confusables" && (
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
          <h2 className="text-lg font-bold text-[#1C1917]">
            Latihan Pembedaan Huruf yang Sering Tertukar
          </h2>
          <p className="mt-1 text-sm text-[#57534E]">
            {script === "katakana"
              ? "Perhatikan kemiringan garis dan arah coretan pada pasangan seperti シ vs ツ, ソ vs ン, serta ク vs ケ."
              : "Perhatikan lengkungan ekor pada pasangan seperti わ vs れ vs ね, ぬ vs め, dan る vs ろ."}
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {confusableItems.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4"
              >
                <div>
                  <div className="flex items-baseline gap-3">
                    <span className="font-jp text-4xl font-bold text-[#C83E2B]">
                      {k.character}
                    </span>
                    <span className="text-sm font-bold text-[#1C1917]">
                      ({k.romaji})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Bandingkan dengan:{" "}
                    <span className="font-jp font-semibold text-[#1C1917]">
                      {k.confusable_with.join(" · ")}
                    </span>
                  </p>
                </div>
                <JapaneseAudioButton text={k.character} compact />
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === "flashcards" && (
        <FlashcardSession
          cards={flashcards}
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

      {(mode === "quiz" || mode === "listening") && (
        <QuizRunner
          key={`${mode}-${quizSeed}`}
          questions={quizQuestions}
          quizMode={`${script}_${mode}`}
          jlptLevel="N5"
          onGenerateNext={() => setQuizSeed((s) => s + 1)}
        />
      )}

      {mode === "matching" && (
        <div className="washi-card rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Mencocokkan Karakter & Romaji</h2>
              <p className="text-xs text-[#5C554C]">
                Klik satu karakter di kiri lalu klik bunyi romaji yang sesuai di kanan. Kesalahan: {matchMistakes}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMatchedPairs([]);
                setMatchMistakes(0);
                setMatchLeft(null);
                setMatchSeed((s) => s + 1);
              }}
              className="rounded-xl bg-[#1B2636] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#E03E2D]"
            >
              Acak Pasangan Baru
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-6">
            <div className="space-y-2.5">
              {matchingBatch.leftSide.map((k) => {
                const done = matchedPairs.includes(k.character);
                return (
                  <button
                    key={k.id}
                    type="button"
                    disabled={done}
                    onClick={() => setMatchLeft(k.character)}
                    className={`font-jp w-full rounded-xl border py-3 text-2xl font-bold transition ${
                      done
                        ? "border-[#2B5B4E] bg-[#EEF5F3] text-[#2B5B4E]"
                        : matchLeft === k.character
                          ? "border-[#C83E2B] bg-[#FDF2F0]"
                          : "border-[#E7E2D8] bg-[#FAF8F5]"
                    }`}
                  >
                    {k.character}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2.5">
              {matchingBatch.rightSide.map((k) => {
                const done = matchedPairs.includes(k.character);
                return (
                  <button
                    key={`r-${k.id}`}
                    type="button"
                    disabled={done || !matchLeft}
                    onClick={() => handleMatchRight(k.romaji)}
                    className={`w-full rounded-xl border py-3.5 text-base font-bold transition ${
                      done
                        ? "border-[#2B5B4E] bg-[#EEF5F3] text-[#2B5B4E]"
                        : "border-[#E7E2D8] bg-white hover:border-[#C83E2B]"
                    }`}
                  >
                    {k.romaji}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {mode === "writing" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {items.slice(0, 20).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setSelectedKana(k)}
                className={`font-jp h-10 w-10 rounded-lg border text-lg font-bold ${
                  selectedKana?.id === k.id
                    ? "border-[#C83E2B] bg-[#FDF2F0] text-[#C83E2B]"
                    : "border-[#E7E2D8] bg-white"
                }`}
              >
                {k.character}
              </button>
            ))}
          </div>
          {selectedKana && (
            <StrokeWritingCanvas character={selectedKana.character} />
          )}
        </div>
      )}
    </div>
  );
}
