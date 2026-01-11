"use client";

import { useEffect, useState } from "react";

type Product = {
  _id: string;
  id: string;
  slug: string;
  name: string;
  price: number;
  category: string;
  stock: number;
};

export default function AdminProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState<any>({
    kind: "single",
    id: "",
    slug: "",
    name: "",
    price: 0,
    category: "hair-care",
    stock: 0,
    image: "",
    extraJson: `{
  "sizeLabel": "",
  "compareAtPrice": null,
  "gallery": [],
  "benefits": [],
  "bundles": [],
  "rating": null,
  "reviewsCount": null,
  "badges": [],
  "description": "",
  "keyFeatures": [],
  "idealFor": [],
  "howToUse": [],
  "ingredients": [],
  "faqs": [],
  "colors": [],
  "allowDuplicateColors": false,
  "items": []
}`,
  });

  async function load() {
    const res = await fetch("/api/admin/products");
    const data = await res.json();
    setItems(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    let extra: any = {};
    try {
      extra = JSON.parse(form.extraJson || "{}");
    } catch {
      setLoading(false);
      alert("Invalid JSON in Extra JSON box");
      return;
    }

    const payload = {
      kind: form.kind,
      id: form.id,
      slug: form.slug,
      name: form.name,
      price: Number(form.price),
      category: form.category,
      stock: Number(form.stock),
      image: form.image,
      ...extra,
    };

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setLoading(false);

    if (res.ok) {
      setForm({ ...form, id: "", slug: "", name: "", price: 0, stock: 0, image: "" });
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data?.message ?? "Failed");
    }
  }

  async function deleteProduct(id: string) {
    if (!confirm("Delete product?")) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) load();
    else alert("Failed");
  }

  return (
    <div
      style={{
        maxWidth: 1100,
        margin: "30px auto",
        padding: 16,
        color: "#000",
      }}
    >
      <h1 style={{ fontSize: 24, fontWeight: 800, color: "#000" }}>
        Products
      </h1>

      <form
        onSubmit={addProduct}
        style={{ marginTop: 16, display: "grid", gap: 10, color: "#000" }}
      >
        <select
          value={form.kind}
          onChange={(e) => setForm({ ...form, kind: e.target.value })}
          style={{ padding: 10, borderRadius: 8, color: "#000" }}
        >
          <option value="single">single</option>
          <option value="kit">kit</option>
        </select>

        <input
          placeholder="id (e.g. hc1)"
          value={form.id}
          onChange={(e) => setForm({ ...form, id: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />

        <input
          placeholder="slug (e.g. signature-crown-curl-oil)"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />

        <input
          placeholder="name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />

        <input
          placeholder="price"
          type="number"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />

        <input
          placeholder="category slug (hair-care, skincare-body...)"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />

        <input
          placeholder="stock"
          type="number"
          value={form.stock}
          onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />

        <input
          placeholder='image path (e.g. "/images/oil1.png")'
          value={form.image}
          onChange={(e) => setForm({ ...form, image: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />

        <label style={{ fontWeight: 700, color: "#000" }}>
          Extra JSON (gallery, bundles, etc.)
        </label>

        <textarea
          value={form.extraJson}
          onChange={(e) => setForm({ ...form, extraJson: e.target.value })}
          rows={16}
          style={{
            padding: 10,
            borderRadius: 8,
            border: "1px solid #ccc",
            fontFamily: "monospace",
            color: "#000",
          }}
        />

        <button
          disabled={loading}
          style={{
            padding: 10,
            borderRadius: 8,
            border: "1px solid #000",
            fontWeight: 700,
            color: "#000",
          }}
        >
          {loading ? "Saving..." : "Add Product"}
        </button>
      </form>

      <hr style={{ margin: "20px 0" }} />

      <table style={{ width: "100%", borderCollapse: "collapse", color: "#000" }}>
        <thead>
          <tr>
            <th align="left">id</th>
            <th align="left">slug</th>
            <th align="left">name</th>
            <th align="left">category</th>
            <th align="left">price</th>
            <th align="left">stock</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p._id} style={{ borderTop: "1px solid #eee" }}>
              <td style={{ padding: 8, color: "#000" }}>{p.id}</td>
              <td style={{ padding: 8, color: "#000" }}>{p.slug}</td>
              <td style={{ padding: 8, color: "#000" }}>{p.name}</td>
              <td style={{ padding: 8, color: "#000" }}>{p.category}</td>
              <td style={{ padding: 8, color: "#000" }}>{p.price}</td>
              <td style={{ padding: 8, color: "#000" }}>{p.stock}</td>
              <td style={{ padding: 8 }}>
                <button
                  onClick={() => deleteProduct(p.id)}
                  style={{ color: "#000", border: "1px solid #000", padding: 6, borderRadius: 6 }}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
