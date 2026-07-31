import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Next.js memuat .env.local sendiri, tapi drizzle-kit berjalan sebagai proses
// terpisah sehingga perlu dimuat manual.
config({ path: ".env.local" });

// `drizzle-kit generate` hanya membaca schema.ts dan tidak menyentuh database,
// jadi ia harus tetap bisa jalan tanpa DATABASE_URL. Perintah yang benar-benar
// terhubung (`migrate`, `push`, `studio`) akan gagal sendiri dengan jelas bila
// URL-nya masih placeholder.
const url =
  process.env.DATABASE_URL ?? "postgresql://placeholder:placeholder@localhost:5433/placeholder";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
  verbose: true,
  strict: true,
});
