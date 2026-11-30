"use client";

import { Bookmark, Check, Plus } from "lucide-react";
import { useState } from "react";
import type { LearningItemType } from "@/lib/types/japanese";

interface EnrollSrsButtonProps {
  itemType: LearningItemType;
  itemId: number;
  label?: string;
}

export function EnrollSrsButton({
  itemType,
  itemId,
  label = "Masukkan ke Ulasan FSRS",
}: EnrollSrsButtonProps) {
  const [added, setAdded] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleEnroll = async () => {
    setMsg(null);
    const res = await fetch("/api/learning/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "enroll_srs_items",
        srsItems: [{ itemType, itemId }],
      }),
    });
    if (res.status === 401) {
      setMsg("Masuk terlebih dahulu untuk menyimpan progres FSRS.");
      return;
    }
    if (res.ok) {
      setAdded(true);
    } else {
      setMsg("Gagal menambahkan ke antrean ulasan.");
    }
  };

  const handleBookmark = async () => {
    setMsg(null);
    const res = await fetch("/api/decks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_bookmark",
        itemType,
        itemId,
      }),
    });
    if (res.status === 401) {
      setMsg("Masuk terlebih dahulu untuk menandai item.");
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setBookmarked(Boolean(data.isBookmarked));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleEnroll}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            added
              ? "border border-[#2B5B4E] bg-[#EEF5F3] text-[#2B5B4E]"
              : "bg-[#C83E2B] text-white hover:bg-[#a93221]"
          }`}
        >
          {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {added ? "Masuk Antrean FSRS" : label}
        </button>
        <button
          type="button"
          onClick={handleBookmark}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
            bookmarked
              ? "border-[#C83E2B] bg-[#FDF2F0] text-[#C83E2B]"
              : "border-[#E7E2D8] bg-white text-[#1C1917] hover:bg-[#F3EFE8]"
          }`}
        >
          <Bookmark className="h-4 w-4" />
          {bookmarked ? "Tersimpan" : "Simpan"}
        </button>
      </div>
      {msg && <p className="text-xs text-[#C83E2B]">{msg}</p>}
    </div>
  );
}
