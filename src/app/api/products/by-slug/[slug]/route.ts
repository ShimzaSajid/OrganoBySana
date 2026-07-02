// src/app/api/products/by-slug/[slug]/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Product } from "@/models/Product";

type AnyObj = Record<string, any>;

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    await connectDB();

    const { slug: rawSlug } = await params;
    const slug = String(rawSlug || "").trim();
    if (!slug) {
      return NextResponse.json({ message: "Missing slug" }, { status: 400 });
    }

    const product = (await Product.findOne({ slug }).lean()) as AnyObj | null;
    if (!product) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    // ✅ If NOT a kit, return as-is
    if (product.kind !== "kit") {
      return NextResponse.json(product, { status: 200 });
    }

    // ✅ If kit: attach resolvedItems (required by your UI resolveKit())
    const items: AnyObj[] = Array.isArray(product.items) ? product.items : [];
    const ids = items.map((it) => String(it.productId || "")).filter(Boolean);

    if (ids.length === 0) {
      // kit with no items (bad data, but avoid crash)
      return NextResponse.json({ ...product, resolvedItems: [] }, { status: 200 });
    }

    const children = (await Product.find({ id: { $in: ids }, kind: "single" }).lean()) as AnyObj[];
    const byId = new Map(children.map((c) => [String(c.id), c]));

    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length) {
      // Better to return a clear error than crash your PDP
      return NextResponse.json(
        {
          message: "Kit references missing products in DB",
          kitId: product.id,
          missing,
        },
        { status: 500 }
      );
    }

    const resolvedItems = items.map((it) => ({
      product: byId.get(String(it.productId))!,
      quantity: Number(it.quantity ?? 1),
    }));

    return NextResponse.json({ ...product, resolvedItems }, { status: 200 });
  } catch (err: any) {
    console.error("GET /api/products/by-slug error:", err);
    return NextResponse.json(
      { message: "Failed to load product", error: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}
