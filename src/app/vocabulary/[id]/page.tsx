import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AiTutorWidget } from "@/components/AiTutorWidget";
import { EnrollSrsButton } from "@/components/EnrollSrsButton";
import { JapaneseAudioButton } from "@/components/JapaneseAudioButton";
import { getVocabularyDetail } from "@/lib/data/dictionary";
import { annotateSentencesFromDb } from "@/lib/japanese/annotate";
import { kanaToRomaji } from "@/lib/japanese/romaji";

export const dynamic = "force-dynamic";

export default async function VocabularyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  const detail = await getVocabularyDetail(numId);
  if (!detail) notFound();

  const annotatedExamples = await annotateSentencesFromDb(
    detail.examples.map((ex: { japanese: string }) => ex.japanese)
  );

  return (
    <AppShell
      title={`${detail.primary_written} (${detail.primary_reading})`}
      subtitle={`Entri JMdict #${detail.jmdict_seq} · JLPT ${detail.jlpt_level}`}
    >
      <div className="space-y-6">
        {/* Header Card */}
        <div className="washi-card relative overflow-hidden rounded-2xl p-6">
          <div
            aria-hidden="true"
            className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#C43B2B] via-[#A97C46] to-[#1B2636]"
          />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-[#FDF2F0] px-3 py-1 font-semibold text-[#C83E2B]">
                  JLPT {detail.jlpt_level}
                </span>
                {detail.is_common && (
                  <span className="rounded-full bg-[#EEF5F3] px-3 py-1 font-semibold text-[#2B5B4E]">
                    Kata Umum
                  </span>
                )}
                {Array.isArray(detail.pitch_accents) &&
                  detail.pitch_accents.length > 0 && (
                    <span className="rounded-full bg-[#F3EFE8] px-3 py-1 font-medium text-[#1C1917]">
                      Pitch Accent (Kanjium): [{detail.pitch_accents.join(", ")}]
                    </span>
                  )}
              </div>

              <h2 className="font-jp mt-4 text-5xl font-bold text-[#1C1917]">
                {detail.primary_written !== detail.primary_reading ? (
                  <ruby>
                    {detail.primary_written}
                    <rt className="text-sm font-bold text-[#C83E2B]">
                      {detail.primary_reading}
                    </rt>
                  </ruby>
                ) : (
                  detail.primary_written
                )}
              </h2>
              <p className="font-jp mt-2 text-xl font-medium text-[#C83E2B]">
                {detail.primary_reading}{" "}
                <span className="ml-2 font-sans text-base font-normal text-[#57534E]">
                  ({kanaToRomaji(detail.primary_reading)})
                </span>
              </p>
              {detail.jlpt_source && (
                <p className="mt-2 text-xs text-[#57534E]">
                  Klasifikasi JLPT: {detail.jlpt_source}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <JapaneseAudioButton
                text={detail.primary_reading}
                label="Putar Pelafalan"
                showSpeedToggle
              />
              <EnrollSrsButton itemType="vocabulary" itemId={detail.id} />
            </div>
          </div>
        </div>

        {/* Multi-Sense Meanings */}
        <div className="washi-card rounded-2xl p-6">
          <h3 className="text-lg font-bold text-[#1C1917]">
            Semua Makna & Kelas Kata ({detail.senses.length} sense)
          </h3>
          <div className="mt-4 space-y-4">
            {detail.senses.map(
              (s: {
                sense_order: number;
                parts_of_speech: string[];
                glosses_id: string[];
                glosses_en: string[];
                info_notes: string[];
              }) => (
                <div
                  key={s.sense_order}
                  className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#C83E2B]">
                      Makna #{s.sense_order}
                    </span>
                    {s.parts_of_speech.map((pos) => (
                      <span
                        key={pos}
                        className="rounded bg-white px-2 py-0.5 font-medium text-[#57534E]"
                      >
                        {pos}
                      </span>
                    ))}
                  </div>
                  {s.glosses_id.length > 0 && (
                    <p className="mt-2 text-base font-bold text-[#1C1917]">
                      {s.glosses_id.join("; ")}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-[#1C1917]/85">
                    {s.glosses_id.length === 0 && (
                      <span className="mr-1.5 text-xs text-[#57534E]">
                        [EN terverifikasi JMdict]
                      </span>
                    )}
                    {s.glosses_en.join("; ")}
                  </p>
                  {s.info_notes.length > 0 && (
                    <p className="mt-1.5 text-xs text-[#57534E]">
                      Catatan: {s.info_notes.join(" · ")}
                    </p>
                  )}
                </div>
              )
            )}
          </div>
        </div>

        {/* Associated Kanji */}
        {detail.kanji.length > 0 && (
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h3 className="text-lg font-bold text-[#1C1917]">
              Kanji Pembentuk Kata Ini
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {detail.kanji.map(
                (k: {
                  id: number;
                  character: string;
                  stroke_count: number;
                  jlpt_level: string;
                  meanings_id: string[];
                  meanings_en: string[];
                }) => (
                  <Link
                    key={k.id}
                    href={`/kanji/${encodeURIComponent(k.character)}`}
                    className="flex items-center gap-3 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-3.5 hover:border-[#C83E2B]"
                  >
                    <span className="font-jp text-3xl font-bold text-[#1C1917]">
                      {k.character}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1C1917]">
                        {(k.meanings_id?.length ? k.meanings_id : k.meanings_en)
                          .slice(0, 2)
                          .join(", ")}
                      </p>
                      <p className="text-[11px] text-[#57534E]">
                        {k.stroke_count} goresan · {k.jlpt_level}
                      </p>
                    </div>
                  </Link>
                )
              )}
            </div>
          </div>
        )}

        {/* Example Sentences */}
        <div className="washi-card rounded-2xl p-6">
          <h3 className="text-lg font-bold text-[#1C1917]">
            Contoh Kalimat (Tatoeba)
          </h3>
          {detail.examples.length === 0 ? (
            <p className="mt-2 text-sm text-[#57534E]">
              Belum ada contoh kalimat terhubung di basis data untuk entri ini.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {detail.examples.map(
                (
                  ex: {
                    id: number;
                    source_record_id: string;
                    japanese: string;
                    sentence_translations: Array<{
                      language_code: string;
                      translation: string;
                    }>;
                  },
                  exIdx: number
                ) => {
                  const segs = annotatedExamples[exIdx] ?? [];
                  const romajiLine = segs
                    .map((s) => kanaToRomaji(s.reading || s.text))
                    .join(" ")
                    .replace(/\s+([.,!?])/g, "$1")
                    .trim();
                  return (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-jp flex flex-wrap items-end gap-x-1 text-lg font-medium text-[#1C1917]">
                            {segs.map((s, si) => (
                              <ruby key={si}>
                                {s.text}
                                {s.reading && (
                                  <rt className="text-[11px] font-semibold text-[#C83E2B]">
                                    {s.reading}
                                  </rt>
                                )}
                              </ruby>
                            ))}
                          </p>
                          {romajiLine && (
                            <p className="mt-1 text-xs font-medium text-[#57534E]">
                              {romajiLine}
                            </p>
                          )}
                        </div>
                        <JapaneseAudioButton text={ex.japanese} compact />
                      </div>
                      {ex.sentence_translations.map((tr, i) => (
                        <p key={i} className="mt-1.5 text-xs text-[#57534E]">
                          [{tr.language_code.toUpperCase()}] {tr.translation}
                        </p>
                      ))}
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>

        <AiTutorWidget
          contextType="vocabulary"
          contextKey={String(detail.id)}
          suggestedPrompt={`Jelaskan nuansa penggunaan kata ${detail.primary_written} (${detail.primary_reading}) dalam kalimat sehari-hari.`}
        />
      </div>
    </AppShell>
  );
}
