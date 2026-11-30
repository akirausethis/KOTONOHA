"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import {
  checkJapaneseSpeechSupport,
  speakJapanese,
} from "@/lib/tts/speech";

interface JapaneseAudioButtonProps {
  text: string;
  label?: string;
  showSpeedToggle?: boolean;
  compact?: boolean;
}

export function JapaneseAudioButton({
  text,
  label = "Putar pelafalan",
  showSpeedToggle = false,
  compact = false,
}: JapaneseAudioButtonProps) {
  const [rate, setRate] = useState<number>(1.0);
  const [supported, setSupported] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const check = () => {
      const res = checkJapaneseSpeechSupport();
      setSupported(res.supported);
    };
    check();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = check;
    }
  }, []);

  const handlePlay = () => {
    const res = speakJapanese(text, rate);
    if (!res.ok) {
      setErrorMsg(res.reason ?? "Audio tidak tersedia.");
    } else {
      setErrorMsg(null);
    }
  };

  if (!supported) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E2D8] bg-[#F3EFE8] px-2.5 py-1 text-xs text-[#57534E]"
        title="Audio TTS tidak didukung browser ini"
      >
        <VolumeX className="h-3.5 w-3.5" />
        Audio tidak tersedia
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handlePlay}
        aria-label={label}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-[#E7E2D8] bg-white font-medium text-[#1C1917] transition hover:border-[#C83E2B] hover:text-[#C83E2B] focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 ${
          compact ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"
        }`}
      >
        <Volume2 className="h-4 w-4 text-[#C83E2B]" />
        {!compact && <span>{label}</span>}
      </button>

      {showSpeedToggle && (
        <div
          className="inline-flex rounded-lg border border-[#E7E2D8] bg-[#F3EFE8] p-0.5 text-xs"
          role="group"
          aria-label="Kecepatan suara"
        >
          {[0.75, 1.0, 1.2].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRate(r)}
              className={`rounded-md px-2 py-0.5 font-medium transition ${
                rate === r
                  ? "bg-white text-[#1C1917] shadow-xs"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              {r}x
            </button>
          ))}
        </div>
      )}
      {errorMsg && <span className="text-xs text-[#C83E2B]">{errorMsg}</span>}
    </div>
  );
}
