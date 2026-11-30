import { AppShell } from "@/components/AppShell";
import { getDictionaryCoverageStats } from "@/lib/data/dictionary";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function SourcesAndCreditsPage() {
  let counts = {
    kanjiCount: 0,
    vocabularyCount: 0,
    kanaCount: 0,
    grammarCount: 0,
    sentenceCount: 0,
    strokeAssetCount: 0,
  };
  let sources: Array<{
    id: number;
    name: string;
    copyright_holder: string;
    license_name: string;
    project_url: string | null;
    attribution_text: string;
  }> = [];

  try {
    counts = await getDictionaryCoverageStats();
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { data } = await admin.from("language_data_sources").select("*").order("id");
      sources = data ?? [];
    }
  } catch {
    // Graceful display before DB seed
  }

  return (
    <AppShell
      title="Sumber Data, Cakupan & Atribusi Lisensi"
      subtitle="Transparansi penuh asal dataset bahasa Jepang, jumlah entri terimpor aktual, dan kepatuhan CC BY-SA / EDRDG."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Kana", counts.kanaCount],
            ["Kanji (KANJIDIC2)", counts.kanjiCount],
            ["Goresan KanjiVG", counts.strokeAssetCount],
            ["Kosakata JMdict", counts.vocabularyCount],
            ["Tata Bahasa", counts.grammarCount],
            ["Kalimat Tatoeba", counts.sentenceCount],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-xl border border-[#E7E2D8] bg-white p-4">
              <p className="text-xl font-bold text-[#1C1917]">
                {Number(val).toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-[#57534E]">{label}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
          <h2 className="text-lg font-bold text-[#1C1917]">
            Atribusi & Lisensi Sumber Resmi
          </h2>
          {sources.length === 0 ? (
            <div className="mt-4 space-y-3 text-sm text-[#57534E]">
              <p>
                <strong>EDRDG (JMdict, KANJIDIC2, KRADFILE, RADKFILE):</strong> CC BY-SA 4.0 & Lisensi Kamus EDRDG (James William Breen & EDRDG).
              </p>
              <p>
                <strong>KanjiVG:</strong> CC BY-SA 3.0 Unported (Ulrich Apel & kontributor).
              </p>
              <p>
                <strong>Tatoeba:</strong> CC BY 2.0 FR (komunitas kontributor Tatoeba).
              </p>
              <p>
                <strong>Jonathan Waller JLPT Lists:</strong> CC BY 4.0 (referensi komunitas, bukan daftar resmi Japan Foundation/JEES).
              </p>
              <p>
                <strong>Kanjium & JmdictFurigana:</strong> CC BY-SA 4.0.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {sources.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#1C1917]">{s.name}</h3>
                    <span className="rounded bg-white px-2.5 py-0.5 text-xs font-semibold text-[#2B5B4E]">
                      {s.license_name}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Pemegang hak cipta: {s.copyright_holder}
                  </p>
                  <p className="mt-2 text-xs text-[#1C1917]/85">{s.attribution_text}</p>
                  {s.project_url && (
                    <a
                      href={s.project_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-block text-xs font-semibold text-[#C83E2B] hover:underline"
                    >
                      {s.project_url}
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
