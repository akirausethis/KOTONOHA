"use client";

import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { QuizRunner } from "@/components/QuizRunner";
import type { QuizQuestion } from "@/lib/quiz/engine";

const MODES = [
  { key: "hiragana", label: "Hiragana" },
  { key: "katakana", label: "Katakana" },
  { key: "kanji", label: "Kanji" },
  { key: "vocabulary", label: "Kosakata" },
  { key: "grammar", label: "Tata Bahasa" },
  { key: "listening", label: "Menyimak" },
];

export default function QuizModePage() {
  const [mode, setMode] = useState("vocabulary");
  const [jlpt, setJlpt] = useState("N5");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [roundKey, setRoundKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const recentIdsRef = useRef<number[]>([]);

  const fetchQuiz = useCallback(async (m: string, j: string, resetHistory = false) => {
    setLoading(true);
    if (resetHistory) {
      recentIdsRef.current = [];
    }
    try {
      const excludeParam = recentIdsRef.current.slice(-40).join(",");
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await fetch(
        `/api/quiz/generate?mode=${m}&jlpt=${j}&count=10&seed=${seed}&excludeIds=${excludeParam}`
      );
      const d = await res.json();
      const qs = (d.questions ?? []) as QuizQuestion[];
      recentIdsRef.current = [
        ...recentIdsRef.current,
        ...qs.map((q) => q.relatedItemId),
      ].slice(-60);
      setQuestions(qs);
      setRoundKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchQuiz(mode, jlpt, true);
  }, [mode, jlpt, fetchQuiz]);

  return (
    <AppShell
      title="Mode Kuis Adaptif Tak Terbatas"
      subtitle="Soal digenerate secara dinamis dari kamus penuh dengan variasi format dan pengecoh nyata agar tidak repetitif."
    >
      <div className="space-y-6">
        <div className="washi-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMode(m.key)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  mode === m.key
                    ? "border-[#E03E2D] bg-gradient-to-r from-[#E03E2D] to-[#C43324] text-white shadow-sm"
                    : "border-[#E2D7C5] bg-[#FBF7EE] text-[#1C1917] hover:border-[#E03E2D]/40"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {mode !== "hiragana" && mode !== "katakana" && (
              <select
                value={jlpt}
                onChange={(e) => setJlpt(e.target.value)}
                aria-label="Level JLPT kuis"
                className="rounded-xl border border-[#E2D7C5] bg-[#FBF7EE] px-3 py-2 text-xs font-bold"
              >
                {(["N5", "N4", "N3", "N2", "N1"] as const).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    JLPT {lvl}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => void fetchQuiz(mode, jlpt, false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B2636] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#E03E2D]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate Soal Baru
            </button>
          </div>
        </div>

        {loading ? (
          <div className="h-72 animate-pulse rounded-2xl bg-[#E2D7C5]/50" />
        ) : (
          <QuizRunner
            key={roundKey}
            questions={questions}
            quizMode={mode}
            jlptLevel={jlpt}
            onGenerateNext={() => void fetchQuiz(mode, jlpt, false)}
          />
        )}
      </div>
    </AppShell>
  );
}
