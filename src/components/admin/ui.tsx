import { useId, useRef, useState, type ReactNode } from "react";
import { Loader2, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { mediaFileProblem, mediaUrl, storagePath } from "@/lib/uploads";
import { cn } from "@/lib/utils";

export function AdminHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="min-w-0">
        <h1 className="text-2xl uppercase lg:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}

const TONES = {
  neutral: "border-border text-muted-foreground",
  gold: "border-gold/60 text-gold",
  good: "border-foreground/50 text-foreground",
  bad: "border-ember/60 text-ember",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center border px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.14em]", TONES[tone])}>
      {children}
    </span>
  );
}

export function Loading() {
  return (
    <p className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
      <Loader2 aria-hidden="true" className="size-4 animate-spin" /> Loading…
    </p>
  );
}

export function LoadError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="mt-6 border border-ember/50 bg-ember/10 p-5 text-sm">
      <p>This list didn't load.</p>
      <Button size="sm" variant="outline" className="mt-3" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="mt-6 border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">{children}</p>;
}

export function TextField({
  label,
  value,
  onChange,
  type = "text",
  hint,
  required,
  multiline,
  rows = 3,
  className,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  className?: string;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-foreground/90">
        {label}
        {required && <span className="text-ember"> *</span>}
      </label>
      {multiline ? (
        <Textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-h` : undefined} />
      ) : (
        <Input id={id} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-h` : undefined} />
      )}
      {hint && (
        <p id={`${id}-h`} className="mt-1.5 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Labeled({ label, children, className }: { label: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-foreground/90">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

export function ConfirmDelete({ what, onConfirm, label = "Delete" }: { what: string; onConfirm: () => void; label?: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="ghost" className="text-ember hover:text-ember">
          <Trash2 aria-hidden="true" />
          {label}
          <span className="sr-only">: {what}</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-sans text-base normal-case tracking-normal">Delete “{what}”?</AlertDialogTitle>
          <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Uploads pictures or one video to the site's media library and returns their addresses. */
export function MediaUpload({
  label,
  folder,
  kind = "image",
  multiple = false,
  values,
  onChange,
}: {
  label: string;
  folder: "products" | "publications" | "events";
  kind?: "image" | "video";
  multiple?: boolean;
  values: string[];
  onChange: (urls: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const id = useId();

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    const added: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const problem = mediaFileProblem(file, kind);
        if (problem) {
          toast.error(`${file.name}: ${problem}`);
          continue;
        }
        const path = storagePath(folder, file.name, crypto.randomUUID());
        const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
        if (error) {
          toast.error(`${file.name}: upload failed.`);
          continue;
        }
        added.push(mediaUrl(path));
      }
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
    if (added.length > 0) onChange(multiple ? [...values, ...added] : added.slice(0, 1));
  };

  return (
    <div>
      <p id={id} className="mb-1.5 text-xs font-medium uppercase tracking-[0.14em] text-foreground/90">
        {label}
      </p>
      {values.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {values.map((url, i) => (
            <li key={url} className="relative">
              {kind === "image" ? (
                <img src={url} alt="" className="size-20 border border-border object-cover" />
              ) : (
                <video src={url} muted preload="metadata" className="h-20 w-14 border border-border object-cover" />
              )}
              <button
                type="button"
                aria-label={`Remove ${kind} ${i + 1}`}
                onClick={() => onChange(values.filter((v) => v !== url))}
                className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-foreground text-background"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        aria-labelledby={id}
        accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/avif,image/gif" : "video/mp4,video/webm"}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => void upload(e.target.files)}
      />
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Upload aria-hidden="true" />}
        {busy ? "Uploading…" : values.length > 0 && !multiple ? "Replace" : "Upload"}
      </Button>
    </div>
  );
}

export function describeError(error: unknown): string {
  const message = typeof error === "object" && error !== null && "message" in error ? String((error as { message: unknown }).message) : "";
  if (/duplicate key|already exists/i.test(message)) return "That address (slug) is already used. Choose another one.";
  if (/row-level security|permission denied|forbidden/i.test(message)) return "Your role doesn't allow this change.";
  return "The change wasn't saved. Please try again.";
}

export function dateTime(value: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
