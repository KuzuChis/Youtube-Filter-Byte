import { defineConfig, devices } from "@playwright/test";

/**
 * Konfigurasi E2E — tahap 12.
 *
 * Hanya **chromium**. Target demo ini desktop Chrome, dan tiga browser berarti
 * tiga kali waktu jalan untuk cakupan yang tidak menjawab risiko apa pun yang
 * dikenal di project ini.
 *
 * `reuseExistingServer` **wajib true di lokal**, dan bukan demi kecepatan:
 * `next dev` dan `next build` memakai direktori `.next` yang sama, dan menyalakan
 * dev server kedua di atas yang sudah hidup menghasilkan proses rusak yang tetap
 * menjawab (HANDOFF §5.12). Kalau dev server sudah jalan, pakai yang itu.
 */
export default defineConfig({
  testDir: "./e2e",
  // Vitest mengambil `src/**/*.test.ts`; Playwright mengambil `e2e/**/*.spec.ts`.
  // Keduanya tidak pernah bertemu, jadi `npm test` tetap murni unit.
  testMatch: /.*\.spec\.ts/,

  // Satu pekerja. Kedua spec berbagi satu database dan satu layanan ML, dan
  // spec kirim komentar menulis baris sungguhan — paralel hanya menghasilkan
  // kegagalan yang tidak bisa diulang.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,

  // Inferensi CPU lokal terukur 1.6–11 detik, dan yang pertama sesudah `app.py`
  // baru hidup paling lambat (HANDOFF §11). Batas bawaan 30 detik terlalu ketat.
  timeout: 90_000,
  expect: { timeout: 20_000 },

  reporter: [["list"]],

  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
