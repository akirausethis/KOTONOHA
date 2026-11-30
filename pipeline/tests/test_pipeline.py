"""Automated data integrity tests for the KOTONOHA Japanese language pipeline."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from config import NORM_DIR, REPORT_PATH

VALID_JLPT = {"N5", "N4", "N3", "N2", "N1", "Unclassified"}


def test_ingestion_report_exists():
    assert REPORT_PATH.exists(), "ingestion_report.json must exist after normalization"
    report = json.loads(REPORT_PATH.read_text(encoding="utf-8"))
    assert report["kanji"]["imported"] >= 10000
    assert report["vocabulary"]["imported"] >= 200000


def test_kana_completeness_and_mappings():
    kana = json.loads((NORM_DIR / "kana.json").read_text(encoding="utf-8"))
    assert len(kana) >= 200
    by_char = {k["character"]: k for k in kana}
    # Verify core Hiragana & Katakana mappings
    expected = {
        "あ": "a", "い": "i", "う": "u", "え": "e", "お": "o",
        "か": "ka", "し": "shi", "つ": "tsu", "ふ": "fu", "ん": "n",
        "が": "ga", "ぱ": "pa", "きゃ": "kya", "しゃ": "sha",
        "ア": "a", "シ": "shi", "ツ": "tsu", "ソ": "so", "ン": "n",
    }
    for ch, romaji in expected.items():
        assert ch in by_char, f"Missing kana {ch}"
        assert by_char[ch]["romaji"] == romaji, f"Wrong romaji for {ch}"

    # Verify confusable Katakana links exist
    assert "ツ" in by_char["シ"]["confusable_with"]
    assert "ン" in by_char["ソ"]["confusable_with"]


def test_kanji_counts_readings_and_strokes():
    kanji = json.loads((NORM_DIR / "kanji.json").read_text(encoding="utf-8"))
    strokes = json.loads((NORM_DIR / "kanji_strokes.json").read_text(encoding="utf-8"))
    assert len(kanji) == 13108
    seen = set()
    joyo_with_strokes = 0
    joyo_total = 0
    stroke_chars = {s["character"] for s in strokes}

    for k in kanji:
        ch = k["character"]
        assert ch and ch not in seen
        seen.add(ch)
        assert k["jlpt_level"] in VALID_JLPT
        assert k["stroke_count"] > 0
        if k["is_joyo"]:
            joyo_total += 1
            if ch in stroke_chars:
                joyo_with_strokes += 1

    assert joyo_total >= 2130
    assert joyo_with_strokes == joyo_total, "All Joyo kanji should have KanjiVG stroke assets"


def test_vocabulary_full_jmdict_integrity():
    vocab_path = NORM_DIR / "vocabulary.jsonl"
    assert vocab_path.exists()
    count = 0
    seen_seqs = set()
    jlpt_counts = {"N5": 0, "N4": 0, "N3": 0, "N2": 0, "N1": 0, "Unclassified": 0}
    with vocab_path.open("r", encoding="utf-8") as f:
        for line in f:
            row = json.loads(line)
            count += 1
            seq = row["jmdict_seq"]
            assert seq not in seen_seqs
            seen_seqs.add(seq)
            assert row["primary_written"]
            assert row["primary_reading"]
            assert row["jlpt_level"] in VALID_JLPT
            assert len(row["senses"]) >= 1
            assert all(len(s["glosses_en"]) >= 1 for s in row["senses"])
            jlpt_counts[row["jlpt_level"]] += 1

    assert count >= 215000, f"Expected full JMdict (~216,173), got {count}"
    for lvl in ("N5", "N4", "N3", "N2", "N1"):
        assert jlpt_counts[lvl] > 0, f"Expected classified words for {lvl}"


def test_tatoeba_jpn_ind_and_curated_grammar():
    pairs = json.loads((NORM_DIR / "tatoeba_jpn_ind.json").read_text(encoding="utf-8"))
    assert len(pairs) >= 5000
    assert all(p["japanese"] and p["indonesian"] and p["source_record_id"].startswith("tatoeba-") for p in pairs)

    grammar = json.loads((NORM_DIR / "grammar.json").read_text(encoding="utf-8"))
    levels = {g["jlpt_level"] for g in grammar}
    assert levels == {"N5", "N4", "N3", "N2", "N1"}
    assert all(g["review_status"] == "reviewed" and g["meaning_id"] for g in grammar)
