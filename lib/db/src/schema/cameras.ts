import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { locationsTable } from "./locations";
import { zonesTable } from "./zones";

export const camerasTable = pgTable("cameras", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id").notNull().references(() => locationsTable.id, { onDelete: "cascade" }),
  zoneId: integer("zone_id").references(() => zonesTable.id, { onDelete: "set null" }),
  cameraNumber: text("camera_number").notNull(),
  name: text("name").notNull(),
  brand: text("brand"),
  ipAddress: text("ip_address"),
  status: text("status").notNull().default("active"),
  type: text("type").notNull().default("cctv"),
  streamUrl: text("stream_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCameraSchema = createInsertSchema(camerasTable).omit({ id: true, createdAt: true });
export type InsertCamera = z.infer<typeof insertCameraSchema>;
export type Camera = typeof camerasTable.$inferSelect;
