import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { storagePath, submissionFileProblem } from "./uploads";

const input = z.object({
  fileName: z.string().min(1).max(255),
  fileType: z.string().min(1).max(120),
  fileSize: z.number().int().positive(),
});

/**
 * Hands a visitor a one-time upload slot for a single file, at a path the server chooses.
 * Visitors have no direct write access to the private "submissions" library.
 */
export const createSubmissionUpload = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }): Promise<{ path: string; token: string } | { error: "fileTooLarge" | "fileType" | "failed" }> => {
    const problem = submissionFileProblem({ size: data.fileSize, type: data.fileType });
    if (problem) return { error: problem };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = storagePath("incoming", data.fileName, crypto.randomUUID());
    const { data: slot, error } = await supabaseAdmin.storage.from("submissions").createSignedUploadUrl(path);
    if (error || !slot) {
      console.error("createSubmissionUpload failed", error?.message);
      return { error: "failed" };
    }
    return { path: slot.path, token: slot.token };
  });
