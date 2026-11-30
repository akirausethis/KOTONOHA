import Link from "next/link";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { AppShell } from "@/components/AppShell";

const PATH_NODES = [
  {
    code: "Hiragana",
    title: "Fondasi Hiragana (ひらがな)",
    desc: "46 huruf dasar, dakuten, handakuten, yōon, sokuon, dan vokal panjang.",
    links: [
      { href: "/kana/hiragana", label: "Buka Modul Hiragana" },
      { href: "/writing", label: "Latihan Menulis" },
    ],
  },
  {
    code: "Katakana",
    title: "Katakana & Kata Serapan (カタカナ)",
    desc: "Huruf serapan, vokal panjang (ー), dan pembedaan karakter mirip シ/ツ & ソ/ン.",
    links: [{ href: "/kana/katakana", label: "Buka Modul Katakana" }],
  },
  {
    code: "N5",
    title: "JLPT N5 — Dasar Sehari-hari",
    desc: "±79 kanji komunitas, ±677 kosakata dasar, partikel inti, dan kalimat sopan です/ます.",
    links: [
      { href: "/kanji?jlpt=N5", label: "Kanji N5" },
      { href: "/vocabulary?jlpt=N5", label: "Kosakata N5" },
      { href: "/grammar", label: "Tata Bahasa N5" },
      { href: "/jlpt/mock?level=N5", label: "Simulasi N5" },
    ],
  },
  {
    code: "N4",
    title: "JLPT N4 — Percakapan Dasar Lanjutan",
    desc: "±166 kanji, ±634 kosakata tambahan, bentuk potensial, pengalaman (〜たことがある), kewajiban.",
    links: [
      { href: "/kanji?jlpt=N4", label: "Kanji N4" },
      { href: "/vocabulary?jlpt=N4", label: "Kosakata N4" },
      { href: "/jlpt/mock?level=N4", label: "Simulasi N4" },
    ],
  },
  {
    code: "N3",
    title: "JLPT N3 — Jembatan Menuju Menengah",
    desc: "±367 kanji, ±1.677 kosakata, artikel bacaan menengah, nuansa sebab-akibat.",
    links: [
      { href: "/kanji?jlpt=N3", label: "Kanji N3" },
      { href: "/vocabulary?jlpt=N3", label: "Kosakata N3" },
      { href: "/jlpt/mock?level=N3", label: "Simulasi N3" },
    ],
  },
  {
    code: "N2",
    title: "JLPT N2 — Bahasa Profesional & Berita",
    desc: "±367 kanji lanjutan, ±1.757 kosakata formal, ungkapan artikel dan bisnis.",
    links: [
      { href: "/kanji?jlpt=N2", label: "Kanji N2" },
      { href: "/vocabulary?jlpt=N2", label: "Kosakata N2" },
      { href: "/jlpt/mock?level=N2", label: "Simulasi N2" },
    ],
  },
  {
    code: "N1",
    title: "JLPT N1 — Tingkat Lanjut & Akademik",
    desc: "±1.232 kanji lanjutan, ±3.102 kosakata, tata bahasa sastra dan resmi.",
    links: [
      { href: "/kanji?jlpt=N1", label: "Kanji N1" },
      { href: "/vocabulary?jlpt=N1", label: "Kosakata N1" },
      { href: "/jlpt/mock?level=N1", label: "Simulasi N1" },
    ],
  },
];

export default function JlptPathsPage() {
  return (
    <AppShell
      title="Peta Jalur Belajar & Persiapan JLPT N5–N1"
      subtitle="Urutan terstruktur dari Hiragana hingga N1. Anda bebas meninjau materi awal atau menjelajah kamus kapan saja."
    >
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4 text-xs leading-relaxed text-[#57534E]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2D4B73]" />
          <p>
            <strong>Catatan Akademis Transparan:</strong> Penyelenggara resmi JLPT (Japan Foundation & JEES) tidak menerbitkan daftar kanji atau kosakata resmi per level. Pembagian N5–N1 di KOTONOHA menggunakan daftar referensi komunitas Jonathan Waller beserta metadata sumbernya.
          </p>
        </div>

        <div className="space-y-4">
          {PATH_NODES.map((node, idx) => (
            <div
              key={node.code}
              className="rounded-2xl border border-[#E7E2D8] bg-white p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C83E2B] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <h2 className="text-lg font-bold text-[#1C1917]">
                      {node.title}
                    </h2>
                    <CheckCircle2 className="h-4 w-4 text-[#2B5B4E]" />
                  </div>
                  <p className="mt-2 text-sm text-[#57534E]">{node.desc}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {node.links.map((lk) => (
                    <Link
                      key={lk.href}
                      href={lk.href}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#C83E2B] hover:text-[#C83E2B]"
                    >
                      {lk.label}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
