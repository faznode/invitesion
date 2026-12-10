CREATE TABLE "site_announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"placement" varchar(10) NOT NULL,
	"tone" varchar(10) NOT NULL,
	"title" varchar(80),
	"message" varchar(280) NOT NULL,
	"cta_label" varchar(32),
	"cta_href" varchar(200),
	"worlds" jsonb,
	"starts_at" timestamp,
	"ends_at" timestamp,
	"dismissible" boolean DEFAULT true NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"created_by" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "site_announcements" ADD CONSTRAINT "site_announcements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;