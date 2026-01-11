// src/app/api/products/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Product } from "@/models/Product";

type AnyObj = Record<string, any>;

export async function GET(req: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);

    const category = (searchParams.get("category") || "").trim();
    const q = (searchParams.get("q") || "").trim();
    const resolveKits = searchParams.get("resolveKits") === "1";

    const filter: AnyObj = {};
    if (category) filter.category = category;

    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { slug: { $regex: q, $options: "i" } },
      ];
    }

    const products = (await Product.find(filter).sort({ createdAt: -1 }).lean()) as AnyObj[];

    // Default: return as-is (your UI doesn't need resolvedItems in listing)
    if (!resolveKits) {
      return NextResponse.json(products, { status: 200 });
    }

    // Optional: resolve kits if resolveKits=1
    const kits = products.filter((p) => p?.kind === "kit" && Array.isArray(p?.items));
    if (kits.length === 0) {
      return NextResponse.json(products, { status: 200 });
    }

    const neededIds = Array.from(
      new Set(
        kits.flatMap((k) => (k.items ?? []).map((it: AnyObj) => String(it?.productId || ""))).filter(Boolean)
      )
    );

    const singles = (await Product.find({ id: { $in: neededIds }, kind: "single" }).lean()) as AnyObj[];
    const byId = new Map(singles.map((s) => [String(s.id), s]));

    const withResolved = products.map((p) => {
      if (p?.kind !== "kit" || !Array.isArray(p?.items)) return p;

      const resolvedItems = (p.items as AnyObj[])
        .map((it) => {
          const child = byId.get(String(it.productId));
          if (!child) return null;
          return { product: child, quantity: Number(it.quantity ?? 1) };
        })
        .filter(Boolean);

      return { ...p, resolvedItems };
    });

    return NextResponse.json(withResolved, { status: 200 });
  } catch (err: any) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { ok: false, message: "Failed to load products", error: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}
