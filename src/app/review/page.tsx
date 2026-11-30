"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { FlashcardSession, type FlashcardItem } from "@/components/FlashcardSession";
import type { RecallRating } from "@/lib/types/japanese";

export default function SpacedRepetitionReviewPage() {
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);
  const [lastXp, setLastXp] = useState<number>(0);

  const loadDueCards = useCallback(async (filter: string) => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "25" });
    if (filter) params.set("type", filter);
    try {
      const res = await fetch(`/api/learning/due-cards?${params.toString()}`);
      if (res.status === 401) {
        setUnauth(true);
        return;
      }
      const data = await res.json();
      setCards(data.cards ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDueCards(typeFilter);
  }, [typeFilter, loadDueCards]);

  return (
    <AppShell
      title="Sesi Ulasan Spaced Repetition (FSRS-5)"
      subtitle="Penjadwalan ulang berbasis stabilitas memori. Kana, Kanji, Kosakata, dan Tata Bahasa dilacak terpisah."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              ["", "Semua"],
              ["hiragana", "Hiragana"],
              ["katakana", "Katakana"],
              ["kanji", "Kanji"],
              ["vocabulary", "Kosakata"],
              ["grammar", "Tata Bahasa"],
            ].map(([val, label]) => (
              <button
                key={val || "all"}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  typeFilter === val
                    ? "border-[#C83E2B] bg-[#C83E2B] text-white"
                    : "border-[#E7E2D8] bg-white text-[#1C1917]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {lastXp > 0 && (
            <span className="rounded-full bg-[#EEF5F3] px-3 py-1 text-xs font-semibold text-[#2B5B4E]">
              +{lastXp} XP sesi ini
            </span>
          )}
        </div>

        {loading ? (
          <div className="h-72 animate-pulse rounded-2xl bg-[#E7E2D8]/60" />
        ) : unauth ? (
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
            <h2 className="text-lg font-bold text-[#1C1917]">
              Masuk untuk Mengakses Antrean Ulasan FSRS Pribadi
            </h2>
            <p className="mt-2 text-sm text-[#57534E]">
              Anda tetap dapat berlatih flashcard secara bebas di halaman Flashcard tanpa akun.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/auth"
                className="rounded-xl bg-[#C83E2B] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Masuk / Daftar
              </Link>
              <Link
                href="/flashcards"
                className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-5 py-2.5 text-sm font-semibold"
              >
                Buka Flashcard Bebas
              </Link>
            </div>
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
            <h2 className="text-lg font-bold text-[#1C1917]">
              Belum Ada Kartu Jatuh Tempo
            </h2>
            <p className="mt-2 text-sm text-[#57534E]">
              Tambahkan karakter Kana, Kanji, atau Kosakata dari kamus menggunakan tombol &ldquo;Masukkan ke Ulasan FSRS&rdquo;.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/kanji"
                className="rounded-xl bg-[#1C1917] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Pilih Kanji untuk Dipelajari
              </Link>
              <Link
                href="/vocabulary"
                className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-5 py-2.5 text-sm font-semibold"
              >
                Buka Kamus Kosakata
              </Link>
            </div>
          </div>
        ) : (
          <FlashcardSession
            cards={cards}
            onRate={async (card, rating: RecallRating) => {
              const res = await fetch("/api/learning/review", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  itemType: card.item_type,
                  itemId: card.item_id,
                  rating,
                }),
              });
              if (res.ok) {
                const d = await res.json();
                if (d?.gamification?.xpAwarded) {
                  setLastXp((x) => x + d.gamification.xpAwarded);
                }
              }
            }}
          />
        )}
      </div>
    </AppShell>
  );
}
