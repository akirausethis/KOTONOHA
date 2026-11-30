"use client";

import { Award, Sparkles, X } from "lucide-react";
import { useEffect } from "react";

interface CelebrationModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  japanesePraise?: string;
  subtitle: string;
  scorePct?: number;
  xpAwarded?: number | null;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

export function CelebrationModal({
  open,
  onClose,
  title,
  japanesePraise = "見事！素晴らしい！",
  subtitle,
  scorePct,
  xpAwarded,
  primaryActionLabel,
  onPrimaryAction,
}: CelebrationModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141D2B]/65 p-4 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#D99B26]/50 bg-[#FFFDF8] p-7 text-center shadow-2xl">
        {/* Top Vibrant Japanese Gradient Ribbon */}
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-[#E03E2D] via-[#D99B26] to-[#1F7A5A]"
        />

        {/* Decorative Confetti Petals */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute top-6 left-8 h-3 w-3 rotate-12 rounded-full bg-[#E03E2D]/30" />
          <span className="absolute top-10 right-10 h-3.5 w-2 -rotate-45 rounded-full bg-[#D99B26]/40" />
          <span className="absolute bottom-14 left-12 h-2.5 w-2.5 rotate-45 rounded-sm bg-[#1F7A5A]/30" />
          <span className="absolute right-14 bottom-12 h-3 w-3 rounded-full bg-[#E03E2D]/25" />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="absolute top-4 right-4 rounded-full p-1.5 text-[#5C554C] hover:bg-[#F3ECE0] hover:text-[#1C1917]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Hanko / Trophy Emblem */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E03E2D] to-[#B82D1F] text-white shadow-lg shadow-[#E03E2D]/30">
          <Award className="h-10 w-10" />
        </div>

        <p className="font-jp-serif mt-4 text-lg font-bold tracking-widest text-[#E03E2D]">
          {japanesePraise}
        </p>
        <h2
          id="celebration-title"
          className="mt-1 text-2xl font-extrabold tracking-tight text-[#1C1917]"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm text-[#5C554C]">{subtitle}</p>

        {/* Metrics Pills */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {typeof scorePct === "number" && (
            <div className="rounded-2xl border border-[#E2D7C5] bg-[#FBF7EE] px-4 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554C]">
                Akurasi
              </p>
              <p className="text-xl font-extrabold text-[#1C1917]">{scorePct}%</p>
            </div>
          )}
          <div className="rounded-2xl border border-[#1F7A5A]/30 bg-[#E6F4EE] px-4 py-2.5">
            <p className="flex items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#1F7A5A]">
              <Sparkles className="h-3 w-3" />
              Hadiah XP
            </p>
            <p className="text-xl font-extrabold text-[#1F7A5A]">
              {xpAwarded && xpAwarded > 0 ? `+${xpAwarded} XP` : "Selesai!"}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          {onPrimaryAction && primaryActionLabel && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onPrimaryAction();
              }}
              className="flex-1 rounded-xl bg-gradient-to-r from-[#E03E2D] to-[#C43324] px-4 py-3 text-sm font-bold text-white shadow-md shadow-[#E03E2D]/25 transition hover:brightness-105"
            >
              {primaryActionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-[#DFD4C2] bg-white px-4 py-3 text-sm font-semibold text-[#1C1917] transition hover:bg-[#F5EFE2]"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
