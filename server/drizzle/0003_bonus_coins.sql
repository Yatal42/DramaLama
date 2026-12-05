ALTER TABLE "wallets" ADD COLUMN "bonus_expires_at" timestamp with time zone;
--> statement-breakpoint
UPDATE "wallets" SET "bonus_coins" = "bonus_coins" + "points", "points" = 0 WHERE "points" <> 0;
--> statement-breakpoint
UPDATE "wallets" SET "bonus_expires_at" = NOW() + interval '30 days' WHERE "bonus_coins" > 0 AND "bonus_expires_at" IS NULL;
