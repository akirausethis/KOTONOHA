"use client";

import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { QuizRunner } from "@/components/QuizRunner";
import { checkJapaneseSpeechSupport } from "@/lib/tts/speech";
import type { QuizQuestion } from "@/lib/quiz/engine";

export default function ListeningPracticePage() {
  const [jlpt, setJlpt] = useState("N5");
  const [mode, setMode] = useState<"listening" | "hiragana" | "katakana">("listening");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [roundKey, setRoundKey] = useState(0);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [loading, setLoading] = useState(true);
  const recentIdsRef = useRef<number[]>([]);

  useEffect(() => {
    const sup = checkJapaneseSpeechSupport();
    setSpeechSupported(sup.supported);
  }, []);

  const loadQuestions = useCallback(async (m: string, lvl: string, reset = false) => {
    setLoading(true);
    if (reset) recentIdsRef.current = [];
    try {
      const excludeParam = recentIdsRef.current.slice(-40).join(",");
      const seed = `listen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const res = await fetch(
        `/api/quiz/generate?mode=${m}&jlpt=${lvl}&count=8&seed=${seed}&excludeIds=${excludeParam}`
      );
      const d = await res.json();
      const qs = (d.questions ?? []) as QuizQuestion[];
      recentIdsRef.current = [...recentIdsRef.current, ...qs.map((q) => q.relatedItemId)].slice(-60);
      setQuestions(qs);
      setRoundKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuestions(mode, jlpt, true);
  }, [mode, jlpt, loadQuestions]);

  return (
    <AppShell
      title="Latihan Menyimak (聴解練習)"
      subtitle="Putar pelafalan bahasa Jepang (Web Speech ja-JP) dengan kontrol kecepatan dan soal baru yang selalu bervariasi."
    >
      <div className="space-y-6">
        {!speechSupported && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            Browser Anda tidak menyediakan Web Speech API untuk sintesis suara Jepang. Gunakan Chrome/Edge/Safari modern untuk memutar audio menyimak.
          </div>
        )}

        <div className="washi-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              ["hiragana", "Bunyi Hiragana"],
              ["katakana", "Bunyi Katakana"],
              ["listening", "Kosakata JLPT"],
            ].map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k as "listening" | "hiragana" | "katakana")}
                className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
                  mode === k
                    ? "border-[#E03E2D] bg-gradient-to-r from-[#E03E2D] to-[#C43324] text-white"
                    : "border-[#E2D7C5] bg-[#FBF7EE]"
                }`}
              >
                {l}
              </button>
            ))}

            {mode === "listening" && (
              <select
                value={jlpt}
                onChange={(e) => setJlpt(e.target.value)}
                className="rounded-xl border border-[#E2D7C5] bg-[#FBF7EE] px-3 py-2 text-xs font-bold"
              >
                {(["N5", "N4", "N3", "N2", "N1"] as const).map((l) => (
                  <option key={l} value={l}>JLPT {l}</option>
                ))}
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={() => void loadQuestions(mode, jlpt, false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B2636] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#E03E2D]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate Audio Baru
          </button>
        </div>

        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl bg-[#E2D7C5]/50" />
        ) : (
          <QuizRunner
            key={roundKey}
            questions={questions}
            quizMode={`listening_${mode}`}
            jlptLevel={jlpt}
            onGenerateNext={() => void loadQuestions(mode, jlpt, false)}
          />
        )}
      </div>
    </AppShell>
  );
}
