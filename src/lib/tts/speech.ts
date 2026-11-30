export interface SpeechAvailability {
  supported: boolean;
  hasJapaneseVoice: boolean;
  voiceName: string | null;
}

export function checkJapaneseSpeechSupport(): SpeechAvailability {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { supported: false, hasJapaneseVoice: false, voiceName: null };
  }
  const voices = window.speechSynthesis.getVoices();
  const jaVoice = voices.find((v) =>
    v.lang.toLowerCase().startsWith("ja")
  );
  return {
    supported: true,
    hasJapaneseVoice: Boolean(jaVoice),
    voiceName: jaVoice?.name ?? null,
  };
}

export function speakJapanese(
  text: string,
  rate: number = 1.0
): { ok: boolean; reason?: string } {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return {
      ok: false,
      reason: "Browser ini tidak mendukung Web Speech API untuk audio.",
    };
  }
  const voices = window.speechSynthesis.getVoices();
  const jaVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ja"));

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = Math.min(1.4, Math.max(0.6, rate));
  if (jaVoice) {
    utterance.voice = jaVoice;
  }
  window.speechSynthesis.speak(utterance);
  return { ok: true };
}
