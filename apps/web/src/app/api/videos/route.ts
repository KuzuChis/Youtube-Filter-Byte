import { listVideos } from "@/db/queries";

/** Daftar video untuk sidebar rekomendasi dan halaman depan. */
export async function GET() {
  return Response.json({ videos: await listVideos() });
}
