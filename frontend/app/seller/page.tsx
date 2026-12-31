"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, Clock3, Package, PackageCheck, Plus, Store } from "lucide-react";
import { api, ArtisanProfile, Product } from "@/lib/api";

export default function SellerDashboard() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfile] = useState<ArtisanProfile | null>(null);
  const [accountState, setAccountState] = useState<"loading" | "customer" | "artisan" | "pending" | "rejected" | "error">("loading");
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState("");
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({});
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function initialise() {
      try {
        const user = await api.getMe();
        if (cancelled) return;
        if (user.role === "admin") {
          router.replace("/admin/artisans");
          return;
        }
        if (user.role !== "artisan") {
          try {
            const application = await api.getMyArtisanProfile();
            if (cancelled) return;
            setProfile(application);
            setAccountState(application.verification_status === "pending" ? "pending" : application.verification_status === "rejected" ? "rejected" : "customer");
          } catch {
            if (!cancelled) setAccountState("customer");
          }
          return;
        }
        const [sellerProfile, sellerProducts] = await Promise.all([
          api.getMyArtisanProfile(),
          api.getMyProducts(),
        ]);
        if (cancelled) return;
        setProfile(sellerProfile);
        setProducts(sellerProducts);
        setPriceDrafts(Object.fromEntries(sellerProducts.map(product => [product.id, String(product.price)])));
        setStockDrafts(Object.fromEntries(sellerProducts.map(product => [product.id, String(product.stock)])));
        setAccountState("artisan");
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load seller dashboard.");
          setAccountState("error");
        }
      }
    }
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/seller");
      return;
    }
    void initialise();
    return () => { cancelled = true; };
  }, [router]);

  async function saveInventory(product: Product) {
    const price = Number(priceDrafts[product.id]);
    const stock = Number(stockDrafts[product.id]);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
      setError("Enter a valid price and a whole-number stock quantity.");
      return;
    }
    setSavingId(product.id);
    setError("");
    setNotice("");
    try {
      const updated = await api.updateProductInventory(product.id, { price, stock });
      setProducts(items => items.map(item => item.id === updated.id ? updated : item));
      setNotice(updated.name + " inventory was updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inventory could not be updated.");
    } finally {
      setSavingId(null);
    }
  }

  const activeProducts = products.filter(product => product.is_active);
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);

  if (accountState === "loading") {
    return <main className="min-h-[70vh] bg-[#f7f3e9] px-5 py-20 text-center text-[#778074]">Loading your seller space…</main>;
  }

  if (accountState === "customer" || accountState === "pending" || accountState === "rejected") {
    return (
      <main className="min-h-[75vh] bg-[#f7f3e9] px-5 py-14 text-[#202720]">
        <div className="mx-auto max-w-3xl rounded-[30px] border border-[#e4dccd] bg-[#fffdf8] p-8 md:p-12">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8eee2] text-[#53694d]"><Store size={26} /></div>
          <p className="text-xs font-extrabold tracking-[.2em] text-[#a9523c]">HASTKATHA SELLER COMMUNITY</p>
          {accountState === "pending" ? (
            <>
              <h1 className="mt-3 font-serif text-4xl">Your application is <i>under review.</i></h1>
              <p className="mt-4 text-sm leading-7 text-[#70786f]">Your business profile has been received. Seller tools and product publishing will unlock after an administrator verifies your application.</p>
              <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#f6eddd] p-4 text-sm font-semibold text-[#93633e]"><Clock3 size={18} /> Pending verification</div>
            </>
          ) : accountState === "rejected" ? (
            <>
              <h1 className="mt-3 font-serif text-4xl">Let’s update your <i>application.</i></h1>
              <p className="mt-4 text-sm leading-7 text-[#70786f]">Your last application needs some changes before seller access can be enabled.</p>
              <div className="mt-5 rounded-xl bg-[#fbede5] p-4 text-sm text-[#88543e]">{profile?.rejection_reason || "Please review your details and resubmit."}</div>
            </>
          ) : (
            <>
              <h1 className="mt-3 font-serif text-4xl">Bring your craft to <i>new homes.</i></h1>
              <p className="mt-4 text-sm leading-7 text-[#70786f]">Apply to become a HASTKATHA artisan. Once your business and craft details are reviewed, you’ll be able to create listings, manage stock and receive customer orders.</p>
            </>
          )}
          {accountState !== "pending" && <Link href="/artisan/apply" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#202720] px-6 py-3.5 text-sm font-bold text-white">{accountState === "rejected" ? "Update application" : "Apply to sell with HASTKATHA"} <ArrowRight size={16} /></Link>}
          <Link href="/" className="mt-5 block text-sm font-bold text-[#a9523c]">Back to HASTKATHA</Link>
        </div>
      </main>
    );
  }

  if (accountState === "error") {
    return <main className="min-h-[70vh] bg-[#f7f3e9] px-5 py-20"><div className="mx-auto max-w-3xl rounded-2xl bg-[#fffdf8] p-8"><h1 className="font-serif text-3xl">Seller dashboard unavailable</h1><p className="mt-3 text-sm text-[#778074]">{error}</p><Link href="/login" className="mt-5 inline-block font-bold text-[#a9523c]">Sign in again</Link></div></main>;
  }

  return (
    <main className="min-h-[80vh] bg-[#f7f3e9] px-5 py-12 text-[#202720] md:py-16">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#687064]"><ArrowLeft size={16} /> Back home</Link>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-[#55724e]"><BadgeCheck size={16} /> Verified artisan</span>
        </div>
        <section className="mt-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-extrabold tracking-[.2em] text-[#a9523c]">ARTISAN DASHBOARD</p>
            <h1 className="mt-3 font-serif text-5xl md:text-6xl">Your craft.<br /><i className="text-[#b45c43]">Your marketplace.</i></h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#70786f]">Manage your product stories, update prices and stock, and respond to orders placed by customers.</p>
          </div>
          <Link href="/seller/new-product" className="inline-flex items-center gap-2 rounded-full bg-[#202720] px-6 py-4 text-sm font-bold text-white"><Plus size={18} /> Add product</Link>
        </section>

        <div className="mt-9 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e4dccd] bg-[#fffdf8] p-5"><Package size={21}/><strong className="mt-3 block font-serif text-3xl">{products.length}</strong><span className="text-xs text-[#80877c]">Total listings</span></div>
          <div className="rounded-2xl border border-[#e4dccd] bg-[#fffdf8] p-5"><Store size={21}/><strong className="mt-3 block font-serif text-3xl">{activeProducts.length}</strong><span className="text-xs text-[#80877c]">Published products</span></div>
          <div className="rounded-2xl border border-[#e4dccd] bg-[#fffdf8] p-5"><PackageCheck size={21}/><strong className="mt-3 block font-serif text-3xl">{totalStock}</strong><span className="text-xs text-[#80877c]">Units in stock</span></div>
        </div>

        <section className="mt-7 rounded-[25px] bg-[#202720] p-6 text-[#fffaf1] md:flex md:items-center md:justify-between md:p-8">
          <div><p className="text-[10px] font-extrabold tracking-[.2em] text-[#d9a38d]">SELLER WORKSPACE</p><h2 className="mt-2 font-serif text-3xl">Orders from your customers.</h2><p className="mt-2 text-sm text-[#c4cbbf]">Accept new orders, prepare products and update delivery progress.</p></div>
          <Link href="/seller/orders" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#f5f0e7] px-5 py-3 text-sm font-bold text-[#202720] md:mt-0">View incoming orders <ArrowRight size={16}/></Link>
        </section>

        {notice && <div role="status" className="mt-5 rounded-xl bg-[#e8f0e4] p-4 text-sm font-semibold text-[#42613e]">{notice}</div>}
        {error && <div role="alert" className="mt-5 rounded-xl bg-[#fff0ed] p-4 text-sm text-[#a33d2c]">{error}</div>}

        <div className="mt-10 flex items-end justify-between gap-4">
          <div><p className="text-xs font-extrabold tracking-[.2em] text-[#a9523c]">YOUR INVENTORY</p><h2 className="mt-2 font-serif text-4xl">Your products.</h2></div>
          <span className="text-xs text-[#80877c]">{products.length} listings</span>
        </div>
        {products.length === 0 ? (
          <div className="mt-5 rounded-[25px] border border-[#e4dccd] bg-[#fffdf8] p-10 text-center"><h3 className="font-serif text-2xl">Your first listing starts with a photograph.</h3><p className="mt-2 text-sm text-[#778074]">Upload a product image and let HASTKATHA help prepare your listing.</p><Link href="/seller/new-product" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#202720] px-5 py-3 text-sm font-bold text-white">Create your first product <ArrowRight size={16}/></Link></div>
        ) : (
          <div className="mt-5 grid gap-4">
            {products.map(product => (
              <article key={product.id} className="grid gap-5 rounded-[22px] border border-[#e4dccd] bg-[#fffdf8] p-5 md:grid-cols-[1fr_320px] md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#e8eee2] px-3 py-1 text-[10px] font-bold text-[#53694d]">{product.is_active ? "Published" : "Draft — photo needed"}</span><span className="text-[10px] text-[#8a9085]">Product #{product.id}</span></div>
                  <h3 className="mt-3 font-serif text-2xl">{product.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[#778074]">{product.description}</p>
                  <p className="mt-2 text-xs text-[#8a9085]">{product.material || "Material not specified"}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-bold text-[#687064]">Price (₹)<input type="number" min="1" value={priceDrafts[product.id] ?? String(product.price)} onChange={e => setPriceDrafts(current => ({ ...current, [product.id]: e.target.value }))} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-3 py-2.5 text-sm font-normal"/></label>
                  <label className="text-xs font-bold text-[#687064]">Stock<input type="number" min="0" step="1" value={stockDrafts[product.id] ?? String(product.stock)} onChange={e => setStockDrafts(current => ({ ...current, [product.id]: e.target.value }))} className="mt-2 w-full rounded-xl border border-[#ded8cc] bg-white px-3 py-2.5 text-sm font-normal"/></label>
                  <button onClick={() => void saveInventory(product)} disabled={savingId === product.id} className="col-span-2 rounded-full border border-[#dcd5c8] px-4 py-2.5 text-xs font-bold disabled:opacity-50">{savingId === product.id ? "Saving…" : "Save price and stock"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
