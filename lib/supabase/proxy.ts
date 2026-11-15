import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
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

  // ห้ามใส่โค้ดอื่นคั่นระหว่างการสร้าง supabase กับบรรทัดนี้ (นอกจากบล็อกด้านบน)
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = !!data?.claims;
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