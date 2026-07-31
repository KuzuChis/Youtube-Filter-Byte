/**
 * Koneksi database.
 *
 * Dua driver, dipilih otomatis dari bentuk connection string:
 *
 * - **Neon** (produksi) memakai driver HTTP serverless: satu query = satu request
 *   HTTP, tanpa connection pool yang perlu dijaga hidup. Ini yang membuatnya cocok
 *   untuk Vercel, di mana tiap request bisa jatuh ke instance berbeda dan koneksi
 *   TCP yang menganggur hanya jadi beban.
 *
 * - **Postgres biasa** (pengembangan lokal lewat docker-compose) memakai driver
 *   node-postgres, karena Postgres lokal tidak punya endpoint HTTP milik Neon.
 *
 * Skema, migration, dan seluruh query identik di keduanya — yang berbeda hanya
 * cara koneksinya dibuka.
 */

import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL belum di-set. Salin .env.example menjadi .env.local. " +
      "Untuk pengembangan lokal: jalankan `docker compose up -d` di root repo, " +
      "lalu pakai postgresql://bfai:bfai@localhost:5433/bfai",
  );
}

export const isNeon = /\.neon\.tech|neon\.database/.test(connectionString);

export const db = isNeon
  ? drizzleNeon(neon(connectionString), { schema })
  : drizzlePg(new Pool({ connectionString }), { schema });

export { schema };
