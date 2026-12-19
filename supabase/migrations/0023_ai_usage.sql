CREATE TABLE "ai_calls" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"prompt_id" text NOT NULL,
	"prompt_version" integer NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"tier" text NOT NULL,
	"status" text NOT NULL,
	"tokens_in" integer NOT NULL,
	"tokens_out" integer NOT NULL,
	"cost_usd" real NOT NULL,
	"latency_ms" integer NOT NULL,
	"cached" boolean NOT NULL,
	"repairs" integer NOT NULL,
	"input_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "ai_calls_cost_check" CHECK ("ai_calls"."cost_usd" >= 0)
);
--> statement-breakpoint
ALTER TABLE "ai_calls" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai_usage_daily" (
	"day" text NOT NULL,
	"scope" text NOT NULL,
	"cost_usd" real DEFAULT 0 NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "ai_usage_daily_day_scope_pk" PRIMARY KEY("day","scope"),
	CONSTRAINT "ai_usage_daily_cost_check" CHECK ("ai_usage_daily"."cost_usd" >= 0)
);
--> statement-breakpoint
ALTER TABLE "ai_usage_daily" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ai_calls" ADD CONSTRAINT "ai_calls_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_ai_calls_user_time" ON "ai_calls" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_ai_calls_time" ON "ai_calls" USING btree ("created_at");