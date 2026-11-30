"use client";

import { Mic, Sparkles, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CelebrationModal } from "./CelebrationModal";

interface PronunciationMicCoachProps {
  expectedJapanese: string;
  expectedReading: string;
  expectedRomaji: string;
}

interface EvaluationResult {
  score: number;
  grade: string;
  heardTranscript: string;
  strengths: string;
  improvements: string;
  xpAwarded: number | null;
}

export function PronunciationMicCoach({
  expectedJapanese,
  expectedReading,
  expectedRomaji,
}: PronunciationMicCoachProps) {
  const [recording, setRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setResult(null);
    setAudioUrl(null);
    setError(null);
  }, [expectedJapanese]);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const startRecording = async () => {
    setError(null);
    setResult(null);
    setSeconds(0);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Browser Anda tidak mendukung akses mikrofon (getUserMedia).");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        streamRef.current?.getTracks().forEach((tr) => tr.stop());
        void evaluateAudio(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError(
        "Izin mikrofon ditolak atau tidak ditemukan. Pastikan izin mikrofon aktif di browser."
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const evaluateAudio = async (blob: Blob) => {
    setEvaluating(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("audio", blob, "speech.webm");
      fd.append("expectedJapanese", expectedJapanese);
      fd.append("expectedReading", expectedReading);
      fd.append("expectedRomaji", expectedRomaji);

      const res = await fetch("/api/ai/pronunciation", {
        method: "POST",
        body: fd,
      });
      const rawText = await res.text();
      let data: EvaluationResult & { error?: string } = {
        score: 0,
        grade: "Perlu Latihan",
        heardTranscript: "",
        strengths: "",
        improvements: "",
        xpAwarded: null,
      };
      try {
        data = JSON.parse(rawText);
      } catch {
        setError(`Server mengembalikan respons non-JSON (HTTP ${res.status}). Pastikan dev server sudah direstart.`);
        return;
      }

      if (!res.ok) {
        setError(data.error || `Gagal mengevaluasi pelafalan (HTTP ${res.status}).`);
      } else {
        setResult(data);
        if (data.score >= 70) {
          setShowCelebration(true);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `Gagal terhubung ke server AI Pelafalan: ${err.message}`
          : "Gagal terhubung ke server AI Pelafalan."
      );
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <>
      <CelebrationModal
        open={showCelebration}
        onClose={() => setShowCelebration(false)}
        title="Pelafalan Kamu Bagus!"
        japanesePraise="発音が素晴らしい！"
        subtitle={`Penilaian AI untuk bacaanmu: ${result?.grade ?? "Baik"}. ${result?.strengths ?? ""}`}
        scorePct={result?.score}
        xpAwarded={result?.xpAwarded}
      />

      <div className="pop-card relative overflow-hidden rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded bg-[#141416] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#E2A428]">
              <Sparkles className="h-3 w-3" />
              AI Pronunciation Check
            </span>
            <h3 className="mt-1.5 text-base font-black text-[#141416]">
              Uji Pelafalan Bacaan via Mikrofon
            </h3>
            <p className="text-xs text-[#555049]">
              Baca teks di atas dengan lantang, lalu biarkan AI menilai kejelasan mora, vokal panjang, dan intonasimu.
            </p>
          </div>

          {!recording ? (
            <button
              type="button"
              disabled={evaluating}
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141416] bg-[#E03E2D] px-4 py-2.5 text-sm font-black text-white shadow-[3px_3px_0_#141416] transition hover:-translate-y-0.5 disabled:opacity-50"
            >
              <Mic className="h-4 w-4" />
              {evaluating ? "AI Sedang Menilai..." : "Rekam Suara"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex animate-pulse items-center gap-2 rounded-xl border-2 border-[#141416] bg-[#141416] px-4 py-2.5 text-sm font-black text-[#E2A428] shadow-[3px_3px_0_#E03E2D]"
            >
              <Square className="h-4 w-4 fill-current" />
              Stop & Nilai ({seconds}s)
            </button>
          )}
        </div>

        {audioUrl && (
          <div className="mt-3">
            <audio controls src={audioUrl} className="h-9 w-full" />
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl border border-[#E03E2D]/40 bg-[#FBECE9] p-3 text-xs font-semibold text-[#E03E2D]">
            {error}
          </p>
        )}

        {result && (
          <div className="mt-4 space-y-3 rounded-xl border-2 border-[#141416] bg-[#FAF6EE] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-lg border-2 border-[#141416] px-3 py-1 text-lg font-black ${
                    result.score >= 80
                      ? "bg-[#1F7A5A] text-white"
                      : result.score >= 60
                        ? "bg-[#E2A428] text-[#141416]"
                        : "bg-[#E03E2D] text-white"
                  }`}
                >
                  {result.score}/100
                </span>
                <span className="text-sm font-black text-[#141416]">
                  {result.grade}
                </span>
              </div>
              {result.xpAwarded && result.xpAwarded > 0 && (
                <span className="rounded-full bg-[#E6F4EE] px-3 py-1 text-xs font-bold text-[#1F7A5A]">
                  +{result.xpAwarded} XP
                </span>
              )}
            </div>

            {result.heardTranscript && (
              <p className="text-xs text-[#555049]">
                <strong>Yang terdengar oleh AI:</strong>{" "}
                <span className="font-jp font-semibold text-[#141416]">
                  {result.heardTranscript}
                </span>
              </p>
            )}
            <p className="text-xs text-[#141416]">
              <strong className="text-[#1F7A5A]">Bagus:</strong> {result.strengths}
            </p>
            <p className="text-xs text-[#141416]">
              <strong className="text-[#E03E2D]">Saran Perbaikan:</strong>{" "}
              {result.improvements}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
