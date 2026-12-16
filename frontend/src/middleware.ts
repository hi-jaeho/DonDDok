import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  if (process.env.AUTH_REQUIRED !== "true") {
    return NextResponse.next();
  }

  const session = request.cookies.get("SESSION");
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8080";
  try {
    const response = await fetch(new URL("/api/v1/users/me", backendUrl), {
      headers: { cookie: `SESSION=${session.value}` },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });

    if (response.ok) return NextResponse.next();
    if (response.status === 401 || response.status === 403) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  } catch {
    return new NextResponse("인증 서버에 연결할 수 없습니다.", { status: 503 });
  }

  return new NextResponse("인증 상태를 확인할 수 없습니다.", { status: 503 });
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/stocks/:path*",
    "/portfolio/:path*",
    "/reports/:path*",
    "/community/:path*",
    "/chat/:path*",
    "/settings/:path*",
  ],
};
