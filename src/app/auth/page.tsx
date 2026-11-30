"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      if (mode === "login") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        router.push("/dashboard");
        router.refresh();
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName || "Pembelajar Kotonoha" },
          },
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
        } else {
          setMessage(
            "Pendaftaran berhasil! Silakan periksa email Anda untuk konfirmasi akun sebelum masuk."
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan autentikasi."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-washi-canvas flex min-h-screen flex-col justify-center px-4 py-12">
      <div className="washi-card relative mx-auto w-full max-w-md overflow-hidden rounded-2xl p-8">
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-[#C43B2B] via-[#A97C46] to-[#1B2636]"
        />
        <Link href="/" className="flex items-center gap-3">
          <span className="font-jp-serif flex h-10 w-10 items-center justify-center rounded-[5px] border-2 border-[#C43B2B] bg-[#C43B2B] text-sm font-bold text-[#FFFCF6]">
            言葉
          </span>
          <div>
            <span className="text-base font-bold tracking-widest text-[#1C1917]">
              KOTONOHA
            </span>
            <p className="font-jp text-[11px] text-[#5C554C]">言葉 · Belajar Bahasa Jepang</p>
          </div>
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-[#1C1917]">
          {mode === "login" ? "Masuk ke Akun Belajar" : "Buat Akun KOTONOHA"}
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Simpan progres FSRS-5, streak harian, dan latihan JLPT Anda.
        </p>

        <div className="mt-6 flex rounded-xl bg-[#F3EFE8] p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 rounded-lg py-2 transition ${
              mode === "login" ? "bg-white text-[#1C1917] shadow-xs" : "text-[#57534E]"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 rounded-lg py-2 transition ${
              mode === "register" ? "bg-white text-[#1C1917] shadow-xs" : "text-[#57534E]"
            }`}
          >
            Daftar Baru
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "register" && (
            <div>
              <label
                htmlFor="displayName"
                className="block text-xs font-semibold text-[#1C1917]"
              >
                Nama Panggilan
              </label>
              <input
                id="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="mt-1.5 w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#C83E2B] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              Alamat Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1.5 w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#C83E2B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#1C1917]"
            >
              Kata Sandi
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="mt-1.5 w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#C83E2B] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-[#C83E2B]/30 bg-[#FDF2F0] px-3.5 py-2.5 text-xs text-[#C83E2B]">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-xl border border-[#2B5B4E]/30 bg-[#EEF5F3] px-3.5 py-2.5 text-xs text-[#2B5B4E]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#C83E2B] py-3 text-sm font-semibold text-white transition hover:bg-[#a93221] disabled:opacity-50"
          >
            {loading
              ? "Memproses..."
              : mode === "login"
                ? "Masuk Sekarang"
                : "Daftar & Mulai Belajar"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#57534E]">
          Ingin melihat-lihat dulu?{" "}
          <Link href="/kanji" className="font-semibold text-[#C83E2B] hover:underline">
            Jelajahi Kamus Kanji & Kosakata
          </Link>
        </p>
      </div>
    </div>
  );
}
