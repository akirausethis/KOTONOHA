"""Idempotent PostgreSQL bulk loader for KOTONOHA normalized Japanese datasets."""

import argparse
import json
import os
import sys
from pathlib import Path

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import Json, execute_values

from config import DATASET_VERSION, NORM_DIR, REPORT_PATH, ROOT_DIR, SOURCES


def load_env() -> str:
    load_dotenv(ROOT_DIR / ".env.local")
    load_dotenv(ROOT_DIR / ".env")
    db_url = (
        os.environ.get("DIRECT_URL", "").strip()
        or os.environ.get("DATABASE_URL", "").strip()
    )
    if not db_url or "[YOUR-PASSWORD]" in db_url:
        raise RuntimeError(
            "DIRECT_URL / DATABASE_URL is not configured with your Supabase DB password."
        )
    return db_url


def run_migrations(conn) -> None:
    mig_dir = ROOT_DIR / "supabase" / "migrations"
    files = sorted(mig_dir.glob("*.sql"))
    with conn.cursor() as cur:
        for path in files:
            print(f"[MIGRATE] Applying {path.name}...")
            cur.execute(path.read_text(encoding="utf-8"))
    conn.commit()


def upsert_sources(conn) -> dict[str, int]:
    rows = [
        (
            spec["slug"],
            spec["name"],
            spec["copyright_holder"],
            spec["license_name"],
            spec.get("license_url"),
            spec.get("project_url"),
            spec["attribution_text"],
            spec.get("update_policy"),
        )
        for spec in SOURCES.values()
    ]
    with conn.cursor() as cur:
        execute_values(
            cur,
            """
            INSERT INTO language_data_sources
              (slug, name, copyright_holder, license_name, license_url, project_url, attribution_text, update_policy)
            VALUES %s
            ON CONFLICT (slug) DO UPDATE SET
              name = EXCLUDED.name,
              copyright_holder = EXCLUDED.copyright_holder,
              license_name = EXCLUDED.license_name,
              license_url = EXCLUDED.license_url,
              project_url = EXCLUDED.project_url,
              attribution_text = EXCLUDED.attribution_text,
              update_policy = EXCLUDED.update_policy
            RETURNING slug, id
            """,
            rows,
        )
        cur.execute("SELECT slug, id FROM language_data_sources")
        mapping = dict(cur.fetchall())
    conn.commit()
    return mapping


def ingest_kana(conn, source_id: int) -> int:
    data = json.loads((NORM_DIR / "kana.json").read_text(encoding="utf-8"))
    rows = [
        (
            r["character"],
            r["script"],
            r["romaji"],
            r["romaji_alt"],
            r["category"],
            r["base_character"],
            r["stroke_count"],
            r["unicode_hex"],
            r["pronunciation_note_id"],
            r["usage_notes_id"],
            r["usage_notes_en"],
            r["confusable_with"],
            r["sort_order"],
            source_id,
        )
        for r in data
    ]
    with conn.cursor() as cur:
        execute_values(
            cur,
            """
            INSERT INTO kana_characters
              (character, script, romaji, romaji_alt, category, base_character, stroke_count,
               unicode_hex, pronunciation_note_id, usage_notes_id, usage_notes_en, confusable_with, sort_order, source_id)
            VALUES %s
            ON CONFLICT (character) DO UPDATE SET
              romaji = EXCLUDED.romaji,
              romaji_alt = EXCLUDED.romaji_alt,
              category = EXCLUDED.category,
              base_character = EXCLUDED.base_character,
              stroke_count = EXCLUDED.stroke_count,
              pronunciation_note_id = EXCLUDED.pronunciation_note_id,
              usage_notes_id = EXCLUDED.usage_notes_id,
              usage_notes_en = EXCLUDED.usage_notes_en,
              confusable_with = EXCLUDED.confusable_with,
              sort_order = EXCLUDED.sort_order,
              source_id = EXCLUDED.source_id
            """,
            rows,
            page_size=500,
        )
    conn.commit()
    return len(rows)


def ingest_radicals(conn, source_id: int) -> int:
    data = json.loads((NORM_DIR / "radicals.json").read_text(encoding="utf-8"))
    rows = [
        (
            r["character"],
            r["classical_number"],
            r["stroke_count"],
            r["meanings_en"],
            r["meanings_id"],
            r["variant_forms"],
            source_id,
        )
        for r in data
    ]
    with conn.cursor() as cur:
        execute_values(
            cur,
            """
            INSERT INTO kanji_radicals
              (character, classical_number, stroke_count, meanings_en, meanings_id, variant_forms, source_id)
            VALUES %s
            ON CONFLICT (character) DO UPDATE SET
              classical_number = EXCLUDED.classical_number,
              stroke_count = EXCLUDED.stroke_count,
              meanings_en = EXCLUDED.meanings_en
            """,
            rows,
            page_size=500,
        )
    conn.commit()
    return len(rows)


def ingest_kanji_and_strokes(conn, kanji_source_id: int, kvg_source_id: int) -> tuple[int, int]:
    kanji_data = json.loads((NORM_DIR / "kanji.json").read_text(encoding="utf-8"))
    rows = [
        (
            r["character"],
            r["unicode_hex"],
            r["jis208"],
            r["stroke_count"],
            r["stroke_count_variants"],
            r["grade"],
            r["frequency_rank"],
            r["is_joyo"],
            r["is_jinmeiyo"],
            r["jlpt_level"],
            r["jlpt_old"],
            r["jlpt_source"],
            r["jlpt_confidence"],
            r["meanings_en"],
            r["meanings_id"],
            r["meanings_id_status"],
            r["radical_classical"],
            r["radical_components"],
            r["nanori"],
            Json(r["dic_refs"]),
            Json(r["query_codes"]),
            kanji_source_id,
            DATASET_VERSION,
        )
        for r in kanji_data
    ]
    with conn.cursor() as cur:
        execute_values(
            cur,
            """
            INSERT INTO kanji
              (character, unicode_hex, jis208, stroke_count, stroke_count_variants, grade, frequency_rank,
               is_joyo, is_jinmeiyo, jlpt_level, jlpt_old, jlpt_source, jlpt_confidence,
               meanings_en, meanings_id, meanings_id_status, radical_classical, radical_components,
               nanori, dic_refs, query_codes, source_id, source_version)
            VALUES %s
            ON CONFLICT (character) DO UPDATE SET
              stroke_count = EXCLUDED.stroke_count,
              grade = EXCLUDED.grade,
              frequency_rank = EXCLUDED.frequency_rank,
              is_joyo = EXCLUDED.is_joyo,
              is_jinmeiyo = EXCLUDED.is_jinmeiyo,
              jlpt_level = EXCLUDED.jlpt_level,
              jlpt_source = EXCLUDED.jlpt_source,
              jlpt_confidence = EXCLUDED.jlpt_confidence,
              meanings_en = EXCLUDED.meanings_en,
              meanings_id = CASE WHEN array_length(EXCLUDED.meanings_id, 1) > 0 THEN EXCLUDED.meanings_id ELSE kanji.meanings_id END,
              meanings_id_status = CASE WHEN array_length(EXCLUDED.meanings_id, 1) > 0 THEN EXCLUDED.meanings_id_status ELSE kanji.meanings_id_status END,
              radical_classical = EXCLUDED.radical_classical,
              radical_components = EXCLUDED.radical_components,
              dic_refs = EXCLUDED.dic_refs,
              query_codes = EXCLUDED.query_codes,
              source_version = EXCLUDED.source_version
            """,
            rows,
            page_size=1000,
        )
        cur.execute("SELECT character, id FROM kanji")
        char_to_id = dict(cur.fetchall())

        # Readings
        reading_rows = []
        for r in kanji_data:
            kid = char_to_id[r["character"]]
            seen_r = set()
            for rtype, arr in (("on", r["on_readings"]), ("kun", r["kun_readings"])):
                for rd in arr:
                    if (rtype, rd) in seen_r:
                        continue
                    seen_r.add((rtype, rd))
                    norm = rd.replace(".", "").replace("-", "").strip()
                    reading_rows.append((kid, rtype, rd, norm, True))

        execute_values(
            cur,
            """
            INSERT INTO kanji_readings (kanji_id, reading_type, reading, reading_normalized, is_common)
            VALUES %s
            ON CONFLICT (kanji_id, reading_type, reading) DO NOTHING
            """,
            reading_rows,
            page_size=2000,
        )

        # KanjiVG strokes
        stroke_data = json.loads((NORM_DIR / "kanji_strokes.json").read_text(encoding="utf-8"))
        stroke_rows = [
            (
                char_to_id[s["character"]],
                s["character"],
                s["svg_viewbox"],
                s["kanjivg_stroke_count"],
                s["kanjidic_stroke_count"],
                s["stroke_count_mismatch"],
                Json(s["strokes"]),
                "CC BY-SA 3.0 Unported",
                SOURCES["kanjivg"]["attribution_text"],
                kvg_source_id,
            )
            for s in stroke_data
            if s["character"] in char_to_id
        ]
        execute_values(
            cur,
            """
            INSERT INTO kanji_stroke_assets
              (kanji_id, character, svg_viewbox, kanjivg_stroke_count, kanjidic_stroke_count,
               stroke_count_mismatch, strokes, license, attribution, source_id)
            VALUES %s
            ON CONFLICT (kanji_id) DO UPDATE SET
              kanjivg_stroke_count = EXCLUDED.kanjivg_stroke_count,
              stroke_count_mismatch = EXCLUDED.stroke_count_mismatch,
              strokes = EXCLUDED.strokes
            """,
            stroke_rows,
            page_size=500,
        )
    conn.commit()
    return len(rows), len(stroke_rows)


def ingest_jlpt_classifications(conn) -> int:
    data = json.loads((NORM_DIR / "jlpt_classifications.json").read_text(encoding="utf-8"))
    rows = [
        (
            r["item_type"],
            r["item_key"],
            r["reading"],
            r["jmdict_seq"],
            r["jlpt_level"],
            r["classification_source"],
            r["classification_confidence"],
            r["classification_version"],
            r["conflict_levels"],
            r["resolution_policy"],
            r["review_status"],
        )
        for r in data
    ]
    with conn.cursor() as cur:
        execute_values(
            cur,
            """
            INSERT INTO jlpt_classifications
              (item_type, item_key, reading, jmdict_seq, jlpt_level, classification_source,
               classification_confidence, classification_version, conflict_levels, resolution_policy, review_status)
            VALUES %s
            ON CONFLICT (item_type, item_key, reading, classification_source) DO UPDATE SET
              jlpt_level = EXCLUDED.jlpt_level,
              classification_version = EXCLUDED.classification_version
            """,
            rows,
            page_size=2000,
        )
    conn.commit()
    return len(rows)


def ingest_vocabulary_batched(conn, vocab_source_id: int, limit: int | None = None) -> int:
    """Ingest full 216k+ vocabulary JSONL in memory-bounded batches of 2,500 entries."""
    with conn.cursor() as cur:
        cur.execute("SELECT character, id FROM kanji")
        char_to_kanji_id = dict(cur.fetchall())

    vocab_path = NORM_DIR / "vocabulary.jsonl"
    batch = []
    total = 0

    def flush_batch(entries: list[dict]):
        nonlocal total
        if not entries:
            return
        with conn.cursor() as cur:
            v_rows = [
                (
                    e["jmdict_seq"],
                    e["primary_written"],
                    e["primary_reading"],
                    e["is_common"],
                    e["jlpt_level"],
                    e["jlpt_source"],
                    e["jlpt_confidence"],
                    e["frequency_rank"],
                    Json(e["pitch_accents"]),
                    Json(e["furigana_segments"]),
                    vocab_source_id,
                    DATASET_VERSION,
                )
                for e in entries
            ]
            execute_values(
                cur,
                """
                INSERT INTO vocabulary
                  (jmdict_seq, primary_written, primary_reading, is_common, jlpt_level,
                   jlpt_source, jlpt_confidence, frequency_rank, pitch_accents, furigana_segments,
                   source_id, source_version)
                VALUES %s
                ON CONFLICT (jmdict_seq) DO UPDATE SET
                  primary_written = EXCLUDED.primary_written,
                  primary_reading = EXCLUDED.primary_reading,
                  is_common = EXCLUDED.is_common,
                  jlpt_level = EXCLUDED.jlpt_level,
                  frequency_rank = EXCLUDED.frequency_rank,
                  pitch_accents = EXCLUDED.pitch_accents,
                  furigana_segments = EXCLUDED.furigana_segments,
                  source_version = EXCLUDED.source_version
                """,
                v_rows,
                page_size=1000,
            )

            seqs = [e["jmdict_seq"] for e in entries]
            cur.execute("SELECT jmdict_seq, id FROM vocabulary WHERE jmdict_seq = ANY(%s)", (seqs,))
            seq_to_id = dict(cur.fetchall())

            w_rows, r_rows, s_rows, vk_rows = [], [], [], []
            for e in entries:
                vid = seq_to_id[e["jmdict_seq"]]
                seen_w = set()
                for w in e["writings"]:
                    if w["text"] not in seen_w:
                        seen_w.add(w["text"])
                        w_rows.append((vid, w["text"], w["common"], w["tags"]))
                seen_r = set()
                for r in e["readings"]:
                    if r["kana"] not in seen_r:
                        seen_r.add(r["kana"])
                        r_rows.append((vid, r["kana"], r["common"], r["applies_to_kanji"], r["tags"], r["pitch_positions"]))
                for s in e["senses"]:
                    s_rows.append(
                        (
                            vid,
                            s["sense_order"],
                            s["parts_of_speech"],
                            s["glosses_en"],
                            s["glosses_id"],
                            s["glosses_id_status"],
                            s["translation_source"],
                            s["misc_tags"],
                            s["field_tags"],
                            s["dialect_tags"],
                            s["info_notes"],
                            Json(s["related_terms"]),
                            Json(s["antonyms"]),
                        )
                    )
                for kl in e["kanji_links"]:
                    kid = char_to_kanji_id.get(kl["character"])
                    if kid:
                        vk_rows.append((vid, kid, kl["position"]))

            if w_rows:
                execute_values(
                    cur,
                    """
                    INSERT INTO vocabulary_writings (vocabulary_id, text, is_common, tags)
                    VALUES %s ON CONFLICT (vocabulary_id, text) DO NOTHING
                    """,
                    w_rows,
                    page_size=2000,
                )
            if r_rows:
                execute_values(
                    cur,
                    """
                    INSERT INTO vocabulary_readings (vocabulary_id, kana, is_common, applies_to_kanji, tags, pitch_positions)
                    VALUES %s ON CONFLICT (vocabulary_id, kana) DO UPDATE SET pitch_positions = EXCLUDED.pitch_positions
                    """,
                    r_rows,
                    page_size=2000,
                )
            if s_rows:
                execute_values(
                    cur,
                    """
                    INSERT INTO vocabulary_senses
                      (vocabulary_id, sense_order, parts_of_speech, glosses_en, glosses_id,
                       glosses_id_status, translation_source, misc_tags, field_tags, dialect_tags,
                       info_notes, related_terms, antonyms)
                    VALUES %s
                    ON CONFLICT (vocabulary_id, sense_order) DO UPDATE SET
                      glosses_en = EXCLUDED.glosses_en,
                      glosses_id = CASE WHEN array_length(EXCLUDED.glosses_id, 1) > 0 THEN EXCLUDED.glosses_id ELSE vocabulary_senses.glosses_id END,
                      glosses_id_status = CASE WHEN array_length(EXCLUDED.glosses_id, 1) > 0 THEN EXCLUDED.glosses_id_status ELSE vocabulary_senses.glosses_id_status END
                    """,
                    s_rows,
                    page_size=2000,
                )
            if vk_rows:
                execute_values(
                    cur,
                    """
                    INSERT INTO vocabulary_kanji (vocabulary_id, kanji_id, position)
                    VALUES %s ON CONFLICT DO NOTHING
                    """,
                    vk_rows,
                    page_size=2000,
                )
        conn.commit()
        total += len(entries)
        print(f"  [VOCAB] Ingested {total:,} entries...")

    with vocab_path.open("r", encoding="utf-8") as f:
        for line in f:
            batch.append(json.loads(line))
            if limit and total + len(batch) >= limit:
                flush_batch(batch[: limit - total])
                return total
            if len(batch) >= 5000:
                flush_batch(batch)
                batch = []
        if batch:
            flush_batch(batch)
    return total


def ingest_sentences_and_curriculum(conn, tatoeba_ind_src: int, tatoeba_en_src: int) -> dict:
    # 1. Tatoeba jpn-ind pairs
    ind_pairs = json.loads((NORM_DIR / "tatoeba_jpn_ind.json").read_text(encoding="utf-8"))
    with conn.cursor() as cur:
        s_rows = [
            (p["source_record_id"], p["japanese"], "Unclassified", tatoeba_ind_src, "CC BY 2.0 FR")
            for p in ind_pairs
        ]
        execute_values(
            cur,
            """
            INSERT INTO example_sentences (source_record_id, japanese, jlpt_level, source_id, license)
            VALUES %s ON CONFLICT (source_id, source_record_id) DO NOTHING
            """,
            s_rows,
            page_size=2000,
        )
        cur.execute(
            "SELECT source_record_id, id FROM example_sentences WHERE source_id = %s",
            (tatoeba_ind_src,),
        )
        rec_to_id = dict(cur.fetchall())
        t_rows = [
            (rec_to_id[p["source_record_id"]], "id", p["indonesian"], p["translation_id"], tatoeba_ind_src, "upstream_verified")
            for p in ind_pairs
            if p["source_record_id"] in rec_to_id
        ]
        execute_values(
            cur,
            """
            INSERT INTO sentence_translations
              (sentence_id, language_code, translation, source_record_id, source_id, review_status)
            VALUES %s ON CONFLICT (sentence_id, language_code, translation) DO NOTHING
            """,
            t_rows,
            page_size=2000,
        )

        # 2. Embedded JMdict-Tatoeba English examples & vocabulary_sentences links
        jmdict_sents_path = NORM_DIR / "jmdict_sentences.json"
        jmdict_en_count = 0
        vocab_sent_links = 0
        if jmdict_sents_path.exists():
            jmdict_sents = json.loads(jmdict_sents_path.read_text(encoding="utf-8"))
            je_rows = [
                (p["source_record_id"], p["japanese"], p.get("jlpt_level", "Unclassified"), tatoeba_en_src, "CC BY 2.0 FR")
                for p in jmdict_sents
            ]
            execute_values(
                cur,
                """
                INSERT INTO example_sentences (source_record_id, japanese, jlpt_level, source_id, license)
                VALUES %s ON CONFLICT (source_id, source_record_id) DO NOTHING
                """,
                je_rows,
                page_size=2000,
            )
            cur.execute(
                "SELECT source_record_id, id FROM example_sentences WHERE source_id = %s",
                (tatoeba_en_src,),
            )
            en_rec_to_id = dict(cur.fetchall())
            te_rows = [
                (en_rec_to_id[p["source_record_id"]], "en", p["english"], None, tatoeba_en_src, "upstream_verified")
                for p in jmdict_sents
                if p["source_record_id"] in en_rec_to_id
            ]
            execute_values(
                cur,
                """
                INSERT INTO sentence_translations
                  (sentence_id, language_code, translation, source_record_id, source_id, review_status)
                VALUES %s ON CONFLICT (sentence_id, language_code, translation) DO NOTHING
                """,
                te_rows,
                page_size=2000,
            )
            jmdict_en_count = len(te_rows)

            # Link vocabulary_sentences from vocabulary.jsonl
            vocab_path = NORM_DIR / "vocabulary.jsonl"
            cur.execute("SELECT jmdict_seq, id FROM vocabulary")
            seq_to_vid = dict(cur.fetchall())
            vs_rows = []
            with vocab_path.open("r", encoding="utf-8") as vf:
                for line in vf:
                    rec = json.loads(line)
                    sids = rec.get("sentence_ids") or []
                    if not sids:
                        continue
                    vid = seq_to_vid.get(rec["jmdict_seq"])
                    if not vid:
                        continue
                    for sid in sids:
                        eid = en_rec_to_id.get(sid)
                        if eid:
                            vs_rows.append((vid, eid))
            if vs_rows:
                execute_values(
                    cur,
                    "INSERT INTO vocabulary_sentences (vocabulary_id, sentence_id) VALUES %s ON CONFLICT DO NOTHING",
                    vs_rows,
                    page_size=2000,
                )
                vocab_sent_links = len(vs_rows)

        # 3. Grammar & Reading Passages
        grammar = json.loads((NORM_DIR / "grammar.json").read_text(encoding="utf-8"))
        g_rows = [
            (
                g["slug"],
                g["pattern"],
                g["jlpt_level"],
                g["meaning_id"],
                g.get("meaning_en"),
                g["formation"],
                g["formation_notes_id"],
                g["explanation_id"],
                g.get("formality"),
                g["common_mistakes_id"],
                g["similar_patterns"],
                Json(g["examples"]),
                g["source_name"],
                g["review_status"],
            )
            for g in grammar
        ]
        execute_values(
            cur,
            """
            INSERT INTO grammar_points
              (slug, pattern, jlpt_level, meaning_id, meaning_en, formation, formation_notes_id,
               explanation_id, formality, common_mistakes_id, similar_patterns, examples, source_name, review_status)
            VALUES %s
            ON CONFLICT (slug) DO UPDATE SET
              pattern = EXCLUDED.pattern,
              meaning_id = EXCLUDED.meaning_id,
              explanation_id = EXCLUDED.explanation_id,
              examples = EXCLUDED.examples,
              review_status = EXCLUDED.review_status
            """,
            g_rows,
        )

        readings = json.loads((NORM_DIR / "reading_passages.json").read_text(encoding="utf-8"))
        r_rows = [
            (
                r["slug"],
                r["title_ja"],
                r["title_id"],
                r["jlpt_level"],
                Json(r["body_segments"]),
                r["translation_id"],
                Json(r["comprehension_questions"]),
                r["source_name"],
                r["license"],
                r["review_status"],
            )
            for r in readings
        ]
        execute_values(
            cur,
            """
            INSERT INTO reading_passages
              (slug, title_ja, title_id, jlpt_level, body_segments, translation_id,
               comprehension_questions, source_name, license, review_status)
            VALUES %s
            ON CONFLICT (slug) DO UPDATE SET
              body_segments = EXCLUDED.body_segments,
              translation_id = EXCLUDED.translation_id,
              comprehension_questions = EXCLUDED.comprehension_questions
            """,
            r_rows,
        )
    conn.commit()
    return {
        "tatoeba_ind_pairs": len(t_rows),
        "tatoeba_en_examples": jmdict_en_count,
        "vocab_sentence_links": vocab_sent_links,
        "grammar_points": len(g_rows),
        "reading_passages": len(r_rows),
    }


def record_dataset_versions(conn, source_ids: dict[str, int], counts: dict) -> None:
    report = json.loads(REPORT_PATH.read_text(encoding="utf-8")) if REPORT_PATH.exists() else {}
    rows = [
        (
            source_ids["edrdg-jmdict"],
            DATASET_VERSION,
            SOURCES["jmdict_full"]["url"],
            SOURCES["jmdict_full"]["sha256"],
            report.get("vocabulary", {}).get("discovered", counts["vocab"]),
            counts["vocab"],
            0,
            report.get("vocabulary", {}).get("rejected", 0),
            report.get("vocabulary", {}).get("duplicates", 0),
            report.get("vocabulary", {}).get("missing_meanings", 0),
            Json(report.get("vocabulary", {})),
        ),
        (
            source_ids["edrdg-kanjidic2"],
            DATASET_VERSION,
            SOURCES["kanjidic2"]["url"],
            SOURCES["kanjidic2"]["sha256"],
            report.get("kanji", {}).get("discovered", counts["kanji"]),
            counts["kanji"],
            0,
            report.get("kanji", {}).get("rejected", 0),
            report.get("kanji", {}).get("duplicates", 0),
            0,
            Json(report.get("kanji", {})),
        ),
    ]
    with conn.cursor() as cur:
        execute_values(
            cur,
            """
            INSERT INTO language_dataset_versions
              (source_id, version_tag, source_url, sha256, records_discovered, records_imported,
               records_updated, records_rejected, duplicate_records, missing_fields_count, summary_json)
            VALUES %s
            ON CONFLICT (source_id, version_tag) DO UPDATE SET
              records_imported = EXCLUDED.records_imported,
              summary_json = EXCLUDED.summary_json,
              imported_at = NOW()
            """,
            rows,
        )
    conn.commit()


def main():
    parser = argparse.ArgumentParser(description="Ingest normalized Japanese data into PostgreSQL/Supabase")
    parser.add_argument("--migrate", action="store_true", help="Apply SQL migrations before ingesting")
    parser.add_argument("--vocab-limit", type=int, default=None, help="Optional cap for testing")
    args = parser.parse_args()

    db_url = load_env()
    conn = psycopg2.connect(db_url)
    with conn.cursor() as cur:
        cur.execute("SET statement_timeout = 0;")
    conn.commit()
    try:
        if args.migrate:
            run_migrations(conn)
        source_ids = upsert_sources(conn)
        kana_n = ingest_kana(conn, source_ids["kotonoha-kana-curated"])
        rad_n = ingest_radicals(conn, source_ids["edrdg-radicals-kangxi"])
        kanji_n, stroke_n = ingest_kanji_and_strokes(conn, source_ids["edrdg-kanjidic2"], source_ids["kanjivg"])
        jlpt_n = ingest_jlpt_classifications(conn)
        vocab_n = ingest_vocabulary_batched(conn, source_ids["edrdg-jmdict"], limit=args.vocab_limit)
        curr_counts = ingest_sentences_and_curriculum(conn, source_ids["tatoeba-jpn-ind"], source_ids["tatoeba-curated-eng"])
        record_dataset_versions(conn, source_ids, {"kanji": kanji_n, "vocab": vocab_n})
        print(
            json.dumps(
                {
                    "kana": kana_n,
                    "radicals": rad_n,
                    "kanji": kanji_n,
                    "stroke_assets": stroke_n,
                    "jlpt_classifications": jlpt_n,
                    "vocabulary": vocab_n,
                    **curr_counts,
                },
                indent=2,
            )
        )
    finally:
        conn.close()


if __name__ == "__main__":
    main()
