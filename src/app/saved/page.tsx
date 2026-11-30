"use client";

import Link from "next/link";
import { Bookmark, FolderPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";

export default function SavedPage() {
  const [decks, setDecks] = useState<Array<{ id: number; title: string; description: string | null; flashcard_deck_items: Array<{ id: number }> }>>([]);
  const [bookmarks, setBookmarks] = useState<Array<{ id: number; item_type: string; item_id: number }>>([]);
  const [title, setTitle] = useState("");
  const [unauth, setUnauth] = useState(false);

  const load = async () => {
    const res = await fetch("/api/decks");
    if (res.status === 401) {
      setUnauth(true);
      return;
    }
    const d = await res.json();
    setDecks(d.decks ?? []);
    setBookmarks(d.bookmarks ?? []);
  };

  useEffect(() => {
    void load();
  }, []);

  const createDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch("/api/decks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_deck", title }),
    });
    setTitle("");
    void load();
  };

  return (
    <AppShell
      title="Kata Tersimpan & Dek Kustom"
      subtitle="Kelompokkan kanji atau kosakata sulit ke dalam dek belajar pribadi Anda."
    >
      {unauth ? (
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
          <p className="text-sm text-[#57534E]">Masuk untuk membuat dek kustom dan menyimpan kata.</p>
          <Link href="/auth" className="mt-4 inline-block rounded-xl bg-[#C83E2B] px-5 py-2.5 text-sm font-semibold text-white">
            Masuk
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={createDeck} className="flex flex-wrap gap-2 rounded-2xl border border-[#E7E2D8] bg-white p-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nama dek baru (mis. Kosakata Kerja N3)..."
              className="flex-1 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-4 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83E2B] px-4 py-2 text-sm font-semibold text-white"
            >
              <FolderPlus className="h-4 w-4" />
              Buat Dek
            </button>
          </form>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
              <h2 className="text-base font-bold">Dek Kustom Saya ({decks.length})</h2>
              <div className="mt-4 space-y-2.5">
                {decks.length === 0 ? (
                  <p className="text-sm text-[#57534E]">Belum ada dek kustom.</p>
                ) : (
                  decks.map((d) => (
                    <div key={d.id} className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-3.5">
                      <p className="font-semibold text-[#1C1917]">{d.title}</p>
                      <p className="text-xs text-[#57534E]">
                        {d.flashcard_deck_items?.length ?? 0} item
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Bookmark className="h-4 w-4 text-[#C83E2B]" />
                Item Tertanda ({bookmarks.length})
              </h2>
              <div className="mt-4 space-y-2">
                {bookmarks.length === 0 ? (
                  <p className="text-sm text-[#57534E]">
                    Belum ada kata atau kanji yang ditandai. Klik tombol Simpan pada halaman detail Kanji atau Kosakata.
                  </p>
                ) : (
                  bookmarks.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-xl bg-[#FAF8F5] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold uppercase">{b.item_type} #{b.item_id}</span>
                      {b.item_type === "vocabulary" && (
                        <Link href={`/vocabulary/${b.item_id}`} className="font-semibold text-[#C83E2B] hover:underline">
                          Buka →
                        </Link>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
