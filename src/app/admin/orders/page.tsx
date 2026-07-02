"use client";

import { useEffect, useState } from "react";

type OrderItem = {
  lineId?: string;
  productId: string;
  name: string;
  sizeLabel?: string | null;
  unitPrice: number;
  qty: number;
  isKit?: boolean;
};

type Order = {
  _id: string;
  orderNumber: string;
  status: string;
  payment: { method: string; status: string };
  contact: { emailOrPhone: string };
  shippingAddress: {
    firstName: string;
    lastName: string;
    address1: string;
    city: string;
    phone: string;
    country?: string;
  };
  items: OrderItem[];
  totals: { subtotal: number; shipping: number; total: number };
  trackingId?: string | null;
  createdAt: string;
};

const STATUS_OPTIONS = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

const STATUS_COLORS: Record<string, string> = {
  pending: "#b45309",
  confirmed: "#1d4ed8",
  processing: "#7c3aed",
  shipped: "#0891b2",
  delivered: "#15803d",
  cancelled: "#b91c1c",
};

function money(n: number) {
  try {
    return n.toLocaleString();
  } catch {
    return String(n);
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    const res = await fetch(`/api/orders?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setOrders(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateStatus(orderNumber: string, newStatus: string) {
    setSavingId(orderNumber);
    const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    setSavingId(null);
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? { ...o, status: newStatus } : o))
      );
    } else {
      alert("Failed to update status");
    }
  }

  async function saveTracking(orderNumber: string) {
    const trackingId = trackingDrafts[orderNumber] ?? "";
    setSavingId(orderNumber);
    const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackingId }),
    });
    setSavingId(null);
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? { ...o, trackingId } : o))
      );
    } else {
      alert("Failed to save tracking ID");
    }
  }

  return (
    <div style={{ maxWidth: 1100, margin: "30px auto", padding: 16, color: "#000" }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16 }}>Orders</h1>

      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <input
          placeholder="Search order #, name, phone, email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
          style={{ padding: 8, border: "1px solid #ccc", borderRadius: 8, minWidth: 260, color: "#000" }}
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          style={{ padding: 8, border: "1px solid #ccc", borderRadius: 8, color: "#000" }}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          onClick={load}
          style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #000", fontWeight: 600 }}
        >
          Filter
        </button>
      </div>

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {orders.map((o) => {
            const isOpen = expanded === o.orderNumber;
            return (
              <div
                key={o._id}
                style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16, background: "#fff" }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                    cursor: "pointer",
                  }}
                  onClick={() => setExpanded(isOpen ? null : o.orderNumber)}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{o.orderNumber}</div>
                    <div style={{ fontSize: 13, color: "#555" }}>
                      {o.shippingAddress.firstName} {o.shippingAddress.lastName} · {o.shippingAddress.phone} ·{" "}
                      {new Date(o.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ fontWeight: 700 }}>Rs {money(o.totals.total)}</span>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: "#fff",
                        background: STATUS_COLORS[o.status] ?? "#555",
                        padding: "4px 10px",
                        borderRadius: 999,
                        textTransform: "capitalize",
                      }}
                    >
                      {o.status}
                    </span>
                  </div>
                </div>

                {isOpen && (
                  <div style={{ marginTop: 16, borderTop: "1px solid #eee", paddingTop: 16 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                      <div>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>Shipping Address</div>
                        <div style={{ fontSize: 14, color: "#333" }}>
                          {o.shippingAddress.address1}, {o.shippingAddress.city}
                          {o.shippingAddress.country ? `, ${o.shippingAddress.country}` : ""}
                        </div>
                        <div style={{ fontSize: 14, color: "#333" }}>Phone: {o.shippingAddress.phone}</div>
                        <div style={{ fontSize: 14, color: "#333" }}>Contact: {o.contact.emailOrPhone}</div>
                      </div>

                      <div>
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>Status</div>
                        <select
                          value={o.status}
                          disabled={savingId === o.orderNumber}
                          onChange={(e) => updateStatus(o.orderNumber, e.target.value)}
                          style={{ padding: 8, border: "1px solid #ccc", borderRadius: 8, marginBottom: 8, color: "#000" }}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>

                        <div style={{ fontWeight: 700, marginBottom: 4, marginTop: 8 }}>Tracking ID</div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <input
                            placeholder="e.g. PostEx tracking ID"
                            defaultValue={o.trackingId ?? ""}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({ ...prev, [o.orderNumber]: e.target.value }))
                            }
                            style={{ padding: 8, border: "1px solid #ccc", borderRadius: 8, flex: 1, color: "#000" }}
                          />
                          <button
                            onClick={() => saveTracking(o.orderNumber)}
                            disabled={savingId === o.orderNumber}
                            style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #000", fontWeight: 600 }}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>

                    <div style={{ fontWeight: 700, marginBottom: 8 }}>Items</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {o.items.map((it, idx) => (
                        <div
                          key={it.lineId ?? idx}
                          style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}
                        >
                          <span>
                            {it.name}
                            {it.sizeLabel ? ` (${it.sizeLabel})` : ""} × {it.qty}
                          </span>
                          <span>Rs {money(it.unitPrice * it.qty)}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ borderTop: "1px solid #eee", marginTop: 12, paddingTop: 12, textAlign: "right" }}>
                      <div style={{ fontSize: 14, color: "#555" }}>Subtotal: Rs {money(o.totals.subtotal)}</div>
                      <div style={{ fontSize: 14, color: "#555" }}>
                        Shipping: {o.totals.shipping === 0 ? "FREE" : `Rs ${money(o.totals.shipping)}`}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>Total: Rs {money(o.totals.total)}</div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
