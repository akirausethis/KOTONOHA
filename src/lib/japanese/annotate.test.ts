import { describe, expect, it } from "vitest";
import { extractCandidateTokens, segmentJapaneseWithMaps } from "./annotate";

describe("Japanese Sentence Annotator", () => {
  it("extracts kanji substrings and segments longest dictionary matches with readings", () => {
    const sentence = "机の上の本は私のです。";
    const { substrings, kanjiChars } = extractCandidateTokens([sentence]);
    expect(kanjiChars).toEqual(["机", "上", "本", "私"]);
    expect(substrings).toContain("机");
    expect(substrings).toContain("上");

    const vocabMap = new Map([
      ["机", { reading: "つくえ", meaning: "meja" }],
      ["上", { reading: "うえ", meaning: "atas" }],
      ["本", { reading: "ほん", meaning: "buku" }],
      ["私", { reading: "わたし", meaning: "saya" }],
    ]);
    const kanjiMap = new Map<string, { reading: string; meaning: string | null }>();

    const segments = segmentJapaneseWithMaps(sentence, vocabMap, kanjiMap);
    expect(segments[0]).toEqual({ text: "机", reading: "つくえ", meaning_id: "meja" });
    expect(segments.some((s) => s.text === "本" && s.reading === "ほん")).toBe(true);
    expect(segments.some((s) => s.text === "私" && s.reading === "わたし")).toBe(true);
  });
});
