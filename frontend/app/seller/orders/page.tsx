"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, PackageCheck, Truck } from "lucide-react";
import { api, type SellerOrder, type SellerOrderItemStatus } from "@/lib/api";

const nextActions: Record<string, { status: SellerOrderItemStatus; label: string }[]> = {
  awaiting_acceptance: [
    { status: "accepted", label: "Accept order" },
    { status: "rejected", label: "Reject order" },
  ],
  accepted: [{ status: "processing", label: "Start preparing" }],
  processing: [{ status: "shipped", label: "Mark as shipped" }],
  shipped: [{ status: "delivered", label: "Mark as delivered" }],
  rejected: [],
  delivered: [],
};

export default function SellerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingItem, setWorkingItem] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/seller/orders");
      return;
    }
    api.getMe().then((user) => {
      if (user.role !== "artisan") router.replace("/seller/apply");
      else api.getSellerOrders().then(setOrders).catch((err) => setError(err instanceof Error ? err.message : "Could not load incoming orders.")).finally(() => setLoading(false));
    }).catch(() => router.replace("/login?next=/seller/orders"));
  }, [router]);

  async function updateItem(orderId: number, itemId: number, status: SellerOrderItemStatus) {
    setWorkingItem(itemId);
    setError("");
    try {
      await api.updateSellerOrderItemStatus(itemId, status);
      setOrders((current) => current.map((order) => order.id !== orderId ? order : {
        ...order,
        items: order.items.map((item) => item.id === itemId ? { ...item, seller_status: status } : item),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this order.");
    } finally {
      setWorkingItem(null);
    }
  }

  return (
    <main className="seller-page"><div className="container">
      <Link href="/seller" className="back-link"><ArrowLeft size={16} /> Seller dashboard</Link>
      <section className="new-product-header">
        <div className="section-kicker">YOUR SHOP · CUSTOMER PURCHASES</div>
        <h1>Incoming <i>orders.</i></h1>
        <p>Every order below contains only the products purchased from your shop. Keep customers informed as you prepare and ship their craft.</p>
      </section>
      {error && <div role="alert" style={{ padding: 14, borderRadius: 12, background: "#fff0ed", color: "#a83b27", marginBottom: 18 }}>{error}</div>}
      {loading ? <div className="seller-empty">Loading incoming orders…</div> : orders.length === 0 ? (
        <div className="seller-empty"><PackageCheck size={34} /><h2>No orders yet</h2><p>When a customer purchases one of your published products, the order will appear here.</p><Link href="/seller/new-product" className="seller-primary-btn">Create a listing <ArrowRight size={16} /></Link></div>
      ) : (
        <div style={{ display: "grid", gap: 18 }}>
          {orders.map((order) => (
            <article key={order.id} style={{ padding: 22, borderRadius: 20, border: "1px solid #e2dccf", background: "#f8f5ed" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
                <div><div className="section-kicker">ORDER #{order.id}</div><h2 style={{ fontSize: 22, fontWeight: 650 }}>{order.customer_name}</h2><p style={{ fontSize: 13, color: "#6d685f" }}>{order.customer_email} · {order.created_at ? new Date(order.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Date unavailable"}</p></div>
                <div style={{ textAlign: "right" }}><div className="section-kicker">YOUR ORDER VALUE</div><strong style={{ fontSize: 23 }}>₹{order.seller_total.toLocaleString("en-IN")}</strong></div>
              </div>
              <div style={{ marginTop: 16, padding: 15, background: "#fff", borderRadius: 14 }}>
                <strong style={{ display: "flex", alignItems: "center", gap: 8 }}><Truck size={17} /> Delivery details</strong>
                <p style={{ marginTop: 7, fontSize: 14 }}>{order.shipping_name || order.customer_name} · {order.shipping_phone || "Phone not provided"}</p>
                <p style={{ fontSize: 14 }}>{[order.shipping_address, order.shipping_city, order.shipping_state, order.shipping_pincode].filter(Boolean).join(", ") || "No address saved"}</p>
                <p style={{ marginTop: 6, fontSize: 12, color: "#6d685f" }}>Payment: {order.payment_method === "cod" ? "Cash on Delivery" : order.payment_method || "Not specified"}. HASTKATHA does not collect online payment in this version.</p>
              </div>
              <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
                {order.items.map((item) => {
                  const actions = nextActions[item.seller_status] || [];
                  return (
                    <div key={item.id} style={{ padding: 15, borderRadius: 14, background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                      <div><strong>{item.product_name}</strong><p style={{ fontSize: 13, color: "#6d685f" }}>Qty {item.quantity} · ₹{(item.price * item.quantity).toLocaleString("en-IN")}</p><p style={{ marginTop: 5, fontSize: 12, textTransform: "capitalize", display: "flex", gap: 6, alignItems: "center" }}><Clock3 size={13} /> {item.seller_status.replaceAll("_", " ")}</p></div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {actions.map((action) => <button key={action.status} type="button" disabled={workingItem === item.id} onClick={() => void updateItem(order.id, item.id, action.status)} style={{ borderRadius: 999, padding: "9px 13px", background: action.status === "rejected" ? "#fff0ed" : "#24231f", color: action.status === "rejected" ? "#a83b27" : "#fff", fontSize: 13 }}>{workingItem === item.id ? "Saving…" : action.label}</button>)}
                        {item.seller_status === "delivered" && <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#31543c", fontSize: 13 }}><CheckCircle2 size={16} /> Delivered</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </div></main>
  );
}
