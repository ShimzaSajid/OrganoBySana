import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Product } from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";

export async function GET(req: Request) {
  const guard = await requireAdmin();
  if (guard) return guard;

  await connectDB();

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "";
  const q = searchParams.get("q") || "";

  const filter: any = {};
  if (category) filter.category = category;

  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { slug: { $regex: q, $options: "i" } },
      { id: { $regex: q, $options: "i" } },
    ];
  }

  const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    await connectDB();
    const body = await req.json().catch(() => ({}));

    // minimal validation
    if (!body.kind || !body.id || !body.slug || !body.name || body.price === undefined || !body.category) {
      return NextResponse.json(
        { message: "Missing required fields: kind, id, slug, name, price, category" },
        { status: 400 }
      );
    }

    const created = await Product.create({
      // required
      kind: body.kind,
      id: body.id,
      slug: body.slug,
      name: body.name,
      category: body.category,

      // optional
      sizeLabel: body.sizeLabel ?? "",
      colors: body.colors ?? [],
      allowDuplicateColors: body.allowDuplicateColors ?? false,
      image: body.image ?? "",
      gallery: body.gallery ?? [],
      benefits: body.benefits ?? [],
      bundles: body.bundles ?? [],
      badges: body.badges ?? [],
      description: body.description ?? "",
      keyFeatures: body.keyFeatures ?? [],
      idealFor: body.idealFor ?? [],
      howToUse: body.howToUse ?? [],
      ingredients: body.ingredients ?? [],
      faqs: body.faqs ?? [],
      items: body.items ?? [],
      price: Number(body.price),
      stock: Number(body.stock ?? 0),
      compareAtPrice: body.compareAtPrice === null || body.compareAtPrice === undefined ? null : Number(body.compareAtPrice),
       rating: body.rating === null || body.rating === undefined ? null : Number(body.rating),
       reviewsCount: body.reviewsCount === null || body.reviewsCount === undefined ? null : Number(body.reviewsCount),

    });

    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message ?? "Error" }, { status: 400 });
  }
}
