CREATE TABLE "order_claim_lines" (
	"line_id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"reason" text NOT NULL,
	CONSTRAINT "order_claim_lines_quantity" CHECK ("order_claim_lines"."quantity" between 1 and 10000),
	CONSTRAINT "order_claim_lines_reason" CHECK ("order_claim_lines"."reason" in ('short', 'broken', 'wrong'))
);
--> statement-breakpoint
CREATE TABLE "order_moves" (
	"order_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"seen" integer NOT NULL,
	"side" text NOT NULL,
	"action" text NOT NULL,
	"content" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	CONSTRAINT "order_moves_order_id_version_pk" PRIMARY KEY("order_id","version"),
	CONSTRAINT "order_moves_side" CHECK ("order_moves"."side" in ('firm', 'shop')),
	CONSTRAINT "order_moves_action" CHECK ("order_moves"."action" in ('confirm', 'claim', 'accept', 'reject'))
);
--> statement-breakpoint
ALTER TABLE "orders" DROP CONSTRAINT "orders_status";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "firm_confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shop_confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "claim_state" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "claim_answer_by" date;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "claim_comment" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "claim_answer_reason" text;--> statement-breakpoint
ALTER TABLE "order_claim_lines" ADD CONSTRAINT "order_claim_lines_line_id_order_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."order_lines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_claim_lines" ADD CONSTRAINT "order_claim_lines_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_moves" ADD CONSTRAINT "order_moves_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_claim_lines_of" ON "order_claim_lines" USING btree ("order_id");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_claim_state" CHECK ("orders"."claim_state" in ('waiting', 'accepted', 'rejected', 'late'));--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_claim" CHECK (("orders"."claim_state" is null) = ("orders"."claim_answer_by" is null));--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_status" CHECK ("orders"."status" in ('sent', 'accepted', 'claimed', 'cancelled', 'returned', 'done'));