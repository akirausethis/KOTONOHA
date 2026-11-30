"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";

const PLACEMENT_QUESTIONS = [
  {
    id: "p1",
    level: "Kana",
    prompt: "Bagaimana cara membaca huruf Hiragana 「あ」?",
    options: ["a", "i", "u", "o"],
    correct: "a",
  },
  {
    id: "p2",
    level: "Kana",
    prompt: "Huruf Katakana 「シ」 dibaca sebagai...",
    options: ["tsu", "shi", "so", "n"],
    correct: "shi",
  },
  {
    id: "p3",
    level: "N5",
    prompt: "Apa arti kata 「食べる」(たべる)?",
    options: ["Minum", "Makan", "Tidur", "Pergi"],
    correct: "Makan",
  },
  {
    id: "p4",
    level: "N4",
    prompt: "Apa arti pola 「〜たことがある」?",
    options: [
      "Harus melakukan sesuatu",
      "Pernah melakukan sesuatu",
      "Ingin melakukan sesuatu",
      "Sedang mencoba melakukan",
    ],
    correct: "Pernah melakukan sesuatu",
  },
  {
    id: "p5",
    level: "N3",
    prompt: "Apa perbedaan utama 「おかげで」 dan 「せいで」?",
    options: [
      "おかげで untuk hasil positif, せいで untuk hasil negatif",
      "Keduanya selalu bermakna negatif",
      "おかげで hanya untuk waktu lampau",
      "Tidak ada perbedaan nuansa",
    ],
    correct: "おかげで untuk hasil positif, せいで untuk hasil negatif",
  },
];

export default function AssessmentPage() {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [recommended, setRecommended] = useState<string>("Pemula");

  const handleEvaluate = async () => {
    const scoreByLevel: Record<string, boolean> = {};
    PLACEMENT_QUESTIONS.forEach((q) => {
      scoreByLevel[q.id] = answers[q.id] === q.correct;
    });

    let rec: "Pemula" | "Kana" | "N5" | "N4" | "N3" = "Pemula";
    if (scoreByLevel.p1 && !scoreByLevel.p2) rec = "Kana";
    if (scoreByLevel.p1 && scoreByLevel.p2) rec = "N5";
    if (rec === "N5" && scoreByLevel.p3) rec = "N4";
    if (rec === "N4" && scoreByLevel.p4) rec = "N3";

    setRecommended(rec);
    setSubmitted(true);

    try {
      await fetch("/api/learning/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          profileUpdates: {
            initial_level_assessed: rec,
            current_jlpt_target: rec === "Pemula" || rec === "Kana" ? "N5" : rec,
          },
        }),
      });
    } catch {
      // Guest fallback
    }
  };

  return (
    <AppShell
      title="Asesmen Level Awal Bahasa Jepang"
      subtitle="Jawab 5 pertanyaan singkat ini untuk merekomendasikan titik awal belajar Anda."
    >
      <div className="mx-auto max-w-2xl space-y-5">
        {PLACEMENT_QUESTIONS.map((q, i) => (
          <div
            key={q.id}
            className="rounded-2xl border border-[#E7E2D8] bg-white p-5"
          >
            <p className="text-xs font-semibold text-[#57534E]">
              Pertanyaan {i + 1} · Tahap {q.level}
            </p>
            <p className="font-jp mt-1.5 text-base font-semibold text-[#1C1917]">
              {q.prompt}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={submitted}
                  onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                    answers[q.id] === opt
                      ? "border-[#C83E2B] bg-[#FDF2F0] font-semibold text-[#1C1917]"
                      : "border-[#E7E2D8] bg-[#FAF8F5] text-[#1C1917]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}

        {!submitted ? (
          <button
            type="button"
            onClick={handleEvaluate}
            className="w-full rounded-xl bg-[#C83E2B] py-3 text-sm font-semibold text-white transition hover:bg-[#a93221]"
          >
            Selesaikan Asesmen & Lihat Rekomendasi
          </button>
        ) : (
          <div className="rounded-2xl border border-[#2B5B4E]/30 bg-[#EEF5F3] p-6">
            <h2 className="text-lg font-bold text-[#1C1917]">
              Rekomendasi Titik Awal: {recommended}
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              {recommended === "Pemula"
                ? "Sebaiknya mulai dari modul Hiragana dasar agar fondasi membaca Anda kuat."
                : `Anda sudah memiliki bekal yang baik. Jalur ${recommended} dan ulasan FSRS telah disiapkan.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={recommended === "Pemula" ? "/kana/hiragana" : "/dashboard"}
                className="rounded-xl bg-[#1C1917] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C83E2B]"
              >
                {recommended === "Pemula" ? "Mulai Belajar Hiragana" : "Buka Dashboard Belajar"}
              </Link>
              <Link
                href="/jlpt"
                className="rounded-xl border border-[#E7E2D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#1C1917]"
              >
                Lihat Peta Jalur JLPT
              </Link>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
