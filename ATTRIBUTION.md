# Data Sources, Provenance & Licensing Attribution — KOTONOHA

KOTONOHA aggregates and normalizes open Japanese linguistic datasets while preserving all upstream attribution, provenance, and ShareAlike obligations. No dictionary readings, meanings, stroke counts, or JLPT classifications are fabricated.

---

## 1. JMdict, KANJIDIC2, KRADFILE, RADKFILE (EDRDG)
- **Copyright Holder:** James William Breen and The Electronic Dictionary Research and Development Group (EDRDG).
- **License:** Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0) and the EDRDG General Dictionary Licence Statement.
- **Links:**
  - https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project
  - https://www.edrdg.org/wiki/index.php/KANJIDIC_Project
  - https://www.edrdg.org/edrdg/licence.html
- **Required Statement:**
  > This work uses the JMdict, KANJIDIC2, KRADFILE, and RADKFILE files. These files are the property of the Electronic Dictionary Research and Development Group, and are used in conformance with the Group's license.
- **Ingestion Path:** Consumed via `scriptin/jmdict-simplified` (`3.6.2+20260406125001` JSON distributions).
- **Update Obligation:** Per EDRDG License §4, web-facing dictionary deployments should refresh upstream dictionary files periodically (monthly schedule supported by `pipeline/`).
- **KANJIDIC2 Per-Field Contributors (§8):** SKIP codes (Jack Halpern), Pinyin readings (Christian Wittern & Koichi Yasuoka), Four Corner & Morohashi indices (Urs App), Spahn/Hadamitzky descriptors (Mark Spahn & Wolfgang Hadamitzky), Korean readings (Charles Muller), De Roo codes (Joseph De Roo).

## 2. KanjiVG
- **Copyright Holder:** Ulrich Apel and KanjiVG contributors.
- **License:** Creative Commons Attribution-ShareAlike 3.0 Unported (CC BY-SA 3.0).
- **Link:** https://kanjivg.tagaini.net/
- **Required Statement:**
  > Stroke order data (kanji vector graphics) from the KanjiVG project, by Ulrich Apel and contributors, released under CC-BY-SA 3.0.

## 3. Tatoeba Project
- **Copyright Holder:** Tatoeba and individual sentence contributors.
- **License:** Creative Commons Attribution 2.0 France (CC BY 2.0 FR); subset under CC0 1.0.
- **Link:** https://tatoeba.org/
- **Required Statement:**
  > Example sentences from the Tatoeba Project (https://tatoeba.org/) under CC-BY 2.0 FR. Upstream Tatoeba sentence IDs are preserved in `example_sentences.source_record_id`.

## 4. Jonathan Waller JLPT Resources
- **Copyright Holder:** Jonathan Waller.
- **License:** Creative Commons Attribution 4.0 (CC BY 4.0), distributed via `stephenmk/yomitan-jlpt-vocab` and `davidluzgouveia/kanji-data` (CC BY-SA 4.0).
- **Link:** http://www.tanos.co.uk/jlpt/
- **Academic Disclaimer:** The Japan Foundation and JEES do not publish official JLPT kanji or vocabulary lists for the N5–N1 framework. JLPT tags in KOTONOHA are explicitly marked as community reference classifications with provenance metadata.

## 5. Kanjium Pitch Accent & JmdictFurigana
- **Kanjium:** `mifunetoshiro/kanjium` (`accents.txt`) — CC BY-SA 4.0.
- **JmdictFurigana:** Doublevil and contributors — CC BY-SA 4.0.

## 6. Wikipedia Kangxi Radicals
- **Copyright Holder:** Wikipedia contributors (revision `1346511063`).
- **License:** CC BY-SA 4.0.
- **Link:** https://en.wikipedia.org/wiki/Kangxi_radicals

## 7. jkindrix/japanese-language-data
- **Repository:** https://github.com/jkindrix/japanese-language-data (`v0.9.0`, CC BY-SA 4.0).
- **Usage:** Used for cross-linked kana, radical, pitch-accent, and reference schema structures. Grammar drafts (`draft` status) are **not** treated as authoritative without reviewed Indonesian curation.
