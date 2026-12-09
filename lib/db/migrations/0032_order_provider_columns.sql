ALTER TABLE "orders" ADD COLUMN "provider_request_id" varchar(200);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "provider_transaction_id" varchar(200);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "provider_checkout_url" text;