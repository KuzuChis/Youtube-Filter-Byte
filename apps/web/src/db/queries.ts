/**
 * Seluruh akses database aplikasi, di satu tempat.
 *
 * Route handler dan Server Component memanggil fungsi-fungsi ini, bukan query
 * Drizzle langsung — dan Server Component **tidak** memanggil route handler
 * sendiri lewat fetch, karena keduanya berjalan di proses yang sama dan satu
 * lompatan HTTP ke diri sendiri hanya menambah latensi.
 *
 * Angka agregat dari Postgres datang sebagai string (bigint dan numeric tidak
 * muat di number JavaScript). Semuanya dilewatkan `num()` supaya JSON yang
 * keluar berisi angka, bukan `"42"`.
 */

import { and, asc, count, desc, eq, gte, lt, sql } from "drizzle-orm";

import { db } from "./index";
import { comments, models, users, videos } from "./schema";
import type { Model, User, Video } from "./schema";
import type { CommentRow } from "@/lib/comments";
import { computeRisk, type RiskStats } from "@/lib/risk";

function num(value: unknown): number {
  return Number(value ?? 0);
}

/** Ekspresi yang dipakai berulang: berapa baris dalam grup ini yang diblokir. */
const blockedCount = sql<number>`count(*) filter (where ${comments.isSafe} = false)`;

// ---------------------------------------------------------------- video

export interface VideoWithCount extends Video {
  /** Hanya komentar yang lolos moderasi — inilah yang dilihat publik. */
  commentCount: number;
}

export async function listVideos(): Promise<VideoWithCount[]> {
  const rows = await db
    .select({
      id: videos.id,
      title: videos.title,
      channel: videos.channel,
      channelHandle: videos.channelHandle,
      views: videos.views,
      publishedAt: videos.publishedAt,
      durationSec: videos.durationSec,
      sortOrder: videos.sortOrder,
      commentCount: count(comments.id),
    })
    .from(videos)
    // Syarat isSafe ditaruh di ON, bukan WHERE: dengan LEFT JOIN, memindahkannya
    // ke WHERE akan menghapus video yang belum punya komentar aman sama sekali.
    .leftJoin(
      comments,
      and(eq(comments.videoId, videos.id), eq(comments.isSafe, true)),
    )
    .groupBy(videos.id)
    .orderBy(asc(videos.sortOrder), asc(videos.id));

  return rows.map((row) => ({ ...row, commentCount: num(row.commentCount) }));
}

export async function getVideo(id: string): Promise<Video | null> {
  const [row] = await db.select().from(videos).where(eq(videos.id, id)).limit(1);
  return row ?? null;
}

// -------------------------------------------------------------- komentar

export async function listComments(
  videoId: string,
  limit = 200,
): Promise<CommentRow[]> {
  const rows = await db
    .select({
      id: comments.id,
      videoId: comments.videoId,
      author: users.username,
      text: comments.text,
      isSafe: comments.isSafe,
      confidence: comments.confidence,
      latencyMs: comments.latencyMs,
      modelId: comments.modelId,
      createdAt: comments.createdAt,
    })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.videoId, videoId))
    // id sebagai pemecah seri: komentar seed bisa punya created_at kembar.
    .orderBy(desc(comments.createdAt), desc(comments.id))
    .limit(limit);

  return rows;
}

/**
 * Berapa komentar yang sudah ditulis user ini sejak `since`. Dipakai rate
 * limit, jadi dipanggil **sebelum** inferensi — tidak ada gunanya membakar CPU
 * untuk permintaan yang akan ditolak.
 */
export async function countCommentsSince(
  userId: number,
  since: Date,
): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(comments)
    .where(and(eq(comments.userId, userId), gte(comments.createdAt, since)));

  return num(row?.total);
}

/** Tanpa membuat barisnya — berbeda dari getOrCreateGuestUser(). */
export async function findUserByUsername(username: string): Promise<User | null> {
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  return row ?? null;
}

export interface NewCommentInput {
  videoId: string;
  userId: number;
  author: string;
  text: string;
  isSafe: boolean;
  confidence: number;
  latencyMs: number;
  modelId: string | null;
}

export async function insertComment(input: NewCommentInput): Promise<CommentRow> {
  const [row] = await db
    .insert(comments)
    .values({
      videoId: input.videoId,
      userId: input.userId,
      text: input.text,
      isSafe: input.isSafe,
      confidence: input.confidence,
      latencyMs: input.latencyMs,
      modelId: input.modelId,
    })
    .returning();

  return { ...row, author: input.author };
}

// ----------------------------------------------------------------- model

export async function listModels(): Promise<Model[]> {
  return db.select().from(models).orderBy(desc(models.isActive), asc(models.id));
}

/**
 * Hanya id-nya, untuk menyaring `modelId` yang dilaporkan browser sebelum ia
 * menyentuh foreign key `comments.model_id`. Tabelnya sengaja kecil — satu
 * baris per model yang pernah dipakai — jadi query ini murah.
 */
export async function knownModelIds(): Promise<string[]> {
  const rows = await db.select({ id: models.id }).from(models);
  return rows.map((row) => row.id);
}

export async function getActiveModel(): Promise<Model | null> {
  const [row] = await db
    .select()
    .from(models)
    .where(eq(models.isActive, true))
    .limit(1);
  return row ?? null;
}

// ------------------------------------------------------------ risiko user

export interface UserRiskRow {
  id: number;
  username: string;
  role: "guest" | "admin";
  risk: RiskStats;
  lastCommentAt: string | null;
}

/**
 * Hanya user yang pernah berkomentar. Tamu yang cuma membaca tidak punya baris
 * `users` sama sekali (dibuat malas), jadi tidak ada yang perlu disaring.
 */
export async function userRiskRows(): Promise<UserRiskRow[]> {
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      role: users.role,
      total: count(comments.id),
      blocked: blockedCount,
      lastCommentAt: sql<string | null>`max(${comments.createdAt})`,
    })
    .from(users)
    .innerJoin(comments, eq(comments.userId, users.id))
    .groupBy(users.id);

  return rows
    .map((row) => ({
      id: row.id,
      username: row.username,
      role: row.role,
      risk: computeRisk(num(row.total), num(row.blocked)),
      lastCommentAt: row.lastCommentAt
        ? new Date(row.lastCommentAt).toISOString()
        : null,
    }))
    // Diurutkan di sini, bukan di SQL: jumlah user pada demo ini puluhan, dan
    // ambang SAFE/WARNING/DANGEROUS hanya ada satu tempat (lib/risk.ts).
    .sort(
      (a, b) =>
        b.risk.percent - a.risk.percent || b.risk.blocked - a.risk.blocked,
    );
}

// -------------------------------------------------------------- overview

export interface DailyPoint {
  /** YYYY-MM-DD (UTC). */
  day: string;
  total: number;
  blocked: number;
}

export interface OverviewStats {
  total: number;
  blocked: number;
  blockedPercent: number;
  avgLatencyMs: number;
  activeModel: Model | null;
  daily: DailyPoint[];
  riskiestUsers: UserRiskRow[];
}

const DAILY_WINDOW_DAYS = 14;

export async function overviewStats(): Promise<OverviewStats> {
  const since = new Date(Date.now() - DAILY_WINDOW_DAYS * 86_400_000);

  const [[totals], rawDaily, activeModel, risky] = await Promise.all([
    db
      .select({
        total: count(),
        blocked: blockedCount,
        avgLatency: sql<number>`coalesce(avg(${comments.latencyMs}), 0)`,
      })
      .from(comments),
    db
      .select({
        day: sql<string>`to_char(${comments.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`,
        total: count(),
        blocked: blockedCount,
      })
      .from(comments)
      .where(gte(comments.createdAt, since))
      .groupBy(sql`1`),
    getActiveModel(),
    userRiskRows(),
  ]);

  const total = num(totals.total);
  const blocked = num(totals.blocked);

  return {
    total,
    blocked,
    blockedPercent: total > 0 ? (blocked / total) * 100 : 0,
    avgLatencyMs: Math.round(num(totals.avgLatency)),
    activeModel,
    daily: fillMissingDays(rawDaily, DAILY_WINDOW_DAYS),
    riskiestUsers: risky.slice(0, 5),
  };
}

/**
 * Hari tanpa komentar tidak punya baris di hasil GROUP BY. Tanpa diisi nol,
 * grafik batang akan memampatkan sumbu waktunya dan jeda sepi justru hilang —
 * padahal itu informasi.
 */
function fillMissingDays(
  rows: { day: string; total: unknown; blocked: unknown }[],
  days: number,
): DailyPoint[] {
  const byDay = new Map(
    rows.map((row) => [
      row.day,
      { day: row.day, total: num(row.total), blocked: num(row.blocked) },
    ]),
  );

  const out: DailyPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const day = new Date(Date.now() - offset * 86_400_000)
      .toISOString()
      .slice(0, 10);
    out.push(byDay.get(day) ?? { day, total: 0, blocked: 0 });
  }
  return out;
}

// ------------------------------------------------------------ pembersihan

export interface CleanupResult {
  deletedComments: number;
  deletedGuests: number;
  cutoff: string;
}

export const CLEANUP_MAX_AGE_DAYS = 3;

/**
 * Menghapus jejak pengunjung yang sudah basi. Komentar seed (`is_seed = true`)
 * tidak pernah tersentuh — itulah yang menjaga demo tetap berisi.
 */
export async function cleanupDemoData(
  maxAgeDays = CLEANUP_MAX_AGE_DAYS,
): Promise<CleanupResult> {
  const cutoff = new Date(Date.now() - maxAgeDays * 86_400_000);

  // `.returning()` tanpa proyeksi kolom: dua driver (neon-http dan
  // node-postgres) membuat tipe `db` menjadi union, dan bentuk berkolom
  // memilih hanya salah satu overload. Yang dibutuhkan cuma jumlahnya.
  const removedComments = await db
    .delete(comments)
    .where(and(eq(comments.isSeed, false), lt(comments.createdAt, cutoff)))
    .returning();

  // Urutannya penting: komentar dulu, baru user. Kebalikannya akan ikut
  // menghapus komentar yang masih segar lewat cascade di foreign key.
  const removedGuests = await db
    .delete(users)
    .where(
      and(
        eq(users.role, "guest"),
        sql`not exists (select 1 from ${comments} where ${comments.userId} = ${users.id})`,
      ),
    )
    .returning();

  return {
    deletedComments: removedComments.length,
    deletedGuests: removedGuests.length,
    cutoff: cutoff.toISOString(),
  };
}
