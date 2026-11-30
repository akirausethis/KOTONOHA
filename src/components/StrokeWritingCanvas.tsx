"use client";

import { CheckCircle2, Eye, EyeOff, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CelebrationModal } from "./CelebrationModal";
import type { KanjiStrokePath } from "@/lib/types/japanese";

interface StrokeWritingCanvasProps {
  character: string;
  strokes?: KanjiStrokePath[];
  svgViewbox?: string;
  strokeCountMismatch?: boolean;
  kanjidicCount?: number | null;
  kanjivgCount?: number;
}

export function StrokeWritingCanvas({
  character,
  strokes = [],
  svgViewbox = "0 0 109 109",
  strokeCountMismatch = false,
  kanjidicCount,
  kanjivgCount,
}: StrokeWritingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [visibleStrokes, setVisibleStrokes] = useState<number>(strokes.length);
  const [animating, setAnimating] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [xpAwarded, setXpAwarded] = useState<number | null>(null);

  useEffect(() => {
    setVisibleStrokes(strokes.length);
    setHasDrawn(false);
  }, [strokes.length, character]);

  useEffect(() => {
    if (!animating) return;
    if (visibleStrokes >= strokes.length) {
      setAnimating(false);
      return;
    }
    const timer = setTimeout(() => {
      setVisibleStrokes((n) => n + 1);
    }, 550);
    return () => clearTimeout(timer);
  }, [animating, visibleStrokes, strokes.length]);

  const startStrokeAnimation = () => {
    if (strokes.length === 0) return;
    setVisibleStrokes(0);
    setAnimating(true);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const completeWritingSession = async () => {
    setXpAwarded(null);
    setShowCelebration(true);
    try {
      const res = await fetch("/api/learning/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_writing",
          writingCharacter: character,
          totalQuestions: 1,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d?.gamification?.xpAwarded) {
          setXpAwarded(d.gamification.xpAwarded);
        }
      }
    } catch {
      // Guest fallback
    }
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = "#1C1917";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawing(true);
    setHasDrawn(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const onPointerUp = () => {
    setDrawing(false);
  };

  return (
    <>
      <CelebrationModal
        open={showCelebration}
        onClose={() => setShowCelebration(false)}
        title={`Latihan Menulis "${character}" Selesai!`}
        japanesePraise="達筆！見事です！"
        subtitle="Urutan goresan yang konsisten membangun memori otot untuk membaca dan menulis cepat."
        xpAwarded={xpAwarded}
        primaryActionLabel="Tulis Ulang Karakter Ini"
        onPrimaryAction={clearCanvas}
      />

      <div className="washi-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#1C1917]">
              Panduan & Kanvas Menulis ({character})
            </h3>
            <p className="text-xs text-[#5C554C]">
              {strokes.length > 0
                ? `${strokes.length} goresan vektor KanjiVG`
                : "Panduan karakter referensi (aset KanjiVG tidak tersedia untuk karakter ini)"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {strokes.length > 0 && (
              <button
                type="button"
                onClick={startStrokeAnimation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2D7C5] bg-[#FBF7EE] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#E03E2D] hover:text-[#E03E2D]"
              >
                <Play className="h-3.5 w-3.5" />
                Animasi Urutan
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowGuide((g) => !g)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2D7C5] bg-[#FBF7EE] px-3 py-1.5 text-xs font-semibold text-[#1C1917]"
            >
              {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showGuide ? "Sembunyikan Panduan" : "Tampilkan Panduan"}
            </button>
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2D7C5] bg-white px-3 py-1.5 text-xs font-semibold text-[#5C554C] hover:text-[#E03E2D]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Bersihkan
            </button>
          </div>
        </div>

        {strokeCountMismatch && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Catatan dataset: KANJIDIC2 mencatat {kanjidicCount} goresan sedangkan SVG KanjiVG menggambar {kanjivgCount} path goresan.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {/* KanjiVG Animation / Reference Box */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2D7C5] bg-[#FBF7EE] p-4">
            <div className="relative h-56 w-56 rounded-xl border border-dashed border-[#D6CFC2] bg-white">
              <svg viewBox="0 0 109 109" className="h-full w-full">
                <line x1="54.5" y1="0" x2="54.5" y2="109" stroke="#EAE4DA" strokeDasharray="3 3" />
                <line x1="0" y1="54.5" x2="109" y2="54.5" stroke="#EAE4DA" strokeDasharray="3 3" />
              </svg>
              {strokes.length > 0 ? (
                <svg
                  viewBox={svgViewbox}
                  className="absolute inset-0 h-full w-full"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {strokes.map((st, idx) => (
                    <path
                      key={st.id || idx}
                      d={st.d}
                      stroke={idx === visibleStrokes - 1 && animating ? "#E03E2D" : "#1C1917"}
                      strokeWidth="4"
                      opacity={idx < visibleStrokes ? 1 : 0.1}
                    />
                  ))}
                </svg>
              ) : (
                <div className="font-jp absolute inset-0 flex items-center justify-center text-8xl font-normal text-[#1C1917]">
                  {character}
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-[#5C554C]">
              {strokes.length > 0
                ? `Menampilkan ${visibleStrokes}/${strokes.length} goresan (KanjiVG CC BY-SA 3.0)`
                : "Tampilan karakter referensi"}
            </p>
          </div>

          {/* Interactive Drawing Pad */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2D7C5] bg-[#FBF7EE] p-4">
            <div className="relative h-56 w-56 overflow-hidden rounded-xl border border-[#D6CFC2] bg-white">
              {showGuide && (
                <div className="font-jp pointer-events-none absolute inset-0 flex items-center justify-center text-8xl text-[#1C1917]/10 select-none">
                  {character}
                </div>
              )}
              <canvas
                ref={canvasRef}
                width={280}
                height={280}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                className="relative z-10 h-full w-full touch-none cursor-crosshair"
              />
            </div>
            <p className="mt-2 text-xs text-[#5C554C]">
              Tulis di kotak ini lalu klik tombol selesai di bawah
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!hasDrawn}
            onClick={() => void completeWritingSession()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1F7A5A] to-[#175F46] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#1F7A5A]/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCircle2 className="h-4 w-4" />
            Selesai Latihan Menulis (+XP)
          </button>
        </div>
      </div>
    </>
  );
}
