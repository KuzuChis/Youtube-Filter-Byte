import { expect, test } from "@playwright/test";

/**
 * Kontrak `reveal` — penjaga janji terpenting di seluruh aplikasi ini.
 *
 * Janjinya (lib/comments.ts): **teks komentar yang diblokir tidak pernah
 * meninggalkan server kecuali pemanggil meminta `reveal`.** Kalau janji itu
 * pecah, mematikan Moderator's View hanya menyembunyikan spam secara visual
 * sementara teksnya tetap ada di dalam HTML — dan mode "YouTube tiruan" berhenti
 * berarti apa-apa. Pecahnya tidak berisik: halaman tetap terlihat benar.
 *
 * Test ini **tidak butuh layanan ML** dan tidak menyentuh database. Ia bersandar
 * pada komentar seed yang sudah ada (`npm run db:seed:comments`), dan caranya
 * membuktikan kontrak tanpa perlu tahu isi database adalah urutan ini:
 *
 *   1. toggle mati  -> rekam seluruh isi halaman
 *   2. toggle nyala -> tangkap teks spam yang baru muncul
 *   3. tegaskan teks itu TIDAK ADA di rekaman langkah 1
 *
 * Yang dibandingkan adalah teks nyata dari database, bukan tebakan — jadi test
 * ini tetap benar walau isi seed diubah.
 */

const BARIS_TERSEMBUNYI = "Komentar disembunyikan oleh sistem moderasi";

/**
 * Badge skor, bukan sekadar kata "JUDI".
 *
 * Judul video di seed memang berisi kata "judi" — mencocokkan katanya saja akan
 * menangkap judul dan membuat test lulus karena alasan yang salah. Yang dicari
 * adalah label **berikut angkanya**, dan hanya badge yang punya bentuk itu.
 */
const BADGE_JUDI = /JUDI\s*\d+\.\d%/;

test.describe("kontrak reveal", () => {
  // Konteks bersih tiap test: cookie `bfai_reveal` dari test sebelumnya akan
  // membuat halaman dirender dalam keadaan yang salah sejak awal.
  test.use({ storageState: { cookies: [], origins: [] } });

  test("teks komentar terblokir tidak ada di HTML sampai Moderator's View dinyalakan", async ({
    page,
  }) => {
    await page.goto("/");

    const toggle = page.getByRole("switch", { name: /Moderator's View/ });
    await expect(toggle).toHaveAttribute("aria-checked", "false");

    // Prasyarat, dan sengaja diperiksa sebagai asersi: tanpa komentar terblokir
    // di seed, test ini akan "lulus" tanpa menguji apa pun.
    const tersembunyi = page.getByText(BARIS_TERSEMBUNYI);
    const jumlahTersembunyi = await tersembunyi.count();
    expect(
      jumlahTersembunyi,
      "Seed tidak punya komentar terblokir. Jalankan `npm run db:seed:comments` lebih dulu.",
    ).toBeGreaterThan(0);

    // Keadaan mati: tidak ada skor, tidak ada blur, tidak ada badge.
    await expect(page.locator(".teks-diblur")).toHaveCount(0);
    await expect(page.getByText(BADGE_JUDI)).toHaveCount(0);

    const halamanSaatMati = await page.locator("body").innerText();

    // ---- nyalakan ----
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");

    // Baris abu-abu berganti menjadi kartu berskor.
    await expect(page.getByText(BARIS_TERSEMBUNYI)).toHaveCount(0);
    const diblur = page.locator(".teks-diblur");
    await expect(diblur).toHaveCount(jumlahTersembunyi);

    // Badge membawa angka, bukan cuma label — itu yang memperlihatkan AI bekerja.
    await expect(page.getByText(BADGE_JUDI).first()).toBeVisible();

    // ---- inti kontraknya ----
    const teksSpam = (await diblur.first().innerText()).trim();
    expect(teksSpam.length, "Kartu terblokir kosong; tidak ada yang bisa diuji.").toBeGreaterThan(10);
    expect(
      halamanSaatMati,
      "KONTRAK BOCOR: teks komentar terblokir sudah ada di HTML padahal Moderator's View mati.",
    ).not.toContain(teksSpam);

    // Dan sekarang ia memang terbaca.
    expect(await page.locator("body").innerText()).toContain(teksSpam);
  });

  test("blur dilepas per komentar tanpa memuat ulang apa pun", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("switch", { name: /Moderator's View/ }).click();

    // Difilter pada TOMBOLNYA, bukan pada `.teks-diblur`. Tombol itu ada di
    // kedua keadaan (labelnya saja yang berganti), sedangkan filter pada blur
    // berhenti cocok begitu blur-nya lepas — dan `.first()` akan diam-diam
    // berpindah ke kartu lain yang masih blur, lalu test gagal seolah blur-nya
    // tidak pernah dilepas.
    const kartu = page
      .locator("li")
      .filter({
        has: page.getByRole("button", {
          name: /Klik untuk lihat teks|Sembunyikan teks/,
        }),
      })
      .first();

    await expect(kartu.locator(".teks-diblur")).toHaveCount(1);
    await kartu.getByRole("button", { name: "Klik untuk lihat teks" }).click();
    await expect(kartu.locator(".teks-diblur")).toHaveCount(0);

    // Kembali diblur: blur dilepas dengan menghapus class, bukan menimpanya,
    // jadi arah sebaliknya harus bekerja juga.
    await kartu.getByRole("button", { name: "Sembunyikan teks" }).click();
    await expect(kartu.locator(".teks-diblur")).toHaveCount(1);
  });

  test("tautan Tampilkan pada baris abu-abu menyalakan Moderator's View", async ({
    page,
  }) => {
    await page.goto("/");

    // Ini yang membedakan bentuk A dari sekadar teks yang di-blur: teksnya
    // memang tidak ada di browser, jadi "Tampilkan" HARUS menyalakan toggle-nya
    // dan bukan melepas blur.
    await page.getByRole("button", { name: "Tampilkan" }).first().click();

    await expect(
      page.getByRole("switch", { name: /Moderator's View/ }),
    ).toHaveAttribute("aria-checked", "true");
    await expect(page.locator(".teks-diblur").first()).toBeVisible();
  });

  test("preferensi bertahan sebagai cookie dan dipakai server pada render pertama", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await page.getByRole("switch", { name: /Moderator's View/ }).click();
    await expect(page.locator(".teks-diblur").first()).toBeVisible();

    const teksSpam = (await page.locator(".teks-diblur").first().innerText()).trim();

    const cookie = (await context.cookies()).find((c) => c.name === "bfai_reveal");
    expect(cookie?.value).toBe("1");

    // Inilah alasan preferensinya cookie dan bukan localStorage: server harus
    // tahu sebelum merender. Yang diperiksa adalah **HTML mentah dari server**,
    // bukan DOM sesudah React jalan — dengan localStorage, teks ini mustahil ada
    // di sini dan pengunjung selalu melihat baris abu-abu dulu lalu berkedip.
    const html = await (await context.request.get("/")).text();
    expect(
      html,
      "Cookie bfai_reveal tidak dipakai saat render server: halaman akan berkedip.",
    ).toContain(teksSpam);

    // Dan sesudah reload, sakelarnya sudah menyala sejak awal.
    await page.reload();
    await expect(
      page.getByRole("switch", { name: /Moderator's View/ }),
    ).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText(BARIS_TERSEMBUNYI)).toHaveCount(0);
  });
});
