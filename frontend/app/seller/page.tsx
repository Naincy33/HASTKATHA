"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Package, Plus, ShoppingBag, Sparkles, Store } from "lucide-react";
import { api, type ArtisanProfile, type Product } from "@/lib/api";

export default function SellerDashboard() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfile] = useState<ArtisanProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/seller");
      return;
    }
    api.getMe().then(async (user) => {
      if (user.role === "admin") {
        router.replace("/admin/artisans");
        return;
      }
      if (user.role !== "artisan") {
        try {
          const application = await api.getMyArtisanProfile();
          setProfile(application);
        } catch {
          router.replace("/seller/apply");
        } finally {
          setLoading(false);
        }
        return;
      }
      try {
        const [items, application] = await Promise.all([api.getMyProducts(), api.getMyArtisanProfile()]);
        setProducts(items);
        setProfile(application);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load your seller dashboard.");
      } finally {
        setLoading(false);
      }
    }).catch(() => router.replace("/login?next=/seller"));
  }, [router]);

  const totalStock = products.reduce((total, product) => total + product.stock, 0);
  const activeProducts = products.filter((product) => product.is_active).length;

  if (loading) return <main className="seller-page"><div className="container"><div className="seller-empty">Loading your seller space…</div></div></main>;

  if (profile && profile.verification_status !== "verified") {
    const pending = profile.verification_status === "pending";
    return (
      <main className="seller-page"><div className="container">
        <Link href="/" className="back-link"><ArrowLeft size={16} /> Back home</Link>
        <section className="seller-empty" style={{ maxWidth: 760, margin: "60px auto" }}>
          <Store size={34} />
          <h2>{pending ? "Your artisan application is under review." : "Your application needs an update."}</h2>
          <p>{pending ? "Seller tools unlock after admin verification. You can keep exploring the marketplace while the review is pending." : profile.rejection_reason || "Please review your details and resubmit your application."}</p>
          <Link href="/seller/apply" className="seller-primary-btn">{pending ? "View application" : "Update application"} <ArrowRight size={16} /></Link>
        </section>
      </div></main>
    );
  }

  return (
    <main className="seller-page"><div className="container">
      <div className="seller-top"><Link href="/" className="back-link"><ArrowLeft size={16} /> Back home</Link><div className="seller-label">HASTKATHA SELLER</div></div>
      <section className="seller-header">
        <div><div className="section-kicker">ARTISAN DASHBOARD</div><h1>Your craft.<br /><i>Your marketplace.</i></h1><p>Manage your products, create listings with AI and handle customer orders from one place.</p></div>
        <Link href="/seller/new-product" className="seller-primary-btn"><Plus size={18} /> Add product</Link>
      </section>

      <section className="seller-stats">
        <div className="seller-stat"><Package size={22} /><div><strong>{products.length}</strong><span>Total products</span></div></div>
        <div className="seller-stat"><Store size={22} /><div><strong>{activeProducts}</strong><span>Active listings</span></div></div>
        <div className="seller-stat"><Package size={22} /><div><strong>{totalStock}</strong><span>Total stock</span></div></div>
      </section>

      <section className="seller-ai">
        <div className="seller-ai-icon"><Sparkles size={24} /></div>
        <div className="seller-ai-content"><div className="seller-ai-kicker">HASTKATHA INTELLIGENCE</div><h2>Create a product listing with AI.</h2><p>Start with a photograph. Review the AI draft, select the craft, set your price and stock, then publish.</p></div>
        <Link href="/seller/new-product" className="seller-ai-btn">Start listing <ArrowRight size={17} /></Link>
      </section>

      <section className="seller-products">
        <div className="seller-section-head"><div><div className="section-kicker">YOUR INVENTORY</div><h2>Your products.</h2></div><span>{products.length} listings</span></div>
        {error && <div className="seller-empty"><strong>Could not load seller products.</strong><p>{error}</p></div>}
        {!error && products.length === 0 && <div className="seller-empty"><Package size={32} /><h3>No products yet.</h3><p>Your first listing can start with just one photograph of your craft.</p><Link href="/seller/new-product" className="seller-primary-btn"><Plus size={17} /> Add your first product</Link></div>}
        {!error && products.length > 0 && <div className="seller-product-grid">{products.map((product) => (
          <Link key={product.id} href={"/products/" + product.id} className="seller-product-card">
            <div className="seller-product-image"><Package size={32} /></div>
            <div className="seller-product-body">
              <div className="seller-product-status"><span className={product.is_active ? "status-active" : "status-inactive"}>{product.is_active ? "Active" : "Draft"}</span><span>{product.stock} available</span></div>
              <h3>{product.name}</h3><p>{product.description || "No product description yet."}</p>
              <div className="seller-product-footer"><strong>₹{product.price.toLocaleString("en-IN")}</strong><ArrowRight size={17} /></div>
            </div>
          </Link>
        ))}</div>}
      </section>
      <section style={{ marginTop: 28, padding: 22, borderRadius: 18, background: "#f8f5ed", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div><div className="section-kicker">CUSTOMER PURCHASES</div><h2 style={{ fontSize: 24 }}>Incoming orders</h2><p style={{ color: "#6d685f", fontSize: 14 }}>Accept, prepare and update orders for your products.</p></div>
        <Link href="/seller/orders" className="seller-primary-btn"><ShoppingBag size={17} /> View orders <ArrowRight size={16} /></Link>
      </section>
    </div></main>
  );
}
