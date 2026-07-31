import { beforeAll, describe, expect, it } from "vitest";

import { guestUsername, newGuestId } from "./session-cookies";
import { signAdminSession, verifyAdminSession } from "./session";

beforeAll(() => {
  process.env.SESSION_SECRET = "a".repeat(64);
});

describe("sesi admin", () => {
  it("token yang ditandatangani bisa diverifikasi kembali", async () => {
    const token = await signAdminSession("admin");
    expect(await verifyAdminSession(token)).toEqual({ username: "admin" });
  });

  it("menolak token yang payload-nya diubah", async () => {
    // Susun ulang token dengan payload berbeda tapi tanda tangan lama —
    // ini persis yang dicoba penyerang untuk menaikkan hak aksesnya.
    const token = await signAdminSession("admin");
    const [header, , signature] = token.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({ username: "penyerang", exp: 9_999_999_999 }),
    ).toString("base64url");

    expect(
      await verifyAdminSession(`${header}.${forgedPayload}.${signature}`),
    ).toBeNull();
  });

  it("menolak token yang ditandatangani dengan secret lain", async () => {
    const token = await signAdminSession("admin");
    process.env.SESSION_SECRET = "b".repeat(64);
    const result = await verifyAdminSession(token);
    process.env.SESSION_SECRET = "a".repeat(64);

    expect(result).toBeNull();
  });

  it.each([undefined, "", "bukan-jwt", "abc.def.ghi"])(
    "menolak token tidak sah: %j",
    async (token) => {
      expect(await verifyAdminSession(token as string | undefined)).toBeNull();
    },
  );
});

describe("identitas tamu", () => {
  it("membangkitkan 8 karakter heksadesimal", () => {
    expect(newGuestId()).toMatch(/^[0-9a-f]{8}$/);
  });

  it("tidak berulang dalam 1000 pembangkitan", () => {
    const ids = new Set(Array.from({ length: 1000 }, newGuestId));
    expect(ids.size).toBe(1000);
  });

  it("username tamu memakai awalan yang bisa dikenali", () => {
    expect(guestUsername("7f3a9c21")).toBe("guest_7f3a9c21");
  });
});
