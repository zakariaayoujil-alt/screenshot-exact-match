import { useRef, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Paperclip, X } from "lucide-react";

import { check, compact, Field, FormError, type ErrorCode, type FieldErrors } from "@/components/site/form";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { SUBMISSION_CATEGORIES, type SubmissionCategory } from "@/lib/permissions";
import { seo } from "@/lib/seo";
import { createSubmissionUpload } from "@/lib/submissions.functions";
import { submissionFileProblem } from "@/lib/uploads";

export const Route = createFileRoute("/submit")({
  head: () => ({
    meta: seo("Submit your creation", "Send your poetry, photography, music, theatre project, article or video to the Teatro Del Alma editors."),
  }),
  component: Submit,
});

type Fields = "name" | "email" | "category" | "title" | "description" | "file";
const EMPTY = { name: "", email: "", category: "", title: "", description: "" };

function Submit() {
  const { t, locale } = useI18n();
  const [values, setValues] = useState(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors<Fields>>({});
  const [stage, setStage] = useState<"idle" | "uploading" | "saving">("idle");
  const fileInput = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const requestUpload = useServerFn(createSubmissionUpload);
  const send = useMutation({
    mutationFn: async () => {
      let filePath: string | null = null;
      if (file) {
        setStage("uploading");
        const slot = await requestUpload({ data: { fileName: file.name.slice(0, 255), fileType: file.type, fileSize: file.size } });
        if ("error" in slot) throw new Error(slot.error);
        const up = await supabase.storage.from("submissions").uploadToSignedUrl(slot.path, slot.token, file, { contentType: file.type });
        if (up.error) throw up.error;
        filePath = slot.path;
      }
      setStage("saving");
      const { error } = await supabase.from("submissions").insert({
        name: values.name.trim(),
        email: values.email.trim(),
        category: values.category as SubmissionCategory,
        title: values.title.trim(),
        description: values.description.trim(),
        file_path: filePath,
        file_name: file ? file.name.slice(0, 255) : null,
        file_type: file ? file.type.slice(0, 120) : null,
        locale,
      });
      if (error) throw error;
    },
    onSettled: () => setStage("idle"),
  });

  const pickFile = (f: File | null) => {
    const problem: ErrorCode | undefined = f ? (submissionFileProblem(f) ?? undefined) : undefined;
    setErrors((e) => {
      const { file: _old, ...rest } = e;
      return problem ? { ...rest, file: problem } : rest;
    });
    setFile(problem ? null : f);
    if (fileInput.current && (problem || !f)) fileInput.current.value = "";
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = compact<Fields>({
      name: check.text(values.name, 2, 120),
      email: check.email(values.email),
      category: values.category ? undefined : "required",
      title: check.text(values.title, 2, 160),
      description: check.text(values.description, 10, 5000),
      file: undefined,
    });
    setErrors(found);
    if (Object.keys(found).length === 0) send.mutate();
    else document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  };

  return (
    <Container className="grid gap-12 py-16 lg:grid-cols-[4fr_6fr] lg:gap-24 lg:py-24">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="eyebrow text-gold">{t.submit.eyebrow}</p>
        <h1 className="mt-5 text-4xl leading-[1.08] uppercase sm:text-5xl lg:text-6xl">{t.submit.title}</h1>
        <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">{t.submit.intro}</p>
      </div>

      {send.isSuccess ? (
        <div role="status" className="self-start border border-gold/50 bg-card p-8 lg:p-12">
          <h2 className="text-3xl uppercase">{t.submit.doneTitle}</h2>
          <p className="mt-5 text-base leading-relaxed text-foreground/85">{t.submit.doneBody}</p>
          <Button
            variant="outline"
            className="mt-8"
            onClick={() => {
              setValues(EMPTY);
              setFile(null);
              send.reset();
            }}
          >
            {t.submit.another}
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={onSubmit} className="space-y-7 bg-card p-6 sm:p-10">
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t.submit.name} error={errors.name}>
              {(p) => <Input {...p} autoComplete="name" value={values.name} onChange={set("name")} />}
            </Field>
            <Field label={t.submit.email} error={errors.email}>
              {(p) => <Input {...p} type="email" autoComplete="email" value={values.email} onChange={set("email")} />}
            </Field>
          </div>
          <div className="grid gap-6 sm:grid-cols-[1fr_2fr]">
            <Field label={t.submit.category} error={errors.category}>
              {(p) => (
                <Select value={values.category} onValueChange={(v) => setValues((s) => ({ ...s, category: v }))}>
                  <SelectTrigger {...p}>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBMISSION_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{t.submit.categories[c]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label={t.submit.workTitle} error={errors.title}>
              {(p) => <Input {...p} value={values.title} onChange={set("title")} />}
            </Field>
          </div>
          <Field label={t.submit.description} error={errors.description} hint={t.submit.descriptionHint}>
            {(p) => <Textarea {...p} rows={7} value={values.description} onChange={set("description")} />}
          </Field>
          <Field label={t.submit.file} error={errors.file} hint={t.submit.fileHint} optional>
            {(p) => (
              <div>
                <input
                  {...p}
                  ref={fileInput}
                  type="file"
                  accept="image/*,audio/*,video/mp4,video/webm,video/quicktime,application/pdf,text/plain,.docx"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
                {file ? (
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border border-border px-4 py-3">
                    <span className="flex min-w-0 items-center gap-3 text-sm">
                      <Paperclip aria-hidden="true" className="size-4 shrink-0 text-gold" />
                      <span className="truncate">{file.name}</span>
                      <span className="shrink-0 text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                    </span>
                    <button type="button" onClick={() => pickFile(null)} aria-label={t.submit.removeFile} className="flex size-9 items-center justify-center text-muted-foreground hover:text-foreground">
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <Button type="button" variant="outline" onClick={() => fileInput.current?.click()}>
                    <Paperclip aria-hidden="true" />
                    {t.submit.chooseFile}
                  </Button>
                )}
              </div>
            )}
          </Field>

          {send.isError && <FormError>{t.errors.generic}</FormError>}
          <Button type="submit" size="lg" disabled={send.isPending}>
            {stage === "uploading" ? t.submit.uploading : send.isPending ? t.submit.sending : t.submit.send}
          </Button>
        </form>
      )}
    </Container>
  );
}
