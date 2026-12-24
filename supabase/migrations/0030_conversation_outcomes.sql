CREATE TABLE "conversation_outcomes" (
	"session_id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"report_json" jsonb,
	"confidence" integer,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "conversation_outcomes_confidence_check" CHECK ("conversation_outcomes"."confidence" is null or "conversation_outcomes"."confidence" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "conversation_outcomes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "conversation_outcomes" ADD CONSTRAINT "conversation_outcomes_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_outcomes" ADD CONSTRAINT "conversation_outcomes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_conversation_outcomes_user" ON "conversation_outcomes" USING btree ("user_id","created_at");