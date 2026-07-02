// src/app/api/orders/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { requireAdmin } from "@/lib/adminAuth";

type AnyObj = Record<string, any>;

function generateOrderNumber() {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${Date.now()}-${rand}`;
}

// ---------- POST: place a new order (public — used by checkout) ----------
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = (await req.json().catch(() => ({}))) as AnyObj;

    // ---- basic required-field validation ----
    const contact = body?.contact;
    const shippingAddress = body?.shippingAddress;
    const items: AnyObj[] = Array.isArray(body?.items) ? body.items : [];

    if (!contact?.emailOrPhone) {
      return NextResponse.json({ ok: false, message: "Contact info is required" }, { status: 400 });
    }
    if (
      !shippingAddress?.firstName ||
      !shippingAddress?.lastName ||
      !shippingAddress?.address1 ||
      !shippingAddress?.city ||
      !shippingAddress?.phone
    ) {
      return NextResponse.json({ ok: false, message: "Complete shipping address is required" }, { status: 400 });
    }
    if (items.length === 0) {
      return NextResponse.json({ ok: false, message: "Cart is empty" }, { status: 400 });
    }

    // ---- look up every product referenced by the cart ----
    const productIds = Array.from(new Set(items.map((it) => String(it.productId || ""))));
    const products = await Product.find({ id: { $in: productIds } }).lean<AnyObj[]>();
    const byId = new Map(products.map((p) => [String(p.id), p]));

    // ---- re-price every line server-side; never trust client-sent prices ----
    const priced: (AnyObj & { unitsSold: number })[] = [];
    const outOfStock: { productId: string; name: string; requested: number; available: number }[] = [];
    const invalid: string[] = [];

    for (const raw of items) {
      const productId = String(raw.productId || "");
      const product = byId.get(productId);
      const qty = Math.max(1, Number(raw.qty ?? 1));

      if (!product) {
        invalid.push(productId);
        continue;
      }

      // resolve authoritative unit price
      let unitPrice = Number(product.price ?? 0);
      let unitCompareAtPrice: number | null = product.compareAtPrice ?? null;
      let bundle: AnyObj | null = null;

      if (!product.kind || product.kind === "single") {
        if (raw.bundle?.quantity) {
          const match = (product.bundles ?? []).find(
            (b: AnyObj) => Number(b.quantity) === Number(raw.bundle.quantity)
          );
          if (!match) {
            invalid.push(productId);
            continue;
          }
          bundle = match;
          unitPrice = Number(match.price ?? 0);
          unitCompareAtPrice = match.compareAtPrice ?? null;
        }
      }
      // kits: always priced at the kit's own product.price (ignore client bundle for kits)

      const packSize = bundle?.quantity ?? 1;
      const unitsSold = qty * packSize; // actual physical units to deduct from stock

      if (Number(product.stock ?? 0) < unitsSold) {
        outOfStock.push({
          productId,
          name: product.name,
          requested: unitsSold,
          available: Number(product.stock ?? 0),
        });
        continue;
      }

      priced.push({
        lineId: raw.lineId,
        productId,
        slug: product.slug,
        name: product.name,
        sizeLabel: product.sizeLabel ?? null,
        category: product.category,
        image: product.image,
        bundle,
        selectedOptions: raw.selectedOptions ?? null,
        kitSelectedOptions: raw.kitSelectedOptions ?? null,
        unitPrice,
        unitCompareAtPrice,
        qty,
        isKit: product.kind === "kit",
        unitsSold,
      });
    }

    if (invalid.length) {
      return NextResponse.json(
        { ok: false, message: "Some items in your cart no longer exist.", invalid },
        { status: 400 }
      );
    }

    if (outOfStock.length) {
      return NextResponse.json(
        { ok: false, message: "Some items don't have enough stock.", outOfStock },
        { status: 409 }
      );
    }

    // ---- atomically decrement stock; roll back if any line fails ----
    const decremented: { productId: string; unitsSold: number }[] = [];
    let stockFailure: AnyObj | null = null;

    for (const line of priced) {
      const updated = await Product.findOneAndUpdate(
        { id: line.productId, stock: { $gte: line.unitsSold } },
        { $inc: { stock: -line.unitsSold } },
        { new: true }
      );
      if (!updated) {
        stockFailure = { productId: line.productId, name: line.name };
        break;
      }
      decremented.push({ productId: line.productId, unitsSold: line.unitsSold });
    }

    if (stockFailure) {
      // roll back anything we already decremented
      await Promise.all(
        decremented.map((d) =>
          Product.updateOne({ id: d.productId }, { $inc: { stock: d.unitsSold } })
        )
      );
      return NextResponse.json(
        { ok: false, message: `"${stockFailure.name}" just sold out. Please update your cart.`, productId: stockFailure.productId },
        { status: 409 }
      );
    }

    // ---- server-computed totals (client totals are display-only, never trusted) ----
    const subtotal = priced.reduce((s, l) => s + l.unitPrice * l.qty, 0);
    const shippingCost = 0;
    const total = subtotal + shippingCost;

    const orderNumber = generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      status: "pending",
      payment: { method: "COD", status: "unpaid" },
      contact: {
        emailOrPhone: contact.emailOrPhone,
        subscribe: !!contact.subscribe,
      },
      shippingAddress: {
        country: shippingAddress.country ?? "Pakistan",
        firstName: shippingAddress.firstName,
        lastName: shippingAddress.lastName,
        company: shippingAddress.company ?? "",
        address1: shippingAddress.address1,
        city: shippingAddress.city,
        postal: shippingAddress.postal ?? "",
        phone: shippingAddress.phone,
      },
      billingAddress: body.billingAddress ?? "same-as-shipping",
      discountCode: body.discountCode ?? null,
      items: priced.map(({ unitsSold, ...rest }) => rest),
      totals: { subtotal, shipping: shippingCost, total },
      placedAt: new Date(),
    });

    return NextResponse.json(
      { ok: true, orderNumber: order.orderNumber, order },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      { ok: false, message: "Failed to place order", error: err?.message ?? String(err) },
      { status: 500 }
    );
  }
}

// ---------- GET: list orders (admin only) ----------
export async function GET(req: Request) {
  const guard = await requireAdmin();
  if (guard) return guard;

  await connectDB();

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";
  const q = searchParams.get("q") || "";

  const filter: AnyObj = {};
  if (status) filter.status = status;
  if (q) {
    filter.$or = [
      { orderNumber: { $regex: q, $options: "i" } },
      { "contact.emailOrPhone": { $regex: q, $options: "i" } },
      { "shippingAddress.phone": { $regex: q, $options: "i" } },
      { "shippingAddress.firstName": { $regex: q, $options: "i" } },
      { "shippingAddress.lastName": { $regex: q, $options: "i" } },
    ];
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
  return NextResponse.json(orders);
}
