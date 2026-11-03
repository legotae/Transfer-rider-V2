import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import GlassHeader from "@/components/GlassHeader";
import NewJobForm from "./NewJobForm";

export default async function NewJobPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  // เฉพาะผู้สั่งงานและแอดมินเท่านั้น
  if (profile?.role !== "dispatcher" && profile?.role !== "admin") {
    redirect("/");
  }

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  return (
    <main>
      <GlassHeader eyebrow="Transfer Rider" title="ส่งงานเปลใหม่" />
      <div className="mt-4">
        <NewJobForm
          senderName={profile?.full_name?.trim() ?? ""}
          locations={locations ?? []}
        />
      </div>
    </main>
  );
}