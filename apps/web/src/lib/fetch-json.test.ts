import { describe, expect, it } from "vitest";

import { bacaJson, pesanGalatServer } from "./fetch-json";

describe("bacaJson", () => {
  it("mengembalikan body yang sah", async () => {
    await expect(bacaJson(Response.json({ error: "habis" }))).resolves.toEqual({
      error: "habis",
    });
  });

  it("body rusak jadi null, bukan melempar", async () => {
    // Halaman galat platform membalas HTML. Kalau ini melempar, pemanggil
    // kehilangan status HTTP-nya juga — dan pengunjung melihat halaman yang diam.
    await expect(
      bacaJson(new Response("<html>502</html>")),
    ).resolves.toBeNull();
  });

  it("body kosong jadi null", async () => {
    await expect(bacaJson(new Response(null, { status: 204 }))).resolves.toBeNull();
  });
});

describe("pesanGalatServer", () => {
  it("memakai kalimat dari route handler apa adanya", () => {
    // Aturan 1 §9.0: pesan kuota HF harus sampai utuh ke pengunjung, bukan
    // diganti "terjadi kesalahan".
    expect(pesanGalatServer({ error: "Jatah kamu sudah habis." }, 429)).toBe(
      "Jatah kamu sudah habis.",
    );
  });

  it("status HTTP tetap ditampilkan bila tidak ada kalimat", () => {
    // Aturan 4 §9.0: "gagal" tanpa keterangan apa pun justru yang dilarang.
    expect(pesanGalatServer(null, 502)).toBe("Server membalas 502 tanpa keterangan.");
    expect(pesanGalatServer({}, 500)).toBe("Server membalas 500 tanpa keterangan.");
  });

  it("error yang bukan teks atau hanya spasi tidak dipakai", () => {
    expect(pesanGalatServer({ error: 42 }, 400)).toBe(
      "Server membalas 400 tanpa keterangan.",
    );
    expect(pesanGalatServer({ error: "   " }, 400)).toBe(
      "Server membalas 400 tanpa keterangan.",
    );
  });

  it("body berupa array atau teks tidak membuatnya melempar", () => {
    expect(pesanGalatServer([1, 2], 400)).toBe(
      "Server membalas 400 tanpa keterangan.",
    );
    expect(pesanGalatServer("bukan objek", 400)).toBe(
      "Server membalas 400 tanpa keterangan.",
    );
  });
});
