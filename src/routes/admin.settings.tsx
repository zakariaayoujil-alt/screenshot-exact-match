import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { RequireArea } from "@/components/admin/RequireArea";
import { AdminHeader, describeError, LoadError, Loading, TextField } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/data";

export const Route = createFileRoute("/admin/settings")({
  component: () => (
    <RequireArea area="settings">
      <Settings />
    </RequireArea>
  ),
});

function Settings() {
  const qc = useQueryClient();
  const settings = useQuery(settingsQuery);
  const [fee, setFee] = useState("");
  const [email, setEmail] = useState("");
  const [instagram, setInstagram] = useState("");

  useEffect(() => {
    if (!settings.data) return;
    setFee(settings.data.delivery_fee_mad === null ? "" : String(settings.data.delivery_fee_mad));
    setEmail(settings.data.contact_email ?? "");
    setInstagram(settings.data.instagram_url ?? "");
  }, [settings.data]);

  const save = useMutation({
    mutationFn: async () => {
      const feeValue = fee.trim() === "" ? null : Number(fee);
      if (feeValue !== null && (!Number.isInteger(feeValue) || feeValue < 0)) throw new Error("validation:The delivery fee must be a whole number of dirhams, or empty.");
      if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) throw new Error("validation:Enter a valid contact email, or leave it empty.");
      if (instagram.trim() && !/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._/-]+$/.test(instagram.trim())) throw new Error("validation:The Instagram link should look like https://instagram.com/yourpage.");
      const { error } = await supabase
        .from("site_settings")
        .update({ delivery_fee_mad: feeValue, contact_email: email.trim() || null, instagram_url: instagram.trim() || null, updated_at: new Date().toISOString() })
        .eq("id", true);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Settings saved.");
      await qc.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (e: Error) => toast.error(e.message.startsWith("validation:") ? e.message.slice(11) : describeError(e)),
  });

  return (
    <>
      <AdminHeader title="Settings" description="Details shown across the site." />
      {settings.isPending ? <Loading /> : settings.isError ? <LoadError retry={() => void settings.refetch()} /> : (
        <form
          className="mt-8 grid max-w-xl gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <TextField label="Delivery fee (DH)" type="number" value={fee} onChange={setFee} hint="Added to every order. Empty = the fee is confirmed with the customer by phone. 0 = free delivery." />
          <TextField label="Contact email" type="email" value={email} onChange={setEmail} hint="Shown in the footer when filled in." />
          <TextField label="Instagram link" type="url" value={instagram} onChange={setInstagram} hint="Shown in the footer when filled in." placeholder="https://instagram.com/…" />
          <div>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save settings"}</Button>
          </div>
        </form>
      )}
    </>
  );
}
