import { GoogleGenAI, type ContentListUnion } from "@google/genai";

const MODEL_PRIORITY = [
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
] as const;

export async function generateWithGeminiFallback(params: {
  apiKey: string;
  contents: ContentListUnion;
  responseMimeType?: string;
}): Promise<{ text: string; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  let lastError: unknown = null;

  for (const model of MODEL_PRIORITY) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.responseMimeType
          ? { responseMimeType: params.responseMimeType }
          : undefined,
      });
      const text = response.text;
      if (text) {
        return { text, modelUsed: model };
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Semua model Gemini sementara tidak dapat dijangkau.");
}
