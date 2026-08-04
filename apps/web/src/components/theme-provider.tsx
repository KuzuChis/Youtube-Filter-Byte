"use client";

/**
 * Pembungkus tipis `next-themes`.
 *
 * Ada sebagai berkas tersendiri karena ThemeProvider memakai context, dan
 * context butuh Client Component — sedangkan app/layout.tsx harus tetap Server
 * Component supaya halaman tonton di bawahnya bisa membaca database langsung.
 */

import { ThemeProvider as NextThemeProvider } from "next-themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      // Transisi warna saat tema berganti dimatikan: dengan ratusan elemen
      // komentar di layar, animasinya terlihat seperti halaman yang tersendat,
      // bukan seperti pergantian yang halus.
      disableTransitionOnChange
    >
      {children}
    </NextThemeProvider>
  );
}
