ALTER TABLE "b2b_requests" ADD COLUMN "quoted_total_cents" integer;--> statement-breakpoint
CREATE INDEX "b2b_company_members_user_idx" ON "b2b_company_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "b2b_requests_company_idx" ON "b2b_requests" USING btree ("company_id");