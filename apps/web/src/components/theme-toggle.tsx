"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/**
 * Tema terang/gelap, mengikuti sistem sampai pengunjung memilih sendiri.
 *
 * Kedua ikon selalu dirender dan CSS yang memilih mana yang terlihat, lewat
 * varian `dark:` yang bersandar pada class di `<html>`. Bentuk ini disengaja:
 * tema mana yang berlaku baru diketahui di browser, sehingga menentukannya
 * dengan state akan membuat HTML server dan klien berbeda — dan menghindarinya
 * lewat penanda "sudah terpasang" berarti setState di dalam efek, yang memicu
 * render bertingkat pada tiap muat halaman. CSS menyelesaikannya tanpa render
 * sama sekali.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Ganti tema terang atau gelap"
      className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Sun className="hidden size-5 dark:block" aria-hidden />
      <Moon className="size-5 dark:hidden" aria-hidden />
    </button>
  );
}
