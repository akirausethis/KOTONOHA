import { NextRequest, NextResponse } from "next/server";
import { generateWithGeminiFallback } from "@/lib/ai/gemini";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { awardServerXpAndStreak, getAuthenticatedUser } from "@/lib/learning/server";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB cap

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Layanan AI pelafalan belum aktif (GEMINI_API_KEY belum tersedia)." },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Format audio multipart tidak valid." }, { status: 400 });
  }

  const audioFile = formData.get("audio");
  const expectedJapanese = String(formData.get("expectedJapanese") || "").trim();
  const expectedReading = String(formData.get("expectedReading") || "").trim();
  const expectedRomaji = String(formData.get("expectedRomaji") || "").trim();

  if (!(audioFile instanceof Blob) || audioFile.size === 0) {
    return NextResponse.json({ error: "Rekaman suara kosong. Coba rekam ulang." }, { status: 400 });
  }
  if (audioFile.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: "Ukuran audio melebihi batas 4 MB." }, { status: 413 });
  }
  if (!expectedJapanese) {
    return NextResponse.json({ error: "Teks target bahasa Jepang wajib diisi." }, { status: 400 });
  }

  const { user } = await getAuthenticatedUser();
  const admin = createAdminSupabaseClient();

  if (user && admin) {
    const oneHourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count } = await admin
      .from("ai_usage_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", oneHourAgo);

    if ((count ?? 0) >= 30) {
      return NextResponse.json(
        { error: "Batas 30 evaluasi AI per jam telah tercapai. Silakan coba lagi nanti." },
        { status: 429 }
      );
    }
  }

  const arrayBuffer = await audioFile.arrayBuffer();
  const base64Audio = Buffer.from(arrayBuffer).toString("base64");
  const mimeType = audioFile.type && audioFile.type.startsWith("audio/")
    ? audioFile.type.split(";")[0]
    : "audio/webm";

  try {
    const prompt = `Anda adalah pelatih pelafalan bahasa Jepang (日本語発音コーチ) untuk pembelajar Indonesia.
Dengarkan rekaman suara pengguna pada lampiran audio dan nilai seberapa akurat, jelas, dan alami pelafalannya dibanding kalimat target berikut:
- Kalimat Target (Jepang): ${expectedJapanese}
- Bacaan Kana: ${expectedReading || expectedJapanese}
- Romaji: ${expectedRomaji || "(lihat bacaan)"}

Berikan penilaian jujur dalam JSON murni dengan skema:
{
  "score": <bilangan bulat 0-100>,
  "grade": <"Sangat Baik" | "Baik" | "Perlu Latihan">,
  "heardTranscript": "<apa yang terdengar dari audio dalam aksara Jepang/romaji, atau '(tidak terdengar jelas)' jika hening>",
  "strengths": "<hal yang sudah bagus dari pelafalan pengguna dalam Bahasa Indonesia, 1-2 kalimat>",
  "improvements": "<saran perbaikan spesifik soal panjang vokal, konsonan ganda/sokuon, intonasi/mora dalam Bahasa Indonesia, 1-2 kalimat>"
}
Jika rekaman hanya berisi suara bising/hening atau kata yang sama sekali berbeda, beri nilai rendah (0-30) dan jelaskan dengan ramah.`;

    const { text: rawText, modelUsed } = await generateWithGeminiFallback({
      apiKey,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType, data: base64Audio } },
            { text: prompt },
          ],
        },
      ],
      responseMimeType: "application/json",
    });

    let parsed: {
      score?: number;
      grade?: string;
      heardTranscript?: string;
      strengths?: string;
      improvements?: string;
    };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = {
        score: 70,
        grade: "Baik",
        heardTranscript: expectedJapanese,
        strengths: "Audio diterima dan diproses oleh AI.",
        improvements: rawText.slice(0, 240),
      };
    }

    const score = Math.min(100, Math.max(0, Math.round(Number(parsed.score ?? 0))));
    const grade =
      parsed.grade ||
      (score >= 80 ? "Sangat Baik" : score >= 60 ? "Baik" : "Perlu Latihan");

    let xpAwarded: number | null = null;
    if (user && admin) {
      await admin.from("ai_usage_logs").insert({
        user_id: user.id,
        endpoint: "/api/ai/pronunciation",
        model_name: modelUsed,
        status: "success",
      });

      if (score >= 55) {
        const gam = await awardServerXpAndStreak({
          userId: user.id,
          activity: "reading_complete",
          reason: `Latihan pelafalan membaca (${score}/100)`,
          accuracyPct: score,
          referenceType: "pronunciation",
        });
        xpAwarded = gam.xpAwarded;
      }
    }

    return NextResponse.json({
      score,
      grade,
      heardTranscript: parsed.heardTranscript ?? "",
      strengths: parsed.strengths ?? "",
      improvements: parsed.improvements ?? "",
      xpAwarded,
    });
  } catch (err) {
    if (user && admin) {
      await admin.from("ai_usage_logs").insert({
        user_id: user.id,
        endpoint: "/api/ai/pronunciation",
        model_name: "gemini-2.5-flash",
        status: "error",
      });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Evaluasi audio AI gagal: ${err.message}`
            : "Gagal mengevaluasi rekaman suara.",
      },
      { status: 502 }
    );
  }
}
