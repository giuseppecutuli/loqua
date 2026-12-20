CREATE TABLE "tts_audio" (
	"key" text PRIMARY KEY NOT NULL,
	"target_lang" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"voice" text NOT NULL,
	"content_type" text NOT NULL,
	"audio" "bytea" NOT NULL,
	"characters" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "tts_audio_characters_check" CHECK ("tts_audio"."characters" > 0)
);
--> statement-breakpoint
ALTER TABLE "tts_audio" ENABLE ROW LEVEL SECURITY;