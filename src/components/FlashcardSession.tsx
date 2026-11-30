"use client";

import { Eye, EyeOff, RotateCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CelebrationModal } from "./CelebrationModal";
import { JapaneseAudioButton } from "./JapaneseAudioButton";
import { formatIntervalId } from "@/lib/srs/fsrs";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import type { LearningItemType, RecallRating } from "@/lib/types/japanese";

export interface FlashcardItem {
  id: number;
  item_type: LearningItemType;
  item_id: number;
  status: string;
  preview?: {
    dueDates: Record<RecallRating, string>;
  };
  content: {
    front: string;
    furigana?: string;
    romaji?: string;
    reading: string;
    meaning: string;
    extra?: string;
  };
}

interface FlashcardSessionProps {
  cards: FlashcardItem[];
  onRate?: (card: FlashcardItem, rating: RecallRating) => Promise<void>;
  emptyMessage?: string;
}

const RATINGS: Array<{ rating: RecallRating; label: string; keyHint: string; cls: string }> = [
  { rating: 1, label: "Ulangi", keyHint: "1", cls: "border-[#E03E2D]/40 bg-[#FBECE9] text-[#E03E2D]" },
  { rating: 2, label: "Sulit", keyHint: "2", cls: "border-[#B45309]/40 bg-amber-50 text-[#B45309]" },
  { rating: 3, label: "Baik", keyHint: "3", cls: "border-[#1F7A5A]/40 bg-[#E6F4EE] text-[#1F7A5A]" },
  { rating: 4, label: "Mudah", keyHint: "4", cls: "border-[#1B2636]/40 bg-slate-100 text-[#1B2636]" },
];

export function FlashcardSession({
  cards,
  onRate,
  emptyMessage = "Tidak ada kartu yang perlu diulas saat ini.",
}: FlashcardSessionProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showFrontFurigana, setShowFrontFurigana] = useState(true);
  const [showFrontRomaji, setShowFrontRomaji] = useState(true);

  const current = cards[index];

  const submitRating = useCallback(
    async (rating: RecallRating) => {
      if (!current || submitting) return;
      setSubmitting(true);
      try {
        if (onRate) {
          await onRate(current, rating);
        }
        setCompletedCount((c) => c + 1);
        setFlipped(false);
        if (index + 1 >= cards.length) {
          setShowCelebration(true);
        }
        setIndex((i) => i + 1);
      } finally {
        setSubmitting(false);
      }
    },
    [current, onRate, submitting, index, cards.length]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!current) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        void submitRating(Number(e.key) as RecallRating);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, flipped, submitRating]);

  if (cards.length === 0) {
    return (
      <div className="pop-card rounded-2xl p-10 text-center">
        <p className="text-sm text-[#555049]">{emptyMessage}</p>
      </div>
    );
  }

  if (!current) {
    return (
      <>
        <CelebrationModal
          open={showCelebration}
          onClose={() => setShowCelebration(false)}
          title="Sesi Flashcard Selesai!"
          japanesePraise="お疲れ様でした！"
          subtitle={`Kamu telah meninjau ${completedCount} kartu pada sesi ini. Jadwal ulang FSRS-5 telah diperbarui.`}
        />
        <div className="pop-card rounded-2xl bg-[#E6F4EE] p-8 text-center">
          <p className="font-jp text-3xl font-bold text-[#1F7A5A]">お疲れ様でした！</p>
          <h2 className="mt-2 text-xl font-bold text-[#141416]">
            Sesi Ulasan Selesai
          </h2>
          <p className="mt-1 text-sm text-[#555049]">
            Anda telah meninjau {completedCount} kartu pada sesi ini. Jadwal ulasan berikutnya telah dihitung oleh FSRS-5.
          </p>
        </div>
      </>
    );
  }

  const displayFurigana = current.content.furigana ?? current.content.reading;
  const displayRomaji =
    current.content.romaji ??
    (current.content.reading ? kanaToRomaji(current.content.reading) : "");

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#555049]">
        <span>
          Kartu {index + 1} dari {cards.length} ({current.item_type})
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFrontFurigana((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#141416] px-2.5 py-1 text-[11px] font-black transition ${
              showFrontFurigana
                ? "bg-[#141416] text-[#E2A428]"
                : "bg-[#FAF6EE] text-[#555049]"
            }`}
          >
            {showFrontFurigana ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Furigana
          </button>
          <button
            type="button"
            onClick={() => setShowFrontRomaji((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#141416] px-2.5 py-1 text-[11px] font-black transition ${
              showFrontRomaji
                ? "bg-[#141416] text-[#E2A428]"
                : "bg-[#FAF6EE] text-[#555049]"
            }`}
          >
            {showFrontRomaji ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Romaji
          </button>
          <span className="hidden sm:inline">Spasi: balik · 1–4: nilai</span>
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === "Enter") setFlipped((f) => !f);
        }}
        aria-label={flipped ? "Tampilkan sisi depan kartu" : "Balik kartu untuk melihat arti"}
        className="perspective-1000 cursor-pointer select-none"
      >
        <div
          className={`transform-style-3d relative min-h-[320px] w-full transition-transform duration-300 ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front */}
          <div className="backface-hidden pop-card absolute inset-0 flex flex-col items-center justify-center rounded-2xl p-8">
            <div
              aria-hidden="true"
              className="absolute top-0 right-0 left-0 h-1.5 rounded-t-xl bg-gradient-to-r from-[#E03E2D] via-[#E2A428] to-[#1F7A5A]"
            />
            <span className="mb-3 rounded-full border border-[#141416]/25 bg-[#FAF6EE] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#555049]">
              {current.item_type} · {current.status}
            </span>

            <p className="font-jp-serif text-center text-5xl font-black text-[#141416] sm:text-6xl">
              {showFrontFurigana && displayFurigana && current.item_type !== "hiragana" && current.item_type !== "katakana" ? (
                <ruby>
                  {current.content.front}
                  <rt className="font-jp text-sm font-bold text-[#E03E2D]">
                    {displayFurigana}
                  </rt>
                </ruby>
              ) : (
                current.content.front
              )}
            </p>

            {showFrontRomaji && displayRomaji && (
              <p className="mt-2 rounded-full bg-[#FAF6EE] px-3 py-0.5 text-sm font-bold text-[#555049]">
                {displayRomaji}
              </p>
            )}

            <div
              className="mt-4"
              onClick={(e) => e.stopPropagation()}
            >
              <JapaneseAudioButton
                text={displayFurigana || current.content.front}
                compact
                label="Dengar"
              />
            </div>
            <p className="mt-5 flex items-center gap-1.5 text-xs font-medium text-[#555049]">
              <RotateCw className="h-3.5 w-3.5" />
              Ketuk kartu atau tekan Spasi untuk melihat jawaban
            </p>
          </div>

          {/* Back */}
          <div className="backface-hidden rotate-y-180 pop-card absolute inset-0 flex flex-col items-center justify-center rounded-2xl p-8">
            <div
              aria-hidden="true"
              className="absolute top-0 right-0 left-0 h-1.5 rounded-t-xl bg-[#1F7A5A]"
            />
            <p className="font-jp-serif text-3xl font-black text-[#141416]">
              {displayFurigana && current.item_type !== "hiragana" && current.item_type !== "katakana" ? (
                <ruby>
                  {current.content.front}
                  <rt className="font-jp text-xs font-bold text-[#E03E2D]">
                    {displayFurigana}
                  </rt>
                </ruby>
              ) : (
                current.content.front
              )}
            </p>
            {current.content.reading && (
              <p className="font-jp mt-2 text-lg font-bold text-[#E03E2D]">
                {current.content.reading}
              </p>
            )}
            {displayRomaji && (
              <p className="mt-1 text-sm font-bold text-[#555049]">
                ({displayRomaji})
              </p>
            )}
            <p className="mt-3 text-center text-lg font-extrabold text-[#141416]">
              {current.content.meaning}
            </p>
            {current.content.extra && (
              <p className="mt-2 max-w-md text-center text-xs text-[#555049]">
                {current.content.extra}
              </p>
            )}
          </div>
        </div>
      </div>

      {flipped ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {RATINGS.map((r) => {
            const dueIso = current.preview?.dueDates?.[r.rating];
            return (
              <button
                key={r.rating}
                type="button"
                disabled={submitting}
                onClick={() => void submitRating(r.rating)}
                className={`rounded-xl border-2 px-3 py-3 text-center font-bold transition hover:-translate-y-0.5 disabled:opacity-50 ${r.cls}`}
              >
                <div className="text-sm font-black">{r.label}</div>
                <div className="mt-0.5 text-[11px] opacity-80">
                  {dueIso ? formatIntervalId(dueIso) : `Tombol ${r.keyHint}`}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setFlipped(true)}
          className="w-full rounded-xl border-2 border-[#141416] bg-[#141416] py-3 text-sm font-black text-white shadow-[3px_3px_0_#E03E2D] transition hover:bg-[#E03E2D]"
        >
          Tampilkan Jawaban (Spasi)
        </button>
      )}
    </div>
  );
}
