import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { requireAdminPage } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import CreateUserForm from "./CreateUserForm";
import UserCard from "./UserCard";

const SECTIONS = [
  { role: "admin", title: "แอดมิน" },
  { role: "dispatcher", title: "ผู้สั่งงาน (หน่วยงาน / ตึก)" },
  { role: "porter", title: "พนักงานเปล" },
];

const ROLE_LABEL: Record<string, string> = {
  admin: "แอดมิน",
  dispatcher: "ผู้สั่งงาน",
  porter: "พนักงานเปล",
};

function formatLast(iso: string | null | undefined) {
  if (!iso) return "ยังไม่เคยเข้าสู่ระบบ";
  return new Date(iso).toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function AdminUsersPage() {
  const { supabase, userId } = await requireAdminPage();

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .order("full_name");

  if (error) console.error("load profiles error:", error);

  // อีเมลและเวลาเข้าสู่ระบบล่าสุด อยู่ในระบบบัญชีผู้ใช้ ต้องอ่านผ่านกุญแจฝั่งเซิร์ฟเวอร์
  const authInfo = new Map<string, { email: string; last: string | null }>();
  let adminReady = true;
  try {
    const admin = createAdminClient();
    const { data, error: listError } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (listError) throw listError;
    for (const u of data.users) {
      authInfo.set(u.id, { email: u.email ?? "", last: u.last_sign_in_at ?? null });
    }
  } catch (e) {
    console.error("listUsers error:", e);
    adminReady = false;
  }

  const all = profiles ?? [];
  const activeUsers = all.filter((p) => p.is_active);
  const inactiveUsers = all.filter((p) => !p.is_active);

  const card = (
    p: (typeof all)[number],
    extra?: string
  ) => (
    <UserCard
      key={p.id}
      id={p.id}
      name={p.full_name ?? ""}
      role={p.role}
      isActive={p.is_active}
      email={authInfo.get(p.id)?.email ?? ""}
      lastSignIn={formatLast(authInfo.get(p.id)?.last)}
      isSelf={p.id === userId}
      adminReady={adminReady}
      extra={extra}
    />
  );

  return (
    <PageShell
      eyebrow="จัดการระบบ"
      title="จัดการผู้ใช้"
      headerExtra={<BackLink href="/admin" label="กลับเมนูจัดการระบบ" />}
    >
      <div className="space-y-5 px-4 pt-5">
        {!adminReady ? (
          <p className="enter ios-card p-4 text-sm text-amber-700">
            ยังไม่ได้ตั้งค่ากุญแจฝั่งเซิร์ฟเวอร์ (SUPABASE_SECRET_KEY) ใน .env.local
            จึงสร้างบัญชี ปิดใช้งาน หรือรีเซ็ตรหัสผ่านยังไม่ได้ ตั้งค่าแล้วรีสตาร์ตเซิร์ฟเวอร์
          </p>
        ) : (
          <CreateUserForm />
        )}

        {error && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดรายชื่อไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {SECTIONS.map((s) => {
          const list = activeUsers.filter((p) => p.role === s.role);
          return (
            <section key={s.role}>
              <h2 className="mb-2 px-1 text-sm font-semibold text-navy-500">
                {s.title} · {list.length}
              </h2>
              {list.length === 0 ? (
                <p className="ios-card p-4 text-center text-sm text-navy-500">
                  ยังไม่มีบัญชีที่ใช้งานในกลุ่มนี้
                </p>
              ) : (
                <ul className="space-y-3">{list.map((p) => card(p))}</ul>
              )}
            </section>
          );
        })}

        {/* ผู้ใช้ที่ปิดใช้งาน แยกไว้ด้านล่างสุด */}
        {inactiveUsers.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 text-sm font-semibold text-navy-500">
              ปิดใช้งาน · {inactiveUsers.length}
            </h2>
            <ul className="space-y-3">
              {inactiveUsers.map((p) => card(p, ROLE_LABEL[p.role] ?? p.role))}
            </ul>
          </section>
        )}
      </div>
    </PageShell>
  );
}