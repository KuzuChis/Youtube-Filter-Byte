import { userRiskRows } from "@/db/queries";
import { requireAdmin } from "@/lib/guards";

/** Tabel User Risk — sudah terurut dari yang paling berisiko. */
export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return Response.json({ users: await userRiskRows() });
}
