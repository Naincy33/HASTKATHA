"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Search,
  ShoppingBag,
  MapPin,
  Sparkles,
} from "lucide-react";
//import { api, Craft } from "@/lib/api";
import { API_URL, api, Craft, Product, ProductImage } from "@/lib/api";
import { addToCart } from "@/lib/cart";


export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [crafts, setCrafts] = useState<Craft[]>([]);
  const [productImages, setProductImages] = useState<Record<number, ProductImage>>({});
  const [addedProductId, setAddedProductId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCraft, setSelectedCraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      await api.waitForCatalogReady();

      const [productData, craftData] = await Promise.all([
        api.getProducts(),
        api.getCrafts({ limit: 100 }),
      ]);

      setProducts(productData);
      setCrafts(craftData);

      await loadProductImages(productData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadProductImages(items: Product[]) {
    const imageResults = await Promise.allSettled(
      items.slice(0, 18).map(async (product) => ({
        productId: product.id,
        images: await api.getProductImages(product.id),
      }))
    );
    const imageMap: Record<number, ProductImage> = {};
    for (const result of imageResults) {
      if (result.status !== "fulfilled") continue;
      const images: ProductImage[] = result.value.images;
      const image = images.find((item) => item.is_primary) || images[0];
      if (image?.image_url) {
        imageMap[result.value.productId] = image;
      }
    }
    setProductImages(imageMap);
  }

  async function handleSearch() {
    try {
      setLoading(true);
      setError("");

      await api.waitForCatalogReady();

      const data = await api.getProducts({
        search: search || undefined,
        craft_id: selectedCraft
          ? Number(selectedCraft)
          : undefined,
      });

      setProducts(data);
      await loadProductImages(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to search products."
      );
    } finally {
      setLoading(false);
    }
  }

  function getImageUrl(image?: ProductImage) {
    if (!image?.image_url) return null;
    return image.image_url.startsWith("http")
      ? image.image_url
      : API_URL + (image.image_url.startsWith("/") ? "" : "/") + image.image_url;
  }

  function getCraftName(craftId: number) {
    const craft = crafts.find(
      (item) => item.id === craftId
    );

    return craft?.name || "Indian Craft";
  }

  return (
    <main className="archive-page">
      {/* HEADER */}

      <div className="container">
        <Link href="/" className="back-link">
          <ArrowLeft size={17} />
          Back home
        </Link>

        <div className="archive-kicker">
          HASTKATHA MARKETPLACE
        </div>

        <div className="archive-hero">
          <div>
            <h1 className="archive-title">
              Handmade.
              <br />
              <i>Meaningful.</i>
            </h1>

            <p className="archive-subtitle">
              Discover products inspired by India’s living craft traditions,
              compare indicative prices and explore their original research sources.
            </p>
          </div>

          <div className="archive-icon">
            <ShoppingBag size={30} />
          </div>
        </div>

        {/* SEARCH */}

        <section className="market-controls">
          <div className="market-search">
            <Search size={20} />

            <input
              type="text"
              placeholder="Search products, crafts or materials..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearch();
                }
              }}
            />
          </div>

          <select
            value={selectedCraft}
            onChange={(e) => {
              setSelectedCraft(e.target.value);
            }}
          >
            <option value="">
              All crafts
            </option>

            {crafts.map((craft) => (
              <option
                key={craft.id}
                value={craft.id}
              >
                {craft.name}
              </option>
            ))}
          </select>

          <button
            className="market-search-btn"
            onClick={handleSearch}
          >
            Explore
            <ArrowRight size={17} />
          </button>
        </section>

        <div className="market-demo-note">
          <Sparkles size={17} />
          <p><strong>Sample marketplace catalogue.</strong> These are research snapshots, not live seller offers. Prices and stock are indicative; representative craft photos are credited on each listing. Checkout is a demo request only—no payment or delivery is arranged.</p>
        </div>

        {/* COLLECTION */}

        <section className="market-section">
          <div className="market-section-head">
            <div>
              <div className="section-kicker">
                01 / Marketplace
              </div>

              <h2 className="section-title">
                Products with a story.
              </h2>
            </div>

            <div className="market-count">
              {products.length} products
            </div>
          </div>

          {loading && (
            <div className="market-empty">
              <Sparkles size={24} />
              <p>Discovering handcrafted products...</p>
            </div>
          )}

          {!loading && error && (
            <div className="market-error">
              {error}
            </div>
          )}

          {!loading &&
            !error &&
            products.length === 0 && (
              <div className="market-empty">
                <ShoppingBag size={28} />

                <h3>
                  No products found
                </h3>

                <p>
                  Try another search or explore
                  a different craft.
                </p>
              </div>
            )}

          {!loading &&
            !error &&
            products.length > 0 && (
              <div className="product-grid">
                {products.map((product) => (
                  <article
                    key={product.id}
                    className="market-product-card"
                  >
                    <div className="market-product-link">
                      <div className="product-placeholder">
                        {getImageUrl(productImages[product.id]) ? (
                          <img className="market-product-image" src={getImageUrl(productImages[product.id]) || ""} alt={product.name + " — representative craft image"} loading="lazy" />
                        ) : (
                          <>
                            <ShoppingBag size={34} />
                            <span>HASTKATHA SAMPLE</span>
                          </>
                        )}
                        {product.is_demo && <span className="market-demo-badge">Sample listing</span>}
                      </div>

                      <div className="product-card-body">
                        <div className="product-card-top">
                          <span className="pill">{getCraftName(product.craft_id)}</span>
                          <span className={product.is_demo ? "market-sample-status" : product.stock > 0 ? "stock-dot" : "stock-dot sold-out"}>
                            {product.is_demo ? "Indicative stock" : product.stock > 0 ? "Available" : "Sold out"}
                          </span>
                        </div>

                        <h3><Link href={"/products/" + product.id}>{product.name}</Link></h3>
                        <p>{product.description || "A handcrafted product created by an Indian artisan."}</p>

                        <div className="product-location">
                          <MapPin size={14} />
                          {getCraftName(product.craft_id)}
                        </div>

                        {product.is_demo && (
                          <div className="market-product-source">
                            <span>Research source: {product.source_name || "Market snapshot"}</span>
                            {product.source_url && <a href={product.source_url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>View original listing ↗</a>}
                          </div>
                        )}

                        {productImages[product.id]?.photographer && (
                          <div className="market-photo-credit">
                            Photo: {productImages[product.id].photographer}
                            {productImages[product.id].license_name ? " · " + productImages[product.id].license_name : ""}
                            {productImages[product.id].source_page_url && <> · <a href={productImages[product.id].source_page_url || ""} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>Image source</a></>}
                          </div>
                        )}

                        <div className="product-card-bottom">
                          <div className="market-price-stack">
                            <strong>₹{product.price.toLocaleString("en-IN")}</strong>
                            {product.compare_at_price && product.compare_at_price > product.price && (
                              <del>₹{product.compare_at_price.toLocaleString("en-IN")}</del>
                            )}
                          </div>
                          <Link href={"/products/" + product.id} className="market-view-product">View product <ArrowRight size={16} /></Link>
                        </div>
                      </div>
                    </div>

                    <div className="product-card-actions">
                      <button
                        type="button"
                        className="market-add-button"
                        disabled={product.stock <= 0}
                        onClick={() => {
                          addToCart(product);
                          setAddedProductId(product.id);
                        }}
                      >
                        <ShoppingBag size={16} />
                        {addedProductId === product.id ? "Added to cart" : "Add to cart"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
        </section>

        {/* AI BANNER */}

        <section className="market-ai-banner">
          <div className="market-ai-icon">
            <Sparkles size={22} />
          </div>

          <div>
            <span>
              HASTKATHA INTELLIGENCE
            </span>

            <h3>
              Not sure what you're looking for?
            </h3>

            <p>
              Ask HASTKATHA about a craft,
              material, region or tradition.
            </p>
          </div>

          <Link
            href="/ai-assistant"
            className="market-ai-link"
          >
            Ask HASTKATHA
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>
    </main>
  );
}