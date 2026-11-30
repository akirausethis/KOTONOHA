import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/learning/server";

const DeckActionSchema = z.object({
  action: z.enum(["create_deck", "add_item", "toggle_bookmark"]),
  title: z.string().min(1).max(80).optional(),
  description: z.string().max(240).optional(),
  deckId: z.number().int().positive().optional(),
  itemType: z.enum(["hiragana", "katakana", "kanji", "vocabulary", "grammar"]).optional(),
  itemId: z.number().int().positive().optional(),
});

export async function GET() {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const [{ data: decks }, { data: bookmarks }] = await Promise.all([
    admin
      .from("flashcard_decks")
      .select("*, flashcard_deck_items(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    admin
      .from("srs_cards")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_bookmarked", true),
  ]);

  return NextResponse.json({
    decks: decks ?? [],
    bookmarks: bookmarks ?? [],
  });
}

export async function POST(req: NextRequest) {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const parsed = DeckActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Permintaan dek tidak valid." }, { status: 400 });
  }
  const d = parsed.data;

  if (d.action === "create_deck" && d.title) {
    const { data, error } = await admin
      .from("flashcard_decks")
      .insert({ user_id: user.id, title: d.title, description: d.description ?? null })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ deck: data });
  }

  if (d.action === "add_item" && d.deckId && d.itemType && d.itemId) {
    const { data: deck } = await admin
      .from("flashcard_decks")
      .select("id")
      .eq("id", d.deckId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!deck) {
      return NextResponse.json({ error: "Dek tidak ditemukan." }, { status: 404 });
    }
    const { error } = await admin
      .from("flashcard_deck_items")
      .upsert(
        { deck_id: d.deckId, item_type: d.itemType, item_id: d.itemId },
        { onConflict: "deck_id,item_type,item_id", ignoreDuplicates: true }
      );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "toggle_bookmark" && d.itemType && d.itemId) {
    const { data: existing } = await admin
      .from("srs_cards")
      .select("id, is_bookmarked")
      .eq("user_id", user.id)
      .eq("item_type", d.itemType)
      .eq("item_id", d.itemId)
      .maybeSingle();

    const nextState = existing ? !existing.is_bookmarked : true;
    const { data, error } = await admin
      .from("srs_cards")
      .upsert(
        {
          user_id: user.id,
          item_type: d.itemType,
          item_id: d.itemId,
          is_bookmarked: nextState,
          due: new Date().toISOString(),
        },
        { onConflict: "user_id,item_type,item_id" }
      )
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ card: data, isBookmarked: nextState });
  }

  return NextResponse.json({ error: "Parameter aksi tidak lengkap." }, { status: 400 });
}
