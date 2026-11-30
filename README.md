<div align="center">

# 言の葉 · KOTONOHA

**Platform Belajar Bahasa Jepang Gamified — Dari Huruf `あ` Pertama hingga JLPT N5–N1**

*Mulai dari huruf あ pertamamu. Melangkah menuju pemahaman bahasa Jepang.*

[![Next.js](https://img.shields.io/badge/Next.js-15.5-141416?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-141416?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Auth-1F7A5A?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![FSRS-5](https://img.shields.io/badge/SRS-ts--fsrs%20(FSRS--5)-E03E2D?style=for-the-badge)](https://github.com/open-spaced-repetition/ts-fsrs)
[![Data License](https://img.shields.io/badge/Data%20License-CC%20BY--SA%204.0-E2A428?style=for-the-badge)](./ATTRIBUTION.md)

</div>

---

## Tentang KOTONOHA

**KOTONOHA** adalah aplikasi web pembelajaran bahasa Jepang lengkap dengan antarmuka utama berbahasa **Indonesia**, dibangun di atas basis data kamus bahasa Jepang nyata (bukan sekadar kartu contoh statis) yang dipadukan dengan penjadwalan memori modern **FSRS-5**, latihan menulis vektor **KanjiVG**, evaluasi pelafalan AI melalui mikrofon, dan jalur belajar **JLPT N5–N1**.

---

## Cakupan Basis Data Bahasa Jepang (Terverifikasi)

Seluruh data kamus diunduh, divalidasi, dinormalisasi, dan dimuat secara idempoten melalui pipeline Python ([`pipeline/`](./pipeline)) ke PostgreSQL:

| Dataset | Jumlah Entri Terimpor | Sumber Hulu & Lisensi |
|---|---:|---|
| **Kana (`kana_characters`)** | **215** | Kurasi KOTONOHA + `jkindrix/japanese-language-data` (CC BY-SA 4.0) |
| **Radikal (`kanji_radicals`)** | **253** | RADKFILE / KRADFILE + Wikipedia Kangxi (CC BY-SA 4.0) |
| **Kanji (`kanji`)** | **13.108** | KANJIDIC2 (`3.6.2+20260406125001`, EDRDG / CC BY-SA 4.0) |
| **Bacaan Kanji (`kanji_readings`)** | **37.045** | KANJIDIC2 (Onyomi & Kunyomi ternormalisasi) |
| **Vektor Goresan (`kanji_stroke_assets`)** | **6.416** | KanjiVG `r20250816` (CC BY-SA 3.0; 100% Jōyō kanji tercakup) |
| **Kosakata (`vocabulary`)** | **216.173** | JMdict penuh (`3.6.2+20260406125001`, EDRDG / CC BY-SA 4.0) |
| **Makna Kata (`vocabulary_senses`)** | **249.879** | JMdict multi-makna + kurasi Bahasa Indonesia inti |
| **Relasi Kanji–Kosakata (`vocabulary_kanji`)** | **472.021** | Tautan kanji ke kosakata untuk pembelajaran kontekstual |
| **Klasifikasi JLPT (`jlpt_classifications`)** | **11.095** | Jonathan Waller JLPT N5–N1 (CC BY 4.0, referensi komunitas) |
| **Kalimat Contoh (`example_sentences`)** | **31.932** | Tatoeba `jpn–ind` (**6.266** pasangan Indonesia) + `jpn–eng` (**25.971**) (CC BY 2.0 FR) |
| **Tata Bahasa (`grammar_points`)** | **18** | Kurikulum terkurasi KOTONOHA N5–N1 (`review_status: reviewed`) |
| **Bacaan Terkurasi (`reading_passages`)** | **3** + dinamis Tatoeba | Bacaan ber-furigana + paket bacaan Tatoeba acak per sesi |

> **Catatan Akademis:** Penyelenggara resmi JLPT (Japan Foundation & JEES) tidak menerbitkan daftar kanji/kosakata resmi untuk level N5–N1. Klasifikasi JLPT pada KOTONOHA memakai daftar referensi komunitas Jonathan Waller beserta metadata sumbernya.

---

## Fitur Utama

### 1. Modul Belajar Lengkap (29 Layar & 21 API Endpoint)
- **Hiragana & Katakana (`/kana/hiragana`, `/kana/katakana`):** 46 karakter dasar, dakuten, handakuten, yōon, sokuon (`っ/ッ`), vokal panjang (`ー`), audio pelafalan, flashcard, kuis, mencocokkan pasangan, kanvas menulis, serta latihan khusus huruf mirip (`シ vs ツ`, `ソ vs ン`, `ク vs ケ`).
- **Pustaka & Detail Kanji (`/kanji`, `/kanji/[character]`):** Pencarian & filter JLPT/Jōyō/Kelas dengan paginasi, Onyomi/Kunyomi + Romaji Hepburn, radikal, animasi urutan goresan KanjiVG, kanvas menulis interaktif, serta kosakata kontekstual terkait.
- **Kamus Kosakata Lengkap (`/vocabulary`, `/vocabulary/[id]`):** Pencarian di seluruh 216.173 entri JMdict, semua sense/makna, aksen nada Kanjium, Furigana (`<ruby>`), Romaji, kanji pembentuk, dan contoh kalimat Tatoeba teranotasi.
- **Tata Bahasa N5–N1 (`/grammar`, `/grammar/[slug]`):** Rumus pembentukan, penjelasan Bahasa Indonesia, catatan kesopanan, kesalahan umum, contoh kalimat dengan Furigana & Romaji, dan status kurasi transparan.
- **Latihan Keterampilan Acak Setiap Refresh:**
  - **Studio Menulis (`/writing`):** Halaman kanji acak setiap sesi + panduan goresan vektor KanjiVG + tombol selesai (+XP & pop-up selebrasi).
  - **Latihan Membaca & Cek Pelafalan AI (`/reading`):** Paket bacaan Tatoeba `jpn–ind` yang diacak tiap refresh, anotasi Furigana & Romaji berbasis kamus nyata, toggle `Furigana`, `Romaji`, & `Terjemahan`, kuis pemahaman, serta **Uji Pelafalan Mikrofon** yang dinilai oleh Gemini AI (`POST /api/ai/pronunciation`).
  - **Latihan Menyimak (`/listening`):** Kuis audio Web Speech (`ja-JP`) dengan kontrol kecepatan (`0.75x`, `1x`, `1.2x`).
  - **Mode Kuis Tak Terbatas (`/quiz`) & Simulasi JLPT (`/jlpt/mock`):** Generator soal non-repetitif multi-format (`ja_to_id`, `id_to_ja`, `reading_selection`, `kanji_recognition`, `stroke_count_selection`, `listening_recognition`) dengan pengecoh dari kamus nyata.

### 2. Spaced Repetition FSRS-5 & Gamifikasi Server-Side
- **FSRS-5 (`ts-fsrs` v5.4.2):** Melacak `stability`, `difficulty`, `reps`, `lapses`, dan jadwal ulasan secara independen per jenis item (`hiragana`, `katakana`, `kanji`, `vocabulary`, `grammar`).
- **Gamifikasi Tervalidasi Server:** Perhitungan XP dengan batas anti-farming, 10 peringkat pembelajar (*Pemula* hingga *Master Kotonoha*), streak sadar-zona waktu (`Asia/Jakarta`), misi harian adaptif, pencapaian terukur, dek kustom (`/saved`), serta papan peringkat opt-in (`/leaderboard`).
- **Pop-up Selebrasi & AI Tutor Terikat Kamus:** Modal penghargaan di tengah layar setiap selesai kuis, menulis, membaca, atau flashcard, serta AI Tutor kontekstual (`/api/ai/tutor`) yang memisahkan fakta kamus terverifikasi dari penjelasan AI.

---

## Arsitektur & Struktur Proyek

```text
kotonoha/
├── src/
│   ├── app/                  # 29 halaman Next.js App Router + 21 API routes
│   ├── components/           # AppShell, FlashcardSession, QuizRunner, StrokeWritingCanvas, PronunciationMicCoach, CelebrationModal, AiTutorWidget
│   └── lib/
│       ├── ai/               # Helper Gemini dengan model fallback (gemini-flash-lite-latest -> gemini-3.8-flash)
│       ├── data/             # Query kamus PostgreSQL terpaginasi
│       ├── gamification/     # Aturan XP server-side & streak sadar-zona waktu
│       ├── japanese/         # Konverter Romaji Hepburn & anotator kalimat berbasis JMdict
│       ├── learning/         # Logika FSRS review, misi harian, dan pencapaian
│       ├── quiz/             # Mesin kuis & pemilihan distraktor kamus
│       ├── srs/              # Adapter scheduler FSRS-5 (ts-fsrs)
│       └── supabase/         # Client browser, SSR cookie, dan admin service-role
├── pipeline/                 # Pipeline ETL Python (fetch, validate/normalize, bulk upsert PostgreSQL, pytest)
├── supabase/migrations/      # 5 skema SQL PostgreSQL + Row Level Security (0001–0005)
├── e2e/                      # Uji smoke Playwright
└── ATTRIBUTION.md            # Lisensi lengkap & atribusi wajib CC BY-SA / EDRDG / KanjiVG / Tatoeba
```

---

## Menjalankan Secara Lokal

### Prasyarat
- **Node.js** `>= 24.0.0` (dibutuhkan oleh `ts-fsrs`)
- **Python** `>= 3.12`
- Proyek **Supabase** (PostgreSQL + Auth)

### 1. Instalasi Dependensi
```bash
npm install
pip install -r pipeline/requirements.txt
```

### 2. Konfigurasi Environment
Salin `.env.example` menjadi `.env.local` lalu isi kredensial Supabase Anda:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...

DIRECT_URL=postgresql://postgres.<project-ref>:<DB_PASSWORD>@aws-0-<region>.pooler.supabase.com:5432/postgres
DATABASE_URL=postgresql://postgres.<project-ref>:<DB_PASSWORD>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true

# Opsional: untuk AI Tutor & Evaluasi Pelafalan Mikrofon
GEMINI_API_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Jalankan Pipeline Data & Migrasi Database
```bash
python pipeline/fetch_sources.py
python pipeline/validate_and_normalize.py
python -m pytest pipeline/tests/test_pipeline.py -v
python pipeline/ingest_postgres.py --migrate
```

### 4. Jalankan Aplikasi & Pengujian
```bash
npm run typecheck
npm test
npm run dev
```
Buka `http://localhost:3000` di browser Anda.

---

## Lisensi & Atribusi

Kode aplikasi berada pada repositori ini dengan pemisahan yang jelas terhadap aset data kamus hulu. Seluruh data kamus mengikuti lisensi masing-masing sumber (**CC BY-SA 4.0**, **EDRDG General Dictionary Licence**, **CC BY-SA 3.0 Unported** untuk KanjiVG, **CC BY 2.0 FR** untuk Tatoeba, dan **CC BY 4.0** untuk daftar komunitas JLPT Jonathan Waller). Baca selengkapnya di [`ATTRIBUTION.md`](./ATTRIBUTION.md) dan halaman `/sources` di dalam aplikasi.
