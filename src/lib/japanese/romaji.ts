const DIGRAPH_MAP: Record<string, string> = {
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho",
  じゃ: "ja", じゅ: "ju", じょ: "jo",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho",
  ぢゃ: "ja", ぢゅ: "ju", ぢょ: "jo",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  // Extended katakana (normalized to hiragana first where possible, plus small vowels)
  しぇ: "she", じぇ: "je", ちぇ: "che",
  てぃ: "ti", でぃ: "di", とぅ: "tu", どぅ: "du",
  ふぁ: "fa", ふぃ: "fi", ふぇ: "fe", ふぉ: "fo",
  うぃ: "wi", うぇ: "we", うぉ: "wo",
  ヴぁ: "va", ヴぃ: "vi", ヴぇ: "ve", ヴぉ: "vo",
};

const MONOGRAPH_MAP: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", ゐ: "wi", ゑ: "we", を: "o",
  ん: "n",
  ヴ: "vu",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
  ゃ: "ya", ゅ: "yu", ょ: "yo", ゎ: "wa",
};

const MACRON_MAP: Record<string, string> = {
  a: "ā",
  i: "ī",
  u: "ū",
  e: "ē",
  o: "ō",
};

function katakanaToHiragana(input: string): string {
  let out = "";
  for (const ch of input) {
    const code = ch.charCodeAt(0);
    if (code >= 0x30a1 && code <= 0x30f6 && ch !== "ヴ") {
      out += String.fromCharCode(code - 0x60);
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Converts Hiragana/Katakana text (including KANJIDIC2 readings with '.' or '-') into clean Hepburn Romaji.
 */
export function kanaToRomaji(input: string): string {
  if (!input) return "";
  const cleaned = input.replace(/[.\-]/g, "").trim();
  const hira = katakanaToHiragana(cleaned);

  let result = "";
  let i = 0;

  while (i < hira.length) {
    const ch = hira[i];

    // Sokuon (small tsu) doubles next consonant
    if (ch === "っ") {
      const nextTwo = hira.slice(i + 1, i + 3);
      const nextOne = hira[i + 1] ?? "";
      const nextRomaji = DIGRAPH_MAP[nextTwo] ?? MONOGRAPH_MAP[nextOne] ?? "";
      if (nextRomaji) {
        if (nextRomaji.startsWith("ch")) {
          result += "t";
        } else if (/^[bcdfghjklmnpqrstvwxyz]/.test(nextRomaji)) {
          result += nextRomaji[0];
        }
      }
      i += 1;
      continue;
    }

    // Long vowel mark (choonpu)
    if (ch === "ー") {
      if (result.length > 0) {
        const last = result[result.length - 1];
        if (MACRON_MAP[last]) {
          result = result.slice(0, -1) + MACRON_MAP[last];
        }
      }
      i += 1;
      continue;
    }

    // Check 2-char digraph
    const pair = hira.slice(i, i + 2);
    if (pair.length === 2 && DIGRAPH_MAP[pair]) {
      result += DIGRAPH_MAP[pair];
      i += 2;
      continue;
    }

    // Syllabic 'n' before vowel or 'y' gets apostrophe for clarity
    if (ch === "ん") {
      const next = hira[i + 1] ?? "";
      const nextRom = MONOGRAPH_MAP[next] ?? "";
      if (/^[aiueoy]/.test(nextRom)) {
        result += "n'";
      } else {
        result += "n";
      }
      i += 1;
      continue;
    }

    if (MONOGRAPH_MAP[ch]) {
      result += MONOGRAPH_MAP[ch];
      i += 1;
      continue;
    }

    // Punctuation or ASCII passthrough
    if (ch === "。") result += ".";
    else if (ch === "、") result += ", ";
    else result += ch;
    i += 1;
  }

  return result;
}
