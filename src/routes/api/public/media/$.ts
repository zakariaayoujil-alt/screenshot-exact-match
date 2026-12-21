import { createFileRoute } from "@tanstack/react-router";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Only formats a browser shows as a picture or a video; never anything that can run script. */
const SERVED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "video/mp4", "video/webm"]);
const SAFE_PATH = /^[a-z]+\/[A-Za-z0-9._-]{1,200}$/;

/**
 * Serves the pictures and videos the staff upload for products, publications and events.
 * Everything in the "media" library is meant to be shown on the public site; visitor
 * submissions live in a separate private library that this route cannot reach.
 */
export const Route = createFileRoute("/api/public/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!SAFE_PATH.test(path) || path.includes("..")) return new Response("Not found", { status: 404 });
        const { data, error } = await supabaseAdmin.storage.from("media").download(path);
        if (error || !data || !SERVED_TYPES.has(data.type)) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "content-type": data.type,
            "cache-control": "public, max-age=31536000, immutable",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
