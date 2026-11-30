import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AiTutorWidget } from "@/components/AiTutorWidget";
import { EnrollSrsButton } from "@/components/EnrollSrsButton";
import { JapaneseAudioButton } from "@/components/JapaneseAudioButton";
import { getGrammarBySlug } from "@/lib/data/dictionary";
import { kanaToRomaji } from "@/lib/japanese/romaji";

export const dynamic = "force-dynamic";

export default async function GrammarDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gp = await getGrammarBySlug(slug);
  if (!gp) notFound();

  return (
    <AppShell
      title={gp.pattern}
      subtitle={`JLPT ${gp.jlpt_level} · ${gp.source_name} (status: ${gp.review_status})`}
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-[#FDF2F0] px-3 py-1 font-bold text-[#C83E2B]">
                JLPT {gp.jlpt_level}
              </span>
              {gp.formality && (
                <span className="rounded-full bg-[#F3EFE8] px-3 py-1 font-medium text-[#1C1917]">
                  {gp.formality}
                </span>
              )}
              <span className="rounded-full bg-[#EEF5F3] px-3 py-1 font-semibold text-[#2B5B4E]">
                Status: {gp.review_status}
              </span>
            </div>
            <EnrollSrsButton itemType="grammar" itemId={gp.id} />
          </div>

          <h2 className="mt-4 text-xl font-bold text-[#1C1917]">
            Makna: {gp.meaning_id}
          </h2>
          {gp.meaning_en && (
            <p className="mt-0.5 text-xs text-[#57534E]">
              Referensi Inggris: {gp.meaning_en}
            </p>
          )}

          <div className="mt-5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
              Rumus Pembentukan
            </p>
            <p className="font-jp mt-1 text-base font-bold text-[#C83E2B]">
              {gp.formation}
            </p>
            {gp.formation_notes_id.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#57534E]">
                {gp.formation_notes_id.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-5">
            <h3 className="text-sm font-bold text-[#1C1917]">
              Penjelasan Penggunaan
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1C1917]/90">
              {gp.explanation_id}
            </p>
          </div>

          {gp.common_mistakes_id.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50/70 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Kesalahan yang Sering Terjadi
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-950">
                {gp.common_mistakes_id.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
          <h3 className="text-lg font-bold text-[#1C1917]">Contoh Kalimat</h3>
          <div className="mt-4 space-y-3">
            {gp.examples.map((ex, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4"
              >
                <div>
                  <p className="font-jp text-base font-bold text-[#1C1917]">
                    {ex.japanese}
                  </p>
                  {ex.reading && (
                    <p className="font-jp text-xs text-[#C83E2B]">
                      {ex.reading}{" "}
                      <span className="ml-1 font-sans text-[#57534E]">
                        ({kanaToRomaji(ex.reading)})
                      </span>
                    </p>
                  )}
                  <p className="mt-1 text-sm text-[#57534E]">{ex.indonesian}</p>
                </div>
                <JapaneseAudioButton text={ex.japanese} compact />
              </div>
            ))}
          </div>
        </div>

        <AiTutorWidget
          contextType="grammar"
          contextKey={gp.slug}
          suggestedPrompt={`Berikan contoh percakapan singkat memakai pola "${gp.pattern}" dan bedakan dengan pola yang mirip.`}
        />
      </div>
    </AppShell>
  );
}
