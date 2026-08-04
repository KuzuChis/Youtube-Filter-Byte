import type { Metadata } from "next";
import { Geist_Mono, Roboto } from "next/font/google";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/toaster";

import "./globals.css";

/**
 * Roboto karena YouTube memakai Roboto. Halaman ini tiruan halaman tonton, dan
 * huruf adalah hal pertama yang membocorkan tiruan yang tidak teliti — jauh
 * sebelum warna atau tata letaknya diperhatikan.
 */
const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

/** Hanya untuk angka keluaran model: confidence dan latensi. */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Byte Filter AI",
  description:
    "Deteksi promosi judi online pada komentar YouTube berbahasa Indonesia dengan ByT5 — model yang membaca teks sebagai byte.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      // next-themes menulis class tema sebelum React hydrate. Tanpa ini React
      // melaporkan ketidakcocokan HTML server dan klien pada tiap muat halaman.
      suppressHydrationWarning
      className={`${roboto.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
