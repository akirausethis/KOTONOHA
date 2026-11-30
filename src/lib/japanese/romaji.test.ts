import { describe, expect, it } from "vitest";
import { kanaToRomaji } from "./romaji";

describe("kanaToRomaji", () => {
  it("converts hiragana, dakuten, yoon, and sokuon accurately", () => {
    expect(kanaToRomaji("たべる")).toBe("taberu");
    expect(kanaToRomaji("がっこう")).toBe("gakkou");
    expect(kanaToRomaji("まって")).toBe("matte");
    expect(kanaToRomaji("きっぷ")).toBe("kippu");
    expect(kanaToRomaji("しゃしん")).toBe("shashin");
    expect(kanaToRomaji("にほんご")).toBe("nihongo");
  });

  it("converts katakana loanwords and choonpu long vowels", () => {
    expect(kanaToRomaji("コーヒー")).toBe("kōhī");
    expect(kanaToRomaji("テニス")).toBe("tenisu");
    expect(kanaToRomaji("パーティー")).toBe("pātī");
    expect(kanaToRomaji("チェック")).toBe("chekku");
  });

  it("strips kanjidic dot/hyphen markers and handles syllabic n before vowels", () => {
    expect(kanaToRomaji("た.べる")).toBe("taberu");
    expect(kanaToRomaji("れんあい")).toBe("ren'ai");
  });
});
