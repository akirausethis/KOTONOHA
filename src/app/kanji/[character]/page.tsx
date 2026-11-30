import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AiTutorWidget } from "@/components/AiTutorWidget";
import { EnrollSrsButton } from "@/components/EnrollSrsButton";
import { JapaneseAudioButton } from "@/components/JapaneseAudioButton";
import { StrokeWritingCanvas } from "@/components/StrokeWritingCanvas";
import { getKanjiDetail } from "@/lib/data/dictionary";
import { kanaToRomaji } from "@/lib/japanese/romaji";

export const dynamic = "force-dynamic";

export default async function KanjiDetailPage({
  params,
}: {
  params: Promise<{ character: string }>;
}) {
  const { character } = await params;
  const { kanji, relatedVocabulary } = await getKanjiDetail(character);

  if (!kanji) {
    notFound();
  }

  const onReadings = kanji.readings.filter((r) => r.reading_type === "on");
  const kunReadings = kanji.readings.filter((r) => r.reading_type === "kun");

  return (
    <AppShell
      title={`Detail Kanji: ${kanji.character}`}
      subtitle={`Unicode U+${kanji.unicode_hex.toUpperCase()} · ${kanji.stroke_count} goresan · Sumber: KANJIDIC2`}
    >
      <div className="space-y-6">
        {/* Hero Card */}
        <div className="washi-card relative grid gap-6 overflow-hidden rounded-2xl p-6 lg:grid-cols-12">
          <div
            aria-hidden="true"
            className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#C43B2B] via-[#A97C46] to-[#1B2636]"
          />
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E7E2D8] bg-[#FAF8F5] p-6 lg:col-span-4">
            <span className="font-jp-serif text-8xl font-bold text-[#1C1917]">
              {(kunReadings[0] || onReadings[0]) ? (
                <ruby>
                  {kanji.character}
                  <rt className="font-jp text-sm font-bold text-[#E03E2D]">
                    {(kunReadings[0] || onReadings[0]).reading_normalized}
                  </rt>
                </ruby>
              ) : (
                kanji.character
              )}
            </span>
            {(kunReadings[0] || onReadings[0]) && (
              <p className="mt-1 text-sm font-bold text-[#555049]">
                {kanaToRomaji((kunReadings[0] || onReadings[0]).reading_normalized)}
              </p>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
              <span className="rounded-full bg-[#FDF2F0] px-3 py-1 font-semibold text-[#C83E2B]">
                JLPT {kanji.jlpt_level}
              </span>
              {kanji.is_joyo && (
                <span className="rounded-full bg-[#EEF5F3] px-3 py-1 font-semibold text-[#2B5B4E]">
                  Jōyō Kanji
                </span>
              )}
              {kanji.grade && (
                <span className="rounded-full bg-white px-3 py-1 font-medium text-[#57534E]">
                  Kelas {kanji.grade}
                </span>
              )}
            </div>
            {kanji.jlpt_source && (
              <p className="mt-3 text-center text-[11px] text-[#57534E]">
                Klasifikasi JLPT: {kanji.jlpt_source} (referensi komunitas, bukan daftar resmi JLPT)
              </p>
            )}
          </div>

          <div className="space-y-5 lg:col-span-8">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                Makna
              </h2>
              {kanji.meanings_id.length > 0 ? (
                <p className="mt-1 text-xl font-bold text-[#1C1917]">
                  {kanji.meanings_id.join(", ")}
                </p>
              ) : (
                <p className="mt-1 text-sm text-[#57534E]">
                  Makna Bahasa Indonesia belum terkurasi — menampilkan referensi terverifikasi KANJIDIC2 (Inggris):
                </p>
              )}
              <p className="mt-1 text-base font-medium text-[#1C1917]/85">
                {kanji.meanings_en.join(", ") || "—"}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                  Onyomi (音読み — Bacaan Sino-Jepang)
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {onReadings.length > 0 ? (
                    onReadings.map((r) => (
                      <span
                        key={r.reading}
                        className="font-jp rounded-lg border border-[#E7E2D8] bg-white px-2.5 py-1 text-sm font-semibold"
                      >
                        {r.reading}{" "}
                        <span className="font-sans text-xs font-normal text-[#57534E]">
                          ({kanaToRomaji(r.reading)})
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#57534E]">Tidak ada onyomi</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                  Kunyomi (訓読み — Bacaan Asli Jepang)
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {kunReadings.length > 0 ? (
                    kunReadings.map((r) => (
                      <span
                        key={r.reading}
                        className="font-jp rounded-lg border border-[#E7E2D8] bg-white px-2.5 py-1 text-sm font-semibold"
                      >
                        {r.reading}{" "}
                        <span className="font-sans text-xs font-normal text-[#57534E]">
                          ({kanaToRomaji(r.reading)})
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#57534E]">Tidak ada kunyomi</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#57534E]">
              <span>
                Jumlah Goresan: <strong className="text-[#1C1917]">{kanji.stroke_count}</strong>
              </span>
              {kanji.radical_classical && (
                <span>
                  Radikal Kangxi: <strong className="text-[#1C1917]">#{kanji.radical_classical}</strong>
                </span>
              )}
              {kanji.radical_components.length > 0 && (
                <span>
                  Komponen: <strong className="font-jp text-[#1C1917]">{kanji.radical_components.join(" · ")}</strong>
                </span>
              )}
              {kanji.frequency_rank && (
                <span>
                  Peringkat Frekuensi Surat Kabar: <strong className="text-[#1C1917]">#{kanji.frequency_rank}</strong>
                </span>
              )}
            </div>

            <EnrollSrsButton itemType="kanji" itemId={kanji.id} />
          </div>
        </div>

        {/* Stroke Order & Writing Practice */}
        <StrokeWritingCanvas
          character={kanji.character}
          strokes={kanji.stroke_asset?.strokes ?? []}
          svgViewbox={kanji.stroke_asset?.svg_viewbox}
          strokeCountMismatch={kanji.stroke_asset?.stroke_count_mismatch}
          kanjidicCount={kanji.stroke_asset?.kanjidic_stroke_count}
          kanjivgCount={kanji.stroke_asset?.kanjivg_stroke_count}
        />

        {/* Contextual Vocabulary Examples */}
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
          <h2 className="text-lg font-bold text-[#1C1917]">
            Kosakata Kontekstual yang Menggunakan {kanji.character}
          </h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Pelajari cara baca kanji ini langsung melalui kata nyata, bukan hafalan terpisah.
          </p>

          {relatedVocabulary.length === 0 ? (
            <p className="mt-4 text-sm text-[#57534E]">
              Belum ada kata terhubung untuk karakter ini.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {relatedVocabulary.map((v) => {
                const firstSense = v.senses[0];
                const meaning = firstSense
                  ? (firstSense.glosses_id.length
                      ? firstSense.glosses_id
                      : firstSense.glosses_en
                    )
                      .slice(0, 3)
                      .join(", ")
                  : "";
                return (
                  <div
                    key={v.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] p-3.5"
                  >
                    <Link href={`/vocabulary/${v.id}`} className="min-w-0 flex-1">
                      <p className="font-jp text-lg font-bold text-[#1C1917] hover:text-[#C83E2B]">
                        {v.primary_written !== v.primary_reading ? (
                          <ruby>
                            {v.primary_written}
                            <rt className="text-[10px] font-bold text-[#C83E2B]">
                              {v.primary_reading}
                            </rt>
                          </ruby>
                        ) : (
                          v.primary_written
                        )}
                      </p>
                      <p className="font-jp text-xs font-medium text-[#C83E2B]">
                        {v.primary_reading}{" "}
                        <span className="font-sans font-normal text-[#57534E]">
                          ({kanaToRomaji(v.primary_reading)})
                        </span>
                      </p>
                      <p className="mt-1 truncate text-xs text-[#57534E]">
                        {meaning}
                      </p>
                    </Link>
                    <JapaneseAudioButton text={v.primary_reading} compact />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <AiTutorWidget
          contextType="kanji"
          contextKey={kanji.character}
          suggestedPrompt={`Jelaskan cara mudah mengingat kanji ${kanji.character} beserta kapan memakai onyomi dan kunyominya.`}
        />
      </div>
    </AppShell>
  );
}
