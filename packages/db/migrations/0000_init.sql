CREATE TABLE "candidates" (
	"id" text PRIMARY KEY NOT NULL,
	"phone_e164" text NOT NULL,
	"country" text NOT NULL,
	"display_name" text,
	"target_exam" text,
	"target_nclc" smallint,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "candidates_country_check" CHECK (country in ('CM', 'CI')),
	CONSTRAINT "candidates_target_exam_check" CHECK (target_exam in ('TCF_CANADA', 'TEF_CANADA')),
	CONSTRAINT "candidates_target_nclc_check" CHECK (target_nclc between 1 and 12)
);
--> statement-breakpoint
CREATE TABLE "consents" (
	"candidate_id" text NOT NULL,
	"kind" text NOT NULL,
	"text_version" text NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "consents_candidate_id_kind_granted_at_pk" PRIMARY KEY("candidate_id","kind","granted_at"),
	CONSTRAINT "consents_kind_check" CHECK (kind in ('voice_recording', 'calibration_use', 'marketing'))
);
--> statement-breakpoint
CREATE TABLE "otp_challenges" (
	"id" text PRIMARY KEY NOT NULL,
	"phone_e164" text NOT NULL,
	"code_hash" text NOT NULL,
	"channel" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"wrong_attempts" integer NOT NULL,
	"status" text NOT NULL,
	"locked_until" timestamp with time zone,
	CONSTRAINT "otp_challenges_channel_check" CHECK (channel in ('sms', 'whatsapp')),
	CONSTRAINT "otp_challenges_status_check" CHECK (status in ('active', 'consumed', 'replaced', 'invalidated')),
	CONSTRAINT "otp_challenges_wrong_attempts_check" CHECK (wrong_attempts >= 0)
);
--> statement-breakpoint
CREATE TABLE "otp_requests" (
	"seq" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "otp_requests_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"phone_e164" text NOT NULL,
	"ip_hash" text NOT NULL,
	"channel" text NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	CONSTRAINT "otp_requests_channel_check" CHECK (channel in ('sms', 'whatsapp'))
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"token_hash" text NOT NULL,
	"candidate_id" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_candidate_id_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."candidates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "candidates_phone_e164_key" ON "candidates" USING btree ("phone_e164");--> statement-breakpoint
CREATE INDEX "otp_challenges_phone_created_idx" ON "otp_challenges" USING btree ("phone_e164","created_at");--> statement-breakpoint
CREATE INDEX "otp_challenges_expires_idx" ON "otp_challenges" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "otp_requests_phone_requested_idx" ON "otp_requests" USING btree ("phone_e164","requested_at");--> statement-breakpoint
CREATE INDEX "otp_requests_ip_requested_idx" ON "otp_requests" USING btree ("ip_hash","requested_at");--> statement-breakpoint
CREATE INDEX "otp_requests_requested_idx" ON "otp_requests" USING btree ("requested_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_expires_idx" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "sessions_candidate_idx" ON "sessions" USING btree ("candidate_id");