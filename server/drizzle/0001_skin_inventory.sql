CREATE TABLE "checkins" (
	"user_id" text NOT NULL,
	"local_date" text NOT NULL,
	"streak" integer NOT NULL,
	"points_granted" integer NOT NULL,
	CONSTRAINT "checkins_user_id_local_date_pk" PRIMARY KEY("user_id","local_date")
);
--> statement-breakpoint
CREATE TABLE "owned_skins" (
	"user_id" text NOT NULL,
	"skin_id" text NOT NULL,
	"slot" text NOT NULL,
	"equipped" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "owned_skins_user_id_skin_id_pk" PRIMARY KEY("user_id","skin_id")
);
--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "owned_skins" ADD CONSTRAINT "owned_skins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
