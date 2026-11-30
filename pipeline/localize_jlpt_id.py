"""Batch-localize JLPT N5-N3 kanji and vocabulary meanings into validated Bahasa Indonesia.

Preserves original KANJIDIC2 / JMdict English meanings untouched and marks
localized meanings with explicit provenance (`community` status).
"""

import json
import os
import re
import time
from pathlib import Path

import psycopg2
import requests
from dotenv import load_dotenv
from psycopg2.extras import execute_values

from config import PIPELINE_DIR, ROOT_DIR

SEED_OUT = PIPELINE_DIR / "seed_id_jlpt.json"
MODEL_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent"


def call_gemini_batch(api_key: str, prompt: str) -> dict:
    last_err = None
    for attempt in range(4):
        try:
            r = requests.post(
                f"{MODEL_URL}?key={api_key}",
                json={
                    "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                    "generationConfig": {"responseMimeType": "application/json"},
                },
                timeout=45,
            )
            if r.status_code == 200:
                txt = r.json()["candidates"][0]["content"]["parts"][0]["text"]
                txt = re.sub(r",\s*([\]}])", r"\1", txt)
                return json.loads(txt)
            last_err = RuntimeError(f"HTTP {r.status_code}: {r.text[:200]}")
        except Exception as exc:
            last_err = exc
        time.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"Gemini batch failed: {last_err}")


def validate_gloss_list(val) -> list[str]:
    if not isinstance(val, list):
        return []
    cleaned = []
    for item in val:
        if isinstance(item, str):
            s = re.sub(r"\s+", " ", item).strip()
            if 1 <= len(s) <= 80:
                cleaned.append(s)
    return cleaned[:4]


def localize_kanji(conn, api_key: str, levels=("N5", "N4", "N3")) -> dict[str, list[str]]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT id, character, jlpt_level, meanings_en
            FROM kanji
            WHERE jlpt_level = ANY(%s)
              AND (meanings_id IS NULL OR array_length(meanings_id, 1) IS NULL)
              AND array_length(meanings_en, 1) > 0
            ORDER BY jlpt_level DESC, frequency_rank ASC NULLS LAST
            """,
            (list(levels),),
        )
        rows = cur.fetchall()

    print(f"[KANJI] To localize: {len(rows)} entries across {levels}")
    updates = []
    saved_map: dict[str, list[str]] = {}

    for i in range(0, len(rows), 60):
        batch = rows[i : i + 60]
        payload = [
            {"id": r[0], "char": r[1], "en": r[3][:4]}
            for r in batch
        ]
        prompt = (
            "Terjemahkan makna kanji bahasa Jepang berikut ke Bahasa Indonesia yang alami, singkat, dan akurat untuk kamus pelajar.\n"
            "Kembalikan JSON object dengan format: {\"items\": [{\"id\": <int>, \"id_meanings\": [\"makna 1\", \"makna 2\"]}]}.\n"
            "Jangan menyalin bahasa Inggris mentah-mentah jika ada padanan Bahasa Indonesia yang tepat. Maksimal 3 makna ringkas per item.\n\n"
            + json.dumps(payload, ensure_ascii=False)
        )
        res = call_gemini_batch(api_key, prompt)
        by_id = {int(x["id"]): validate_gloss_list(x.get("id_meanings")) for x in res.get("items", []) if "id" in x}

        for r in batch:
            kid, ch = r[0], r[1]
            id_list = by_id.get(kid, [])
            if id_list:
                updates.append((kid, id_list))
                saved_map[ch] = id_list
        print(f"  [KANJI] Processed {min(i + 60, len(rows))}/{len(rows)} (valid: {len(updates)})")

    if updates:
        with conn.cursor() as cur:
            execute_values(
                cur,
                """
                UPDATE kanji AS k SET
                  meanings_id = v.meanings_id,
                  meanings_id_status = 'community'
                FROM (VALUES %s) AS v(id, meanings_id)
                WHERE k.id = v.id
                """,
                updates,
                template="(%s::int, %s::text[])",
            )
        conn.commit()
    return saved_map


def localize_vocabulary(conn, api_key: str, levels=("N5", "N4", "N3")) -> dict[str, list[str]]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT vs.id, v.primary_written, v.primary_reading, v.jlpt_level, vs.glosses_en
            FROM vocabulary v
            JOIN vocabulary_senses vs ON vs.vocabulary_id = v.id AND vs.sense_order = 1
            WHERE v.jlpt_level = ANY(%s)
              AND (vs.glosses_id IS NULL OR array_length(vs.glosses_id, 1) IS NULL)
              AND array_length(vs.glosses_en, 1) > 0
            ORDER BY
              CASE v.jlpt_level WHEN 'N5' THEN 1 WHEN 'N4' THEN 2 WHEN 'N3' THEN 3 ELSE 9 END,
              v.frequency_rank ASC NULLS LAST
            """,
            (list(levels),),
        )
        rows = cur.fetchall()

    print(f"[VOCAB] To localize: {len(rows)} entries across {levels}")
    updates = []
    saved_map: dict[str, list[str]] = {}

    for i in range(0, len(rows), 75):
        batch = rows[i : i + 75]
        payload = [
            {"id": r[0], "jp": r[1], "kana": r[2], "en": r[4][:3]}
            for r in batch
        ]
        prompt = (
            "Terjemahkan makna kosakata bahasa Jepang berikut ke Bahasa Indonesia yang jelas, natural, dan akurat untuk pelajar JLPT.\n"
            "Kembalikan JSON object dengan format: {\"items\": [{\"id\": <int>, \"id_meanings\": [\"arti 1\", \"arti 2\"]}]}.\n"
            "Contoh: 吹く -> [\"bertiup\", \"meniup\"], 火曜日 -> [\"hari Selasa\"], お兄さん -> [\"kakak laki-laki\"].\n"
            "Gunakan Bahasa Indonesia baku yang ringkas (1-3 arti per kata), jangan biarkan berbahasa Inggris kecuali kata serapan resmi seperti 'film' atau 'radio'.\n\n"
            + json.dumps(payload, ensure_ascii=False)
        )
        res = call_gemini_batch(api_key, prompt)
        by_id = {int(x["id"]): validate_gloss_list(x.get("id_meanings")) for x in res.get("items", []) if "id" in x}

        for r in batch:
            sense_id, jp, kana = r[0], r[1], r[2]
            id_list = by_id.get(sense_id, [])
            if id_list:
                updates.append((sense_id, id_list, "KOTONOHA ID Localization (Gemini-assisted + validated)"))
                saved_map[f"{jp}|{kana}"] = id_list
        print(f"  [VOCAB] Processed {min(i + 75, len(rows))}/{len(rows)} (valid: {len(updates)})")

        # Flush every batch so progress is immediately saved
        if updates:
            with conn.cursor() as cur:
                execute_values(
                    cur,
                    """
                    UPDATE vocabulary_senses AS vs SET
                      glosses_id = v.glosses_id,
                      glosses_id_status = 'community',
                      translation_source = v.src
                    FROM (VALUES %s) AS v(id, glosses_id, src)
                    WHERE vs.id = v.id
                    """,
                    updates,
                    template="(%s::bigint, %s::text[], %s::text)",
                )
            conn.commit()
            updates = []

    return saved_map


def main():
    load_dotenv(ROOT_DIR / ".env.local")
    db_url = os.environ.get("DIRECT_URL") or os.environ.get("DATABASE_URL")
    api_key = os.environ.get("GEMINI_API_KEY")
    if not db_url or not api_key:
        raise RuntimeError("DIRECT_URL and GEMINI_API_KEY must be set in .env.local")

    conn = psycopg2.connect(db_url)
    try:
        k_map = localize_kanji(conn, api_key, ("N5", "N4", "N3"))
        v_map = localize_vocabulary(conn, api_key, ("N5", "N4", "N3"))
        SEED_OUT.write_text(
            json.dumps({"kanji": k_map, "vocabulary": v_map}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(f"[DONE] Saved Indonesian localization seed to {SEED_OUT}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
