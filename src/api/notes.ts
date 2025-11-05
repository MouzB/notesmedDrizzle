// src/api/notes.ts
import { db } from "~/db";
import { notes } from "~/db/schema";
import { eq, desc } from "drizzle-orm";
import type { Note, NewNote } from "~/db/schema";

// Hämta alla notes
export async function getNotes(): Promise<Note[]> {
  return await db.select().from(notes).orderBy(desc(notes.createdAt));
}

// Hämta en note
export async function getNote(id: number): Promise<Note | undefined> {
  const result = await db.select().from(notes).where(eq(notes.id, id));
  return result[0];
}

// Skapa ny note
// src/api/notes.ts
export async function addNote(data: NewNote): Promise<Note> {
  const result = await db.insert(notes).values(data);
  const insertId = result[0].insertId; // 👈 hämta ID:t från ResultSetHeader

  const insertedNote = await db
    .select()
    .from(notes)
    .where(eq(notes.id, insertId));

  return insertedNote[0];
}


// Uppdatera note
export async function updateNote(id: number, data: Partial<NewNote>): Promise<void> {
  await db.update(notes).set(data).where(eq(notes.id, id));
}

// Ta bort note
export async function deleteNote(id: number): Promise<void> {
  await db.delete(notes).where(eq(notes.id, id));
}
