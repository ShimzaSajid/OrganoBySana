import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Category } from "@/models/Category";
import { requireAdmin } from "@/lib/adminAuth";

export async function GET() {
  const guard = await requireAdmin();
  if (guard) return guard;

  await connectDB();
  const categories = await Category.find().sort({ title: 1 }).lean();
  return NextResponse.json(categories);
}

export async function POST(req: Request) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    await connectDB();
    const body = await req.json().catch(() => ({}));

    const created = await Category.create({
      slug: body.slug,
      title: body.title,
      blurb: body.blurb ?? "",
    });

    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message ?? "Error" }, { status: 400 });
  }
}
