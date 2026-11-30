"use client";

import { AlertTriangle, Bot, Flag, Send } from "lucide-react";
import { useState } from "react";

interface AiTutorWidgetProps {
  contextType: "kanji" | "vocabulary" | "grammar" | "sentence" | "general";
  contextKey: string;
  suggestedPrompt: string;
}

export function AiTutorWidget({
  contextType,
  contextKey,
  suggestedPrompt,
}: AiTutorWidgetProps) {
  const [question, setQuestion] = useState(suggestedPrompt);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reported, setReported] = useState(false);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    setReported(false);
    try {
      const res = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contextType, contextKey, question }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menghubungi AI Tutor.");
      } else {
        setAnswer(data.explanation);
        setDisclaimer(data.disclaimer);
      }
    } catch {
      setError("Koneksi gagal saat menghubungi AI Tutor.");
    } finally {
      setLoading(false);
    }
  };

  const handleReport = async () => {
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "ai_explanation",
        targetId: `${contextType}:${contextKey}`,
        reason: "Penjelasan AI perlu ditinjau ulang",
        details: answer?.slice(0, 500),
      }),
    });
    setReported(true);
  };

  return (
    <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
      <div className="flex items-center gap-2">
        <Bot className="h-5 w-5 text-[#2D4B73]" />
        <h3 className="text-base font-bold text-[#1C1917]">
          Tanya AI Tutor KOTONOHA
        </h3>
      </div>
      <p className="mt-1 text-xs text-[#57534E]">
        Asisten opsional berbasis data kamus terverifikasi. Fakta kamus dipisahkan dari penjelasan AI.
      </p>

      <form onSubmit={handleAsk} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Tanyakan nuansa, cara pakai, atau pembeda kata..."
          className="flex-1 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#C83E2B] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2D4B73] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1e3554] disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {loading ? "Memproses..." : "Tanya"}
        </button>
      </form>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {answer && (
        <div className="mt-4 space-y-3 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4">
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#1C1917]">
            {answer}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E2D8] pt-2.5 text-[11px] text-[#57534E]">
            <span>{disclaimer}</span>
            <button
              type="button"
              onClick={handleReport}
              disabled={reported}
              className="inline-flex items-center gap-1 font-medium text-[#C83E2B] hover:underline disabled:opacity-60"
            >
              <Flag className="h-3 w-3" />
              {reported ? "Laporan terkirim" : "Laporkan kekeliruan"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
