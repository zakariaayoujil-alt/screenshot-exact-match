export const SUBMISSION_MAX_BYTES = 25 * 1024 * 1024;

const SUBMISSION_TYPES = [
  /^image\//,
  /^audio\//,
  /^video\/(mp4|webm|quicktime)$/,
  /^application\/pdf$/,
  /^text\/plain$/,
  /^application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document$/,
];

export function submissionFileProblem(file: { size: number; type: string }): "fileTooLarge" | "fileType" | null {
  if (file.size > SUBMISSION_MAX_BYTES) return "fileTooLarge";
  if (!SUBMISSION_TYPES.some((r) => r.test(file.type))) return "fileType";
  return null;
}

/** A storage path made only of safe characters, unique per upload. */
export function storagePath(folder: string, fileName: string, id: string): string {
  const dot = fileName.lastIndexOf(".");
  const ext = dot > 0 ? fileName.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) : "";
  const base = (dot > 0 ? fileName.slice(0, dot) : fileName)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${folder}/${id}${base ? `-${base}` : ""}${ext ? `.${ext}` : ""}`;
}

/** Address of a file in the site's media library, served by the site itself. */
export function mediaUrl(path: string): string {
  return `/api/public/media/${path}`;
}

export const MEDIA_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
export const MEDIA_VIDEO_TYPES = ["video/mp4", "video/webm"];
export const MEDIA_MAX_BYTES = 20 * 1024 * 1024;

export function mediaFileProblem(file: { size: number; type: string }, kind: "image" | "video"): string | null {
  const allowed = kind === "image" ? MEDIA_IMAGE_TYPES : MEDIA_VIDEO_TYPES;
  if (!allowed.includes(file.type)) return kind === "image" ? "Use a JPG, PNG, WebP, AVIF or GIF image." : "Use an MP4 or WebM video.";
  if (file.size > MEDIA_MAX_BYTES) return "This file is larger than 20 MB.";
  return null;
}
