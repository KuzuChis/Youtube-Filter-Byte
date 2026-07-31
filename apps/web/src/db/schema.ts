/**
 * Skema database Byte Filter AI.
 *
 * Diturunkan dari skema skripsi (User / Model / Komentar_Video di Supabase) dengan
 * perubahan yang dicatat di docs/superpowers/specs/2026-07-30-byte-filter-ai-*.md §5.
 * Ringkasnya: password di-hash, username tidak lagi jadi primary key, tabel `videos`
 * baru, dan `comments` menyimpan confidence + latency agar Moderator's View punya
 * angka untuk ditampilkan.
 */

import { relations } from "drizzle-orm";
import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Hanya dua peran. Nilai "user" sengaja tidak ada: tidak ada halaman register
 * publik, jadi peran itu tidak akan pernah tercipta dan hanya jadi state mati.
 */
export const userRole = pgEnum("user_role", ["guest", "admin"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  /** NULL untuk guest — mereka tidak punya password. Admin memakai bcrypt. */
  passwordHash: text("password_hash"),
  role: userRole("role").notNull().default("guest"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const videos = pgTable("videos", {
  /** ID video YouTube, dipakai langsung untuk iframe embed dan URL thumbnail. */
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  channel: text("channel").notNull(),
  channelHandle: text("channel_handle"),
  views: bigint("views", { mode: "number" }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  durationSec: integer("duration_sec"),
  /** Urutan tampil di sidebar rekomendasi. */
  sortOrder: integer("sort_order").notNull().default(0),
});

export const models = pgTable("models", {
  id: text("id").primaryKey(),
  hfRepo: text("hf_repo").notNull(),
  isActive: boolean("is_active").notNull().default(false),

  accuracy: doublePrecision("accuracy"),
  precisionAvg: doublePrecision("precision_avg"),
  recallAvg: doublePrecision("recall_avg"),
  f1Avg: doublePrecision("f1_avg"),

  precisionJudi: doublePrecision("precision_judi"),
  recallJudi: doublePrecision("recall_judi"),
  f1Judi: doublePrecision("f1_judi"),

  precisionBukanJudi: doublePrecision("precision_bukan_judi"),
  recallBukanJudi: doublePrecision("recall_bukan_judi"),
  f1BukanJudi: doublePrecision("f1_bukan_judi"),

  /**
   * Confusion matrix mentah, agar heatmap di admin mengambil dari database
   * dan bukan dari PNG statis seperti versi Streamlit.
   * Judi = kelas positif.
   */
  tp: integer("tp"),
  fp: integer("fp"),
  fn: integer("fn"),
  tn: integer("tn"),

  notes: text("notes"),
});

export const comments = pgTable(
  "comments",
  {
    id: serial("id").primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    /** true = aman (ditampilkan publik), false = terdeteksi judi (disaring). */
    isSafe: boolean("is_safe").notNull(),
    confidence: doublePrecision("confidence").notNull(),
    latencyMs: integer("latency_ms").notNull(),
    modelId: text("model_id").references(() => models.id),
    /**
     * Data demo yang dilindungi dari cron pembersih. created_at komentar seed
     * disebar mundur 14 hari agar grafik deteksi di admin selalu terisi.
     */
    isSeed: boolean("is_seed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("comments_video_created_idx").on(table.videoId, table.createdAt.desc()),
    index("comments_user_idx").on(table.userId),
    index("comments_cleanup_idx").on(table.isSeed, table.createdAt),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  comments: many(comments),
}));

export const videosRelations = relations(videos, ({ many }) => ({
  comments: many(comments),
}));

export const modelsRelations = relations(models, ({ many }) => ({
  comments: many(comments),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  video: one(videos, { fields: [comments.videoId], references: [videos.id] }),
  user: one(users, { fields: [comments.userId], references: [users.id] }),
  model: one(models, { fields: [comments.modelId], references: [models.id] }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Video = typeof videos.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
export type Model = typeof models.$inferSelect;
export type NewModel = typeof models.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;
