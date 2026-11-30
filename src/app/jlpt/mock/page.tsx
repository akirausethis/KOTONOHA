"use client";

import { Clock, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { QuizRunner } from "@/components/QuizRunner";
import type { QuizQuestion } from "@/lib/quiz/engine";

export default function JlptMockExamPage() {
  const [level, setLevel] = useState("N5");
  const [minutesLimit, setMinutesLimit] = useState(15);
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!started || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [started, secondsLeft]);

  const startExam = async () => {
    setLoading(true);
    try {
      const [kanjiRes, vocabRes, grammarRes] = await Promise.all([
        fetch(`/api/quiz/generate?mode=kanji&jlpt=${level}&count=5&seed=mock-k-${Date.now()}`).then((r) => r.json()),
        fetch(`/api/quiz/generate?mode=vocabulary&jlpt=${level}&count=6&seed=mock-v-${Date.now()}`).then((r) => r.json()),
        fetch(`/api/quiz/generate?mode=grammar&jlpt=${level}&count=4&seed=mock-g-${Date.now()}`).then((r) => r.json()),
      ]);
      const combined: QuizQuestion[] = [
        ...(kanjiRes.questions ?? []),
        ...(vocabRes.questions ?? []),
        ...(grammarRes.questions ?? []),
      ];
      setQuestions(combined);
      setSecondsLeft(minutesLimit * 60);
      setStarted(true);
    } finally {
      setLoading(false);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <AppShell
      title="Simulasi Ujian Latihan JLPT (N5–N1)"
      subtitle="Latihan berwaktu gabungan Kanji, Kosakata, dan Tata Bahasa. Catatan: Ini adalah simulasi latihan KOTONOHA, bukan naskah ujian resmi JEES/Japan Foundation."
    >
      {!started ? (
        <div className="pop-card mx-auto max-w-xl space-y-5 rounded-2xl p-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#141416]">
              Pilih Level Simulasi JLPT
            </label>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {(["N5", "N4", "N3", "N2", "N1"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLevel(l)}
                  className={`rounded-xl border-2 py-2.5 text-sm font-black transition ${
                    level === l
                      ? "border-[#141416] bg-[#E03E2D] text-white shadow-[2px_2px_0_#141416]"
                      : "border-[#141416]/30 bg-[#FAF6EE]"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#141416]">
              Batas Waktu ({minutesLimit} menit)
            </label>
            <input
              type="range"
              min={5}
              max={45}
              step={5}
              value={minutesLimit}
              onChange={(e) => setMinutesLimit(Number(e.target.value))}
              className="mt-2 w-full accent-[#E03E2D]"
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void startExam()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#141416] bg-[#E03E2D] py-3 text-sm font-black text-white shadow-[3px_3px_0_#141416] transition hover:-translate-y-0.5"
          >
            <Play className="h-4 w-4" />
            {loading ? "Menyiapkan Soal Simulasi..." : `Mulai Simulasi JLPT ${level}`}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[#E7E2D8] bg-white px-4 py-3 text-sm font-bold">
            <span>Simulasi Latihan JLPT {level}</span>
            <span className="inline-flex items-center gap-1.5 text-[#C83E2B]">
              <Clock className="h-4 w-4" />
              {mins}:{secs}
            </span>
          </div>
          <QuizRunner
            questions={questions}
            quizMode={`jlpt_mock_${level}`}
            jlptLevel={level}
            onGenerateNext={() => void startExam()}
          />
        </div>
      )}
    </AppShell>
  );
}
