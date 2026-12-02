import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  // งานตั้งเวลา (cron) ไม่มีการล็อกอิน เส้นทางนี้ตรวจสิทธิ์ด้วยรหัสลับ CRON_SECRET ของตัวเอง
  if (request.nextUrl.pathname.startsWith("/api/cron/")) {
    return NextResponse.next({ request });
  }
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // เครื่องที่ไม่ได้ติ๊ก "จดจำ": คุกกี้ชั่วคราว tr_alive จะหายเมื่อปิดเบราว์เซอร์
  // ถ้าเปิดใหม่แล้วไม่มีคุกกี้นี้ ให้ออกจากระบบเฉพาะเครื่องนี้ (ไม่กระทบเครื่องอื่นของบัญชีเดียวกัน)
  const sessionOnly =
    request.cookies.get("tr_remember")?.value === "0" &&
    !request.cookies.get("tr_alive");
  if (sessionOnly) {
    await supabase.auth.signOut({ scope: "local" });
  }

  // ถามเซิร์ฟเวอร์ Supabase จริงว่าผู้ใช้ยังล็อกอินอยู่ไหม (ตรงกับที่หน้าเว็บใช้)
  // ไม่อ่านแค่บัตรในเครื่อง เพราะบัตรที่ถูกยกเลิกไปแล้วอาจยังไม่หมดอายุ
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isLoggedIn = !!user;
  const isLoginPage = request.nextUrl.pathname.startsWith("/login");

  if (!isLoggedIn && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    const redirect = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  if (isLoggedIn && isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    const redirect = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return supabaseResponse;
}