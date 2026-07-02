import { NextResponse } from "next/server";
import { createSessionToken } from "@/lib/session";
import { SESSION_COOKIE } from "@/lib/adminAuth";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: Request) {
  // Rate-limit by IP to slow down brute-force password guessing.
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  const rate = checkRateLimit(`admin-login:${ip}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { message: `Too many attempts. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const password = typeof body?.password === "string" ? body.password.trim() : "";

  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ message: "ADMIN_PASSWORD missing" }, { status: 500 });
  }

  if (!password) {
    return NextResponse.json({ message: "Password required" }, { status: 400 });
  }

  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ message: "Invalid password" }, { status: 401 });
  }

  const token = await createSessionToken("admin", 60 * 60 * 24 * 7); // 7 days

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  return res;
}
