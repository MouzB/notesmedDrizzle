// src/db/index.ts
import { createPool } from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";
import { eq, desc } from "drizzle-orm";
import { NewNoteInput } from "../types/note"; // definiera denna typ

// =============================
// Databasanslutning
// =============================
const pool = createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };

// ======================================================
// CRUD-Funktioner för Notes
// ======================================================

// 🟢 Hämta alla notes
export async function getNotesDB() {
  return await db.query.notes.findMany({
    orderBy: desc(schema.notes.createdAt),
  });
}

// 🟢 Skapa ny note
export async function addNoteDB(note: NewNoteInput) {
  // ✅ Se till att content alltid har ett värde
  await db.insert(schema.notes).values({
    title: note.title,
    content: note.content ?? "", // fallback till tom sträng
    createdAt: new Date(), // bara om du inte har defaultNow() i schema
  });

  const [inserted] = await db
    .select()
    .from(schema.notes)
    .orderBy(desc(schema.notes.id))
    .limit(1);

  return inserted;
}

// 🟢 Hämta note via ID
export async function getNoteByIdDB(id: number) {
  const result = await db
    .select()
    .from(schema.notes)
    .where(eq(schema.notes.id, id));

  return result[0] ?? null;
}

// 🟢 Uppdatera note
export async function updateNoteDB(
  id: number,
  data: { title?: string; content?: string }
) {
  await db
    .update(schema.notes)
    .set({
      title: data.title,
      content: data.content ?? "", // fallback här också
    })
    .where(eq(schema.notes.id, id));

  return getNoteByIdDB(id);
}

// 🟢 Ta bort note
export async function deleteNoteDB(id: number) {
  await db.delete(schema.notes).where(eq(schema.notes.id, id));
}
