import Segmented from "@/components/Segmented";

export default function HistoryTabs({ active }: { active: "jobs" | "extra" }) {
  return (
    <div className="enter">
      <Segmented
        items={[
          { label: "งานเปล", href: "/history", active: active === "jobs" },
          { label: "งานเสริม", href: "/history/extra", active: active === "extra" },
        ]}
      />
    </div>
  );
}