import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateWithGeminiFallback } from "@/lib/ai/gemini";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getGrammarBySlug, getKanjiDetail, getVocabularyDetail } from "@/lib/data/dictionary";
import { getAuthenticatedUser } from "@/lib/learning/server";

const TutorSchema = z.object({
  contextType: z.enum(["kanji", "vocabulary", "grammar", "sentence", "general"]),
  contextKey: z.string().max(100).optional(),
  question: z.string().min(3).max(600),
});

export async function POST(req: NextRequest) {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: "Masuk terlebih dahulu untuk menggunakan AI Tutor." },
      { status: 401 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        available: false,
        error: "AI Tutor sedang tidak aktif (GEMINI_API_KEY belum tersedia). Kamu tetap dapat menggunakan seluruh kamus dan sistem ulasan FSRS secara penuh.",
      },
      { status: 503 }
    );
  }

  const parsed = TutorSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Pertanyaan tidak valid." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (admin) {
    const oneHourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count } = await admin
      .from("ai_usage_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", oneHourAgo);

    if ((count ?? 0) >= 20) {
      return NextResponse.json(
        { error: "Batas 20 pertanyaan AI per jam telah tercapai. Silakan coba lagi nanti." },
        { status: 429 }
      );
    }
  }

  // Ground strictly against verified dictionary records from PostgreSQL
  const verifiedFacts: Record<string, unknown> = {};
  const { contextType, contextKey, question } = parsed.data;

  try {
    if (contextType === "kanji" && contextKey) {
      const res = await getKanjiDetail(contextKey);
      if (res.kanji) {
        verifiedFacts.dictionarySource = "KANJIDIC2 & JMdict (Database Terverifikasi KOTONOHA)";
        verifiedFacts.kanji = {
          character: res.kanji.character,
          stroke_count: res.kanji.stroke_count,
          jlpt_level: res.kanji.jlpt_level,
          jlpt_source: res.kanji.jlpt_source,
          meanings_id: res.kanji.meanings_id,
          meanings_en: res.kanji.meanings_en,
          readings: res.kanji.readings,
        };
        verifiedFacts.sampleVocabulary = res.relatedVocabulary.slice(0, 5).map((v) => ({
          written: v.primary_written,
          reading: v.primary_reading,
          meanings: v.senses[0]?.glosses_id?.length ? v.senses[0].glosses_id : v.senses[0]?.glosses_en,
        }));
      }
    } else if (contextType === "vocabulary" && contextKey && /^\d+$/.test(contextKey)) {
      const detail = await getVocabularyDetail(Number(contextKey));
      if (detail) {
        verifiedFacts.dictionarySource = "JMdict (Database Terverifikasi KOTONOHA)";
        verifiedFacts.vocabulary = {
          written: detail.primary_written,
          reading: detail.primary_reading,
          jlpt_level: detail.jlpt_level,
          senses: detail.senses,
        };
      }
    } else if (contextType === "grammar" && contextKey) {
      const gp = await getGrammarBySlug(contextKey);
      if (gp) {
        verifiedFacts.dictionarySource = `${gp.source_name} (status: ${gp.review_status})`;
        verifiedFacts.grammar = gp;
      }
    }
  } catch {
    // Grounding lookup is best-effort if DB unavailable
  }

  try {
    const systemPrompt = `Anda adalah Tutor Bahasa Jepang KOTONOHA yang menjawab dalam Bahasa Indonesia yang jelas, ramah, dan akademis.
ATURAN AKURASI WAJIB:
1. Gunakan DATA KAMUS TERVERIFIKASI berikut sebagai sumber kebenaran mutlak untuk bacaan, arti, jumlah goresan, dan level JLPT. JANGAN mengarang bacaan atau klasifikasi JLPT yang bertentangan dengan data ini.
2. Jika data kamus tidak tersedia, katakan dengan jujur dan jelaskan secara konseptual tanpa mengklaim referensi kamus resmi.
3. Pisahkan jawaban Anda dengan jelas menjadi:
   - **Fakta Kamus Terverifikasi** (mengutip data terverifikasi yang diberikan)
   - **Penjelasan Pedagogis (AI)** (penjelasan nuansa, cara mengingat, atau perbandingan pemakaian).`;

    const { text: answerText, modelUsed } = await generateWithGeminiFallback({
      apiKey,
      contents: `${systemPrompt}\n\nDATA KAMUS TERVERIFIKASI:\n${JSON.stringify(verifiedFacts, null, 2)}\n\nPERTANYAAN PENGGUNA:\n${question}`,
    });

    if (admin) {
      await admin.from("ai_usage_logs").insert({
        user_id: user.id,
        endpoint: "/api/ai/tutor",
        model_name: modelUsed,
        status: "success",
      });
    }

    return NextResponse.json({
      available: true,
      verifiedFacts,
      explanation: answerText,
      disclaimer:
        "Penjelasan pedagogis dihasilkan oleh AI dan didasarkan pada data kamus terverifikasi KOTONOHA. Laporkan jika menemukan kekeliruan.",
    });
  } catch (err) {
    if (admin) {
      await admin.from("ai_usage_logs").insert({
        user_id: user.id,
        endpoint: "/api/ai/tutor",
        model_name: "gemini-2.5-flash",
        status: "error",
      });
    }
    return NextResponse.json(
      {
        available: false,
        error:
          err instanceof Error
            ? `Layanan AI sementara gagal: ${err.message}`
            : "Layanan AI sementara tidak tersedia.",
      },
      { status: 502 }
    );
  }
}
