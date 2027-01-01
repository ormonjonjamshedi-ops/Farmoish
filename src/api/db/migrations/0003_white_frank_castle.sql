CREATE TABLE "notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"code" text NOT NULL,
	"day" date,
	"reason" text,
	"created_at" timestamp with time zone NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "order_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"place" integer NOT NULL,
	"product_id" uuid,
	"photo_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"unit" text NOT NULL,
	"pieces_per_box" integer,
	"quantity" integer NOT NULL,
	"price" integer NOT NULL,
	CONSTRAINT "order_lines_unit" CHECK ("order_lines"."unit" in ('box', 'piece')),
	CONSTRAINT "order_lines_quantity" CHECK ("order_lines"."quantity" between 1 and 10000)
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"shop_id" uuid NOT NULL,
	"firm_id" uuid NOT NULL,
	"send_key" uuid NOT NULL,
	"status" text NOT NULL,
	"payment" text NOT NULL,
	"total" bigint NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	"accepted_on" date,
	"delivery_day" date,
	"return_reason" text,
	"done_at" timestamp with time zone,
	CONSTRAINT "orders_number_unique" UNIQUE("number"),
	CONSTRAINT "orders_send" UNIQUE("shop_id","send_key"),
	CONSTRAINT "orders_status" CHECK ("orders"."status" in ('sent', 'accepted', 'cancelled', 'returned', 'done')),
	CONSTRAINT "orders_payment" CHECK ("orders"."payment" in ('cash', 'card', 'credit')),
	CONSTRAINT "orders_number" CHECK ("orders"."number" between 100000 and 999999)
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "block_reason" text;--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "card_number" text;--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "contact_app" text;--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "contact_phone" text;--> statement-breakpoint
ALTER TABLE "notices" ADD CONSTRAINT "notices_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notices" ADD CONSTRAINT "notices_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_photo_id_files_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_shop_id_accounts_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_firm_id_accounts_id_fk" FOREIGN KEY ("firm_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notices_of" ON "notices" USING btree ("account_id","created_at");--> statement-breakpoint
CREATE INDEX "order_lines_of" ON "order_lines" USING btree ("order_id","place");--> statement-breakpoint
CREATE INDEX "orders_of_shop" ON "orders" USING btree ("shop_id","sent_at");--> statement-breakpoint
CREATE INDEX "orders_of_firm" ON "orders" USING btree ("firm_id","sent_at");