// src/lib/adminAuth.ts
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/session";

export const SESSION_COOKIE = "admin_session";

export async function requireAdmin() {
  const cookieStore = await cookies(); // await is required in Next 15
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const role = await verifySessionToken(token);

  if (role !== "admin") {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return null; // means OK
}
