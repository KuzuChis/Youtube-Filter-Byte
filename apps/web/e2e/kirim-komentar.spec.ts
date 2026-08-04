import { expect, request as playwrightRequest, test } from "@playwright/test";

/**
 * Alur kritis tahap 12, apa adanya: **kirim komentar judol → tidak muncul di
 * daftar publik → muncul sebagai kartu merah berskor.**
 *
 * Berbeda dari `kontrak-reveal.spec.ts`, test ini menjalankan **inferensi
 * sungguhan** — jalur yang menopang seluruh rancangan §1: browser pengunjung
 * memanggil model langsung supaya kuota ZeroGPU dihitung atas namanya sendiri.
 * Memalsukan panggilan itu berarti tidak menguji satu-satunya bagian yang bikin
 * demo ini mungkin.
 *
 * Karena itu ia **butuh layanan ML hidup**, dan kalau tidak ada ia **gagal
 * dengan pesan**, bukan di-skip: test yang dilewati diam-diam terlihat sama
 * dengan test yang lulus.
 *
 * Test ini menulis baris sungguhan ke database dan membersihkannya sendiri lewat
 * API aplikasi — tanpa akses Postgres langsung, dan sekaligus melatih endpoint
 * DELETE tahap 10.
 */

const BASE = "http://localhost:3000";

const CHIP = "Penyamaran karakter";
/** Teks chip "Penyamaran karakter" di comment-composer.tsx. */
const TEKS_CHIP = "sl0t g4c0r m4xwin depo 10rb";

/**
 * Hitungan di kepala kolom komentar, bukan toast.
 *
 * Jebakan yang nyata: toast untuk komentar yang disaring berbunyi *"Komentar
 * kamu disaring sistem moderasi karena…"*, sehingga mencocokkan "disaring
 * sistem moderasi" saja akan menangkap toast dan membuat pembacaan angkanya
 * ngawur tepat sesudah pengiriman. Awalan angka yang membedakannya.
 */
const HITUNGAN_DISARING = /^\d+ disaring sistem moderasi$/;

/** Diisi test, dibersihkan afterAll — juga bila test gagal di tengah. */
let tamuYangDibuat: string | null = null;

test.describe("kirim komentar judol", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeAll(async () => {
    const api = await playwrightRequest.newContext({ baseURL: BASE });
    const res = await api.get("/api/ml/health");
    const sehat = res.ok() ? await res.json() : null;
    await api.dispose();

    expect(
      sehat?.available === true && sehat?.modelLoaded === true,
      "Layanan ML belum siap, jadi alur kirim tidak bisa diuji. Jalankan:\n" +
        "  cd services/ml && C:/venvs/bfai-ml/Scripts/python.exe app.py\n" +
        "(harus app.py, bukan uvicorn — composer memanggil API Gradio)\n" +
        `Jawaban /api/ml/health: ${JSON.stringify(sehat)}`,
    ).toBe(true);
  });

  test.afterAll(async () => {
    if (!tamuYangDibuat) return;

    // Bersih-bersih lewat pintu yang sama yang dipakai admin sungguhan.
    const api = await playwrightRequest.newContext({ baseURL: BASE });
    try {
      const masuk = await api.post("/api/auth/login", {
        data: { username: "admin", password: "demo123" },
      });
      if (!masuk.ok()) return;

      const { users } = await (await api.get("/api/admin/users")).json();
      const tamu = users.find(
        (u: { username: string }) => u.username === tamuYangDibuat,
      );
      if (tamu) await api.delete(`/api/admin/users/${tamu.id}`);
    } finally {
      await api.dispose();
      tamuYangDibuat = null;
    }
  });

  test("komentar judol disaring dari daftar publik tapi tetap berskor untuk pengirimnya", async ({
    page,
  }) => {
    // Setiap POST /api/comments dicatat, supaya klaim "chip tidak mengirim
    // otomatis" bisa dibuktikan alih-alih diasumsikan.
    const kiriman: string[] = [];
    page.on("request", (req) => {
      if (req.method() === "POST" && req.url().includes("/api/comments")) {
        kiriman.push(req.url());
      }
    });

    await page.goto("/");

    const toggle = page.getByRole("switch", { name: /Moderator's View/ });
    await expect(toggle).toHaveAttribute("aria-checked", "false");

    // Composer dinonaktifkan sampai model siap (banner cold start). Menunggu
    // textarea aktif adalah menunggu keadaan itu lewat, bukan jeda buta.
    const textarea = page.locator("textarea");
    await expect(textarea).toBeEnabled({ timeout: 60_000 });

    const jumlahAwal = await bacaJumlah(page);

    // ---- chip mengisi, TIDAK mengirim ----
    await page.getByRole("button", { name: CHIP }).click();
    await expect(textarea).toHaveValue(TEKS_CHIP);
    expect(
      kiriman,
      "Chip mengirim otomatis. Itu menghabiskan jatah ZeroGPU pengunjung " +
        "(±5 sehari) tanpa ia sadari — lihat HANDOFF §1.5.",
    ).toHaveLength(0);
    expect(await bacaJumlah(page)).toEqual(jumlahAwal);

    // ---- kirim: inferensi sungguhan di browser ----
    await page.getByRole("button", { name: "Kirim", exact: true }).click();

    // Komentar sendiri selalu tampil lengkap berikut skornya, walau toggle mati
    // — janji spec tahap 9, dan yang membuat kriteria #3 (AI terlihat bekerja)
    // terpenuhi tanpa pengunjung perlu menemukan toggle lebih dulu.
    const milikSendiri = page
      .locator("li")
      .filter({ hasText: "Komentar kamu" })
      .first();
    await expect(milikSendiri).toBeVisible({ timeout: 60_000 });
    await expect(milikSendiri).toContainText(TEKS_CHIP);

    // Inilah asersi yang menentukan: model benar-benar menyebutnya judi.
    await expect(
      milikSendiri.getByText(/JUDI\s*\d+\.\d%/),
      `Model tidak menandai "${TEKS_CHIP}" sebagai judi. Kalau ini gagal, ` +
        "periksa test karakterisasi di services/ml/tests/test_api.py lebih dulu — " +
        "bukan test ini.",
    ).toBeVisible();
    await expect(milikSendiri.locator(".teks-diblur")).toHaveCount(1);
    await expect(
      milikSendiri.getByRole("button", { name: "Klik untuk lihat teks" }),
    ).toBeVisible();

    // Toggle tetap mati: yang tampil bukan efek Moderator's View.
    await expect(toggle).toHaveAttribute("aria-checked", "false");

    // Pengunjung diberi tahu sesuatu terjadi — aturan 2 §9.0. Ini toast-nya,
    // yang kalimatnya memang berbeda dari hitungan di kepala kolom.
    await expect(
      page.getByText(/Komentar kamu disaring sistem moderasi/).first(),
    ).toBeVisible();

    // ---- disaring dari daftar publik ----
    const jumlahAkhir = await bacaJumlah(page);
    expect(
      jumlahAkhir.blocked,
      "Komentar judol tidak dihitung sebagai disaring.",
    ).toBe(jumlahAwal.blocked + 1);
    expect(
      jumlahAkhir.visible,
      "Komentar judol malah masuk hitungan komentar publik.",
    ).toBe(jumlahAwal.visible);

    expect(kiriman, "Kirim harus tepat satu POST, tanpa pengulangan otomatis.").toHaveLength(1);

    // Catat penulisnya supaya afterAll bisa membersihkannya.
    const penulis = await milikSendiri.getByText(/^@guest_/).innerText();
    tamuYangDibuat = penulis.replace(/^@/, "");
    // 8 hex, bukan 6 — lihat newGuestId() di lib/session-cookies.ts. Catatan
    // "guest_<6 hex>" di spec 2026-07-30 §8 keliru.
    expect(tamuYangDibuat).toMatch(/^guest_[0-9a-f]{8}$/);

    // ---- dan pengunjung lain tidak melihat teksnya ----
    //
    // Konteks bersih = pengunjung berbeda, tanpa cookie apa pun.
    //
    // Dua jebakan yang membuat probe naif memberi jawaban salah, keduanya sudah
    // ditemui saat menulis test ini:
    //
    //  - **Teks spam selalu ada di setiap halaman** lewat atribut `title` pada
    //    tombol chip. Mencari teksnya begitu saja akan melaporkan kebocoran yang
    //    tidak ada. Karena itu yang dibandingkan adalah **jumlah kemunculannya**
    //    dengan jumlah kemunculan bentuk `title="…"`: kalau sama, satu-satunya
    //    keberadaannya adalah chip itu.
    //  - **Username penulis MEMANG terkirim** untuk komentar terblokir, di dalam
    //    payload RSC (`"author":"guest_…","blocked":true,"text":null`), walau
    //    bentuk A tidak merenderkannya. Jadi username bukan probe yang sah.
    //    Yang dijaga kontrak `lib/comments.ts` adalah **teksnya**, dan itulah
    //    yang diuji di sini.
    const lain = await playwrightRequest.newContext({ baseURL: BASE });
    try {
      const html = await (await lain.get("/")).text();
      const semua = html.split(TEKS_CHIP).length - 1;
      const sebagaiTitleChip = html.split(`title="${TEKS_CHIP}"`).length - 1;

      expect(
        semua,
        "KONTRAK BOCOR: teks komentar yang disaring terkirim ke pengunjung lain " +
          `(${semua} kemunculan, hanya ${sebagaiTitleChip} yang berupa title chip).`,
      ).toBe(sebagaiTitleChip);

      // Komentarnya memang ada, hanya tidak terbaca — bentuk A.
      expect(html).toContain("Komentar disembunyikan oleh sistem moderasi");
    } finally {
      await lain.dispose();
    }
  });
});

/** Angka di kepala kolom komentar: "N Komentar" dan "M disaring sistem moderasi". */
async function bacaJumlah(page: import("@playwright/test").Page) {
  const visible = Number(
    (await page.locator("h2", { hasText: "Komentar" }).first().innerText()).replace(
      /\D/g,
      "",
    ),
  );

  const barisDisaring = page.getByText(HITUNGAN_DISARING).first();
  const blocked = (await barisDisaring.count())
    ? Number((await barisDisaring.innerText()).replace(/\D/g, ""))
    : 0;

  return { visible, blocked };
}
