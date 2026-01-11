// src/app/api/admin/seed/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";
import { CATEGORIES, PRODUCTS } from "@/lib/data";

type AnyObj = Record<string, any>;

export async function POST() {
// ✅ Allow seeding in development without auth
if (process.env.NODE_ENV !== "development") {
  const guard = await requireAdmin();
  if (guard) return guard;
}

  try {
    await connectDB();

    // clear existing
    await Promise.all([Category.deleteMany({}), Product.deleteMany({})]);

    // seed categories
    const catDocs = Object.entries(CATEGORIES).map(([slug, v]) => ({
      slug: String(slug),
      title: String((v as AnyObj)?.title ?? ""),
      blurb: String((v as AnyObj)?.blurb ?? ""),
    }));
    await Category.insertMany(catDocs, { ordered: true });

    // normalize products
    const normalizedProducts = (PRODUCTS as AnyObj[]).map((p) => {
      const base: AnyObj = {
        ...p,
        id: String(p.id),
        slug: String(p.slug).trim(),
        name: String(p.name).trim(),
        kind: String(p.kind),
        category: String(p.category),
        image: String(p.image ?? ""),
        price: Number(p.price ?? 0),
        compareAtPrice: p.compareAtPrice == null ? null : Number(p.compareAtPrice),
        stock: Number(p.stock ?? 0),
        sizeLabel: p.sizeLabel ? String(p.sizeLabel) : "",
        allowDuplicateColors: Boolean(p.allowDuplicateColors ?? false),
        colors: Array.isArray(p.colors) ? p.colors.map(String) : [],
        badges: Array.isArray(p.badges) ? p.badges.map(String) : [],
        benefits: Array.isArray(p.benefits) ? p.benefits.map(String) : [],
        keyFeatures: Array.isArray(p.keyFeatures) ? p.keyFeatures.map(String) : [],
        idealFor: Array.isArray(p.idealFor) ? p.idealFor.map(String) : [],
        ingredients: Array.isArray(p.ingredients) ? p.ingredients.map(String) : [],
        gallery: Array.isArray(p.gallery)
          ? p.gallery.map((g: AnyObj) => ({
              src: String(g?.src ?? ""),
              alt: String(g?.alt ?? p.name ?? ""),
            }))
          : [],
        bundles: Array.isArray(p.bundles)
          ? p.bundles.map((b: AnyObj) => ({
              quantity: Number(b?.quantity ?? 1),
              price: Number(b?.price ?? 0),
              compareAtPrice: b?.compareAtPrice == null ? null : Number(b.compareAtPrice),
              badge: b?.badge ? String(b.badge) : undefined,
              savings: b?.savings ? String(b.savings) : undefined,
            }))
          : [],
        howToUse: Array.isArray(p.howToUse)
          ? p.howToUse.map((h: AnyObj) => ({
              title: String(h?.title ?? ""),
              text: String(h?.text ?? ""),
            }))
          : [],
        faqs: Array.isArray(p.faqs)
          ? p.faqs.map((f: AnyObj) => ({
              question: String(f?.question ?? ""),
              answer: String(f?.answer ?? ""),
            }))
          : [],
      };

      // kit items normalization
      if (base.kind === "kit") {
        base.items = Array.isArray(p.items)
          ? p.items.map((it: AnyObj) => ({
              productId: String(it?.productId ?? ""),
              quantity: Number(it?.quantity ?? 1),
            }))
          : [];
      } else {
        base.items = []; // keep schema consistent
      }

      return base;
    });

    // validate kit references (only matters if you uncomment kits)
    const singleIds = new Set(
      normalizedProducts.filter((p) => p.kind === "single").map((p) => String(p.id))
    );

    const brokenKits: { kitId: string; missing: string[] }[] = [];
    for (const p of normalizedProducts) {
      if (p.kind !== "kit") continue;
      const missing = (p.items ?? [])
        .map((it: AnyObj) => String(it.productId))
        .filter((pid: string) => pid && !singleIds.has(pid));

      if (missing.length) brokenKits.push({ kitId: String(p.id), missing });
    }

    if (brokenKits.length) {
      return NextResponse.json(
        {
          ok: false,
          message: "Some kits reference missing product ids. Fix data.ts first.",
          brokenKits,
        },
        { status: 400 }
      );
    }

    const inserted = await Product.insertMany(normalizedProducts as any, { ordered: true });

    return NextResponse.json(
      { ok: true, categories: catDocs.length, products: inserted.length },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("POST /api/admin/seed error:", err);
    return NextResponse.json(
      { ok: false, message: "Seeding failed", error: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}
