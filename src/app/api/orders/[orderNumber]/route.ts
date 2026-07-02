import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { requireAdmin } from "@/lib/adminAuth";

// Public: a customer can look up their own order using the unguessable
// order number they were given on the confirmation screen. No listing
// or enumeration is possible here — you must already know the exact number.
export async function GET(_req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  await connectDB();
  const { orderNumber } = await params;

  const order = await Order.findOne({ orderNumber }).lean();
  if (!order) {
    return NextResponse.json({ message: "Order not found" }, { status: 404 });
  }

  return NextResponse.json(order);
}

// Admin-only: update order status / tracking id
export async function PUT(req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  const guard = await requireAdmin();
  if (guard) return guard;

  await connectDB();
  const { orderNumber } = await params;
  const body = await req.json().catch(() => ({}));

  const allowedStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
  const update: Record<string, any> = {};

  if (body.status !== undefined) {
    if (!allowedStatuses.includes(body.status)) {
      return NextResponse.json({ message: "Invalid status" }, { status: 400 });
    }
    update.status = body.status;
  }
  if (body.trackingId !== undefined) update.trackingId = body.trackingId;
  if (body.paymentStatus !== undefined) update["payment.status"] = body.paymentStatus;

  const updated = await Order.findOneAndUpdate(
    { orderNumber },
    { $set: update },
    { new: true }
  ).lean();

  if (!updated) return NextResponse.json({ message: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}
