"use client";

import { ArrowRight, CheckCircle2, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { useState } from "react";
import { CelebrationModal } from "./CelebrationModal";
import { JapaneseAudioButton } from "./JapaneseAudioButton";
import { gradeQuizSession, type QuizQuestion } from "@/lib/quiz/engine";

interface QuizRunnerProps {
  questions: QuizQuestion[];
  quizMode: string;
  jlptLevel?: string;
  onComplete?: (summary: { total: number; correct: number; scorePct: number }) => void;
  onGenerateNext?: () => void;
}

export function QuizRunner({
  questions,
  quizMode,
  jlptLevel = "N5",
  onComplete,
  onGenerateNext,
}: QuizRunnerProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [submittedCurrent, setSubmittedCurrent] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const [xpFeedback, setXpFeedback] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [finalScorePct, setFinalScorePct] = useState(0);

  if (questions.length === 0) {
    return (
      <div className="washi-card rounded-2xl p-8 text-center">
        <p className="text-sm text-[#5C554C]">
          Belum ada soal tersedia untuk filter ini. Pastikan database kamus sudah terisi.
        </p>
      </div>
    );
  }

  const current = questions[index];
  const progressPct = Math.round(((index + (submittedCurrent ? 1 : 0)) / questions.length) * 100);

  const handleSubmitOption = () => {
    if (!selected || submittedCurrent) return;
    setAnswers((prev) => ({ ...prev, [current.id]: selected }));
    setSubmittedCurrent(true);
  };

  const handleNext = async () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelected(null);
      setSubmittedCurrent(false);
    } else {
      const finalAnswers = { ...answers, [current.id]: selected ?? "" };
      const graded = gradeQuizSession(questions, finalAnswers);
      setFinalScorePct(graded.scorePct);
      setFinished(true);
      setShowModal(true);

      try {
        const res = await fetch("/api/learning/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "complete_quiz",
            quizMode,
            jlptLevel,
            totalQuestions: graded.total,
            correctAnswers: graded.correct,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.gamification?.xpAwarded) {
            setXpFeedback(data.gamification.xpAwarded);
          }
        }
      } catch {
        // Guest mode: quiz works offline without erroring
      }
      onComplete?.({
        total: graded.total,
        correct: graded.correct,
        scorePct: graded.scorePct,
      });
    }
  };

  const handleRestart = () => {
    setIndex(0);
    setSelected(null);
    setSubmittedCurrent(false);
    setAnswers({});
    setFinished(false);
    setXpFeedback(null);
    setShowModal(false);
    onGenerateNext?.();
  };

  if (finished) {
    const graded = gradeQuizSession(questions, answers);
    return (
      <>
        <CelebrationModal
          open={showModal}
          onClose={() => setShowModal(false)}
          title="Kuis Selesai!"
          japanesePraise={finalScorePct >= 80 ? "見事！素晴らしい！" : "よく頑張りました！"}
          subtitle={`Kamu menjawab benar ${graded.correct} dari ${graded.total} soal pada sesi ini.`}
          scorePct={graded.scorePct}
          xpAwarded={xpFeedback}
          primaryActionLabel={onGenerateNext ? "Buat Soal Baru" : undefined}
          onPrimaryAction={onGenerateNext ? handleRestart : undefined}
        />

        <div className="washi-card space-y-6 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D7C5] pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C554C]">
                Hasil Sesi Kuis
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#1C1917]">
                Skor Anda: {graded.scorePct}% ({graded.correct}/{graded.total} benar)
              </h2>
            </div>
            {xpFeedback !== null && (
              <span className="rounded-full bg-[#E6F4EE] px-4 py-1.5 text-sm font-bold text-[#1F7A5A]">
                +{xpFeedback} XP Tersimpan
              </span>
            )}
          </div>

          <div className="space-y-3">
            {graded.results.map((r, idx) => {
              const q = questions[idx];
              return (
                <div
                  key={r.questionId}
                  className={`rounded-xl border p-4 ${
                    r.isCorrect
                      ? "border-[#1F7A5A]/30 bg-[#E6F4EE]/60"
                      : "border-[#E03E2D]/30 bg-[#FBECE9]/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {idx + 1}. {q.japaneseTarget ? `${q.japaneseTarget} — ` : ""}
                        {q.prompt}
                      </p>
                      <p className="mt-1 text-xs text-[#5C554C]">
                        Jawaban Anda:{" "}
                        <span className="font-semibold text-[#1C1917]">
                          {r.userAnswer || "(kosong)"}
                        </span>{" "}
                        · Kunci:{" "}
                        <span className="font-semibold text-[#1F7A5A]">
                          {r.correctAnswer}
                        </span>
                      </p>
                      <p className="mt-2 text-xs text-[#1C1917]/85">{r.explanationId}</p>
                    </div>
                    {r.isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1F7A5A]" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-[#E03E2D]" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E03E2D] to-[#C43324] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#E03E2D]/20 transition hover:brightness-105"
            >
              {onGenerateNext ? <Sparkles className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
              {onGenerateNext ? "Generate Paket Soal Baru" : "Ulangi Kuis"}
            </button>
          </div>
        </div>
      </>
    );
  }

  const isCorrectCurrent =
    submittedCurrent &&
    (selected ?? "").trim().toLowerCase() ===
      current.correctAnswer.trim().toLowerCase();

  return (
    <div className="washi-card relative overflow-hidden rounded-2xl p-6 sm:p-8">
      <div
        aria-hidden="true"
        className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-[#E03E2D] via-[#D99B26] to-[#1F7A5A]"
      />

      {/* Animated Progress Bar */}
      <div className="mb-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[#5C554C]">
          <span>
            Soal {index + 1} dari {questions.length}
          </span>
          <span className="rounded-full border border-[#E2D7C5] bg-[#FBF7EE] px-3 py-0.5 text-[#1C1917]">
            {current.sourceProvenance} · {current.jlptLevel}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#EBE2D0]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E03E2D] to-[#D99B26] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="mb-6">
        <p className="text-base font-bold text-[#1C1917]">{current.prompt}</p>
        {current.japaneseTarget && (
          <div className="bg-genkouyoushi mt-4 inline-flex flex-wrap items-center gap-4 rounded-2xl border border-[#E2D7C5] px-6 py-4">
            <div>
              <span className="font-jp-serif text-5xl font-bold text-[#1C1917]">
                {current.japaneseReading && current.type !== "reading_selection" ? (
                  <ruby>
                    {current.japaneseTarget}
                    <rt className="font-jp text-xs font-bold text-[#E03E2D]">
                      {current.japaneseReading}
                    </rt>
                  </ruby>
                ) : (
                  current.japaneseTarget
                )}
              </span>
              {current.japaneseRomaji && current.type !== "reading_selection" && (
                <p className="mt-1 text-xs font-bold text-[#555049]">
                  {current.japaneseRomaji}
                </p>
              )}
            </div>
            {current.audioText && (
              <JapaneseAudioButton text={current.audioText} label="Dengar" />
            )}
          </div>
        )}
        {!current.japaneseTarget && current.audioText && (
          <div className="mt-4">
            <JapaneseAudioButton
              text={current.audioText}
              label="Putar Audio Soal"
              showSpeedToggle
            />
          </div>
        )}
        {current.promptSubtext && (
          <p className="font-jp mt-2.5 text-sm font-medium text-[#5C554C]">
            {current.promptSubtext}
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Pilihan jawaban">
        {current.options.map((opt) => {
          const isPicked = selected === opt;
          const isKey = opt === current.correctAnswer;
          let style =
            "border-[#E2D7C5] bg-[#FBF7EE] text-[#1C1917] hover:-translate-y-0.5 hover:border-[#E03E2D]/50 hover:shadow-xs";
          if (submittedCurrent) {
            if (isKey) {
              style = "border-[#1F7A5A] bg-[#E6F4EE] text-[#1F7A5A] shadow-xs";
            } else if (isPicked && !isKey) {
              style = "border-[#E03E2D] bg-[#FBECE9] text-[#E03E2D]";
            } else {
              style = "border-[#E2D7C5] bg-[#FBF7EE]/60 text-[#5C554C]";
            }
          } else if (isPicked) {
            style = "border-[#E03E2D] bg-[#FBECE9] text-[#1C1917] ring-2 ring-[#E03E2D]/25";
          }

          return (
            <button
              key={opt}
              type="button"
              disabled={submittedCurrent}
              onClick={() => setSelected(opt)}
              className={`font-jp rounded-xl border px-4 py-3.5 text-left text-base font-semibold transition ${style}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {submittedCurrent && (
        <div
          className={`mt-5 rounded-xl border p-4 text-sm ${
            isCorrectCurrent
              ? "border-[#1F7A5A]/40 bg-[#E6F4EE] text-[#1C1917]"
              : "border-[#E03E2D]/40 bg-[#FBECE9] text-[#1C1917]"
          }`}
        >
          <p className="font-bold">
            {isCorrectCurrent ? "Benar!" : `Kurang tepat. Jawaban yang benar: ${current.correctAnswer}`}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#1C1917]/85">
            {current.explanationId}
          </p>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        {!submittedCurrent ? (
          <button
            type="button"
            disabled={!selected}
            onClick={handleSubmitOption}
            className="rounded-xl bg-gradient-to-r from-[#E03E2D] to-[#C43324] px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-[#E03E2D]/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Periksa Jawaban
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B2636] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#E03E2D]"
          >
            {index + 1 < questions.length ? "Soal Berikutnya" : "Selesaikan & Lihat Hasil"}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
