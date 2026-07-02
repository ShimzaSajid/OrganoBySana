import Link from "next/link";

export default function AdminHome() {
  return (
    <div
      style={{
        maxWidth: 900,
        margin: "30px auto",
        padding: 16,
        color: "#000",
      }}
    >
      <h1
        style={{
          fontSize: 28,
          fontWeight: 800,
          marginBottom: 12,
          color: "#000",
        }}
      >
        Admin Dashboard
      </h1>

      <div style={{ display: "flex", gap: 12, marginBottom: 18 }}>
        <Link href="/admin/orders" style={{ color: "#000" }}>
          Orders
        </Link>
        <Link href="/admin/products" style={{ color: "#000" }}>
          Manage Products
        </Link>
        <Link href="/admin/categories" style={{ color: "#000" }}>
          Manage Categories
        </Link>
      </div>

      <form action="/api/admin/logout" method="POST">
        <button
          type="submit"
          style={{
            padding: 10,
            borderRadius: 8,
            border: "1px solid #000",
            fontWeight: 600,
            color: "#000",
          }}
        >
          Logout
        </button>
      </form>
    </div>
  );
}
