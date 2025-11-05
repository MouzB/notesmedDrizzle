// src/utils/notes.ts
import { queryOptions } from "@tanstack/react-query";
import type { Note } from "~/api/notes";
import { getNotes, getNote } from "~/api/notes";

// Unika query keys
export const notesListQueryKey = () => ["notes"] as const;
export const noteByIdQueryKey = (id: number) => ["notes", id] as const;

// 🔹 QueryOption för hela listan
export function notesListQueryOptions() {
  return queryOptions({
    queryKey: notesListQueryKey(),
    queryFn: async () => {
      return (await getNotes()) as Note[];
    },
    staleTime: 1000 * 60, // 1 min
  });
}

// 🔹 QueryOption för en specifik note
export function noteByIdQueryOptions(id: number) {
  return queryOptions({
    queryKey: noteByIdQueryKey(id),
    queryFn: async () => {
      return (await getNote({ data: { id } })) as Note;
    },
    staleTime: 1000 * 60,
  });
}

// 🔹 Hjälpfunktion för att invalidera listan
export function invalidateNotes(queryClient: any) {
  return queryClient.invalidateQueries({ queryKey: notesListQueryKey() });
}
