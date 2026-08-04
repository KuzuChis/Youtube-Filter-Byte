import { describe, expect, it } from "vitest";

import { klasifikasiGalatMl } from "./ml-errors";

/**
 * Dua pesan pertama sudah dilihat sungguhan di Space; sisanya dibaca verbatim
 * dari `spaces/zero/client.py`. Daftarnya ada di HANDOFF §9.0 — sengaja disalin
 * apa adanya ke sini, karena pencocokan teks inilah satu-satunya yang
 * memisahkan "jatah kamu habis" dari "terjadi kesalahan".
 */
const PESAN_HF = {
  runsHabis:
    "You have exceeded your ZeroGPU runs limit. Authenticate with a Hugging Face token for more quota",
  kuotaDetik:
    "You have exceeded your GPU quota (30s requested vs. 12s left). Try again in 0:14:32",
  spaceHabis: "Space app has reached its GPU limit.",
  tidakAdaGpu: "No GPU was available",
  tidakAdaGpuTimeout: "No GPU was available after 60s",
  workerGagal: "ZeroGPU worker error",
} as const;

describe("klasifikasiGalatMl — kuota pemanggil", () => {
  it("mengenali batas jumlah run yang habis", () => {
    expect(klasifikasiGalatMl(new Error(PESAN_HF.runsHabis)).kode).toBe("kuota");
  });

  it("mengenali kuota detik yang habis beserta waktu tunggunya", () => {
    expect(klasifikasiGalatMl(new Error(PESAN_HF.kuotaDetik)).kode).toBe("kuota");
  });

  it("tidak pernah menyarankan mencoba lagi saat kuota habis", () => {
    // Aturan 3 di HANDOFF §9.0. Retry di sini tidak akan pernah berhasil hari
    // itu juga — ia hanya membakar permintaan dan membuat halaman terlihat
    // menggantung.
    expect(klasifikasiGalatMl(new Error(PESAN_HF.runsHabis)).bolehDicobaLagi).toBe(
      false,
    );
  });

  it("meneruskan pesan asli HF apa adanya", () => {
    // Aturan 1: pesan aslinya menawarkan jalan keluar (login HF). Menggantinya
    // dengan "terjadi kesalahan" membuang satu-satunya petunjuk yang berguna.
    expect(klasifikasiGalatMl(new Error(PESAN_HF.runsHabis)).pesan).toContain(
      PESAN_HF.runsHabis,
    );
  });

  it("menambahkan saran login HF pada varian yang tidak menyebutnya sendiri", () => {
    expect(klasifikasiGalatMl(new Error(PESAN_HF.kuotaDetik)).pesan).toContain(
      "huggingface.co",
    );
  });
});

describe("klasifikasiGalatMl — kuota Space", () => {
  it("membedakan jatah Space dari jatah pemanggil", () => {
    // Bedanya menentukan: `kuota` berarti pengunjung ini yang habis dan orang
    // lain masih bisa mencoba; `layanan` berarti Space-nya yang habis untuk
    // semua orang. Menyamakan keduanya membuat salah satunya berbohong.
    expect(klasifikasiGalatMl(new Error(PESAN_HF.spaceHabis)).kode).toBe("layanan");
  });

  it("tidak menyarankan mencoba lagi", () => {
    expect(
      klasifikasiGalatMl(new Error(PESAN_HF.spaceHabis)).bolehDicobaLagi,
    ).toBe(false);
  });
});

describe("klasifikasiGalatMl — GPU sedang penuh", () => {
  it("mengenali tidak ada GPU bebas", () => {
    expect(klasifikasiGalatMl(new Error(PESAN_HF.tidakAdaGpu)).kode).toBe("gpu");
  });

  it("mengenali versi yang menyebut batas waktunya", () => {
    expect(klasifikasiGalatMl(new Error(PESAN_HF.tidakAdaGpuTimeout)).kode).toBe(
      "gpu",
    );
  });

  it("boleh dicoba lagi — ini memang sementara", () => {
    expect(klasifikasiGalatMl(new Error(PESAN_HF.tidakAdaGpu)).bolehDicobaLagi).toBe(
      true,
    );
  });

  it("mengenali worker yang gagal sebagai kegagalan layanan", () => {
    expect(klasifikasiGalatMl(new Error(PESAN_HF.workerGagal)).kode).toBe("layanan");
  });

  it("membolehkan mencoba lagi setelah worker gagal", () => {
    // Worker yang mati menyeret satu permintaan, bukan seluruh Space —
    // berbeda dari jatah Space yang habis.
    expect(
      klasifikasiGalatMl(new Error(PESAN_HF.workerGagal)).bolehDicobaLagi,
    ).toBe(true);
  });
});

describe("klasifikasiGalatMl — validasi", () => {
  it("mengenali teks kosong yang ditolak validate_text()", () => {
    expect(klasifikasiGalatMl(new Error("Teks tidak boleh kosong.")).kode).toBe(
      "validasi",
    );
  });

  it("mengenali teks yang melebihi batas byte", () => {
    expect(
      klasifikasiGalatMl(
        new Error("Teks terlalu panjang (700 byte). Maksimal 512 byte."),
      ).kode,
    ).toBe("validasi");
  });

  it("menampilkan pesan validasinya apa adanya", () => {
    const pesan = "Teks terlalu panjang (700 byte). Maksimal 512 byte.";
    expect(klasifikasiGalatMl(new Error(pesan)).pesan).toBe(pesan);
  });

  it("tidak menyarankan mencoba lagi — teksnya yang harus diubah", () => {
    expect(
      klasifikasiGalatMl(new Error("Teks tidak boleh kosong.")).bolehDicobaLagi,
    ).toBe(false);
  });
});

describe("klasifikasiGalatMl — model belum siap", () => {
  it("mengenali model yang masih dimuat", () => {
    expect(
      klasifikasiGalatMl(new Error("Model masih dimuat. Coba lagi sebentar.")).kode,
    ).toBe("layanan");
  });

  it("mengenali model yang gagal dimuat", () => {
    expect(
      klasifikasiGalatMl(new Error("Model gagal dimuat: out of memory")).kode,
    ).toBe("layanan");
  });

  it("boleh dicoba lagi bila hanya sedang dimuat", () => {
    expect(
      klasifikasiGalatMl(new Error("Model masih dimuat. Coba lagi sebentar."))
        .bolehDicobaLagi,
    ).toBe(true);
  });

  it("tidak boleh dicoba lagi bila pemuatannya gagal", () => {
    expect(
      klasifikasiGalatMl(new Error("Model gagal dimuat: out of memory"))
        .bolehDicobaLagi,
    ).toBe(false);
  });
});

describe("klasifikasiGalatMl — jaringan", () => {
  it("mengenali fetch yang gagal", () => {
    expect(klasifikasiGalatMl(new TypeError("Failed to fetch")).kode).toBe(
      "jaringan",
    );
  });

  it("mengenali NetworkError versi Firefox", () => {
    expect(
      klasifikasiGalatMl(
        new TypeError("NetworkError when attempting to fetch resource."),
      ).kode,
    ).toBe("jaringan");
  });

  it("mengenali permintaan yang dibatalkan karena timeout", () => {
    const galat = new Error("The operation was aborted due to timeout");
    galat.name = "TimeoutError";
    expect(klasifikasiGalatMl(galat).kode).toBe("jaringan");
  });

  it("mengenali Space yang tidak bisa dihubungi sama sekali", () => {
    expect(
      klasifikasiGalatMl(new Error("Could not resolve app config")).kode,
    ).toBe("jaringan");
  });

  it("boleh dicoba lagi", () => {
    expect(
      klasifikasiGalatMl(new TypeError("Failed to fetch")).bolehDicobaLagi,
    ).toBe(true);
  });
});

describe("klasifikasiGalatMl — yang tidak dikenali", () => {
  it("tetap menampilkan teks aslinya utuh", () => {
    // Aturan 4 di HANDOFF §9.0. Halaman yang diam lebih buruk daripada pesan
    // yang jelek, dan pesan yang diseragamkan jadi "terjadi kesalahan" sama
    // saja dengan diam.
    const pesan = "RuntimeError: something nobody has seen before";
    const hasil = klasifikasiGalatMl(new Error(pesan));
    expect(hasil.kode).toBe("lain");
    expect(hasil.pesan).toBe(pesan);
  });

  it("menerima galat berupa string mentah", () => {
    expect(klasifikasiGalatMl("kacau balau").pesan).toBe("kacau balau");
  });

  it("menerima objek status Gradio yang punya field message", () => {
    // Bentuk ini muncul kalau seseorang menangkap event status Gradio langsung
    // alih-alih Error yang dilempar client.predict().
    expect(
      klasifikasiGalatMl({ stage: "error", message: PESAN_HF.runsHabis }).kode,
    ).toBe("kuota");
  });

  it("tidak pernah mengembalikan pesan kosong", () => {
    // Kalau sampai kosong, toast-nya muncul tanpa isi — secara praktis sama
    // dengan tidak ada toast sama sekali, yang dilarang aturan 2.
    for (const galat of [null, undefined, {}, new Error("")]) {
      expect(klasifikasiGalatMl(galat).pesan.trim().length).toBeGreaterThan(0);
    }
  });

  it("tidak menyarankan mencoba lagi untuk galat yang tidak dikenali", () => {
    // Kita tidak tahu apakah ini sementara. Menawarkan tombol coba lagi untuk
    // kegagalan permanen mengundang pengunjung menekannya berulang kali —
    // infinite loop yang dijalankan tangan manusia.
    expect(klasifikasiGalatMl(new Error("entah apa")).bolehDicobaLagi).toBe(false);
  });
});
