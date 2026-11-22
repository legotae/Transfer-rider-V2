import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { fetchExtraTypes } from "@/lib/extra";
import ExtraTaskForm from "./ExtraTaskForm";

export default async function NewExtraTaskPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  // เฉพาะพนักงานเปลเท่านั้น
  if (me?.role !== "porter") redirect("/");

  const types = await fetchExtraTypes(supabase, true);

  return (
    <PageShell
      eyebrow="Transfer Rider"
      title="บันทึกงานเสริม"
      headerExtra={<BackLink href="/" label="กลับหน้าแรก" />}
    >
      <div className="pt-5">
        <ExtraTaskForm types={types} />
      </div>
    </PageShell>
  );
}