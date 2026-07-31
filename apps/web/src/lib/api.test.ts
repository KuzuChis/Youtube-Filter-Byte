import { describe, expect, it } from "vitest";

import { isCronAuthorized } from "./api";

const SECRET = "s3cr3t-cron";

describe("isCronAuthorized", () => {
  it("menerima Bearer token yang cocok", () => {
    expect(isCronAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("menolak token yang salah", () => {
    expect(isCronAuthorized("Bearer salah", SECRET)).toBe(false);
  });

  it("menolak header yang tidak ada", () => {
    expect(isCronAuthorized(null, SECRET)).toBe(false);
  });

  it("menolak token telanjang tanpa skema Bearer", () => {
    expect(isCronAuthorized(SECRET, SECRET)).toBe(false);
  });

  it("menolak semua permintaan bila CRON_SECRET belum di-set", () => {
    // Gagal tertutup. Kalau env lupa diisi, endpoint penghapus data justru
    // akan terbuka untuk siapa saja — kebalikan dari yang diinginkan.
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
    expect(isCronAuthorized("Bearer apa pun", undefined)).toBe(false);
  });
});
