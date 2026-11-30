import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/learning/server";
import { dbRowToFsrsCard, previewIntervals } from "@/lib/srs/fsrs";
import { kanaToRomaji } from "@/lib/japanese/romaji";
import type { SrsCardRow } from "@/lib/types/japanese";

export async function GET(req: NextRequest) {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 503 });
  }

  const itemType = req.nextUrl.searchParams.get("type");
  const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("limit") || 20)));
  const now = new Date();

  let query = admin
    .from("srs_cards")
    .select("*")
    .eq("user_id", user.id)
    .neq("status", "suspended")
    .lte("due", now.toISOString())
    .order("due", { ascending: true })
    .limit(limit);

  if (itemType) {
    query = query.eq("item_type", itemType);
  }

  const { data: cards, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Hydrate front/back content from dictionary tables
  const enriched = await Promise.all(
    (cards ?? []).map(async (card) => {
      const c = card as SrsCardRow;
      const fsrsCard = dbRowToFsrsCard(c);
      const preview = previewIntervals(fsrsCard, now);
      let front = "";
      let furigana = "";
      let romaji = "";
      let reading = "";
      let meaning = "";
      let extra = "";

      if (c.item_type === "hiragana" || c.item_type === "katakana") {
        const { data } = await admin
          .from("kana_characters")
          .select("character, romaji, usage_notes_id")
          .eq("id", c.item_id)
          .maybeSingle();
        if (data) {
          front = data.character;
          reading = data.romaji;
          romaji = data.romaji;
          meaning = `Pelafalan: ${data.romaji}`;
          extra = data.usage_notes_id ?? "";
        }
      } else if (c.item_type === "kanji") {
        const { data } = await admin
          .from("kanji")
          .select("character, meanings_id, meanings_en, jlpt_level, kanji_readings(reading_type, reading)")
          .eq("id", c.item_id)
          .maybeSingle();
        if (data) {
          front = data.character;
          const rds = (data.kanji_readings ?? []) as Array<{ reading_type: string; reading: string }>;
          const onR = rds.filter((r) => r.reading_type === "on").map((r) => r.reading);
          const kunR = rds.filter((r) => r.reading_type === "kun").map((r) => r.reading);
          furigana = (kunR[0] || onR[0] || "").replace(/[.\-]/g, "");
          romaji = Array.from(new Set([...onR, ...kunR].slice(0, 3).map((r) => kanaToRomaji(r)))).join(" · ");
          reading = rds.map((r) => `${r.reading_type === "on" ? "On" : "Kun"}: ${r.reading}`).slice(0, 4).join(" · ");
          meaning = (data.meanings_id?.length ? data.meanings_id : data.meanings_en).slice(0, 4).join(", ");
          extra = `JLPT ${data.jlpt_level}`;
        }
      } else if (c.item_type === "vocabulary") {
        const { data } = await admin
          .from("vocabulary")
          .select("primary_written, primary_reading, jlpt_level, vocabulary_senses(glosses_id, glosses_en)")
          .eq("id", c.item_id)
          .maybeSingle();
        if (data) {
          front = data.primary_written;
          furigana = data.primary_reading;
          romaji = kanaToRomaji(data.primary_reading);
          reading = data.primary_reading;
          const senses = (data.vocabulary_senses ?? []) as Array<{ glosses_id: string[]; glosses_en: string[] }>;
          const first = senses[0];
          meaning = first
            ? (first.glosses_id?.length ? first.glosses_id : first.glosses_en).slice(0, 4).join(", ")
            : "";
          extra = `JLPT ${data.jlpt_level}`;
        }
      } else if (c.item_type === "grammar") {
        const { data } = await admin
          .from("grammar_points")
          .select("pattern, meaning_id, formation, jlpt_level")
          .eq("id", c.item_id)
          .maybeSingle();
        if (data) {
          front = data.pattern;
          reading = data.formation;
          meaning = data.meaning_id;
          extra = `JLPT ${data.jlpt_level}`;
        }
      }

      return {
        ...c,
        preview,
        content: { front, furigana, romaji, reading, meaning, extra },
      };
    })
  );

  return NextResponse.json({ cards: enriched, total: enriched.length });
}
