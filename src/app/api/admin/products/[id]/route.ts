import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Product } from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard) return guard;

  await connectDB();
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const updated = await Product.findOneAndUpdate(
    { id }, // ✅ use your custom id like hc1
    { $set: body },
    { new: true }
  ).lean();

  if (!updated) return NextResponse.json({ message: "Not found" }, { status: 404 });
  return NextResponse.json(updated, { status: 200 });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard) return guard;

  await connectDB();
  const { id } = await params;
  const deleted = await Product.findOneAndDelete({ id }).lean(); // ✅ custom id

  if (!deleted) return NextResponse.json({ message: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true }, { status: 200 });
}
