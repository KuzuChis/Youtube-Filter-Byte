CREATE TYPE "public"."user_role" AS ENUM('guest', 'admin');--> statement-breakpoint
CREATE TABLE "comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"video_id" text NOT NULL,
	"user_id" integer NOT NULL,
	"text" text NOT NULL,
	"is_safe" boolean NOT NULL,
	"confidence" double precision NOT NULL,
	"latency_ms" integer NOT NULL,
	"model_id" text,
	"is_seed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "models" (
	"id" text PRIMARY KEY NOT NULL,
	"hf_repo" text NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"accuracy" double precision,
	"precision_avg" double precision,
	"recall_avg" double precision,
	"f1_avg" double precision,
	"precision_judi" double precision,
	"recall_judi" double precision,
	"f1_judi" double precision,
	"precision_bukan_judi" double precision,
	"recall_bukan_judi" double precision,
	"f1_bukan_judi" double precision,
	"tp" integer,
	"fp" integer,
	"fn" integer,
	"tn" integer,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password_hash" text,
	"role" "user_role" DEFAULT 'guest' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "videos" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"channel" text NOT NULL,
	"channel_handle" text,
	"views" bigint,
	"published_at" timestamp with time zone,
	"duration_sec" integer,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_model_id_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_video_created_idx" ON "comments" USING btree ("video_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "comments_user_idx" ON "comments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "comments_cleanup_idx" ON "comments" USING btree ("is_seed","created_at");