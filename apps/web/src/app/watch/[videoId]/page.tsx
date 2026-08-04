import { muatWatchPage } from "@/lib/watch-data";

/** `params` adalah Promise sejak Next.js 16 — lihat HANDOFF §5.3. */
export default async function Watch({
  params,
}: {
  params: Promise<{ videoId: string }>;
}) {
  const { videoId } = await params;
  return muatWatchPage(videoId);
}
