"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ImagePlus, Sparkles, X, CheckCircle2, Loader2,
  PackagePlus, IndianRupee, Boxes,
} from "lucide-react";
import { API_URL, api, type AIListing, type Craft } from "@/lib/api";

const fieldStyle: CSSProperties = {
  width: "100%",
  border: "1px solid #d8d2c4",
  borderRadius: 12,
  background: "#fff",
  padding: "12px 14px",
  color: "#24231f",
};

export default function NewProductPage() {
  const router = useRouter();
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [aiListing, setAiListing] = useState<AIListing | null>(null);
  const [crafts, setCrafts] = useState<Craft[]>([]);
  const [craftId, setCraftId] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draftProductId, setDraftProductId] = useState<number | null>(null);
  const [imageAttached, setImageAttached] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("hastkatha_token")) {
      router.replace("/login?next=/seller/new-product");
      return;
    }
    api.getMe().then((user) => {
      if (user.role !== "artisan") router.replace("/seller/apply");
    }).catch(() => router.replace("/login?next=/seller/new-product"));
    api.getCrafts({ limit: 100 }).then((items) => setCrafts(items)).catch((err) => {
      setError(err instanceof Error ? err.message : "Could not load the craft catalogue.");
    });
  }, [router]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setNotice("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be smaller than 10 MB.");
      return;
    }
    if (draftProductId) {
      setError("A product draft has already been created. Finish publishing it before changing the photo.");
      return;
    }
    setSelectedImage(file);
    setUploadedImageUrl(null);
    setAiListing(null);
    setCraftId("");
    setPreviewUrl(URL.createObjectURL(file));
  }

  function updateListing<K extends keyof AIListing>(key: K, value: AIListing[K]) {
    setAiListing((current) => current ? { ...current, [key]: value } : current);
  }

  async function handleGenerateListing() {
    if (!selectedImage) {
      setError("Choose a product photo first.");
      return;
    }
    setWorking(true);
    setError("");
    setNotice("");
    try {
      let imageUrl = uploadedImageUrl;
      if (!imageUrl) {
        const upload = await api.uploadProductImage(selectedImage);
        imageUrl = upload.image_url;
        setUploadedImageUrl(imageUrl);
      }
      const generated = await api.generateProductListing(selectedImage);
      setAiListing(generated.data);
      const matchingCraft = crafts.find((craft) =>
        craft.name.toLowerCase() === generated.data.craft_name.toLowerCase()
        || craft.name.toLowerCase().includes(generated.data.craft_name.toLowerCase())
        || generated.data.craft_name.toLowerCase().includes(craft.name.toLowerCase())
      );
      if (matchingCraft) setCraftId(String(matchingCraft.id));
      setNotice("Your photo is saved and the AI draft is ready. Review every field before publishing.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the listing.");
    } finally {
      setWorking(false);
    }
  }

  async function handlePublish() {
    if (!aiListing || !uploadedImageUrl) {
      setError("Upload a photo and generate its AI listing before publishing.");
      return;
    }
    const sellingPrice = Number(price);
    const availableStock = Number(stock);
    if (!craftId) {
      setError("Choose the correct craft from the catalogue. AI suggestions are not treated as verified origin.");
      return;
    }
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      setError("Enter a selling price greater than ₹0.");
      return;
    }
    if (!Number.isInteger(availableStock) || availableStock < 1) {
      setError("Enter at least one available item in stock.");
      return;
    }

    setWorking(true);
    setError("");
    setNotice("");
    try {
      let productId = draftProductId;
      if (!productId) {
        const product = await api.createProduct({
          craft_id: Number(craftId),
          name: aiListing.product_name.trim(),
          description: aiListing.description.trim(),
          price: sellingPrice,
          stock: availableStock,
          material: aiListing.material?.trim() || undefined,
        });
        productId = product.id;
        setDraftProductId(productId);
      }

      if (!imageAttached) {
        await api.createProductImage({
          product_id: productId,
          image_url: uploadedImageUrl,
          is_primary: true,
        });
        setImageAttached(true);
      }

      await api.updateProductInventory(productId, {
        price: sellingPrice,
        stock: availableStock,
        is_active: true,
      });

      setNotice("Your product is now live in the HASTKATHA marketplace.");
      router.push("/seller");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The listing could not be published.");
    } finally {
      setWorking(false);
    }
  }

  const uploadedPreview = uploadedImageUrl
    ? uploadedImageUrl.startsWith("http")
      ? uploadedImageUrl
      : API_URL.replace(/\/$/, "") + uploadedImageUrl
    : null;

  return (
    <main className="seller-page">
      <div className="container">
        <Link href="/seller" className="back-link"><ArrowLeft size={16} /> Back to dashboard</Link>
        <section className="new-product-header">
          <div className="section-kicker">NEW LISTING · ARTISAN STUDIO</div>
          <h1>Start with a photo.<br /><i>Share your craft.</i></h1>
          <p>Upload one clear photograph. HASTKATHA drafts the listing, and you stay in control of the story, craft, price and stock.</p>
        </section>

        <section className="ai-upload-card">
          <div className="upload-icon"><ImagePlus size={32} /></div>
          <h2>1. Upload your product photo</h2>
          <p>JPG, PNG or WEBP · Maximum 10 MB</p>
          {error && <div role="alert" style={{ marginTop: 18, padding: 14, borderRadius: 12, background: "#fff0ed", color: "#a83b27" }}>{error}</div>}
          {notice && <div role="status" style={{ marginTop: 18, padding: 14, borderRadius: 12, background: "#eef4e9", color: "#31543c" }}>{notice}</div>}

          {!previewUrl ? (
            <label className="upload-box">
              <ImagePlus size={25} />
              <strong>Choose product image</strong>
              <span>Use a well-lit photo of the handmade item.</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} hidden />
            </label>
          ) : (
            <div style={{ maxWidth: 460, margin: "24px auto 0" }}>
              <div className="image-preview" style={{ position: "relative" }}>
                <img src={previewUrl} alt="Selected handmade product" style={{ width: "100%", maxHeight: 360, objectFit: "contain", borderRadius: 14 }} />
                {!working && !draftProductId && <button type="button" onClick={() => { setSelectedImage(null); setPreviewUrl(null); setUploadedImageUrl(null); setAiListing(null); }} aria-label="Remove selected image" className="remove-image"><X size={18} /></button>}
              </div>
              <p style={{ marginTop: 10, fontSize: 13, opacity: 0.7 }}>{selectedImage?.name} · {((selectedImage?.size || 0) / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          )}

          {selectedImage && (
            <button type="button" className="generate-listing-btn" onClick={handleGenerateListing} disabled={working || Boolean(draftProductId)}>
              {working ? <><Loader2 size={18} className="animate-spin" /> Preparing your listing…</> : <><Sparkles size={18} /> {aiListing ? "Regenerate AI draft" : "Upload photo & generate AI draft"}</>}
            </button>
          )}

          {uploadedPreview && <div style={{ marginTop: 20, fontSize: 13, color: "#426449" }}><CheckCircle2 size={16} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} /> Photo saved to {uploadedImageUrl?.startsWith("http") ? "Cloudinary" : "HASTKATHA local storage"}.</div>}
        </section>

        {aiListing && (
          <section style={{ marginTop: 28, border: "1px solid #d8d2c4", borderRadius: 24, background: "#f8f5ed", padding: "clamp(18px, 4vw, 32px)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
              <Sparkles size={22} />
              <div><div className="section-kicker">AI-ASSISTED DRAFT</div><h2 style={{ fontSize: 24, fontWeight: 650 }}>2. Review and edit your listing</h2></div>
            </div>
            <p style={{ fontSize: 14, color: "#625f56", marginBottom: 22 }}>AI can make mistakes. Confirm the details yourself; the suggested location or craft is not proof of origin or GI status.</p>

            <div style={{ display: "grid", gap: 18 }}>
              <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Product name
                <input style={fieldStyle} value={aiListing.product_name} onChange={(e) => updateListing("product_name", e.target.value)} maxLength={200} />
              </label>
              <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Description
                <textarea style={{ ...fieldStyle, minHeight: 130 }} value={aiListing.description} onChange={(e) => updateListing("description", e.target.value)} maxLength={5000} />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
                <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Material
                  <input style={fieldStyle} value={aiListing.material || ""} onChange={(e) => updateListing("material", e.target.value)} maxLength={150} />
                </label>
                <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Product type
                  <input style={fieldStyle} value={aiListing.product_type || ""} onChange={(e) => updateListing("product_type", e.target.value)} />
                </label>
              </div>
              <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Craft catalogue match
                <select style={fieldStyle} value={craftId} onChange={(e) => setCraftId(e.target.value)}>
                  <option value="">Choose the correct craft</option>
                  {crafts.map((craft) => <option key={craft.id} value={craft.id}>{craft.name}{craft.state ? " · " + craft.state : ""}</option>)}
                </select>
              </label>
              <p style={{ fontSize: 13, color: "#6f6a60" }}>AI suggested: {aiListing.craft_name || "Not identified"}{aiListing.state ? " · " + aiListing.state : ""}. Select the actual catalogue entry only when it matches your product.</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 16 }}>
                <label style={{ display: "grid", gap: 7, fontWeight: 600 }}><span style={{ display: "flex", gap: 7, alignItems: "center" }}><IndianRupee size={16} /> Your selling price</span>
                  <input style={fieldStyle} type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 1200" />
                </label>
                <label style={{ display: "grid", gap: 7, fontWeight: 600 }}><span style={{ display: "flex", gap: 7, alignItems: "center" }}><Boxes size={16} /> Available stock</span>
                  <input style={fieldStyle} type="number" min="1" step="1" value={stock} onChange={(e) => setStock(e.target.value)} />
                </label>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {(aiListing.tags || []).map((tag, index) => <span key={index} style={{ borderRadius: 999, padding: "5px 11px", background: "#e5dfd1", fontSize: 12 }}>{tag}</span>)}
              </div>
              <div style={{ background: "#fff", padding: 14, borderRadius: 12, fontSize: 13 }}>
                AI confidence: <strong style={{ textTransform: "capitalize" }}>{aiListing.confidence || "unknown"}</strong>. Tags and visual features are suggestions and are not published as verified claims.
              </div>
            </div>

            <button type="button" onClick={handlePublish} disabled={working || !uploadedImageUrl || !aiListing.product_name.trim()} className="generate-listing-btn" style={{ width: "100%", marginTop: 24 }}>
              {working ? <><Loader2 size={18} className="animate-spin" /> Publishing your listing…</> : <><PackagePlus size={18} /> 3. Publish product to marketplace</>}
            </button>
            <p style={{ marginTop: 12, fontSize: 13, color: "#706b61" }}>Your product stays hidden until all details, price, stock and photo are saved and you publish it.</p>
          </section>
        )}
      </div>
    </main>
  );
}
