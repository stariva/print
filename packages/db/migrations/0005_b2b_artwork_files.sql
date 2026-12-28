ALTER TABLE "b2b_requests" ADD COLUMN "artwork_file_key" varchar(500);--> statement-breakpoint
ALTER TABLE "b2b_requests" ADD COLUMN "artwork_file_name" varchar(240);--> statement-breakpoint
ALTER TABLE "b2b_requests" ADD COLUMN "artwork_file_size" integer;--> statement-breakpoint
ALTER TABLE "b2b_requests" ADD COLUMN "artwork_content_type" varchar(160);