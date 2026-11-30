"use client";

import { BookOpen, Eye, EyeOff, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CelebrationModal } from "@/components/CelebrationModal";
import { JapaneseAudioButton } from "@/components/JapaneseAudioButton";
import { PronunciationMicCoach } from "@/components/PronunciationMicCoach";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import type { ReadingPassage } from "@/lib/types/japanese";

export default function ReadingPracticePage() {
  const [passages, setPassages] = useState<ReadingPassage[]>([]);
  const [selected, setSelected] = useState<ReadingPassage | null>(null);
  const [showFurigana, setShowFurigana] = useState(true);
  const [showRomaji, setShowRomaji] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [activeToken, setActiveToken] = useState<{
    text: string;
    reading: string | null;
    meaning_id: string | null;
  } | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  const [readingScorePct, setReadingScorePct] = useState(0);
  const [readingXp, setReadingXp] = useState<number | null>(null);

  const loadRandomPassages = useCallback(async () => {
    setLoading(true);
    setAnswers({});
    setGraded(false);
    setActiveToken(null);
    setShowTranslation(false);
    try {
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await fetch(`/api/reading?seed=${seed}`);
      const d = await res.json();
      const list = (d.items ?? []) as ReadingPassage[];
      setPassages(list);
      setSelected(list[0] ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRandomPassages();
  }, [loadRandomPassages]);

  const submitComprehension = async () => {
    if (!selected) return;
    setGraded(true);
    const total = selected.comprehension_questions.length;
    const correct = selected.comprehension_questions.filter(
      (q, idx) => answers[idx] === q.correct_index
    ).length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 100;
    setReadingScorePct(pct);
    setReadingXp(null);
    setShowCelebration(true);

    try {
      const res = await fetch("/api/learning/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_reading",
          readingSlug: selected.slug,
          totalQuestions: total,
          correctAnswers: correct,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d?.gamification?.xpAwarded) {
          setReadingXp(d.gamification.xpAwarded);
        }
      }
    } catch {
      // Guest fallback
    }
  };

  const fullJapaneseText = selected
    ? selected.body_segments.map((s) => s.text).join("")
    : "";
  const fullReadingText = selected
    ? selected.body_segments.map((s) => s.reading || s.text).join("")
    : "";
  const fullRomajiText = kanaToRomaji(fullReadingText);

  return (
    <AppShell
      title="Latihan Membaca & Pelafalan AI (読解・音読)"
      subtitle="Bacaan selalu diacak setiap refresh. Aktifkan Furigana/Romaji, klik kata untuk arti, dan rekam suaramu untuk dinilai AI."
    >
      <CelebrationModal
        open={showCelebration}
        onClose={() => setShowCelebration(false)}
        title="Latihan Membaca Selesai!"
        japanesePraise={readingScorePct >= 80 ? "読解力アップ！" : "ナイスチャレンジ！"}
        subtitle={`Pemahaman bacaan "${selected?.title_id ?? ""}" telah selesai diperiksa.`}
        scorePct={readingScorePct}
        xpAwarded={readingXp}
        primaryActionLabel="Acak Bacaan Baru"
        onPrimaryAction={() => void loadRandomPassages()}
      />

      <div className="space-y-6">
        <div className="pop-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap gap-2">
            {passages.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => {
                  setSelected(p);
                  setAnswers({});
                  setGraded(false);
                  setActiveToken(null);
                }}
                className={`rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition ${
                  selected?.slug === p.slug
                    ? "border-[#141416] bg-[#E03E2D] text-white shadow-[2px_2px_0_#141416]"
                    : "border-[#141416]/30 bg-[#FAF6EE] text-[#141416] hover:border-[#141416]"
                }`}
              >
                [{p.jlpt_level}] {p.title_id}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadRandomPassages()}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] bg-[#141416] px-4 py-2 text-xs font-black text-[#E2A428] transition hover:bg-[#E03E2D] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Acak Bacaan Baru
          </button>
        </div>

        {loading ? (
          <div className="h-72 animate-pulse rounded-2xl bg-[#E2D7C5]/60" />
        ) : selected ? (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="pop-card space-y-5 rounded-2xl p-6 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#141416]/15 pb-4">
                  <div>
                    <span className="rounded bg-[#E03E2D] px-2.5 py-0.5 text-xs font-black text-white">
                      JLPT {selected.jlpt_level} · {selected.source_name}
                    </span>
                    <h2 className="font-jp mt-2 text-2xl font-black text-[#141416]">
                      {selected.title_ja} — {selected.title_id}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowFurigana((v) => !v)}
                      aria-pressed={showFurigana}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] px-3 py-1.5 text-xs font-black transition ${
                        showFurigana
                          ? "bg-[#141416] text-[#E2A428]"
                          : "bg-[#FAF6EE] text-[#555049]"
                      }`}
                    >
                      {showFurigana ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      Furigana: {showFurigana ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRomaji((v) => !v)}
                      aria-pressed={showRomaji}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] px-3 py-1.5 text-xs font-black transition ${
                        showRomaji
                          ? "bg-[#141416] text-[#E2A428]"
                          : "bg-[#FAF6EE] text-[#555049]"
                      }`}
                    >
                      {showRomaji ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      Romaji: {showRomaji ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTranslation((v) => !v)}
                      aria-pressed={showTranslation}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141416] px-3 py-1.5 text-xs font-black transition ${
                        showTranslation
                          ? "bg-[#E03E2D] text-white"
                          : "bg-[#FAF6EE] text-[#141416]"
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Terjemahan
                    </button>
                    <JapaneseAudioButton
                      text={fullJapaneseText}
                      compact
                      showSpeedToggle
                    />
                  </div>
                </div>

                <div className="font-jp flex flex-wrap items-end gap-x-2 gap-y-4 text-2xl leading-loose">
                  {selected.body_segments.map((seg, idx) => {
                    const rom = kanaToRomaji(seg.reading || seg.text);
                    const isPunctuation = /^[。、！？\s]$/.test(seg.text);
                    const hasKanaOnlyOrReading = Boolean(seg.reading) || /^[\u3040-\u30ff]+$/.test(seg.text);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => seg.meaning_id && setActiveToken(seg)}
                        className={`inline-flex flex-col items-center rounded-lg px-1 transition ${
                          seg.meaning_id
                            ? "cursor-pointer hover:bg-[#FBECE9] hover:text-[#E03E2D]"
                            : "cursor-default"
                        }`}
                      >
                        <ruby>
                          {seg.text}
                          {showFurigana && seg.reading && (
                            <rt className="text-xs font-semibold text-[#E03E2D]">
                              {seg.reading}
                            </rt>
                          )}
                        </ruby>
                        {showRomaji && !isPunctuation && hasKanaOnlyOrReading && rom && (
                          <span className="font-sans text-[11px] font-semibold leading-tight text-[#555049]">
                            {rom}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeToken && (
                  <div className="rounded-xl border-2 border-[#141416] bg-[#FBECE9] p-3.5 text-sm">
                    <span className="font-jp font-black text-[#141416]">
                      {activeToken.text}
                    </span>
                    {activeToken.reading && (
                      <span className="font-jp ml-2 font-bold text-[#E03E2D]">
                        ({activeToken.reading})
                      </span>
                    )}
                    <span className="ml-2 font-medium text-[#141416]">
                      — {activeToken.meaning_id}
                    </span>
                  </div>
                )}

                {showTranslation && (
                  <div className="rounded-xl border-2 border-[#141416]/25 bg-[#FAF6EE] p-4 text-sm text-[#555049]">
                    <strong className="text-[#141416]">Terjemahan Bahasa Indonesia:</strong>{" "}
                    {selected.translation_id}
                  </div>
                )}
              </div>

              <div className="pop-card space-y-4 rounded-2xl p-6 lg:col-span-4">
                <h3 className="text-base font-black text-[#141416]">
                  Pertanyaan Pemahaman
                </h3>
                {selected.comprehension_questions.map((q, idx) => (
                  <div key={idx} className="space-y-2 border-b border-[#141416]/15 pb-4 last:border-0">
                    <p className="text-sm font-bold text-[#141416]">
                      {idx + 1}. {q.question_id}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={graded}
                          onClick={() => setAnswers((p) => ({ ...p, [idx]: oIdx }))}
                          className={`w-full rounded-xl border-2 px-3 py-2 text-left text-xs font-semibold transition ${
                            graded
                              ? oIdx === q.correct_index
                                ? "border-[#1F7A5A] bg-[#E6F4EE] font-bold text-[#1F7A5A]"
                                : answers[idx] === oIdx
                                  ? "border-[#E03E2D] bg-[#FBECE9] text-[#E03E2D]"
                                  : "border-[#141416]/20 bg-[#FAF6EE]"
                              : answers[idx] === oIdx
                                ? "border-[#E03E2D] bg-[#FBECE9] font-bold"
                                : "border-[#141416]/20 bg-[#FAF6EE] hover:border-[#141416]"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {graded && (
                      <p className="text-xs text-[#555049]">{q.explanation_id}</p>
                    )}
                  </div>
                ))}

                {!graded && (
                  <button
                    type="button"
                    onClick={submitComprehension}
                    className="w-full rounded-xl border-2 border-[#141416] bg-[#E03E2D] py-2.5 text-sm font-black text-white shadow-[3px_3px_0_#141416] transition hover:-translate-y-0.5"
                  >
                    Periksa Pemahaman
                  </button>
                )}
              </div>
            </div>

            {/* AI Microphone Pronunciation Coach */}
            <PronunciationMicCoach
              expectedJapanese={fullJapaneseText}
              expectedReading={fullReadingText}
              expectedRomaji={fullRomajiText}
            />
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
