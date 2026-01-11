// src/lib/adminAuth.ts
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function requireAdmin() {
  const cookieStore = await cookies(); // ✅ await is required in Next 15
  const isAdmin = cookieStore.get("admin")?.value === "1";

  if (!isAdmin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return null; // means OK
}
