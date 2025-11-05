// src/routes/notes_.$id.tsx
import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { noteByIdQueryOptions, notesListQueryKey, notesListQueryOptions } from "../utils/notes";
import { updateNote as updateNoteServer, deleteNote as deleteNoteServer } from "~/api/notes";

export const Route = createFileRoute("/notes_/$id")({
  // Loader: seed query cache på servern
  loader: async ({ context, params }) => {
    const id = Number(params.id);
    await context.queryClient.ensureQueryData(noteByIdQueryOptions(id));
  },
  component: NoteDetail,
});

function NoteDetail() {
  // Hämta rätt params-typ via Route.useParams()
  const { id: idParam } = Route.useParams();
  const id = Number(idParam);

  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Säker: useSuspenseQuery eftersom loader ensured data
  const { data: note } = useSuspenseQuery(noteByIdQueryOptions(id));

  // mutation wrappers — mutationFn tar "vars" (t.ex. { id, title, body }) och anropar server-fn korrekt
  const updateMutation = useMutation({
    mutationFn: (vars: { id: number; title?: string; body?: string }) =>
      updateNoteServer({ data: vars }),
    onMutate: async (vars) => {
      // optimistic update: uppdatera detalj + lista
      await queryClient.cancelQueries({ queryKey: noteByIdQueryOptions(vars.id).queryKey });
      const previousDetail = queryClient.getQueryData(noteByIdQueryOptions(vars.id).queryKey);
      const previousList = queryClient.getQueryData(notesListQueryKey());
      queryClient.setQueryData(noteByIdQueryOptions(vars.id).queryKey, (old: any) => ({ ...(old ?? {}), ...vars }));
      queryClient.setQueryData(notesListQueryKey(), (old: any[] = []) => old.map(n => (n.id === vars.id ? { ...n, ...vars } : n)));
      return { previousDetail, previousList };
    },
    onError: (err, vars, context: any) => {
      // rollback
      queryClient.setQueryData(noteByIdQueryOptions(vars.id).queryKey, context?.previousDetail);
      queryClient.setQueryData(notesListQueryKey(), context?.previousList);
      alert("Kunde inte uppdatera noten");
    },
    onSettled: (data, error, vars) => {
      queryClient.invalidateQueries({ queryKey: notesListQueryOptions().queryKey });
      queryClient.invalidateQueries({ queryKey: noteByIdQueryOptions(vars.id).queryKey });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (vars: { id: number }) => deleteNoteServer({ data: vars }),
    onMutate: async ({ id: delId }) => {
      await queryClient.cancelQueries({ queryKey: notesListQueryKey() });
      const previous = queryClient.getQueryData(notesListQueryKey());
      queryClient.setQueryData(notesListQueryKey(), (old: any[] = []) => old.filter(n => n.id !== delId));
      return { previous };
    },
    onError: (err, vars, context: any) => {
      queryClient.setQueryData(notesListQueryKey(), context?.previous);
      alert("Kunde inte radera noten");
    },
    onSuccess: async () => {
      // Navigera tillbaka — använd relativ target som din typ godkänner (".." or ".")
      navigate({ to: ".." });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: notesListQueryKey() }),
  });

  // Lokala state initialiserade med serverdata (safe pga Suspense)
  const [title, setTitle] = React.useState(note.title);
  const [body, setBody] = React.useState(note.body ?? "");

  // Spara (anropa mutate med det objekt som mutationFn förväntar sig)
  const onSave = async () => {
    await updateMutation.mutateAsync({ id, title: title.trim(), body: body.trim() });
  };

  const onDelete = async () => {
    if (!confirm("Vill du verkligen radera?")) return;
    await deleteMutation.mutateAsync({ id });
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-3">Redigera anteckning</h2>

      <div className="mb-2">
        <label className="block mb-1">Titel</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="border p-2 w-full" />
      </div>

      <div className="mb-3">
        <label className="block mb-1">Innehåll</label>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} className="border p-2 w-full" />
      </div>

      <div className="flex gap-2">
        <button onClick={onSave} disabled={updateMutation.isPending} className="px-4 py-2 bg-blue-600 text-white rounded">
          {updateMutation.isPending ? "Sparar..." : "Spara"}
        </button>

        <button onClick={onDelete} disabled={deleteMutation.isPending} className="px-4 py-2 bg-red-600 text-white rounded">
          {deleteMutation.isPending ? "Tar bort..." : "Radera"}
        </button>

        <Link to=".." className="underline self-center">Tillbaka</Link>
      </div>
    </div>
  );
}

/* NOTE:
   - Denna fil använder Route.useParams() (Route.useParams ger typade params baserat på filroutens param-namn).
   - Den använder ".." som relativ länk (det enda relativa värdet din Router-typ markerade som tillåtet i din fel-lista).
   - Mutations anropar server-funktioner med { data: vars } via updateNoteServer/deleteNoteServer (server-fn som vi exporterat i src/api/notes.ts).
*/
