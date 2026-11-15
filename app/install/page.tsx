import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import InstallGuide from "@/components/InstallGuide";

export default function InstallPage() {
  return (
    <PageShell
      eyebrow="Transfer Rider"
      title="ติดตั้งแอป"
      headerExtra={<BackLink href="/profile" label="กลับตั้งค่า" />}
    >
      <InstallGuide />
    </PageShell>
  );
}