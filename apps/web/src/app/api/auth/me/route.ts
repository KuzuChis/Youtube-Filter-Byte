import { NextResponse } from "next/server";

import { getViewer } from "@/lib/auth";

/** Identitas pemanggil saat ini — dipakai header untuk menampilkan @username. */
export async function GET() {
  const viewer = await getViewer();
  return NextResponse.json({ viewer });
}
