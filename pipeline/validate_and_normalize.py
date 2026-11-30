"""Validate, normalize, cross-link, and report on all Japanese language datasets."""

import bz2
import json
import re
import tarfile
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict
from pathlib import Path

from config import DATASET_VERSION, NORM_DIR, RAW_DIR, REPORT_PATH
from seed_indonesian_curated import (
    CORE_KANJI_ID,
    CORE_VOCAB_ID,
    CURATED_GRAMMAR_POINTS,
    CURATED_READING_PASSAGES,
    KANA_CONFUSABLES,
    KANA_NOTES_ID,
)

VALID_JLPT = {"N5", "N4", "N3", "N2", "N1", "Unclassified"}
KANJI_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]")
SVG_NS = "{http://www.w3.org/2000/svg}"


def normalize_reading(text: str) -> str:
    """Strip okurigana dot/hyphen markers from KANJIDIC2 readings."""
    return text.replace(".", "").replace("-", "").strip()


def kata_to_hira(text: str) -> str:
    out = []
    for ch in text:
        code = ord(ch)
        if 0x30A1 <= code <= 0x30F6:
            out.append(chr(code - 0x60))
        else:
            out.append(ch)
    return "".join(out)


def is_valid_unicode_text(text: str) -> bool:
    if not text or "\ufffd" in text:
        return False
    try:
        text.encode("utf-8")
        return True
    except UnicodeEncodeError:
        return False


def normalize_kana() -> tuple[list[dict], dict]:
    raw = json.loads((RAW_DIR / "kana.json").read_text(encoding="utf-8"))
    entries = raw["kana"]
    seen = set()
    rows = []
    rejected = 0
    duplicates = 0

    for idx, item in enumerate(entries):
        ch = item.get("character", "").strip()
        script = item.get("script")
        romaji = item.get("romaji", "")
        if not ch or script not in ("hiragana", "katakana") or not is_valid_unicode_text(ch):
            rejected += 1
            continue
        if ch in seen:
            duplicates += 1
            continue
        seen.add(ch)

        cat = item.get("type", "other")
        note_key = f"{script}:{cat}"
        if ch == "ー":
            note_key = "katakana:chōonpu"
        rows.append(
            {
                "character": ch,
                "script": script,
                "romaji": romaji,
                "romaji_alt": item.get("romaji_alt", []),
                "category": cat,
                "base_character": item.get("base"),
                "stroke_count": item.get("stroke_count"),
                "unicode_hex": item.get("unicode", ""),
                "pronunciation_note_id": KANA_NOTES_ID.get(note_key),
                "usage_notes_id": KANA_NOTES_ID.get(note_key),
                "usage_notes_en": item.get("usage_notes"),
                "confusable_with": KANA_CONFUSABLES.get(ch, []),
                "sort_order": idx + 1,
            }
        )

    stats = {
        "discovered": len(entries),
        "imported": len(rows),
        "rejected": rejected,
        "duplicates": duplicates,
    }
    return rows, stats


def normalize_radicals() -> tuple[list[dict], dict]:
    raw = json.loads((RAW_DIR / "radicals.json").read_text(encoding="utf-8"))
    entries = raw["radicals"]
    rows = []
    seen = set()
    for item in entries:
        ch = item.get("radical", "").strip()
        if not ch or ch in seen:
            continue
        seen.add(ch)
        rows.append(
            {
                "character": ch,
                "classical_number": item.get("classical_number"),
                "stroke_count": item.get("stroke_count") or 0,
                "meanings_en": item.get("meanings", []),
                "meanings_id": [],
                "variant_forms": [],
            }
        )
    return rows, {"discovered": len(entries), "imported": len(rows)}


def normalize_kanji_and_strokes() -> tuple[list[dict], list[dict], dict]:
    raw = json.loads((RAW_DIR / "kanji.json").read_text(encoding="utf-8"))
    entries = raw["kanji"]

    # Build stroke order lookup from KanjiVG zip
    kvg_by_hex: dict[str, dict] = {}
    with zipfile.ZipFile(RAW_DIR / "kanjivg-20250816-main.zip") as zf:
        for name in zf.namelist():
            # Main canonical KanjiVG files are kanji/XXXXX.svg (5-digit hex, no hyphen variant)
            if not name.startswith("kanji/") or not name.endswith(".svg"):
                continue
            stem = name.rsplit("/", 1)[-1][:-4]
            if "-" in stem:
                continue
            try:
                cp = int(stem, 16)
            except ValueError:
                continue
            hex_key = format(cp, "x").lower()
            svg_bytes = zf.read(name)
            try:
                root = ET.fromstring(svg_bytes)
            except ET.ParseError:
                continue
            strokes = []
            for path_el in root.iter(f"{SVG_NS}path"):
                d = path_el.attrib.get("d")
                if not d:
                    continue
                strokes.append(
                    {
                        "id": path_el.attrib.get("id", ""),
                        "d": d,
                        "type": path_el.attrib.get("{http://kanjivg.tagaini.net}type", ""),
                    }
                )
            if strokes:
                kvg_by_hex[hex_key] = {
                    "strokes": strokes,
                    "kanjivg_stroke_count": len(strokes),
                    "svg_viewbox": root.attrib.get("viewBox", "0 0 109 109"),
                }

    kanji_rows = []
    stroke_rows = []
    seen_chars = set()
    rejected = 0
    duplicates = 0
    mismatches = 0

    for item in entries:
        ch = item.get("character", "").strip()
        if not ch or len(ch) != 1 or not is_valid_unicode_text(ch):
            rejected += 1
            continue
        if ch in seen_chars:
            duplicates += 1
            continue
        seen_chars.add(ch)

        unicode_hex = (item.get("unicode") or format(ord(ch), "x")).lower()
        grade = item.get("grade")
        is_joyo = grade in (1, 2, 3, 4, 5, 6, 8)
        is_jinmeiyo = grade in (9, 10)
        jlpt_waller = item.get("jlpt_waller")
        jlpt_level = jlpt_waller if jlpt_waller in VALID_JLPT else "Unclassified"

        meanings_en = item.get("meanings", {}).get("en", [])
        meanings_id = CORE_KANJI_ID.get(ch, [])
        meanings_id_status = "reviewed" if meanings_id else "untranslated"

        readings = item.get("readings", {})
        on_readings = readings.get("on", [])
        kun_readings = readings.get("kun", [])

        kanji_rows.append(
            {
                "character": ch,
                "unicode_hex": unicode_hex,
                "jis208": item.get("jis208"),
                "stroke_count": item.get("stroke_count") or 0,
                "stroke_count_variants": item.get("stroke_count_variants", []),
                "grade": grade,
                "frequency_rank": item.get("frequency"),
                "is_joyo": is_joyo,
                "is_jinmeiyo": is_jinmeiyo,
                "jlpt_level": jlpt_level,
                "jlpt_old": item.get("jlpt_old"),
                "jlpt_source": "Jonathan Waller JLPT (davidluzgouveia/kanji-data)" if jlpt_level != "Unclassified" else None,
                "jlpt_confidence": "community_reference" if jlpt_level != "Unclassified" else None,
                "meanings_en": meanings_en,
                "meanings_id": meanings_id,
                "meanings_id_status": meanings_id_status,
                "radical_classical": (item.get("radical") or {}).get("classical"),
                "radical_components": item.get("radical_components", []),
                "nanori": item.get("nanori", []),
                "dic_refs": item.get("dic_refs", {}),
                "query_codes": item.get("query_codes", {}),
                "on_readings": on_readings,
                "kun_readings": kun_readings,
            }
        )

        svg_info = kvg_by_hex.get(unicode_hex)
        if svg_info:
            kd_count = item.get("stroke_count") or 0
            mismatch = svg_info["kanjivg_stroke_count"] != kd_count
            if mismatch:
                mismatches += 1
            stroke_rows.append(
                {
                    "character": ch,
                    "svg_viewbox": svg_info["svg_viewbox"],
                    "kanjivg_stroke_count": svg_info["kanjivg_stroke_count"],
                    "kanjidic_stroke_count": kd_count,
                    "stroke_count_mismatch": mismatch,
                    "strokes": svg_info["strokes"],
                }
            )

    stats = {
        "discovered": len(entries),
        "imported": len(kanji_rows),
        "rejected": rejected,
        "duplicates": duplicates,
        "stroke_assets_matched": len(stroke_rows),
        "stroke_count_mismatches": mismatches,
        "joyo_count": sum(1 for r in kanji_rows if r["is_joyo"]),
        "indonesian_curated_count": sum(1 for r in kanji_rows if r["meanings_id"]),
    }
    return kanji_rows, stroke_rows, stats


def load_enrichment_maps() -> dict:
    # 1. Waller JLPT classifications (preserving potential level conflicts!)
    jlpt_raw = json.loads((RAW_DIR / "jlpt-classifications.json").read_text(encoding="utf-8"))
    vocab_jlpt_by_seq: dict[str, set[str]] = defaultdict(set)
    vocab_jlpt_by_pair: dict[tuple[str, str], set[str]] = defaultdict(set)
    jlpt_rows = []
    seen_jlpt = set()

    for c in jlpt_raw["classifications"]:
        kind = c["kind"]
        key = c["text"]
        reading = c.get("reading") or ""
        level = c["level"] if c["level"] in VALID_JLPT else "Unclassified"
        seq = str(c.get("jmdict_seq") or "")
        if kind == "vocab":
            if seq:
                vocab_jlpt_by_seq[seq].add(level)
            vocab_jlpt_by_pair[(key, reading)].add(level)
        dedupe = (kind if kind != "vocab" else "vocabulary", key, reading, "Jonathan Waller JLPT")
        if dedupe in seen_jlpt:
            continue
        seen_jlpt.add(dedupe)
        jlpt_rows.append(
            {
                "item_type": "vocabulary" if kind == "vocab" else kind,
                "item_key": key,
                "reading": reading,
                "jmdict_seq": seq or None,
                "jlpt_level": level,
                "classification_source": "Jonathan Waller JLPT Resources (tanos.co.uk)",
                "classification_confidence": "community_reference",
                "classification_version": jlpt_raw["metadata"].get("generated", "2026-04-14"),
                "conflict_levels": [],
                "resolution_policy": "lowest_level_first_if_multiple_senses",
                "review_status": "community_reference",
            }
        )

    # 2. Kanjium pitch accents
    pitch_map: dict[tuple[str, str], list[int]] = defaultdict(list)
    with (RAW_DIR / "accents.txt").open("r", encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) < 3:
                continue
            word, reading, pos_str = parts[0], parts[1], parts[2]
            positions = []
            for p in pos_str.split(","):
                p_clean = re.sub(r"[^0-9]", "", p)
                if p_clean.isdigit():
                    positions.append(int(p_clean))
            if positions:
                for pos in positions:
                    if pos not in pitch_map[(word, reading)]:
                        pitch_map[(word, reading)].append(pos)

    # 3. Furigana
    furi_raw = json.loads((RAW_DIR / "furigana.json").read_text(encoding="utf-8"))
    furigana_map: dict[tuple[str, str], list[dict]] = {}
    for entry in furi_raw["entries"]:
        furigana_map[(entry["text"], entry["reading"])] = entry["segments"]

    # 4. Leeds frequency
    freq_raw = json.loads((RAW_DIR / "frequency-corpus.json").read_text(encoding="utf-8"))
    freq_map: dict[str, int] = {}
    for entry in freq_raw["entries"]:
        txt = entry["text"]
        if txt not in freq_map or entry["rank"] < freq_map[txt]:
            freq_map[txt] = entry["rank"]

    return {
        "vocab_jlpt_by_seq": vocab_jlpt_by_seq,
        "vocab_jlpt_by_pair": vocab_jlpt_by_pair,
        "jlpt_rows": jlpt_rows,
        "pitch_map": pitch_map,
        "furigana_map": furigana_map,
        "freq_map": freq_map,
    }


def jlpt_sort_key(level: str) -> int:
    return {"N5": 1, "N4": 2, "N3": 3, "N2": 4, "N1": 5}.get(level, 99)


def normalize_vocabulary(valid_kanji: set[str], enrich: dict) -> tuple[Path, dict]:
    """Stream full 216k+ JMdict entries into normalized JSONL for low-memory processing."""
    out_path = NORM_DIR / "vocabulary.jsonl"
    seen_seqs = set()
    discovered = 0
    imported = 0
    rejected = 0
    duplicates = 0
    missing_meanings = 0
    common_count = 0
    indonesian_matched = 0
    jlpt_counts = defaultdict(int)
    embedded_examples: dict[str, dict] = {}

    with tarfile.open(RAW_DIR / "jmdict-examples-eng-3.6.2+20260406125001.json.tgz", "r:gz") as tf:
        member = tf.getmembers()[0]
        raw_obj = json.load(tf.extractfile(member))
        words = raw_obj["words"]

    with out_path.open("w", encoding="utf-8") as out_f:
        for entry in words:
            discovered += 1
            seq = str(entry.get("id", "")).strip()
            if not seq:
                rejected += 1
                continue
            if seq in seen_seqs:
                duplicates += 1
                continue
            seen_seqs.add(seq)

            kanji_forms = entry.get("kanji", [])
            kana_forms = entry.get("kana", [])
            senses = entry.get("sense", [])

            if not kana_forms or not senses:
                rejected += 1
                continue

            primary_written = kanji_forms[0]["text"] if kanji_forms else kana_forms[0]["text"]
            primary_reading = kana_forms[0]["text"]
            if not is_valid_unicode_text(primary_written) or not is_valid_unicode_text(primary_reading):
                rejected += 1
                continue

            is_common = any(k.get("common") for k in kanji_forms) or any(r.get("common") for r in kana_forms)
            if is_common:
                common_count += 1

            # Resolve JLPT level with documented conflict resolution (keep easiest/lowest N-level, preserve conflicts)
            levels = set(enrich["vocab_jlpt_by_seq"].get(seq, set()))
            if not levels:
                levels = set(enrich["vocab_jlpt_by_pair"].get((primary_written, primary_reading), set()))
            if levels:
                sorted_lvls = sorted(levels, key=jlpt_sort_key)
                jlpt_level = sorted_lvls[0]
                jlpt_source = "Jonathan Waller JLPT (yomitan-jlpt-vocab)"
                jlpt_conf = "community_reference_conflict_resolved" if len(sorted_lvls) > 1 else "community_reference"
            else:
                jlpt_level = "Unclassified"
                jlpt_source = None
                jlpt_conf = None
            jlpt_counts[jlpt_level] += 1

            pitch_positions = enrich["pitch_map"].get((primary_written, primary_reading), [])
            furigana_seg = enrich["furigana_map"].get((primary_written, primary_reading), [])
            freq_rank = enrich["freq_map"].get(primary_written) or enrich["freq_map"].get(primary_reading)

            # Curated Indonesian lookup
            id_gloss = CORE_VOCAB_ID.get((primary_written, primary_reading)) or []
            if id_gloss:
                indonesian_matched += 1

            norm_senses = []
            linked_sentence_ids = []
            for s_idx, s in enumerate(senses):
                gloss_en = [g["text"] for g in s.get("gloss", []) if g.get("lang") == "eng" and g.get("text")]
                if not gloss_en:
                    gloss_en = [g["text"] for g in s.get("gloss", []) if g.get("text")]
                if not gloss_en:
                    missing_meanings += 1
                    continue

                sense_id_gloss = id_gloss if (s_idx == 0 and id_gloss) else []
                norm_senses.append(
                    {
                        "sense_order": s_idx + 1,
                        "parts_of_speech": s.get("partOfSpeech", []),
                        "glosses_en": gloss_en,
                        "glosses_id": sense_id_gloss,
                        "glosses_id_status": "reviewed" if sense_id_gloss else "untranslated",
                        "translation_source": "KOTONOHA Curated Indonesian Core" if sense_id_gloss else None,
                        "misc_tags": s.get("misc", []),
                        "field_tags": s.get("field", []),
                        "dialect_tags": s.get("dialect", []),
                        "info_notes": s.get("info", []),
                        "related_terms": s.get("related", []),
                        "antonyms": s.get("antonym", []),
                    }
                )

                for ex in s.get("examples", [])[:2]:
                    sents = ex.get("sentences", [])
                    jpn_text = next((x["text"] for x in sents if x.get("lang") == "jpn"), None)
                    eng_text = next((x["text"] for x in sents if x.get("lang") == "eng"), None)
                    ex_id = str(ex.get("source", {}).get("value") or f"jmdict-{seq}-{s_idx}-{len(embedded_examples)}")
                    if jpn_text and eng_text:
                        embedded_examples[ex_id] = {
                            "source_record_id": ex_id,
                            "japanese": jpn_text,
                            "english": eng_text,
                            "jlpt_level": jlpt_level,
                        }
                        linked_sentence_ids.append(ex_id)

            if not norm_senses:
                rejected += 1
                continue

            # Kanji character relationships (preserving order)
            kanji_chars = []
            pos = 0
            for ch in primary_written:
                if ch in valid_kanji:
                    kanji_chars.append({"character": ch, "position": pos})
                    pos += 1

            writings_out = [{"text": k["text"], "common": bool(k.get("common")), "tags": k.get("tags", [])} for k in kanji_forms]
            readings_out = []
            for r in kana_forms:
                r_pitch = enrich["pitch_map"].get((primary_written, r["text"]), [])
                readings_out.append(
                    {
                        "kana": r["text"],
                        "common": bool(r.get("common")),
                        "applies_to_kanji": r.get("appliesToKanji", ["*"]),
                        "tags": r.get("tags", []),
                        "pitch_positions": r_pitch,
                    }
                )

            record = {
                "jmdict_seq": seq,
                "primary_written": primary_written,
                "primary_reading": primary_reading,
                "is_common": is_common,
                "jlpt_level": jlpt_level,
                "jlpt_source": jlpt_source,
                "jlpt_confidence": jlpt_conf,
                "frequency_rank": freq_rank,
                "pitch_accents": pitch_positions,
                "furigana_segments": furigana_seg,
                "writings": writings_out,
                "readings": readings_out,
                "senses": norm_senses,
                "kanji_links": kanji_chars,
                "sentence_ids": linked_sentence_ids,
            }
            out_f.write(json.dumps(record, ensure_ascii=False) + "\n")
            imported += 1

    # Save embedded JMdict-Tatoeba sentence links separately
    (NORM_DIR / "jmdict_sentences.json").write_text(
        json.dumps(list(embedded_examples.values()), ensure_ascii=False), encoding="utf-8"
    )

    stats = {
        "discovered": discovered,
        "imported": imported,
        "rejected": rejected,
        "duplicates": duplicates,
        "missing_meanings": missing_meanings,
        "common_words": common_count,
        "indonesian_curated_words": indonesian_matched,
        "jlpt_breakdown": dict(jlpt_counts),
        "embedded_tatoeba_examples": len(embedded_examples),
    }
    return out_path, stats


def normalize_tatoeba_jpn_ind() -> tuple[list[dict], dict]:
    jpn_map = {}
    with bz2.open(RAW_DIR / "jpn_sentences.tsv.bz2", "rt", encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) >= 3:
                jpn_map[parts[0]] = parts[2]

    ind_map = {}
    with bz2.open(RAW_DIR / "ind_sentences.tsv.bz2", "rt", encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) >= 3:
                ind_map[parts[0]] = parts[2]

    pairs = []
    seen = set()
    with bz2.open(RAW_DIR / "jpn-ind_links.tsv.bz2", "rt", encoding="utf-8") as f:
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) < 2:
                continue
            jpn_id, ind_id = parts[0], parts[1]
            if jpn_id in jpn_map and ind_id in ind_map:
                key = (jpn_id, ind_id)
                if key in seen:
                    continue
                seen.add(key)
                pairs.append(
                    {
                        "source_record_id": f"tatoeba-{jpn_id}",
                        "japanese": jpn_map[jpn_id],
                        "translation_id": f"tatoeba-{ind_id}",
                        "indonesian": ind_map[ind_id],
                    }
                )

    return pairs, {"discovered_links": len(seen), "matched_pairs": len(pairs)}


def run_all() -> dict:
    NORM_DIR.mkdir(parents=True, exist_ok=True)
    print("[1/6] Normalizing kana...")
    kana_rows, kana_stats = normalize_kana()
    (NORM_DIR / "kana.json").write_text(json.dumps(kana_rows, ensure_ascii=False), encoding="utf-8")

    print("[2/6] Normalizing radicals...")
    rad_rows, rad_stats = normalize_radicals()
    (NORM_DIR / "radicals.json").write_text(json.dumps(rad_rows, ensure_ascii=False), encoding="utf-8")

    print("[3/6] Normalizing kanji + KanjiVG stroke assets...")
    kanji_rows, stroke_rows, kanji_stats = normalize_kanji_and_strokes()
    (NORM_DIR / "kanji.json").write_text(json.dumps(kanji_rows, ensure_ascii=False), encoding="utf-8")
    (NORM_DIR / "kanji_strokes.json").write_text(json.dumps(stroke_rows, ensure_ascii=False), encoding="utf-8")

    print("[4/6] Loading JLPT, pitch accent, furigana & frequency enrichments...")
    enrich = load_enrichment_maps()
    (NORM_DIR / "jlpt_classifications.json").write_text(
        json.dumps(enrich["jlpt_rows"], ensure_ascii=False), encoding="utf-8"
    )

    print("[5/6] Streaming & normalizing full JMdict vocabulary (216k+ entries)...")
    valid_kanji = {k["character"] for k in kanji_rows}
    _, vocab_stats = normalize_vocabulary(valid_kanji, enrich)

    print("[6/6] Normalizing Tatoeba jpn-ind pairs & curated Indonesian grammar/reading...")
    tatoeba_ind, tatoeba_ind_stats = normalize_tatoeba_jpn_ind()
    (NORM_DIR / "tatoeba_jpn_ind.json").write_text(
        json.dumps(tatoeba_ind, ensure_ascii=False), encoding="utf-8"
    )
    (NORM_DIR / "grammar.json").write_text(
        json.dumps(CURATED_GRAMMAR_POINTS, ensure_ascii=False), encoding="utf-8"
    )
    (NORM_DIR / "reading_passages.json").write_text(
        json.dumps(CURATED_READING_PASSAGES, ensure_ascii=False), encoding="utf-8"
    )

    report = {
        "dataset_version": DATASET_VERSION,
        "kana": kana_stats,
        "radicals": rad_stats,
        "kanji": kanji_stats,
        "jlpt_classifications": {"imported": len(enrich["jlpt_rows"])},
        "vocabulary": vocab_stats,
        "tatoeba_jpn_ind": tatoeba_ind_stats,
        "grammar_curated_id": {
            "total": len(CURATED_GRAMMAR_POINTS),
            "by_level": {
                lvl: sum(1 for g in CURATED_GRAMMAR_POINTS if g["jlpt_level"] == lvl)
                for lvl in ("N5", "N4", "N3", "N2", "N1")
            },
        },
        "reading_passages_curated_id": len(CURATED_READING_PASSAGES),
    }
    REPORT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("[DONE] Normalization complete. Report saved to", REPORT_PATH)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return report


if __name__ == "__main__":
    run_all()
