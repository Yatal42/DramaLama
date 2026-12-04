ALTER TABLE "wallets" ADD COLUMN "welcome_popup_pending" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "series" ALTER COLUMN "coin_price" SET DEFAULT 10;
--> statement-breakpoint
UPDATE "series" SET "coin_price" = 10 WHERE "coin_price" <> 10;
--> statement-breakpoint
UPDATE "episodes" SET "coin_price_override" = NULL WHERE "coin_price_override" IS NOT NULL;
