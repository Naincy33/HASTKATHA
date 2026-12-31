"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, PackageCheck, Truck } from "lucide-react";
import { api, SellerOrder } from "@/lib/api";

const NEXT_ACTIONS: Record<string, { label: string; status: "accepted" | "preparing" | "shipped" | "delivered" | "cancelled" }[]> = {
  awaiting_acceptance: [
    { label: "Accept order", status: "accepted" },
    { label: "Decline", status: "cancelled" },
  ],
  accepted: [
    { label: "Start preparing", status: "preparing" },
    { label: "Cancel", status: "cancelled" },
  ],
  preparing: [
    { label: "Mark shipped", status: "shipped" },
    { label: "Cancel", status: "cancelled" },
  ],
  shipped: [{ label: "Mark delivered", status: "delivered" }],
};

export default function SellerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setOrders(await api.getSellerOrders());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load seller orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/seller/orders");
      return;
    }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function update(itemId: number, status: "accepted" | "preparing" | "shipped" | "delivered" | "cancelled") {
    setWorking(itemId);
    setError("");
    try {
      await api.updateSellerOrderItemStatus(itemId, status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this order item.");
    } finally {
      setWorking(null);
    }
  }

  return (
    <main className="min-h-[80vh] bg-[#f7f3e9] px-5 py-12 text-[#202720] md:py-16">
      <div className="mx-auto max-w-6xl">
        <Link href="/seller" className="inline-flex items-center gap-2 text-sm font-bold text-[#687064]"><ArrowLeft size={16} /> Seller dashboard</Link>
        <div className="mt-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold tracking-[.2em] text-[#a9523c]">YOUR SHOP</p>
            <h1 className="mt-2 font-serif text-5xl">Incoming <i className="text-[#b45c43]">orders.</i></h1>
            <p className="mt-3 text-sm text-[#778074]">Only orders containing your products appear here.</p>
          </div>
          <button onClick={() => void load()} className="rounded-full border border-[#ddd6c9] bg-[#fffdf8] px-5 py-3 text-sm font-bold">Refresh orders</button>
        </div>
        {error && <div role="alert" className="mt-6 rounded-xl bg-[#fff0ed] p-4 text-sm text-[#a33d2c]">{error}</div>}
        {loading ? <div className="py-20 text-center text-[#778074]">Loading incoming orders…</div> : orders.length === 0 ? (
          <div className="mt-8 rounded-[26px] border border-[#e4dccd] bg-[#fffdf8] p-12 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8eee2] text-[#53694d]"><PackageCheck size={27} /></span>
            <h2 className="mt-5 font-serif text-3xl">Your next order will appear here.</h2>
            <p className="mt-2 text-sm text-[#778074]">Once a customer orders one of your published products, you’ll see it in this list.</p>
            <Link href="/seller/new-product" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#202720] px-5 py-3 text-sm font-bold text-white">Manage products <ArrowRight size={15} /></Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5">
            {orders.map(order => (
              <article key={order.id} className="rounded-[25px] border border-[#e4dccd] bg-[#fffdf8] p-6 shadow-sm md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold tracking-[.18em] text-[#a9523c]">ORDER #{order.id}</p>
                    <h2 className="mt-2 font-serif text-2xl">{order.buyer_name}</h2>
                    <p className="mt-1 text-xs text-[#858b80]">{new Date(order.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {order.buyer_email}</p>
                  </div>
                  <span className="rounded-full bg-[#e9eee4] px-4 py-2 text-xs font-bold capitalize text-[#53694d]">{order.status}</span>
                </div>
                <div className="mt-5 rounded-2xl bg-[#f5f2e9] p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#7a8277]"><Truck size={15} /> DELIVERY DETAILS</div>
                  <p className="text-sm font-semibold">{order.shipping_name || order.buyer_name}</p>
                  <p className="mt-1 text-sm leading-6 text-[#687064]">{order.shipping_address}, {order.shipping_city}, {order.shipping_state} {order.shipping_pincode}</p>
                  <p className="mt-1 text-sm text-[#687064]">Phone: {order.shipping_phone || "Not supplied"}</p>
                  <p className="mt-1 text-xs text-[#858b80]">Payment: Cash on Delivery · Online payments are not connected.</p>
                </div>
                <div className="mt-5 divide-y divide-[#eee7dc]">
                  {order.items.map(item => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                      <div>
                        <h3 className="font-serif text-xl">{item.product_name}</h3>
                        <p className="mt-1 text-xs text-[#82897e]">Qty {item.quantity} · ₹{item.price.toLocaleString("en-IN")} each · <strong className="capitalize">{item.seller_status.replaceAll("_", " ")}</strong></p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(NEXT_ACTIONS[item.seller_status] || []).map(action => (
                          <button key={action.status} disabled={working === item.id} onClick={() => void update(item.id, action.status)} className={"rounded-full px-4 py-2.5 text-xs font-bold disabled:opacity-50 " + (action.status === "cancelled" ? "border border-[#ead2c7] text-[#a34e38]" : "bg-[#26372a] text-white")}>
                            {working === item.id ? "Saving…" : action.label}
                          </button>
                        ))}
                        {["delivered", "cancelled"].includes(item.seller_status) && <span className="inline-flex items-center gap-1 text-xs font-bold capitalize text-[#61775b]"><Check size={14} /> {item.seller_status}</span>}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-end border-t border-[#eee7dc] pt-4 text-sm"><span className="text-[#778074]">Your item subtotal&nbsp;</span><strong>₹{order.total_amount.toLocaleString("en-IN")}</strong></div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
