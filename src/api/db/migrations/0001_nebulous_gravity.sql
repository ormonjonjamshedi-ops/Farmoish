CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"firm_id" uuid NOT NULL,
	"form_key" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"code" text,
	"photo_id" uuid NOT NULL,
	"box_price" integer,
	"pieces_per_box" integer,
	"piece_price" integer,
	"discount_price" integer,
	"discount_until" date,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "products_code" UNIQUE("firm_id","code"),
	CONSTRAINT "products_form" UNIQUE("firm_id","form_key"),
	CONSTRAINT "products_a_price" CHECK ("products"."box_price" is not null or "products"."piece_price" is not null),
	CONSTRAINT "products_pieces" CHECK (("products"."box_price" is null) = ("products"."pieces_per_box" is null)),
	CONSTRAINT "products_discount" CHECK (("products"."discount_price" is null) = ("products"."discount_until" is null) and ("products"."discount_price" is null or ("products"."box_price" is not null and "products"."discount_price" < "products"."box_price")))
);
--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "small_name" text;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_firm_id_accounts_id_fk" FOREIGN KEY ("firm_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_photo_id_files_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_list" ON "products" USING btree ("firm_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "files_one_logo" ON "files" USING btree ("account_id") WHERE "files"."kind" = 'logo';