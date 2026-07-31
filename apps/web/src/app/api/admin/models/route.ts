import { listModels } from "@/db/queries";
import { requireAdmin } from "@/lib/guards";

/**
 * Metrik model beserta confusion matrix mentah. Heatmap di halaman Model
 * Evaluation dihitung dari TP/FP/FN/TN ini, bukan dari PNG statis seperti
 * versi Streamlit.
 */
export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return Response.json({ models: await listModels() });
}
