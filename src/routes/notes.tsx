import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  notesListQueryOptions,
  notesListQueryKey,
} from "~/utils/notes";
import { createNote as createNoteServer } from "~/api/notes";

export const Route = createFileRoute("/notes")({
  loader: async ({ context: { queryClient } }) => {
    await queryClient.ensureQueryData(notesListQueryOptions());
  },
  component: NotesPage,
});

function NotesPage() {
  const { data: notes } = useSuspenseQuery(notesListQueryOptions());
  const createNote = useServerFn(createNoteServer);
  const qc = useQueryClient();

  const addMutation = useMutation({
    mutationFn: (payload: { title: string; body?: string }) => createNote({ data: payload }),
    onMutate: async (newNote) => {
      await qc.cancelQueries({ queryKey: notesListQueryKey() });
      const previous = qc.getQueryData(notesListQueryKey());
      const temp = { id: Date.now(), title: newNote.title, body: newNote.body ?? "", favorite: false };
      qc.setQueryData(notesListQueryKey(), (old: any) => [temp, ...(old ?? [])]);
      return { previous };
    },
    onError: (err, newNote, context: any) => {
      qc.setQueryData(notesListQueryKey(), context?.previous);
      alert("Kunde inte skapa noten");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: notesListQueryKey() }),
  });

  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addMutation.mutate({ title: title.trim(), body: body.trim() });
    setTitle("");
    setBody("");
  };

  return (
    <div>
      <h1>Anteckningar</h1>

      <form onSubmit={handleSubmit}>
        <input placeholder="Titel" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input placeholder="Body" value={body} onChange={(e) => setBody(e.target.value)} />
        <button type="submit" disabled={!title.trim() || addMutation.isLoading}>
          {addMutation.isLoading ? "Sparar..." : "Lägg till"}
        </button>
      </form>

      <ul>
        {notes.map((n: any) => (
          <li key={n.id}>
            <Link to={`/notes/${n.id}`}>{n.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
