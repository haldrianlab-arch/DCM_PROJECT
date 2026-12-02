CREATE TYPE "public"."audit_action" AS ENUM('create', 'update', 'delete', 'wo_start', 'wo_complete', 'wo_cancel', 'user_deactivate', 'user_activate', 'password_reset');--> statement-breakpoint
CREATE TYPE "public"."audit_entity" AS ENUM('site', 'room', 'rack', 'manufacturer', 'device_function', 'model', 'device', 'cable', 'maintenance_plan', 'work_order', 'user');--> statement-breakpoint
CREATE TYPE "public"."cable_type" AS ENUM('cat6', 'fiber', 'dac', 'power');--> statement-breakpoint
CREATE TYPE "public"."device_status" AS ENUM('stock', 'active', 'retired');--> statement-breakpoint
CREATE TYPE "public"."function_category" AS ENUM('it', 'facility');--> statement-breakpoint
CREATE TYPE "public"."interval_unit" AS ENUM('day', 'week', 'month');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('assigned', 'due_reminder', 'unassigned', 'overdue');--> statement-breakpoint
CREATE TYPE "public"."port_kind" AS ENUM('data', 'power_inlet', 'power_outlet');--> statement-breakpoint
CREATE TYPE "public"."rack_face" AS ENUM('front', 'rear');--> statement-breakpoint
CREATE TYPE "public"."wo_status" AS ENUM('scheduled', 'in_progress', 'done', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."wo_type" AS ENUM('preventive', 'corrective');--> statement-breakpoint
CREATE TABLE "racks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"name" text NOT NULL,
	"height_u" integer DEFAULT 42 NOT NULL,
	"power_capacity_w" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "racks_room_name_unique" UNIQUE("room_id","name"),
	CONSTRAINT "racks_height_u_range" CHECK ("racks"."height_u" BETWEEN 1 AND 60),
	CONSTRAINT "racks_power_capacity_positive" CHECK ("racks"."power_capacity_w" IS NULL OR "racks"."power_capacity_w" > 0)
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rooms_site_name_unique" UNIQUE("site_id","name")
);
--> statement-breakpoint
CREATE TABLE "sites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sites_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "device_functions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"category" "function_category" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "device_functions_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "manufacturers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "manufacturers_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "models" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"manufacturer_id" uuid NOT NULL,
	"name" text NOT NULL,
	"height_u" integer NOT NULL,
	"full_depth" boolean DEFAULT false NOT NULL,
	"max_power_w" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "models_manufacturer_name_unique" UNIQUE("manufacturer_id","name"),
	CONSTRAINT "models_height_u_range" CHECK ("models"."height_u" BETWEEN 0 AND 60),
	CONSTRAINT "models_max_power_non_negative" CHECK ("models"."max_power_w" IS NULL OR "models"."max_power_w" >= 0)
);
--> statement-breakpoint
CREATE TABLE "port_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"model_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" "port_kind" NOT NULL,
	"connector" text,
	"is_uplink" boolean DEFAULT false NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "port_templates_model_name_unique" UNIQUE("model_id","name"),
	CONSTRAINT "port_templates_uplink_data_only" CHECK (NOT "port_templates"."is_uplink" OR "port_templates"."kind" = 'data')
);
--> statement-breakpoint
CREATE TABLE "cables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" text NOT NULL,
	"type" "cable_type" NOT NULL,
	"color" text,
	"length_m" numeric(6, 2),
	"port_a_id" uuid NOT NULL,
	"port_b_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cables_label_unique" UNIQUE("label"),
	CONSTRAINT "cables_port_a_unique" UNIQUE("port_a_id"),
	CONSTRAINT "cables_port_b_unique" UNIQUE("port_b_id"),
	CONSTRAINT "cables_distinct_ports" CHECK ("cables"."port_a_id" <> "cables"."port_b_id"),
	CONSTRAINT "cables_length_positive" CHECK ("cables"."length_m" IS NULL OR "cables"."length_m" > 0)
);
--> statement-breakpoint
CREATE TABLE "devices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"asset_tag" text NOT NULL,
	"name" text NOT NULL,
	"model_id" uuid NOT NULL,
	"function_id" uuid NOT NULL,
	"serial" text,
	"status" "device_status" NOT NULL,
	"room_id" uuid,
	"rack_id" uuid,
	"face" "rack_face",
	"position_u" integer,
	"purchase_date" date,
	"vendor" text,
	"warranty_end" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "devices_asset_tag_unique" UNIQUE("asset_tag"),
	CONSTRAINT "devices_name_unique" UNIQUE("name"),
	CONSTRAINT "devices_serial_unique" UNIQUE("serial"),
	CONSTRAINT "devices_unplaced_when_inactive" CHECK ("devices"."status" = 'active' OR ("devices"."room_id" IS NULL AND "devices"."rack_id" IS NULL AND "devices"."face" IS NULL AND "devices"."position_u" IS NULL)),
	CONSTRAINT "devices_active_has_room" CHECK ("devices"."status" <> 'active' OR "devices"."room_id" IS NOT NULL),
	CONSTRAINT "devices_rack_needs_room" CHECK ("devices"."rack_id" IS NULL OR "devices"."room_id" IS NOT NULL),
	CONSTRAINT "devices_face_position_pair" CHECK (("devices"."face" IS NULL) = ("devices"."position_u" IS NULL)),
	CONSTRAINT "devices_position_needs_rack" CHECK ("devices"."position_u" IS NULL OR "devices"."rack_id" IS NOT NULL),
	CONSTRAINT "devices_position_u_min" CHECK ("devices"."position_u" IS NULL OR "devices"."position_u" >= 1)
);
--> statement-breakpoint
CREATE TABLE "ports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"device_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" "port_kind" NOT NULL,
	"connector" text,
	"is_uplink" boolean DEFAULT false NOT NULL,
	"is_manual" boolean DEFAULT false NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ports_device_name_unique" UNIQUE("device_id","name"),
	CONSTRAINT "ports_uplink_data_only" CHECK (NOT "ports"."is_uplink" OR "ports"."kind" = 'data')
);
--> statement-breakpoint
CREATE TABLE "maintenance_plan_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"device_id" uuid NOT NULL,
	"interval_value" integer NOT NULL,
	"interval_unit" interval_unit NOT NULL,
	"next_due" date NOT NULL,
	"default_technician_id" uuid,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "maintenance_plans_interval_positive" CHECK ("maintenance_plans"."interval_value" > 0)
);
--> statement-breakpoint
CREATE TABLE "work_order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_order_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" text NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"done_at" timestamp with time zone,
	"done_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "work_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"type" "wo_type" NOT NULL,
	"title" text NOT NULL,
	"device_id" uuid NOT NULL,
	"plan_id" uuid,
	"problem" text,
	"due" date NOT NULL,
	"technician_id" uuid,
	"status" "wo_status" DEFAULT 'scheduled' NOT NULL,
	"result_note" text,
	"cancel_reason" text,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_orders_number_unique" UNIQUE("number"),
	CONSTRAINT "work_orders_type_matches_plan" CHECK (("work_orders"."type" = 'preventive') = ("work_orders"."plan_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" uuid,
	"action" "audit_action" NOT NULL,
	"entity_type" "audit_entity" NOT NULL,
	"entity_id" uuid NOT NULL,
	"entity_label" text NOT NULL,
	"before" jsonb,
	"after" jsonb
);
--> statement-breakpoint
CREATE TABLE "counters" (
	"name" text PRIMARY KEY NOT NULL,
	"value" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cron_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_date" date NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"ok" boolean,
	"summary" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"work_order_id" uuid NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "racks" ADD CONSTRAINT "racks_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "models" ADD CONSTRAINT "models_manufacturer_id_manufacturers_id_fk" FOREIGN KEY ("manufacturer_id") REFERENCES "public"."manufacturers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "port_templates" ADD CONSTRAINT "port_templates_model_id_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cables" ADD CONSTRAINT "cables_port_a_id_ports_id_fk" FOREIGN KEY ("port_a_id") REFERENCES "public"."ports"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cables" ADD CONSTRAINT "cables_port_b_id_ports_id_fk" FOREIGN KEY ("port_b_id") REFERENCES "public"."ports"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_model_id_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_function_id_device_functions_id_fk" FOREIGN KEY ("function_id") REFERENCES "public"."device_functions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_rack_id_racks_id_fk" FOREIGN KEY ("rack_id") REFERENCES "public"."racks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ports" ADD CONSTRAINT "ports_device_id_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."devices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_plan_items" ADD CONSTRAINT "maintenance_plan_items_plan_id_maintenance_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."maintenance_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_plans" ADD CONSTRAINT "maintenance_plans_device_id_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."devices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_plans" ADD CONSTRAINT "maintenance_plans_default_technician_id_user_id_fk" FOREIGN KEY ("default_technician_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_items" ADD CONSTRAINT "work_order_items_work_order_id_work_orders_id_fk" FOREIGN KEY ("work_order_id") REFERENCES "public"."work_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_items" ADD CONSTRAINT "work_order_items_done_by_user_id_fk" FOREIGN KEY ("done_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_device_id_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."devices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_plan_id_maintenance_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."maintenance_plans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_technician_id_user_id_fk" FOREIGN KEY ("technician_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_work_order_id_work_orders_id_fk" FOREIGN KEY ("work_order_id") REFERENCES "public"."work_orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "devices_room_id_idx" ON "devices" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "devices_rack_id_idx" ON "devices" USING btree ("rack_id");--> statement-breakpoint
CREATE INDEX "devices_model_id_idx" ON "devices" USING btree ("model_id");--> statement-breakpoint
CREATE INDEX "devices_function_id_idx" ON "devices" USING btree ("function_id");--> statement-breakpoint
CREATE INDEX "devices_status_idx" ON "devices" USING btree ("status");--> statement-breakpoint
CREATE INDEX "maintenance_plan_items_plan_id_idx" ON "maintenance_plan_items" USING btree ("plan_id");--> statement-breakpoint
CREATE INDEX "maintenance_plans_device_id_idx" ON "maintenance_plans" USING btree ("device_id");--> statement-breakpoint
CREATE INDEX "work_order_items_work_order_id_idx" ON "work_order_items" USING btree ("work_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "work_orders_one_open_per_plan" ON "work_orders" USING btree ("plan_id") WHERE "work_orders"."status" IN ('scheduled', 'in_progress');--> statement-breakpoint
CREATE INDEX "work_orders_device_id_idx" ON "work_orders" USING btree ("device_id");--> statement-breakpoint
CREATE INDEX "work_orders_technician_id_idx" ON "work_orders" USING btree ("technician_id");--> statement-breakpoint
CREATE INDEX "work_orders_status_idx" ON "work_orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "work_orders_due_idx" ON "work_orders" USING btree ("due");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_logs_at_idx" ON "audit_logs" USING btree ("at");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "cron_runs_run_date_idx" ON "cron_runs" USING btree ("run_date");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_once_per_wo" ON "notifications" USING btree ("user_id","work_order_id","type") WHERE "notifications"."type" <> 'assigned';--> statement-breakpoint
CREATE INDEX "notifications_user_id_idx" ON "notifications" USING btree ("user_id");