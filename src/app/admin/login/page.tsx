"use client";
import type React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setErr(data?.message ?? "Login failed");
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <div
      style={{
        maxWidth: 420,
        margin: "40px auto",
        padding: 16,
        color: "#000",
      }}
    >
      <h1
        style={{
          fontSize: 24,
          fontWeight: 700,
          marginBottom: 12,
          color: "#000",
        }}
      >
        Admin Login
      </h1>

      <form onSubmit={onSubmit}>
        <label
          style={{
            display: "block",
            marginBottom: 8,
            color: "#000",
          }}
        >
          Password
        </label>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: "100%",
            padding: 10,
            border: "1px solid #ccc",
            borderRadius: 8,
            color: "#000",
          }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            marginTop: 12,
            padding: 10,
            borderRadius: 8,
            border: "1px solid #000",
            fontWeight: 600,
            color: "#000",
          }}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        {err && (
          <p style={{ marginTop: 10, color: "#000" }}>
            {err}
          </p>
        )}
      </form>
    </div>
  );
}
