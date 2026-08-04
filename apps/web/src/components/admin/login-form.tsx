"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { bacaJson, pesanGalatServer } from "@/lib/fetch-json";

/**
 * Form login admin.
 *
 * Kredensialnya **dipajang di atas kolom isian**, dan itu keputusan produk
 * (spec 2026-07-30 §8): pengunjung portfolio harus bisa masuk tanpa menebak.
 * Konsekuensinya juga disengaja dan sudah ditangani di tempat lain — karena
 * siapa pun bisa masuk, `lib/user-delete.ts` melindungi konten demo dari
 * penghapusan.
 *
 * Galatnya muncul di dua tempat sekaligus: inline di dekat tombol, dan sebagai
 * toast (aturan 2 §9.0). Inline saja tidak cukup kalau pengunjung sedang
 * menatap kolom password; toast saja hilang terlalu cepat untuk dibaca ulang.
 */
export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function masuk(event: React.FormEvent) {
    event.preventDefault();
    if (sibuk) return;

    setSibuk(true);
    setGalat(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        // Pesan 401-nya sengaja identik untuk "user tidak ada" dan "password
        // salah" (app/api/auth/login/route.ts). Diteruskan apa adanya — jangan
        // diperjelas di sini, perbedaannya bisa dipakai menebak username.
        const pesan = pesanGalatServer(await bacaJson(res), res.status);
        setGalat(pesan);
        toast.error(pesan);
        return;
      }

      // refresh() supaya layout admin membaca ulang cookie sesinya; tanpa itu
      // penjagaan di server masih melihat keadaan sebelum login.
      router.replace("/admin");
      router.refresh();
    } catch (error) {
      const pesan =
        error instanceof Error ? error.message : "Gagal menghubungi server.";
      setGalat(pesan);
      toast.error(pesan);
    } finally {
      setSibuk(false);
    }
  }

  return (
    <form onSubmit={masuk} className="space-y-4">
      <div className="rounded-xl border border-line bg-surface px-4 py-3 text-sm">
        <p className="font-medium">Akun demo</p>
        <p className="mt-1 text-muted">
          Username <code className="font-mono text-foreground">admin</code> · password{" "}
          <code className="font-mono text-foreground">demo123</code>
        </p>
        <p className="mt-1 text-xs text-muted">
          Sengaja dipajang supaya dashboard ini bisa dilihat tanpa menebak.
        </p>
      </div>

      <label className="block">
        <span className="text-sm text-muted">Username</span>
        <input
          name="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
          disabled={sibuk}
          className="mt-1 w-full rounded-lg border border-line bg-background px-3 py-2 text-sm outline-none focus:border-accent disabled:opacity-60"
        />
      </label>

      <label className="block">
        <span className="text-sm text-muted">Password</span>
        <input
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
          disabled={sibuk}
          className="mt-1 w-full rounded-lg border border-line bg-background px-3 py-2 text-sm outline-none focus:border-accent disabled:opacity-60"
        />
      </label>

      {galat ? (
        <p
          role="alert"
          className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {galat}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={sibuk}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {sibuk ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        Masuk
      </button>
    </form>
  );
}
