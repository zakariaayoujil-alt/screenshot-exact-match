import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, Badge, ConfirmDelete, dateTime, describeError, Empty, LoadError, Loading, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { slugify, type Submission } from "@/lib/data";
import { SUBMISSION_CATEGORIES, SUBMISSION_TO_PUBLICATION, type SubmissionCategory } from "@/lib/permissions";
import { MEDIA_IMAGE_TYPES, MEDIA_MAX_BYTES, MEDIA_VIDEO_TYPES, mediaUrl, storagePath } from "@/lib/uploads";

export const Route = createFileRoute("/admin/submissions")({
  component: () => (
    <RequireArea area="submissions">
      <Submissions />
    </RequireArea>
  ),
});

type Status = "pending" | "approved" | "rejected";
const TONE = { pending: "gold", approved: "good", rejected: "bad" } as const;
const PAGE = 40;

function isSubmissionCategory(v: string): v is SubmissionCategory {
  return (SUBMISSION_CATEGORIES as readonly string[]).includes(v);
}

/** Copies a picture or video the editors approved into the public media library. */
async function copyToMedia(s: Submission): Promise<{ cover: string | null; video: string | null }> {
  const type = s.file_type ?? "";
  const isImage = MEDIA_IMAGE_TYPES.includes(type);
  const isVideo = MEDIA_VIDEO_TYPES.includes(type);
  if (!s.file_path || (!isImage && !isVideo)) return { cover: null, video: null };
  const dl = await supabase.storage.from("submissions").download(s.file_path);
  if (dl.error) throw dl.error;
  if (dl.data.size > MEDIA_MAX_BYTES) return { cover: null, video: null };
  const path = storagePath("publications", s.file_name ?? "file", crypto.randomUUID());
  const up = await supabase.storage.from("media").upload(path, dl.data, { contentType: type, upsert: false });
  if (up.error) throw up.error;
  return isImage ? { cover: mediaUrl(path), video: null } : { cover: null, video: mediaUrl(path) };
}

function Submissions() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<Submission | null>(null);
  const [note, setNote] = useState("");

  const list = useQuery({
    queryKey: ["admin", "submissions", filter, limit],
    queryFn: async () => {
      let q = supabase.from("submissions").select("*", { count: "exact" });
      if (filter !== "all") q = q.eq("status", filter);
      const { data, error, count } = await q.order("created_at", { ascending: false }).order("id").range(0, limit - 1);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    placeholderData: (prev) => prev,
  });

  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
  };

  const openFile = useMutation({
    mutationFn: async (path: string) => {
      const { data, error } = await supabase.storage.from("submissions").createSignedUrl(path, 300);
      if (error) throw error;
      return data.signedUrl;
    },
    onSuccess: (url) => window.open(url, "_blank", "noopener,noreferrer"),
    onError: () => toast.error("The file couldn't be opened."),
  });

  const approve = useMutation({
    mutationFn: async (s: Submission) => {
      const category = isSubmissionCategory(s.category) ? SUBMISSION_TO_PUBLICATION[s.category] : "community";
      const { cover, video } = await copyToMedia(s);
      const pub = await supabase
        .from("publications")
        .insert({
          title: s.title,
          slug: `${slugify(s.title) || "creation"}-${s.id.slice(0, 6)}`,
          category,
          excerpt: s.description.slice(0, 180),
          body: `${s.description}\n\n— ${s.name}`,
          cover_url: cover,
          video_url: video,
          status: "draft",
        })
        .select("id")
        .single();
      if (pub.error) throw pub.error;
      const { error } = await supabase
        .from("submissions")
        .update({ status: "approved", admin_note: note.trim() || null, publication_id: pub.data.id })
        .eq("id", s.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setOpen(null);
      toast.success("Approved. A draft is waiting in Publications; publish it when it's ready.");
      await refresh();
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("submissions").update({ status, admin_note: note.trim() || null }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setOpen(null);
      toast.success("Submission updated.");
      await refresh();
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const remove = useMutation({
    mutationFn: async (s: Submission) => {
      if (s.file_path) await supabase.storage.from("submissions").remove([s.file_path]);
      const { error } = await supabase.from("submissions").delete().eq("id", s.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setOpen(null);
      toast.success("Submission deleted.");
      await refresh();
    },
    onError: (e) => toast.error(describeError(e)),
  });

  const busy = approve.isPending || setStatus.isPending;

  return (
    <>
      <AdminHeader title="Community submissions" description="Nothing a visitor sends is shown on the site until you approve it and publish the draft.">
        <div className="w-44">
          <Select value={filter} onValueChange={(v) => { setFilter(v as Status | "all"); setLimit(PAGE); }}>
            <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">To review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="all">All</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </AdminHeader>

      {list.isPending ? <Loading /> : list.isError ? <LoadError retry={() => void list.refetch()} /> : list.data.rows.length === 0 ? (
        <Empty>No submission here.</Empty>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {list.data.rows.map((s) => (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <Badge tone={TONE[s.status as Status] ?? "neutral"}>{s.status}</Badge>
                    <span>{s.category}</span>
                    <span>{s.name}</span>
                    {s.file_path && <span>with file</span>}
                    <span>{dateTime(s.created_at)}</span>
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => { setOpen(s); setNote(s.admin_note ?? ""); }}>
                  Open<span className="sr-only">: {s.title}</span>
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">Showing {list.data.rows.length} of {list.data.total}.</p>
          {list.data.rows.length < list.data.total && (
            <Button variant="outline" className="mt-3" onClick={() => setLimit((l) => l + PAGE)}>Show more</Button>
          )}
        </>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90svh] max-w-2xl overflow-y-auto">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="font-sans text-lg normal-case tracking-normal">{open.title}</DialogTitle>
                <DialogDescription>
                  {open.category} · by {open.name} ({open.email}) · {dateTime(open.created_at)} · currently {open.status}
                </DialogDescription>
              </DialogHeader>
              <p className="max-h-72 overflow-y-auto whitespace-pre-line border border-border p-4 text-sm leading-relaxed">{open.description}</p>
              {open.file_path && (
                <Button variant="outline" size="sm" className="justify-self-start" disabled={openFile.isPending} onClick={() => openFile.mutate(open.file_path ?? "")}>
                  <ExternalLink aria-hidden="true" />
                  Open file: {open.file_name ?? "attachment"}
                </Button>
              )}
              {open.publication_id && (
                <p className="text-sm text-muted-foreground">
                  A publication was created from this submission. Find it in{" "}
                  <Link to="/admin/publications" className="text-gold underline underline-offset-4">Publications</Link>.
                </p>
              )}
              <TextField label="Internal note" multiline rows={2} value={note} onChange={setNote} hint="Only staff can read this." />
              <DialogFooter className="flex-wrap gap-2">
                <ConfirmDelete what={open.title} onConfirm={() => remove.mutate(open)} />
                <Button variant="outline" disabled={busy} onClick={() => setStatus.mutate({ id: open.id, status: "rejected" })}>Reject</Button>
                {open.status !== "approved" && (
                  <Button disabled={busy} onClick={() => approve.mutate(open)}>
                    {approve.isPending ? "Creating draft…" : "Approve and create draft"}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
