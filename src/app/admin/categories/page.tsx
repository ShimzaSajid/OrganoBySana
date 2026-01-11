"use client";
import type React from "react";
import { useEffect, useState } from "react";

type Category = {
  _id: string;
  slug: string;
  title: string;
  blurb: string;
};

export default function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [form, setForm] = useState({ slug: "", title: "", blurb: "" });
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/categories");
    const data = await res.json();
    setItems(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setLoading(false);

    if (res.ok) {
      setForm({ slug: "", title: "", blurb: "" });
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data?.message ?? "Failed");
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (res.ok) load();
    else alert("Failed");
  }

  return (
    <div
      style={{
        maxWidth: 1000,
        margin: "30px auto",
        padding: 16,
        color: "#000",
      }}
    >
      <h1 style={{ fontSize: 24, fontWeight: 800, color: "#000" }}>
        Categories
      </h1>

      <form
        onSubmit={addCategory}
        style={{ marginTop: 16, display: "grid", gap: 10, color: "#000" }}
      >
        <input
          placeholder="slug (e.g. hair-care)"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />
        <input
          placeholder="title (e.g. Hair Care)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
        />
        <input
          placeholder="blurb"
          value={form.blurb}
          onChange={(e) => setForm({ ...form, blurb: e.target.value })}
          style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc", color: "#000" }}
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
          {loading ? "Saving..." : "Add Category"}
        </button>
      </form>

      <hr style={{ margin: "20px 0" }} />

      <table style={{ width: "100%", borderCollapse: "collapse", color: "#000" }}>
        <thead>
          <tr>
            <th align="left">Slug</th>
            <th align="left">Title</th>
            <th align="left">Blurb</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c._id} style={{ borderTop: "1px solid #eee" }}>
              <td style={{ padding: 8, color: "#000" }}>{c.slug}</td>
              <td style={{ padding: 8, color: "#000" }}>{c.title}</td>
              <td style={{ padding: 8, color: "#000" }}>{c.blurb}</td>
              <td style={{ padding: 8 }}>
                <button
                  onClick={() => deleteCategory(c._id)}
                  style={{
                    color: "#000",
                    border: "1px solid #000",
                    padding: 6,
                    borderRadius: 6,
                  }}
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
