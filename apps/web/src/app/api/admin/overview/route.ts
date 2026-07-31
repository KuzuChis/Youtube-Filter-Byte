import { overviewStats } from "@/db/queries";
import { requireAdmin } from "@/lib/guards";

/** Angka untuk halaman Overview: 4 kartu, grafik 14 hari, user paling berisiko. */
export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return Response.json(await overviewStats());
}
