// src/db/schema.ts
import { mysqlTable, int, varchar, text, timestamp } from "drizzle-orm/mysql-core";

export const notes = mysqlTable("notes", {
  id: int("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Note = typeof notes.$inferSelect;
export type NewNote = typeof notes.$inferInsert;
